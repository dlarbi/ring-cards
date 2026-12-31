import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createStore } from "../db.mjs";
import { runRecommendations } from "../lib/recommend.mjs";

function tmpStore() {
  return createStore(join(mkdtempSync(join(tmpdir(), "ringcards-")), "cp.sqlite"));
}
const pack = {
  available: { posters: true },
  catalog: { coverCount: 17, variantsPerCover: 20, expectedFeedItems: 344 },
  collections: ["muay-thai-gifts"],
  journal: [],
  offerCampaigns: [],
  routes: ["/"],
};
function provider(cards) {
  return {
    async runRecommenderModel() {
      return { text: JSON.stringify({ cards }), usage: { promptTokens: 2, completionTokens: 3, totalTokens: 5 } };
    },
  };
}

test("runRecommendations with a provider writes measured + model cards and logs spend", async () => {
  const store = tmpStore();
  const result = await runRecommendations({
    store,
    provider: provider([{ title: "C", target: "t", category: "cro", confidence: "medium", priority: "now" }]),
    config: { recommenderEnabled: true, recommenderModel: "gpt-6.3-astra", recommenderReasoning: "high", maxRunsPerDay: 8 },
    pack,
  });
  assert.equal(result.modelRan, true);
  assert.equal(result.measured, 1);
  assert.ok(result.ecommerce >= 1 && result.seo >= 1);
  assert.ok(result.tokens >= 10);
  // ecommerce + seo produced the same target/category but are DIFFERENT actions
  // from different engines, so reconcile keeps them separate (no merge) and
  // only cross-links them: measured feed-parity + ecommerce + seo = 3 cards.
  const stored = store.listCards();
  assert.equal(stored.length, 3);
  const eco = stored.find((c) => c.origin.includes("ecommerce"));
  const seo = stored.find((c) => c.origin.includes("seo"));
  assert.ok(eco && seo, "ecommerce and seo cards are stored separately, not merged");
  assert.ok(
    Array.isArray(eco.evidence.related) && eco.evidence.related.includes(seo.dedupeFingerprint),
    "same category+target cards are cross-linked via evidence.related",
  );
  assert.ok(store.spendSince("2000-01-01T00:00:00.000Z").tokens >= 10);
  store.close();
});

test("runRecommendations without a provider runs measured only and says why", async () => {
  const store = tmpStore();
  const result = await runRecommendations({ store, provider: null, config: {}, pack });
  assert.equal(result.modelRan, false);
  assert.equal(result.ecommerce, 0);
  assert.equal(result.seo, 0);
  assert.ok(result.skipped.join(" ").includes("no provider"));
  assert.equal(store.listCards().length, 1);
  store.close();
});

test("cadence gate: experts run first time, skip within interval, rerun on shop change", async () => {
  const store = tmpStore();
  const cfg = {
    recommenderEnabled: true,
    recommenderModel: "gpt-6.3-astra",
    maxRunsPerDay: 99,
    cadence: { enforce: true, intervalDays: 7 },
  };
  const card = [{ title: "C", target: "t", category: "cro", confidence: "medium", priority: "now" }];

  // First unattended run: no prior model run, so experts are due.
  const first = await runRecommendations({ store, provider: provider(card), config: cfg, pack });
  assert.equal(first.modelRan, true);
  assert.ok(store.getMeta("model.lastRunAt"));

  // Second run, same shop context, within the interval: experts are skipped.
  const second = await runRecommendations({ store, provider: provider(card), config: cfg, pack });
  assert.equal(second.modelRan, false);
  assert.ok(second.skipped.join(" ").includes("experts not due"));

  // Shop context changes (new route): experts run again off-cadence.
  const changedPack = { ...pack, routes: ["/", "/collections/new-gift-page"] };
  const third = await runRecommendations({ store, provider: provider(card), config: cfg, pack: changedPack });
  assert.equal(third.modelRan, true);
  store.close();
});

test("user-triggered refresh (no cadence enforce) always runs experts", async () => {
  const store = tmpStore();
  const cfg = { recommenderEnabled: true, recommenderModel: "m", maxRunsPerDay: 99 };
  const card = [{ title: "C", target: "t", category: "cro", confidence: "low", priority: "now" }];
  await runRecommendations({ store, provider: provider(card), config: cfg, pack });
  const again = await runRecommendations({ store, provider: provider(card), config: cfg, pack });
  assert.equal(again.modelRan, true, "without cadence.enforce the experts run every time");
  store.close();
});

test("daily run cap is enforced", async () => {
  const store = tmpStore();
  // Pre-log more runs than the cap.
  for (let i = 0; i < 3; i += 1) store.finishRun(store.startRun("recommendations"), { status: "ok" });
  const result = await runRecommendations({
    store,
    provider: provider([{ title: "C", target: "t", category: "cro", confidence: "low", priority: "later" }]),
    config: { recommenderEnabled: true, recommenderModel: "m", maxRunsPerDay: 1 },
    pack,
  });
  assert.equal(result.modelRan, false);
  assert.ok(result.skipped.join(" ").includes("daily run cap"));
  store.close();
});
