import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import {
  cursorApiKey,
  expertIntervalDays,
  handoffDefaultModel,
  loadLocalEnv,
  maxRunsPerDay,
  maxTokensPerRun,
  openaiApiKey,
  pricePerMillionTokens,
  recommenderEnabled,
  recommenderModel,
  recommenderReasoning,
  shopBaseUrl,
  shopRepoUrl,
} from "./lib/config.mjs";
import { getStore } from "./db.mjs";
import { buildContextPack, contextFingerprint } from "./lib/grounding.mjs";
import { sourceStates } from "./lib/signals.mjs";
import {
  getCursorAgentDetail,
  launchCursorAgent,
  listCursorModels,
  listOpenAIModels,
  liveProvider,
  ProviderError,
} from "./lib/providers.mjs";
import { runRecommendations } from "./lib/recommend.mjs";
import { connectorConfig } from "./collect.mjs";
import { buildConnectors } from "./lib/analytics.mjs";
import { gatherLiveInputs, testConnector } from "./lib/gather.mjs";
import { computeOutcomes } from "./lib/outcomes.mjs";
import { acquireCollectLock, releaseCollectLock } from "./lib/lock.mjs";

const CONNECTOR_IDS = ["ga4", "search-console", "stripe"];
function connectorTestsFromMeta(store) {
  const tests = {};
  for (const id of CONNECTOR_IDS) {
    const meta = store.getMeta(`conntest.${id}`);
    if (meta?.value) {
      try {
        tests[id] = JSON.parse(meta.value);
      } catch {
        /* ignore malformed */
      }
    }
  }
  return tests;
}

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC_DIR = join(ROOT, "public");
const HOST = "127.0.0.1";
const PORT = Number(process.env.CONTROL_PANEL_PORT || 3847);

loadLocalEnv();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 65_536) {
        reject(new Error("Request body is too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}
async function readJsonBody(req) {
  const raw = await readBody(req);
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

function safePublicPath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const relative = decoded === "/" ? "/index.html" : decoded;
  const resolved = normalize(join(PUBLIC_DIR, relative));
  if (!resolved.startsWith(PUBLIC_DIR)) return null;
  return resolved;
}
async function serveStatic(req, res) {
  const filePath = safePublicPath(req.url || "/");
  if (!filePath) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const data = await readFile(filePath);
    res.writeHead(200, {
      "Content-Type": MIME[extname(filePath)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(data);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

function startOfTodayIso() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

/**
 * Report the unattended model-run cadence so the UI can explain when experts
 * run on their own, and whether a scheduled run would bill right now.
 */
function cadenceStatus(store, pack) {
  const intervalDays = expertIntervalDays();
  const lastRunAt = store.getMeta("model.lastRunAt")?.value ?? null;
  const lastFingerprint = store.getMeta("model.lastContextFingerprint")?.value ?? null;
  const fingerprint = contextFingerprint(pack);
  const shopChanged = !!lastFingerprint && lastFingerprint !== fingerprint;
  let dueNow = true;
  if (lastRunAt && !shopChanged) {
    const ageDays = (Date.now() - new Date(lastRunAt).getTime()) / (24 * 60 * 60 * 1000);
    dueNow = ageDays >= intervalDays;
  }
  return {
    measured: "daily (free, repo-only)",
    expertIntervalDays: intervalDays,
    lastModelRunAt: lastRunAt,
    shopChangedSinceLastRun: shopChanged,
    expertsDueNow: dueNow,
  };
}

function statusPayload() {
  const store = getStore();
  const pack = buildContextPack();
  const spend = store.spendSince(startOfTodayIso());
  const price = pricePerMillionTokens();
  const lastRun = store.lastRun("recommendations");
  const cursorCache = store.getMeta("models.cursor");
  const openaiCache = store.getMeta("models.openai");
  return {
    keys: {
      cursor: cursorApiKey() ? "configured" : "missing",
      openai: openaiApiKey() ? "configured" : "missing",
    },
    shopRepoUrl: shopRepoUrl(),
    sources: sourceStates(pack, connectorTestsFromMeta(store)),
    dataFlow: {
      local:
        "Your API keys, the SQLite board, and all raw connector data (GA4, Search Console, Stripe, rendered pages) stay on this computer and are never sent anywhere except the API each one belongs to.",
      toOpenAI:
        "When you run the model engines, only the grounded context pack (catalog counts, collection/route names, journal titles), any connected aggregate metrics, top search queries, and rendered page text/headings are sent to OpenAI. No API keys and no personal data.",
      toCursor:
        "When you press Start in Cursor, only the chosen card's title, category, rationale, grounded facts/assumptions and the repo URL are sent to Cursor Cloud Agents as the task prompt. No analytics data and no keys.",
    },
    recommender: {
      enabled: recommenderEnabled(),
      model: recommenderModel(),
      reasoning: recommenderReasoning(),
    },
    handoff: { defaultModel: handoffDefaultModel() },
    renderedShop: shopBaseUrl() ? "configured" : "disabled",
    cadence: cadenceStatus(store, pack),
    spendToday: {
      tokens: spend.tokens,
      runs: spend.runs,
      maxTokensPerRun: maxTokensPerRun(),
      maxRunsPerDay: maxRunsPerDay(),
      estimatedUsd: price > 0 ? Number(((spend.tokens / 1_000_000) * price).toFixed(2)) : null,
    },
    lastRun: lastRun
      ? { startedAt: lastRun.started_at, finishedAt: lastRun.finished_at, status: lastRun.status, note: lastRun.note }
      : null,
    modelsCachedAt: {
      cursor: cursorCache?.updatedAt ?? null,
      openai: openaiCache?.updatedAt ?? null,
    },
  };
}

function handoffPrompt(card, repoUrl) {
  const isCode = card.kind === "code";
  const base =
    `Work item from the Ring Cards control panel.\n` +
    `Title: ${card.title}\n` +
    `Category: ${card.category} | Origin: ${(card.origin || []).join(", ")}\n` +
    `Rationale: ${card.rationale}\n`;
  const evidence = card.evidence
    ? `Grounded facts: ${(card.evidence.facts || []).join(" | ")}\n` +
      `Assumptions (verify, do not treat as fact): ${(card.evidence.assumptions || []).join(" | ")}\n` +
      `Testable outcome: ${card.evidence.testableOutcome || ""}\n`
    : "";
  const guard =
    `\nStrict rules: do NOT deploy, do NOT publish, do NOT post anything externally, do NOT spend money, ` +
    `and do NOT merge. Repo: ${repoUrl}.`;
  if (isCode) {
    return (
      base +
      evidence +
      `\nTask: implement this as a code change and open a pull request only (autoCreatePR). Keep scope to exactly this item.` +
      guard
    );
  }
  return (
    base +
    evidence +
    `\nTask: this is a manual/marketing item. Produce a draft and a step-by-step checklist a human can execute. ` +
    `Do not take the action yourself.` +
    guard
  );
}

async function handleRecommendations(req, res, method, path, query) {
  const store = getStore();

  if (method === "GET" && path === "/api/recommendations") {
    json(res, 200, { cards: store.listCards(), starterLabels: store.starterLabels() });
    return true;
  }

  if (method === "POST" && path === "/api/recommendations/refresh") {
    const key = openaiApiKey();
    const body = await readJsonBody(req).catch(() => ({}));
    const allowModel = body?.allowModel !== false;
    const provider =
      allowModel && recommenderEnabled() && key
        ? liveProvider({ openaiApiKey: key, cursorApiKey: cursorApiKey() })
        : null;
    // Share the collection lock so a manual refresh and a scheduled run never
    // overlap on the same DB.
    const lock = acquireCollectLock(store);
    if (!lock.acquired) {
      return (
        json(res, 409, { error: `A collection is already running (since ${lock.heldSince}). Try again shortly.` }),
        true
      );
    }
    try {
      const pack = buildContextPack();
      const cfg = connectorConfig();
      const live = await gatherLiveInputs({ cfg, pack });
      const result = await runRecommendations({
        store,
        provider,
        pack,
        config: {
          recommenderEnabled: recommenderEnabled(),
          recommenderModel: recommenderModel(),
          recommenderReasoning: recommenderReasoning(),
          maxRunsPerDay: maxRunsPerDay(),
          maxTokensPerRun: maxTokensPerRun(),
          // A user-triggered refresh bypasses the weekly cadence on purpose.
          cadence: { enforce: false, intervalDays: expertIntervalDays() },
        },
        measuredExtra: live.measuredExtra,
        rendered: live.rendered,
        analytics: live.analytics,
        searchConsole: live.searchConsole,
      });
      result.connectorErrors = live.errors;
      try {
        const { connectors } = buildConnectors(cfg, {});
        if (Object.keys(connectors).length) {
          result.outcomes = await computeOutcomes({
            store,
            connectors,
            days: cfg.baselineWindowDays,
            minSample: cfg.minOutcomeSampleSize,
          });
        }
      } catch (e) {
        result.errors.push(`outcomes: ${e.message}`);
      }
      json(res, 200, { ok: true, result });
    } catch (error) {
      json(res, 500, { error: error.message });
    } finally {
      releaseCollectLock(store, lock.token);
    }
    return true;
  }

  const idMatch = path.match(/^\/api\/recommendations\/(\d+)(\/(outcome|handoff|agent))?$/);
  if (!idMatch) return false;
  const id = Number(idMatch[1]);
  const sub = idMatch[3];

  if (method === "PATCH" && !sub) {
    const body = await readJsonBody(req).catch(() => null);
    if (!body) return json(res, 400, { error: "Body must be JSON." }), true;
    const result = store.setFeedback(id, {
      status: body.status,
      dismissReason: body.dismissReason,
      snoozeUntil: body.snoozeUntil,
    });
    if (result.missing) return json(res, 404, { error: "Card not found." }), true;
    if (result.error) return json(res, 400, { error: result.error }), true;
    json(res, 200, { card: result.proposal });
    return true;
  }

  if (method === "POST" && sub === "outcome") {
    const body = await readJsonBody(req).catch(() => null);
    if (!body) return json(res, 400, { error: "Body must be JSON." }), true;
    const result = store.setOutcome(id, { outcome: body.outcome, outcomeNote: body.outcomeNote });
    if (result.missing) return json(res, 404, { error: "Card not found." }), true;
    if (result.error) return json(res, 400, { error: result.error }), true;
    json(res, 200, { card: result.proposal });
    return true;
  }

  if (method === "POST" && sub === "handoff") {
    const key = cursorApiKey();
    if (!key) return json(res, 503, { error: "CURSOR_API_KEY is missing. Add it to the local env file." }), true;
    const body = await readJsonBody(req).catch(() => ({}));
    const model = typeof body.model === "string" && body.model.trim() ? body.model.trim() : handoffDefaultModel();

    const claim = store.claimForLaunch(id);
    if (claim.missing) return json(res, 404, { error: "Card not found." }), true;
    if (claim.conflict) {
      return (
        json(res, 409, {
          error: "This card already has a running agent. Refresh its status or wait before launching again.",
          card: claim.card,
        }),
        true
      );
    }
    const card = claim.card;
    const prompt = typeof body.prompt === "string" && body.prompt.trim() ? body.prompt.trim() : handoffPrompt(card, shopRepoUrl());
    try {
      const launched = await launchCursorAgent({
        apiKey: key,
        prompt,
        repoUrl: shopRepoUrl(),
        model,
      });
      const updated = store.recordLaunch(id, {
        agentId: launched.agentId,
        agentUrl: launched.agentUrl,
        status: launched.status,
        model,
        runId: launched.latestRunId,
        runStatus: launched.runStatus,
      });
      json(res, 200, { ok: true, card: updated });
    } catch (error) {
      store.clearLaunch(id, "launch-failed");
      const status = error instanceof ProviderError && error.status === 401 ? 401 : 502;
      json(res, status, { error: error.message });
    }
    return true;
  }

  if (method === "GET" && sub === "agent") {
    const key = cursorApiKey();
    const card = store.getCard(id);
    if (!card) return json(res, 404, { error: "Card not found." }), true;
    if (!card.agent.id) return json(res, 400, { error: "This card has no agent yet." }), true;
    if (!key) return json(res, 503, { error: "CURSOR_API_KEY is missing." }), true;
    try {
      const info = await getCursorAgentDetail({ apiKey: key, agentId: card.agent.id });
      const updated = store.updateAgentStatus(id, {
        status: info.status,
        agentUrl: info.agentUrl,
        runId: info.latestRunId,
        runStatus: info.runStatus,
        prUrl: info.prUrl,
      });
      json(res, 200, { card: updated });
    } catch (error) {
      json(res, 502, { error: error.message });
    }
    return true;
  }

  json(res, 405, { error: "Method not allowed." });
  return true;
}

async function handleModels(req, res, method, path, query) {
  const store = getStore();
  const wantRefresh = query.get("refresh") === "1";

  if (method === "GET" && path === "/api/models/cursor") {
    const cache = store.getMeta("models.cursor");
    if (cache && !wantRefresh) {
      return json(res, 200, { models: JSON.parse(cache.value), cachedAt: cache.updatedAt, source: "cache" }), true;
    }
    const key = cursorApiKey();
    if (!key) return json(res, 503, { error: "CURSOR_API_KEY is missing." }), true;
    try {
      const models = await listCursorModels({ apiKey: key });
      store.setMeta("models.cursor", JSON.stringify(models));
      json(res, 200, { models, cachedAt: new Date().toISOString(), source: "live" });
    } catch (error) {
      json(res, 502, { error: error.message });
    }
    return true;
  }

  if (method === "GET" && path === "/api/models/openai") {
    const cache = store.getMeta("models.openai");
    if (cache && !wantRefresh) {
      return json(res, 200, { models: JSON.parse(cache.value), cachedAt: cache.updatedAt, source: "cache" }), true;
    }
    const key = openaiApiKey();
    if (!key) return json(res, 503, { error: "OPENAI_API_KEY is missing." }), true;
    try {
      const models = await listOpenAIModels({ apiKey: key });
      store.setMeta("models.openai", JSON.stringify(models));
      json(res, 200, { models, cachedAt: new Date().toISOString(), source: "live" });
    } catch (error) {
      json(res, 502, { error: error.message });
    }
    return true;
  }
  return false;
}

async function handleConnectors(req, res, method, path) {
  const store = getStore();
  const match = path.match(/^\/api\/connectors\/([a-z0-9-]+)\/test$/);
  if (!match) return false;
  if (method !== "POST") return json(res, 405, { error: "Method not allowed." }), true;
  const id = match[1];
  if (!CONNECTOR_IDS.includes(id)) return json(res, 404, { error: "Unknown connector." }), true;
  const result = await testConnector({ id, cfg: connectorConfig() });
  store.setMeta(`conntest.${id}`, result);
  json(res, 200, { id, test: result, sources: sourceStates(buildContextPack(), connectorTestsFromMeta(store)) });
  return true;
}

async function handleProposals(req, res, method, path) {
  const store = getStore();
  if (method === "GET" && path === "/api/proposals") {
    json(res, 200, { proposals: store.listProposals(), starterLabels: store.starterLabels() });
    return true;
  }
  if (method === "POST" && path === "/api/proposals") {
    try {
      const body = await readJsonBody(req);
      const result = store.createProposal(body);
      if (result.error) return json(res, 400, { error: result.error }), true;
      json(res, 201, { proposal: result.proposal });
    } catch {
      json(res, 400, { error: "Request body must be JSON with a title, description, and labels." });
    }
    return true;
  }
  const match = path.match(/^\/api\/proposals\/(\d+)$/);
  if (!match) return false;
  const id = Number(match[1]);
  if (method === "PATCH") {
    try {
      const body = await readJsonBody(req);
      const result = store.updateProposal(id, body);
      if (result.missing) return json(res, 404, { error: "Proposal not found." }), true;
      if (result.error) return json(res, 400, { error: result.error }), true;
      json(res, 200, { proposal: result.proposal });
    } catch {
      json(res, 400, { error: "Request body must be JSON with a title, description, and labels." });
    }
    return true;
  }
  if (method === "DELETE") {
    if (!store.deleteProposal(id)) return json(res, 404, { error: "Proposal not found." }), true;
    json(res, 200, { ok: true });
    return true;
  }
  json(res, 405, { error: "Method not allowed." });
  return true;
}

const server = createServer(async (req, res) => {
  const method = req.method || "GET";
  const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);
  const path = url.pathname;
  const query = url.searchParams;

  try {
    if (method === "GET" && path === "/api/status") return void json(res, 200, statusPayload());

    if (path === "/api/recommendations" || path.startsWith("/api/recommendations/")) {
      if (await handleRecommendations(req, res, method, path, query)) return;
      return void json(res, 404, { error: "Not found." });
    }
    if (path.startsWith("/api/models/")) {
      if (await handleModels(req, res, method, path, query)) return;
      return void json(res, 404, { error: "Not found." });
    }
    if (path.startsWith("/api/connectors/")) {
      if (await handleConnectors(req, res, method, path)) return;
      return void json(res, 404, { error: "Not found." });
    }
    if (path === "/api/proposals" || path.startsWith("/api/proposals/")) {
      if (await handleProposals(req, res, method, path)) return;
      return void json(res, 404, { error: "Not found." });
    }

    if (method === "GET" || method === "HEAD") return void (await serveStatic(req, res));

    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method not allowed");
  } catch (error) {
    json(res, 500, { error: error instanceof Error ? error.message : "Server error." });
  }
});

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  server.listen(PORT, HOST, () => {
    console.log(`Ring Cards control panel: http://${HOST}:${PORT}`);
    console.log("Local only. API keys stay on this machine. No model or agent runs on startup.");
  });
}

export { server };
