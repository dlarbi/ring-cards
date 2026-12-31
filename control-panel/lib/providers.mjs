/**
 * Read-only / action clients for OpenAI and Cursor. Every call takes an
 * injectable `fetchImpl` so tests can mock the HTTP layer with no network and
 * no paid calls. Errors are explicit and never silently downgrade a model.
 */

const OPENAI_BASE = "https://api.openai.com/v1";
const CURSOR_BASE = "https://api.cursor.com/v1";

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
  if (reasoning) body.reasoning_effort = reasoning;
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

/** POST https://api.cursor.com/v1/agents — launches a cloud agent on the repo. */
export async function launchCursorAgent({
  apiKey,
  prompt,
  repoUrl,
  model,
  startingRef = "main",
  autoCreatePR = true,
  fetchImpl = fetch,
} = {}) {
  if (!apiKey) throw new ProviderError("cursor", 0, "CURSOR_API_KEY is missing.");
  const payload = {
    prompt: { text: prompt },
    repos: [{ url: repoUrl, startingRef }],
    autoCreatePR,
  };
  // Only the documented launch model id, when the caller picked one.
  if (model) payload.model = model;
  const res = await fetchImpl(`${CURSOR_BASE}/agents`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJson(res);
  if (!res.ok) throw new ProviderError("cursor", res.status, messageFrom(data, res.status, "Cursor"));
  return {
    agentId: data?.agent?.id ?? data?.id ?? null,
    agentUrl: data?.agent?.url ?? data?.url ?? null,
    status: data?.agent?.status ?? data?.status ?? "launched",
    model: model || null,
  };
}

/** GET one agent's current status for the card. */
export async function getCursorAgent({ apiKey, agentId, fetchImpl = fetch } = {}) {
  if (!apiKey) throw new ProviderError("cursor", 0, "CURSOR_API_KEY is missing.");
  if (!agentId) throw new ProviderError("cursor", 0, "No agent id.");
  const res = await fetchImpl(`${CURSOR_BASE}/agents/${encodeURIComponent(agentId)}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  const data = await parseJson(res);
  if (!res.ok) throw new ProviderError("cursor", res.status, messageFrom(data, res.status, "Cursor"));
  return {
    agentId,
    status: data?.agent?.status ?? data?.status ?? "unknown",
    agentUrl: data?.agent?.url ?? data?.url ?? null,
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
