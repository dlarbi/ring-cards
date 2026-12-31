/**
 * Read-only / action clients for OpenAI and Cursor. Every call takes an
 * injectable `fetchImpl` so tests can mock the HTTP layer with no network and
 * no paid calls. Errors are explicit and never silently downgrade a model.
 */

const OPENAI_BASE = "https://api.openai.com/v1";
const CURSOR_BASE = "https://api.cursor.com/v1";

/** OpenAI chat-completions reasoning_effort values we will send. */
export const SUPPORTED_REASONING = new Set(["minimal", "low", "medium", "high"]);

/**
 * Cursor agent lifecycle status (GET /v1/agents/{id}.status). Execution state
 * lives on runs (latestRunId). ACTIVE = a turn is running/starting; IDLE = last
 * turn finished (follow-ups accepted; recoverable errors also report IDLE);
 * ARCHIVED = terminal.
 */
export const CURSOR_AGENT_ACTIVE = "ACTIVE";
export const CURSOR_AGENT_IDLE = "IDLE";
export const CURSOR_AGENT_ARCHIVED = "ARCHIVED";
/** Run statuses (GET /v1/agents/{id}/runs/{runId}.status). */
export const CURSOR_RUN_ACTIVE = new Set(["CREATING", "RUNNING", "WAITING_FOR_BACKGROUND_WORK"]);
export const CURSOR_RUN_TERMINAL = new Set(["FINISHED", "ERROR", "CANCELLED", "EXPIRED"]);

export class ProviderError extends Error {
  constructor(provider, status, message) {
    super(message);
    this.name = "ProviderError";
    this.provider = provider;
    this.status = status;
  }
}

function messageFrom(payload, status, provider) {
  return (
    payload?.error?.message ||
    payload?.message ||
    `${provider} API returned HTTP ${status}.`
  );
}

async function parseJson(res) {
  return res.json().catch(() => ({}));
}

/** GET https://api.openai.com/v1/models — envelope is `{ data: [...] }`. */
export async function listOpenAIModels({ apiKey, fetchImpl = fetch } = {}) {
  if (!apiKey) throw new ProviderError("openai", 0, "OPENAI_API_KEY is missing.");
  const res = await fetchImpl(`${OPENAI_BASE}/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  const payload = await parseJson(res);
  if (!res.ok) throw new ProviderError("openai", res.status, messageFrom(payload, res.status, "OpenAI"));
  const data = Array.isArray(payload?.data) ? payload.data : [];
  return data
    .filter((m) => m && typeof m.id === "string")
    .map((m) => ({ id: m.id, displayName: m.id }));
}

/**
 * GET https://api.cursor.com/v1/models — envelope is `{ items: [...] }`, each
 * item `{ id, displayName, parameters[], variants[] }`. We expose only the
 * documented launch model `id`; variant ids are not used to launch.
 */
export async function listCursorModels({ apiKey, fetchImpl = fetch } = {}) {
  if (!apiKey) throw new ProviderError("cursor", 0, "CURSOR_API_KEY is missing.");
  const res = await fetchImpl(`${CURSOR_BASE}/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  const payload = await parseJson(res);
  if (!res.ok) throw new ProviderError("cursor", res.status, messageFrom(payload, res.status, "Cursor"));
  const items = Array.isArray(payload?.items) ? payload.items : [];
  return items
    .filter((m) => m && typeof m.id === "string")
    .map((m) => ({
      id: m.id,
      displayName: typeof m.displayName === "string" && m.displayName ? m.displayName : m.id,
      variants: Array.isArray(m.variants)
        ? m.variants.map((v) => ({
            displayName: v?.displayName ?? "",
            isDefault: !!v?.isDefault,
            isMaxMode: !!v?.isMaxMode,
            params: Array.isArray(v?.params) ? v.params : [],
          }))
        : [],
    }));
}

/**
 * Call a model for a recommendation report. Returns parsed text plus token
 * usage so the caller can enforce a spend budget. No silent model fallback.
 */
export async function runRecommenderModel({
  apiKey,
  model,
  system,
  user,
  reasoning = "high",
  fetchImpl = fetch,
} = {}) {
  if (!apiKey) throw new ProviderError("openai", 0, "OPENAI_API_KEY is missing.");
  if (!model) throw new ProviderError("openai", 0, "No recommender model configured.");
  const body = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: { type: "json_object" },
  };
  if (reasoning) {
    if (!SUPPORTED_REASONING.has(reasoning)) {
      throw new ProviderError(
        "openai",
        0,
        `Unsupported reasoning_effort "${reasoning}". Use one of: ${[...SUPPORTED_REASONING].join(", ")}.`,
      );
    }
    body.reasoning_effort = reasoning;
  }
  const res = await fetchImpl(`${OPENAI_BASE}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await parseJson(res);
  if (!res.ok) throw new ProviderError("openai", res.status, messageFrom(payload, res.status, "OpenAI"));
  const text = payload?.choices?.[0]?.message?.content ?? "";
  const usage = {
    promptTokens: payload?.usage?.prompt_tokens ?? 0,
    completionTokens: payload?.usage?.completion_tokens ?? 0,
    totalTokens:
      payload?.usage?.total_tokens ??
      (payload?.usage?.prompt_tokens ?? 0) + (payload?.usage?.completion_tokens ?? 0),
  };
  return { text, usage, model };
}

/**
 * Normalize a model argument into the documented launch shape `{ id, params? }`.
 * Accepts a bare id string or an object `{ id, params }`. `params` is an array
 * of `{ id, value }` discovered via GET /v1/models; we send no invented ids.
 * Returns null when no model was chosen (uses the account default).
 */
export function toModelSelection(model, params) {
  if (!model) return null;
  if (typeof model === "string") {
    const sel = { id: model };
    if (Array.isArray(params) && params.length) sel.params = params;
    return sel;
  }
  if (typeof model === "object" && typeof model.id === "string" && model.id) {
    const sel = { id: model.id };
    const p = params ?? model.params;
    if (Array.isArray(p) && p.length) sel.params = p;
    return sel;
  }
  throw new ProviderError("cursor", 0, "Invalid model selection: expected an id string or { id }.");
}

/**
 * POST https://api.cursor.com/v1/agents — launches a cloud agent on the repo.
 * The `model` field is an object `{ id, params? }` per the current contract
 * (a bare string is rejected by the API). Returns the agent id, url, lifecycle
 * status (ACTIVE/IDLE/ARCHIVED) and latestRunId (run state and PR live there).
 */
export async function launchCursorAgent({
  apiKey,
  prompt,
  repoUrl,
  model,
  modelParams,
  startingRef = "main",
  autoCreatePR = true,
  fetchImpl = fetch,
} = {}) {
  if (!apiKey) throw new ProviderError("cursor", 0, "CURSOR_API_KEY is missing.");
  if (!prompt || !String(prompt).trim()) throw new ProviderError("cursor", 0, "Launch prompt is empty.");
  if (!repoUrl) throw new ProviderError("cursor", 0, "Launch repo URL is missing.");
  const payload = {
    prompt: { text: prompt },
    repos: [{ url: repoUrl, startingRef }],
    autoCreatePR,
  };
  const selection = toModelSelection(model, modelParams);
  if (selection) payload.model = selection;
  const res = await fetchImpl(`${CURSOR_BASE}/agents`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJson(res);
  if (!res.ok) throw new ProviderError("cursor", res.status, messageFrom(data, res.status, "Cursor"));
  const agent = data?.agent ?? data ?? {};
  return {
    agentId: agent.id ?? null,
    agentUrl: agent.url ?? null,
    status: agent.status ?? "ACTIVE",
    latestRunId: agent.latestRunId ?? data?.run?.id ?? null,
    runStatus: data?.run?.status ?? null,
    model: selection?.id ?? null,
  };
}

/** GET https://api.cursor.com/v1/agents/{id} — durable agent metadata. */
export async function getCursorAgent({ apiKey, agentId, fetchImpl = fetch } = {}) {
  if (!apiKey) throw new ProviderError("cursor", 0, "CURSOR_API_KEY is missing.");
  if (!agentId) throw new ProviderError("cursor", 0, "No agent id.");
  const res = await fetchImpl(`${CURSOR_BASE}/agents/${encodeURIComponent(agentId)}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  const data = await parseJson(res);
  if (!res.ok) throw new ProviderError("cursor", res.status, messageFrom(data, res.status, "Cursor"));
  const agent = data?.agent ?? data ?? {};
  return {
    agentId,
    status: agent.status ?? "unknown",
    agentUrl: agent.url ?? null,
    latestRunId: agent.latestRunId ?? null,
    name: agent.name ?? null,
  };
}

/**
 * GET https://api.cursor.com/v1/agents/{id}/runs/{runId} — run execution state.
 * PR links live here at git.branches[].prUrl (per-agent snapshot).
 */
export async function getCursorRun({ apiKey, agentId, runId, fetchImpl = fetch } = {}) {
  if (!apiKey) throw new ProviderError("cursor", 0, "CURSOR_API_KEY is missing.");
  if (!agentId || !runId) throw new ProviderError("cursor", 0, "No agent id or run id.");
  const res = await fetchImpl(
    `${CURSOR_BASE}/agents/${encodeURIComponent(agentId)}/runs/${encodeURIComponent(runId)}`,
    { headers: { Authorization: `Bearer ${apiKey}` } },
  );
  const data = await parseJson(res);
  if (!res.ok) throw new ProviderError("cursor", res.status, messageFrom(data, res.status, "Cursor"));
  const branch = Array.isArray(data?.git?.branches) ? data.git.branches.find((b) => b?.prUrl) || data.git.branches[0] : null;
  return {
    runId,
    status: data?.status ?? "unknown",
    prUrl: branch?.prUrl ?? null,
    branch: branch?.branch ?? null,
    durationMs: data?.durationMs ?? null,
  };
}

/**
 * Combined view for a card: agent lifecycle status plus the latest run's state
 * and PR link. One or two GETs, no paid model call.
 */
export async function getCursorAgentDetail({ apiKey, agentId, fetchImpl = fetch } = {}) {
  const agent = await getCursorAgent({ apiKey, agentId, fetchImpl });
  let run = null;
  if (agent.latestRunId) {
    try {
      run = await getCursorRun({ apiKey, agentId, runId: agent.latestRunId, fetchImpl });
    } catch {
      run = null; // run detail is best-effort; never fail the status refresh over it
    }
  }
  return {
    agentId,
    status: agent.status,
    agentUrl: agent.agentUrl,
    latestRunId: agent.latestRunId,
    runStatus: run?.status ?? null,
    prUrl: run?.prUrl ?? null,
    branch: run?.branch ?? null,
  };
}

/** Build a live provider bound to the real fetch and api keys. */
export function liveProvider({ openaiApiKey, cursorApiKey, fetchImpl = fetch }) {
  return {
    async runRecommenderModel({ model, system, user, reasoning }) {
      return runRecommenderModel({ apiKey: openaiApiKey, model, system, user, reasoning, fetchImpl });
    },
    async listOpenAIModels() {
      return listOpenAIModels({ apiKey: openaiApiKey, fetchImpl });
    },
    async listCursorModels() {
      return listCursorModels({ apiKey: cursorApiKey, fetchImpl });
    },
  };
}
