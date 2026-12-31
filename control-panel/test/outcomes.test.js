import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createStore } from "../db.mjs";
import { classifyDelta, computeOutcomes } from "../lib/outcomes.mjs";
import { acquireCollectLock, releaseCollectLock } from "../lib/lock.mjs";

function tmpStore() {
  return createStore(join(mkdtempSync(join(tmpdir(), "ringcards-")), "cp.sqlite"));
}

function measurableCard(metric, fp) {
  return {
    title: "Measured action",
    kind: "manual",
    category: "cro",
    origin: ["measured"],
    rationale: "r",
    evidence: { metric, facts: [], source: "ga4" },
    confidence: "high",
    priorityScore: 10,
    dedupeFingerprint: fp,
  };
}

// A connector whose matched baseline is a fixed post-vs-pre pair; the anchor is
// ignored here because the test controls the numbers directly.
function fixedGa4({ post, pre, sample }) {
  return {
    ga4: {
      async matchedBaseline() {
        return {
          window: { days: 28 },
          metrics: { conversions: { current: post, prior: pre, deltaPct: null }, sessions: { current: post, prior: pre } },
          sampleSize: sample,
        };
      },
    },
  };
}

test("classifyDelta is inconclusive below the sample floor, then worked/no-change/worse", () => {
  assert.equal(classifyDelta({ before: 100, after: 200, sampleSize: 10, minSample: 100 }).outcome, "inconclusive");
  assert.equal(classifyDelta({ before: 100, after: 130, sampleSize: 130, minSample: 100 }).outcome, "worked");
  assert.equal(classifyDelta({ before: 100, after: 102, sampleSize: 130, minSample: 100 }).outcome, "no-change");
  assert.equal(classifyDelta({ before: 100, after: 70, sampleSize: 130, minSample: 100 }).outcome, "worse");
});

test("classifyDelta respects direction (lower is better for refund rate / position)", () => {
  assert.equal(classifyDelta({ before: 10, after: 6, sampleSize: 200, minSample: 100, higherIsBetter: false }).outcome, "worked");
  assert.equal(classifyDelta({ before: 6, after: 10, sampleSize: 200, minSample: 100, higherIsBetter: false }).outcome, "worse");
});

test("a pending or just-completed card is never credited with prior lift (inconclusive until post-window elapses)", async () => {
  const store = tmpStore();
  const { id } = store.upsertRecommendation(measurableCard("ga4.conversions", "cro|funnel|measured|x"));

  // While still in progress (not done), it is not finalized at all.
  const connectors = fixedGa4({ post: 200, pre: 100, sample: 1000 });
  store.setFeedback(id, { status: "in-progress" });
  const r0 = await computeOutcomes({ store, connectors, days: 28, minSample: 100, now: new Date("2026-12-01T00:00:00Z") });
  assert.equal(r0.finalized, 0);
  assert.equal(store.getCard(id).outcome, "pending");

  // Mark done. The very next pass only records completedAt and marks it
  // inconclusive; it must NOT credit the 200-vs-100 jump that predates completion.
  store.setFeedback(id, { status: "done" });
  const tDone = new Date("2026-12-10T00:00:00Z");
  const r1 = await computeOutcomes({ store, connectors, days: 28, minSample: 100, now: tDone });
  assert.equal(r1.marked, 1);
  assert.equal(r1.waiting, 1);
  assert.equal(store.getCard(id).outcome, "inconclusive");
  assert.match(store.getCard(id).outcomeNote, /waiting for the post-completion window/);
  store.close();
});

test("computeOutcomes finalizes worked only after the full post-completion window", async () => {
  const store = tmpStore();
  const { id } = store.upsertRecommendation(measurableCard("ga4.conversions", "cro|funnel2|measured|y"));
  store.setFeedback(id, { status: "done" });
  // post window conversions (current) beat the pre window (prior) by 30%.
  const connectors = fixedGa4({ post: 130, pre: 100, sample: 1000 });

  const tDone = new Date("2026-12-10T00:00:00Z");
  await computeOutcomes({ store, connectors, days: 28, minSample: 100, now: tDone }); // records completedAt, waiting
  assert.equal(store.getCard(id).outcome, "inconclusive");

  // Now that 28 days have passed since completion, finalize the verdict.
  const after = new Date("2027-01-10T00:00:00Z");
  const r = await computeOutcomes({ store, connectors, days: 28, minSample: 100, now: after });
  assert.equal(r.finalized, 1);
  const card = store.getCard(id);
  assert.equal(card.outcome, "worked");
  assert.match(card.outcomeNote, /pre-completion 100 -> post-completion 130/);
  store.close();
});

test("thin post-completion data stays inconclusive, never a lift", async () => {
  const store = tmpStore();
  const { id } = store.upsertRecommendation(measurableCard("ga4.conversions", "cro|funnel3|measured|z"));
  store.setFeedback(id, { status: "done" });
  const connectors = fixedGa4({ post: 8, pre: 4, sample: 12 }); // sample < minSample
  const tDone = new Date("2026-12-10T00:00:00Z");
  await computeOutcomes({ store, connectors, days: 28, minSample: 100, now: tDone });
  const after = new Date("2027-01-10T00:00:00Z");
  const r = await computeOutcomes({ store, connectors, days: 28, minSample: 100, now: after });
  assert.equal(r.finalized, 1);
  assert.equal(store.getCard(id).outcome, "inconclusive");
  store.close();
});

test("collect lock blocks a concurrent run and a stale lease is reclaimed", () => {
  const store = tmpStore();
  let clock = 1_000_000;
  const now = () => clock;
  const a = acquireCollectLock(store, { ttlMs: 1000, now });
  assert.equal(a.acquired, true);
  const b = acquireCollectLock(store, { ttlMs: 1000, now });
  assert.equal(b.acquired, false, "second acquire fails while the lease is held");
  releaseCollectLock(store, a.token);
  const c = acquireCollectLock(store, { ttlMs: 1000, now });
  assert.equal(c.acquired, true, "acquire succeeds after release");
  // Let the lease expire; a new acquire reclaims it even without release.
  clock += 2000;
  const d = acquireCollectLock(store, { ttlMs: 1000, now });
  assert.equal(d.acquired, true, "expired lease is reclaimed");
  store.close();
});
