import { test } from "node:test";
import assert from "node:assert/strict";
import {
  launchCursorAgent,
  listCursorModels,
  listOpenAIModels,
  ProviderError,
  runRecommenderModel,
} from "../lib/providers.mjs";

function mockFetch(handler) {
  return async (url, options = {}) => {
    const { status = 200, body = {} } = handler(url, options) || {};
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    };
  };
}

test("listOpenAIModels parses the data[] envelope", async () => {
  const fetchImpl = mockFetch((url) => {
    assert.match(url, /api\.openai\.com\/v1\/models$/);
    return { body: { data: [{ id: "gpt-6.3-astra" }, { id: "gpt-4o" }] } };
  });
  const models = await listOpenAIModels({ apiKey: "k", fetchImpl });
  assert.deepEqual(models.map((m) => m.id), ["gpt-6.3-astra", "gpt-4o"]);
});

test("listCursorModels parses the items[] envelope with variants", async () => {
  const fetchImpl = mockFetch((url) => {
    assert.match(url, /api\.cursor\.com\/v1\/models$/);
    return {
      body: {
        items: [
          {
            id: "gpt-6.3-astra",
            displayName: "GPT-6.3 Astra",
            parameters: [{ id: "context", displayName: "Context", values: [{ value: "1m" }] }],
            variants: [{ params: [{ id: "reasoning", value: "high" }], displayName: "High", isDefault: true, isMaxMode: true }],
          },
          { id: "other-model" },
        ],
      },
    };
  });
  const models = await listCursorModels({ apiKey: "k", fetchImpl });
  assert.equal(models.length, 2);
  assert.equal(models[0].id, "gpt-6.3-astra");
  assert.equal(models[0].displayName, "GPT-6.3 Astra");
  assert.equal(models[0].variants[0].isMaxMode, true);
  assert.equal(models[1].displayName, "other-model");
});

test("runRecommenderModel sends model + reasoning and returns usage", async () => {
  let captured;
  const fetchImpl = mockFetch((url, options) => {
    captured = JSON.parse(options.body);
    return {
      body: {
        choices: [{ message: { content: '{"cards":[]}' } }],
        usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
      },
    };
  });
  const out = await runRecommenderModel({
    apiKey: "k",
    model: "gpt-6.3-astra",
    system: "s",
    user: "u",
    reasoning: "high",
    fetchImpl,
  });
  assert.equal(captured.model, "gpt-6.3-astra");
  assert.equal(captured.reasoning_effort, "high");
  assert.equal(captured.response_format.type, "json_object");
  assert.equal(out.usage.totalTokens, 15);
});

test("launchCursorAgent includes the per-card model id in the payload", async () => {
  let captured;
  const fetchImpl = mockFetch((url, options) => {
    assert.match(url, /api\.cursor\.com\/v1\/agents$/);
    captured = JSON.parse(options.body);
    return { body: { agent: { id: "bc-1", url: "https://cursor.com/agents/bc-1", status: "RUNNING" } } };
  });
  const res = await launchCursorAgent({
    apiKey: "k",
    prompt: "do a thing",
    repoUrl: "https://github.com/dlarbi/ring-cards",
    model: "gpt-6.3-astra",
    fetchImpl,
  });
  assert.equal(captured.model, "gpt-6.3-astra");
  assert.equal(captured.autoCreatePR, true);
  assert.equal(captured.repos[0].startingRef, "main");
  assert.equal(res.agentId, "bc-1");
  assert.equal(res.agentUrl, "https://cursor.com/agents/bc-1");
});

test("launchCursorAgent omits model when none is chosen (no invented id)", async () => {
  let captured;
  const fetchImpl = mockFetch((url, options) => {
    captured = JSON.parse(options.body);
    return { body: { agent: { id: "bc-2" } } };
  });
  await launchCursorAgent({ apiKey: "k", prompt: "x", repoUrl: "r", fetchImpl });
  assert.equal("model" in captured, false);
});

test("provider errors surface status, never silently downgrade", async () => {
  const fetchImpl = mockFetch(() => ({ status: 401, body: { error: { message: "bad key" } } }));
  await assert.rejects(
    () => listCursorModels({ apiKey: "k", fetchImpl }),
    (e) => e instanceof ProviderError && e.status === 401 && /bad key/.test(e.message),
  );
});
