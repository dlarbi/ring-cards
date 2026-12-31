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
  // Identity now includes the action slug (from the title) after the engine.
  assert.equal(cards[0].dedupeFingerprint, "cro|pdp-cross-sell|ecommerce|add-pdp-cross-sell");
  assert.equal(usage.totalTokens, 2);
});

test("seo engine tolerates malformed output and clamps confidence", async () => {
  const badProvider = { async runRecommenderModel() { return { text: "not json", usage: {} }; } };
  const { cards } = await runSeoReachEngine({ pack, provider: badProvider, model: "m" });
  assert.deepEqual(cards, []);
});

test("reconcile cross-links (does NOT merge) different actions on one target", () => {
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
  const result = reconcile([measured, expert]);
  // Two distinct actions survive as two cards; they are only cross-linked.
  assert.equal(result.length, 2);
  const eco = result.find((c) => c.origin.includes("ecommerce"));
  const meas = result.find((c) => c.origin.includes("measured"));
  assert.deepEqual(eco.origin, ["ecommerce"], "origins are not blended");
  assert.ok(eco.evidence.related.includes(meas.dedupeFingerprint));
  assert.ok(meas.evidence.related.includes(eco.dedupeFingerprint));
  // Each keeps only its own facts.
  assert.ok(eco.evidence.facts.includes("titles verbose"));
  assert.ok(!eco.evidence.facts.includes("expected 344"));
});

test("reconcile still collapses a true duplicate emission (identical fingerprint)", () => {
  const a = {
    title: "Dup A",
    category: "cro",
    origin: ["ecommerce"],
    evidence: { facts: ["x"] },
    confidence: "low",
    priorityScore: 20,
    dedupeFingerprint: fingerprint("cro", "same", "ecommerce"),
  };
  const b = { ...a, title: "Dup B", evidence: { facts: ["y"] }, priorityScore: 40, confidence: "high" };
  const result = reconcile([a, b]);
  assert.equal(result.length, 1);
  assert.equal(result[0].title, "Dup B", "the stronger duplicate wins");
  assert.ok(result[0].evidence.facts.includes("x") && result[0].evidence.facts.includes("y"));
});
