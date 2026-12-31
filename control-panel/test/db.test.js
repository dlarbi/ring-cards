import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createStore } from "../db.mjs";

function tmpDb(name = "cp") {
  return join(mkdtempSync(join(tmpdir(), "ringcards-")), `${name}.sqlite`);
}

test("migration adds columns to a legacy proposals DB without touching data", () => {
  const path = tmpDb("legacy");
  // Build an old-schema DB with one row, as the shipped v0.1 panel would have.
  const raw = new DatabaseSync(path);
  raw.exec(`CREATE TABLE proposals (
     id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL,
     description TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);`);
  raw.prepare("INSERT INTO proposals (title, description, created_at, updated_at) VALUES (?,?,?,?)").run(
    "Hand-made card",
    "keep me",
    "2026-01-01T00:00:00.000Z",
    "2026-01-01T00:00:00.000Z",
  );
  raw.close();

  const store = createStore(path);
  const cards = store.listProposals();
  assert.equal(cards.length, 1);
  assert.equal(cards[0].title, "Hand-made card");
  assert.equal(cards[0].kind, "manual");
  assert.equal(cards[0].origin.join(","), "manual");
  assert.equal(cards[0].status, "pending");
  store.close();
});

test("upsertRecommendation dedupes by fingerprint and preserves user status", () => {
  const store = createStore(tmpDb("dedupe"));
  const card = {
    title: "Improve PDP",
    category: "cro",
    origin: ["ecommerce"],
    rationale: "r1",
    evidence: { facts: ["f"], assumptions: [] },
    confidence: "medium",
    priorityScore: 60,
    dedupeFingerprint: "cro|improve-pdp|ecommerce",
  };
  const a = store.upsertRecommendation(card);
  assert.equal(a.inserted, true);
  // user accepts it
  store.setFeedback(a.id, { status: "accepted" });
  // refresh with new rationale
  const b = store.upsertRecommendation({ ...card, rationale: "r2", priorityScore: 75 });
  assert.equal(b.inserted, false);
  assert.equal(b.id, a.id);
  const got = store.getCard(a.id);
  assert.equal(got.rationale, "r2");
  assert.equal(got.priorityScore, 75);
  assert.equal(got.status, "accepted", "user feedback must survive a refresh");
  store.close();
});

test("claimForLaunch guards against double launches", () => {
  const store = createStore(tmpDb("launch"));
  const { id } = store.upsertRecommendation({
    title: "SEO links",
    category: "seo",
    origin: ["seo"],
    rationale: "r",
    evidence: {},
    confidence: "low",
    priorityScore: 20,
    dedupeFingerprint: "seo|links|seo",
  });
  const first = store.claimForLaunch(id);
  assert.ok(!first.conflict);
  store.recordLaunch(id, { agentId: "bc-9", agentUrl: "u", status: "RUNNING", model: "gpt-6.3-astra" });
  const second = store.claimForLaunch(id);
  assert.equal(second.conflict, true, "a live agent blocks a second launch");
  store.close();
});

test("manual proposals keep working and never get a fingerprint", () => {
  const store = createStore(tmpDb("manual"));
  const res = store.createProposal({ title: "Ship stickers", description: "", labels: ["shipping"] });
  assert.equal(res.proposal.dedupeFingerprint, null);
  assert.equal(res.proposal.kind, "manual");
  assert.deepEqual(res.proposal.labels, ["shipping"]);
  store.close();
});

test("spend and run logs support daily budget checks", () => {
  const store = createStore(tmpDb("spend"));
  const runId = store.startRun("recommendations");
  store.logSpend({ engine: "ecommerce", model: "gpt-6.3-astra", usage: { totalTokens: 1000 } });
  store.finishRun(runId, { status: "ok" });
  const spend = store.spendSince("2000-01-01T00:00:00.000Z");
  assert.equal(spend.tokens, 1000);
  assert.ok(store.runsSince("recommendations", "2000-01-01T00:00:00.000Z") >= 1);
  store.close();
});
