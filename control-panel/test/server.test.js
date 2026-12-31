import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Configure env BEFORE importing the server so config + store pick it up.
process.env.CONTROL_PANEL_DB_PATH = join(mkdtempSync(join(tmpdir(), "ringcards-")), "cp.sqlite");
process.env.CURSOR_API_KEY = "test-cursor-key";
process.env.OPENAI_API_KEY = ""; // keep model engines off in this integration test

const realFetch = globalThis.fetch;
const launches = [];
// Mock only the Cursor API; let localhost calls hit the real server.
globalThis.fetch = async (url, options) => {
  const u = String(url);
  if (u.startsWith("https://api.cursor.com/v1/agents")) {
    if (options?.method === "POST") {
      launches.push(JSON.parse(options.body));
      return { ok: true, status: 200, json: async () => ({ agent: { id: "bc-test", url: "https://cursor.com/agents/bc-test", status: "ACTIVE", latestRunId: "run-test" }, run: { id: "run-test", status: "CREATING" } }) };
    }
    return { ok: true, status: 200, json: async () => ({ agent: { id: "bc-test", status: "FINISHED", url: "https://cursor.com/agents/bc-test" } }) };
  }
  return realFetch(url, options);
};

const { server } = await import("../server.mjs");
let base;

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.close();
  globalThis.fetch = realFetch;
});

async function jget(path, options) {
  const res = await realFetch(base + path, options);
  return { status: res.status, body: await res.json() };
}

test("GET /api/status returns the honest source and model shape", async () => {
  const { status, body } = await jget("/api/status");
  assert.equal(status, 200);
  assert.equal(body.recommender.model, "gpt-6.3-astra");
  assert.equal(body.handoff.defaultModel, "gpt-6.3-astra");
  assert.ok(Array.isArray(body.sources));
  assert.ok(body.sources.find((s) => s.id === "ga4").state === "needs-access");
  // Honest, specific data-flow description (not "everything stays on this computer").
  assert.ok(body.dataFlow.toOpenAI.includes("OpenAI"));
  assert.ok(body.dataFlow.toCursor.includes("Cursor"));
  assert.ok(body.dataFlow.local.includes("stay on this computer"));
});

test("connector connection-test endpoint reports an honest unconfigured result", async () => {
  const { status, body } = await jget("/api/connectors/ga4/test", { method: "POST" });
  assert.equal(status, 200);
  assert.equal(body.test.ok, false);
  assert.match(body.test.detail, /Not configured/);
  assert.ok(Array.isArray(body.sources));
});

test("handoff launches with the chosen per-card model and guards double launches", async () => {
  const created = await jget("/api/proposals", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Draft gift promo", description: "", labels: [] }),
  });
  const id = created.body.proposal.id;

  const h1 = await jget(`/api/recommendations/${id}/handoff`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-6.3-astra" }),
  });
  assert.equal(h1.status, 200);
  assert.deepEqual(launches.at(-1).model, { id: "gpt-6.3-astra" }, "per-card launch model must be an { id } object");
  assert.match(launches.at(-1).prompt.text, /do NOT deploy/);
  assert.equal(h1.body.card.agent.id, "bc-test");
  assert.equal(h1.body.card.status, "in-progress");

  const h2 = await jget(`/api/recommendations/${id}/handoff`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-6.3-astra" }),
  });
  assert.equal(h2.status, 409, "second launch must be blocked while an agent is live");
});

test("manual refresh runs measured-only when OpenAI key is absent", async () => {
  const { status, body } = await jget("/api/recommendations/refresh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ allowModel: true }),
  });
  assert.equal(status, 200);
  assert.equal(body.result.modelRan, false);
  assert.ok(body.result.measured >= 1);
});
