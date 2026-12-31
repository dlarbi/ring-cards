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
    title: "Measured",
    kind: "manual",
    category: "analytics",
    origin: ["measured"],
    rationale: "r",
    evidence: { metric, baseline: { current: 100, prior: 90, window: { days: 28 } }, facts: [], source: "ga4" },
    confidence: "high",
    priorityScore: 10,
    dedupeFingerprint: fp,
  };
}

test("classifyDelta is inconclusive below the sample floor, then worked/no-change/worse", () => {
  assert.equal(classifyDelta({ before: 100, after: 200, sampleSize: 10, minSample: 100 }).outcome, "inconclusive");
  assert.equal(classifyDelta({ before: 100, after: 130, sampleSize: 130, minSample: 100 }).outcome, "worked");
  assert.equal(classifyDelta({ before: 100, after: 102, sampleSize: 130, minSample: 100 }).outcome, "no-change");
  assert.equal(classifyDelta({ before: 100, after: 70, sampleSize: 130, minSample: 100 }).outcome, "worse");
});

test("computeOutcomes snapshots a before, then finalizes an after once the window passed", async () => {
  const store = tmpStore();
  const { id } = store.upsertRecommendation(measurableCard("ga4.sessions", "analytics|ga4-sessions|measured"));
  store.setFeedback(id, { status: "in-progress" });

  let sessions = 100;
  const connectors = {
    ga4: {
      async matchedBaseline() {
        return { metrics: { sessions: { current: sessions } } };
      },
    },
  };

  const t0 = new Date("2026-12-01T00:00:00Z");
  const first = await computeOutcomes({ store, connectors, days: 28, minSample: 100, now: t0 });
  assert.equal(first.snapshotted, 1);
  assert.equal(store.getCard(id).outcome, "pending", "no verdict yet; just captured the before");

  // Window passes and sessions climb.
  sessions = 140;
  const t1 = new Date("2027-01-05T00:00:00Z");
  const second = await computeOutcomes({ store, connectors, days: 28, minSample: 100, now: t1 });
  assert.equal(second.finalized, 1);
  const card = store.getCard(id);
  assert.equal(card.outcome, "worked");
  assert.match(card.outcomeNote, /before 100 -> after 140/);
  store.close();
});

test("computeOutcomes stays inconclusive when the sample is too small", async () => {
  const store = tmpStore();
  const { id } = store.upsertRecommendation(measurableCard("ga4.sessions", "analytics|ga4-sessions-2|measured"));
  store.setFeedback(id, { status: "done" }); // done => finalize immediately
  const connectors = { ga4: { async matchedBaseline() { return { metrics: { sessions: { current: 40 } } }; } } };
  const t0 = new Date("2026-12-01T00:00:00Z");
  await computeOutcomes({ store, connectors, days: 28, minSample: 100, now: t0 }); // snapshot
  const r = await computeOutcomes({ store, connectors, days: 28, minSample: 100, now: t0 }); // finalize (done)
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
