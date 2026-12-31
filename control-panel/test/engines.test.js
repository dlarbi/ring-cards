import { test } from "node:test";
import assert from "node:assert/strict";
import { runExpertEcommerceEngine, runMeasuredEngine, runSeoReachEngine } from "../lib/engines.mjs";
import { reconcile, fingerprint, priorityScore } from "../lib/ranking.mjs";

const pack = {
  available: { posters: true },
  catalog: { coverCount: 17, variantsPerCover: 20, expectedFeedItems: 344 },
  collections: ["muay-thai-gifts", "muay-thai-gym-wall-art"],
  journal: ["choosing-a-size"],
  offerCampaigns: ["pdp_stall", "returning_bag"],
  routes: ["/", "/poster/[slug]", "/collections/[slug]"],
};

test("measured engine emits an honest, grounded feed-parity card", () => {
  const cards = runMeasuredEngine({ pack });
  assert.equal(cards.length, 1);
  assert.equal(cards[0].category, "catalog");
  assert.equal(cards[0].confidence, "insufficient-data");
  assert.equal(cards[0].evidence.dataState, "no-data");
  assert.match(cards[0].evidence.facts.join(" "), /344/);
});

function mockProvider(cards) {
  return {
    async runRecommenderModel() {
      return { text: JSON.stringify({ cards }), usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 } };
    },
  };
}

test("ecommerce engine maps model JSON into grounded cards", async () => {
  const provider = mockProvider([
    {
      title: "Add PDP cross-sell",
      target: "pdp-cross-sell",
      category: "cro",
      kind: "code",
      rationale: "Related covers can lift AOV.",
      facts: ["PDP ends at Add to bag"],
      assumptions: ["Cross-sell could lift AOV"],
      critique: "Could add clutter.",
      confidence: "medium",
      priority: "next",
      testableOutcome: "AOV over 30 days",
    },
  ]);
  const { cards, usage } = await runExpertEcommerceEngine({ pack, provider, model: "gpt-6.3-astra", reasoning: "high" });
  assert.equal(cards.length, 1);
  assert.equal(cards[0].origin[0], "ecommerce");
  assert.equal(cards[0].kind, "code");
  assert.equal(cards[0].evidence.assumptions[0], "Cross-sell could lift AOV");
  assert.ok(cards[0].dedupeFingerprint.endsWith("ecommerce"));
  assert.equal(usage.totalTokens, 2);
});

test("seo engine tolerates malformed output and clamps confidence", async () => {
  const badProvider = { async runRecommenderModel() { return { text: "not json", usage: {} }; } };
  const { cards } = await runSeoReachEngine({ pack, provider: badProvider, model: "m" });
  assert.deepEqual(cards, []);
});

test("reconcile merges measured + ecommerce hits on one target", () => {
  const measured = {
    title: "Feed parity",
    category: "catalog",
    origin: ["measured"],
    evidence: { facts: ["expected 344"] },
    confidence: "insufficient-data",
    priorityScore: priorityScore({ confidence: "insufficient-data", priority: "later" }),
    dedupeFingerprint: fingerprint("catalog", "feed-parity", "measured"),
  };
  const expert = {
    title: "Fix feed titles",
    category: "catalog",
    origin: ["ecommerce"],
    evidence: { facts: ["titles verbose"] },
    confidence: "medium",
    priorityScore: priorityScore({ confidence: "medium", priority: "now" }),
    dedupeFingerprint: fingerprint("catalog", "feed-parity", "ecommerce"),
  };
  const merged = reconcile([measured, expert]);
  assert.equal(merged.length, 1);
  assert.deepEqual([...merged[0].origin].sort(), ["ecommerce", "measured"]);
  assert.ok(merged[0].evidence.facts.includes("expected 344"));
  assert.ok(merged[0].evidence.facts.includes("titles verbose"));
});
