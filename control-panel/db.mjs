import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { dbPath } from "./lib/config.mjs";

const STARTER_LABELS = ["copy", "catalog", "shipping"];

export const RECOMMENDATION_CATEGORIES = ["marketing", "seo", "cro", "maintenance", "catalog", "analytics", "revenue"];
export const RECOMMENDATION_ORIGINS = ["measured", "ecommerce", "seo"];
export const CARD_STATUSES = [
  "pending",
  "accepted",
  "in-progress",
  "dismissed",
  "snoozed",
  "done",
];
export const OUTCOMES = ["pending", "worked", "no-change", "worse", "inconclusive"];

/**
 * One board, kept backward compatible with the original proposals table.
 * Engine cards and hand-made proposals live in the same `proposals` table;
 * engine cards carry a non-null dedupe_fingerprint, manual ones do not.
 */
const ADDED_COLUMNS = [
  ["kind", "TEXT NOT NULL DEFAULT 'manual'"],
  ["category", "TEXT NOT NULL DEFAULT ''"],
  ["origin", "TEXT NOT NULL DEFAULT 'manual'"],
  ["rationale", "TEXT NOT NULL DEFAULT ''"],
  ["evidence_json", "TEXT NOT NULL DEFAULT ''"],
  ["confidence", "TEXT NOT NULL DEFAULT ''"],
  ["priority_score", "REAL NOT NULL DEFAULT 0"],
  ["status", "TEXT NOT NULL DEFAULT 'pending'"],
  ["dedupe_fingerprint", "TEXT"],
  ["outcome", "TEXT NOT NULL DEFAULT 'pending'"],
  ["outcome_note", "TEXT NOT NULL DEFAULT ''"],
  ["dismiss_reason", "TEXT NOT NULL DEFAULT ''"],
  ["snooze_until", "TEXT NOT NULL DEFAULT ''"],
  ["agent_id", "TEXT NOT NULL DEFAULT ''"],
  ["agent_url", "TEXT NOT NULL DEFAULT ''"],
  ["agent_status", "TEXT NOT NULL DEFAULT ''"],
  ["agent_model", "TEXT NOT NULL DEFAULT ''"],
  ["agent_run_id", "TEXT NOT NULL DEFAULT ''"],
  ["agent_run_status", "TEXT NOT NULL DEFAULT ''"],
  ["agent_pr_url", "TEXT NOT NULL DEFAULT ''"],
  ["launched_at", "TEXT NOT NULL DEFAULT ''"],
];

function nowIso() {
  return new Date().toISOString();
}
function asId(value) {
  return typeof value === "bigint" ? Number(value) : value;
}

export function normalizeLabels(value) {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];
  const seen = new Set();
  const labels = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const label = item.trim().replace(/\s+/g, " ");
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    labels.push(label.slice(0, 40));
    if (labels.length >= 12) break;
  }
  return labels;
}

function normalizeTitle(value) {
  return typeof value === "string" ? value.trim() : "";
}
function clampText(value, max) {
  return (typeof value === "string" ? value.trim() : "").slice(0, max);
}

function parseProposalInput(body) {
  const title = normalizeTitle(body?.title);
  if (!title) return { error: "Title is required." };
  if (title.length > 120) return { error: "Title is too long." };
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  if (description.length > 4000) return { error: "Description is too long." };
  return { title, description, labels: normalizeLabels(body?.labels) };
}

export function createStore(path = dbPath()) {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("PRAGMA journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS proposals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS proposal_labels (
      proposal_id INTEGER NOT NULL,
      label TEXT NOT NULL,
      PRIMARY KEY (proposal_id, label),
      FOREIGN KEY (proposal_id) REFERENCES proposals(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS run_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      started_at TEXT NOT NULL,
      finished_at TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'running',
      note TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS spend_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      at TEXT NOT NULL,
      engine TEXT NOT NULL,
      model TEXT NOT NULL,
      prompt_tokens INTEGER NOT NULL DEFAULT 0,
      completion_tokens INTEGER NOT NULL DEFAULT 0,
      total_tokens INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Additive migration: only ADD COLUMN for anything missing. Never drops or
  // rewrites existing rows, so real user data is preserved untouched.
  const existing = new Set(
    db.prepare("PRAGMA table_info(proposals)").all().map((row) => row.name),
  );
  for (const [name, decl] of ADDED_COLUMNS) {
    if (!existing.has(name)) db.exec(`ALTER TABLE proposals ADD COLUMN ${name} ${decl}`);
  }
  db.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_proposals_fingerprint ON proposals(dedupe_fingerprint) WHERE dedupe_fingerprint IS NOT NULL",
  );

  function labelsFor(id) {
    return db
      .prepare("SELECT label FROM proposal_labels WHERE proposal_id = ? ORDER BY label COLLATE NOCASE")
      .all(id)
      .map((r) => r.label);
  }
  function rowToCard(row) {
    let evidence = null;
    if (row.evidence_json) {
      try {
        evidence = JSON.parse(row.evidence_json);
      } catch {
        evidence = null;
      }
    }
    return {
      id: asId(row.id),
      title: row.title,
      description: row.description,
      labels: labelsFor(row.id),
      kind: row.kind,
      category: row.category,
      origin: row.origin ? row.origin.split(",").filter(Boolean) : [],
      rationale: row.rationale,
      evidence,
      confidence: row.confidence,
      priorityScore: row.priority_score,
      status: row.status,
      dedupeFingerprint: row.dedupe_fingerprint ?? null,
      outcome: row.outcome,
      outcomeNote: row.outcome_note,
      dismissReason: row.dismiss_reason,
      snoozeUntil: row.snooze_until,
      agent: {
        id: row.agent_id || null,
        url: row.agent_url || null,
        status: row.agent_status || null,
        model: row.agent_model || null,
        runId: row.agent_run_id || null,
        runStatus: row.agent_run_status || null,
        prUrl: row.agent_pr_url || null,
        launchedAt: row.launched_at || null,
      },
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  const allColumns =
    "id, title, description, created_at, updated_at, kind, category, origin, rationale, evidence_json, confidence, priority_score, status, dedupe_fingerprint, outcome, outcome_note, dismiss_reason, snooze_until, agent_id, agent_url, agent_status, agent_model, agent_run_id, agent_run_status, agent_pr_url, launched_at";

  function getCard(id) {
    const row = db.prepare(`SELECT ${allColumns} FROM proposals WHERE id = ?`).get(id);
    return row ? rowToCard(row) : null;
  }

  function withTransaction(fn) {
    db.exec("BEGIN");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  function replaceLabels(id, labels) {
    db.prepare("DELETE FROM proposal_labels WHERE proposal_id = ?").run(id);
    const insert = db.prepare("INSERT INTO proposal_labels (proposal_id, label) VALUES (?, ?)");
    for (const label of labels) insert.run(id, label);
  }

  const store = {
    db,
    path,
    close() {
      db.close();
    },

    // ---- Manual proposals (unchanged behaviour) ----
    listProposals() {
      return db
        .prepare(`SELECT ${allColumns} FROM proposals ORDER BY id DESC`)
        .all()
        .map(rowToCard);
    },
    getProposal(id) {
      return getCard(id);
    },
    createProposal(body) {
      const parsed = parseProposalInput(body);
      if (parsed.error) return parsed;
      const stamp = nowIso();
      const id = withTransaction(() => {
        const result = db
          .prepare(
            "INSERT INTO proposals (title, description, created_at, updated_at, kind, origin) VALUES (?, ?, ?, ?, 'manual', 'manual')",
          )
          .run(parsed.title, parsed.description, stamp, stamp);
        const pid = asId(result.lastInsertRowid);
        replaceLabels(pid, parsed.labels);
        return pid;
      });
      return { proposal: getCard(id) };
    },
    updateProposal(id, body) {
      if (!getCard(id)) return { missing: true };
      const parsed = parseProposalInput(body);
      if (parsed.error) return parsed;
      withTransaction(() => {
        db.prepare("UPDATE proposals SET title = ?, description = ?, updated_at = ? WHERE id = ?").run(
          parsed.title,
          parsed.description,
          nowIso(),
          id,
        );
        replaceLabels(id, parsed.labels);
      });
      return { proposal: getCard(id) };
    },
    deleteProposal(id) {
      return db.prepare("DELETE FROM proposals WHERE id = ?").run(id).changes > 0;
    },
    starterLabels() {
      return [...STARTER_LABELS];
    },

    // ---- Recommendation cards (engine-produced) ----
    getCard,
    listCards() {
      return store.listProposals();
    },

    /**
     * Insert or update an engine card keyed by dedupe_fingerprint. Engine-owned
     * fields refresh; user feedback (status/outcome/agent/dismiss/snooze) is
     * preserved so a refresh never clobbers a human decision.
     */
    upsertRecommendation(card) {
      const fp = card.dedupeFingerprint;
      if (!fp) throw new Error("Recommendation requires a dedupe_fingerprint.");
      const stamp = nowIso();
      const evidenceJson = JSON.stringify(card.evidence ?? {});
      const origin = Array.isArray(card.origin) ? card.origin.join(",") : String(card.origin || "");
      const existingRow = db
        .prepare("SELECT id, status FROM proposals WHERE dedupe_fingerprint = ?")
        .get(fp);
      if (existingRow) {
        db.prepare(
          `UPDATE proposals SET title = ?, description = ?, kind = ?, category = ?, origin = ?,
             rationale = ?, evidence_json = ?, confidence = ?, priority_score = ?, updated_at = ?
           WHERE id = ?`,
        ).run(
          clampText(card.title, 120),
          clampText(card.description ?? card.rationale ?? "", 4000),
          card.kind === "code" ? "code" : "manual",
          clampText(card.category, 40),
          origin,
          clampText(card.rationale, 4000),
          evidenceJson,
          clampText(card.confidence, 40),
          Number.isFinite(card.priorityScore) ? card.priorityScore : 0,
          stamp,
          existingRow.id,
        );
        return { id: asId(existingRow.id), inserted: false };
      }
      const result = db
        .prepare(
          `INSERT INTO proposals
             (title, description, created_at, updated_at, kind, category, origin, rationale,
              evidence_json, confidence, priority_score, status, dedupe_fingerprint)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
        )
        .run(
          clampText(card.title, 120),
          clampText(card.description ?? card.rationale ?? "", 4000),
          stamp,
          stamp,
          card.kind === "code" ? "code" : "manual",
          clampText(card.category, 40),
          origin,
          clampText(card.rationale, 4000),
          evidenceJson,
          clampText(card.confidence, 40),
          Number.isFinite(card.priorityScore) ? card.priorityScore : 0,
          fp,
        );
      return { id: asId(result.lastInsertRowid), inserted: true };
    },

    setFeedback(id, { status, dismissReason, snoozeUntil } = {}) {
      if (!getCard(id)) return { missing: true };
      if (status && !CARD_STATUSES.includes(status)) return { error: "Unknown status." };
      db.prepare(
        "UPDATE proposals SET status = COALESCE(?, status), dismiss_reason = COALESCE(?, dismiss_reason), snooze_until = COALESCE(?, snooze_until), updated_at = ? WHERE id = ?",
      ).run(
        status ?? null,
        typeof dismissReason === "string" ? dismissReason.slice(0, 280) : null,
        typeof snoozeUntil === "string" ? snoozeUntil : null,
        nowIso(),
        id,
      );
      return { proposal: getCard(id) };
    },

    setOutcome(id, { outcome, outcomeNote } = {}) {
      if (!getCard(id)) return { missing: true };
      if (outcome && !OUTCOMES.includes(outcome)) return { error: "Unknown outcome." };
      db.prepare(
        "UPDATE proposals SET outcome = COALESCE(?, outcome), outcome_note = COALESCE(?, outcome_note), updated_at = ? WHERE id = ?",
      ).run(outcome ?? null, typeof outcomeNote === "string" ? outcomeNote.slice(0, 280) : null, nowIso(), id);
      return { proposal: getCard(id) };
    },

    /**
     * Claim a card for launch atomically to guard against double launches.
     * Returns false when it is already launching/in-progress with a live agent.
     */
    claimForLaunch(id) {
      const card = getCard(id);
      if (!card) return { missing: true };
      // An agent still counts as live unless it is terminal (ARCHIVED) or a
      // prior launch failed. ACTIVE/IDLE/launching all block a second launch.
      const terminal = ["ARCHIVED", "failed", "launch-failed", ""].includes(String(card.agent.status || ""));
      const liveAgent = card.agent.id && !terminal;
      if (card.status === "in-progress" && (liveAgent || card.agent.status === "launching")) {
        return { conflict: true, card };
      }
      db.prepare("UPDATE proposals SET status = 'in-progress', agent_status = 'launching', updated_at = ? WHERE id = ?").run(
        nowIso(),
        id,
      );
      return { card: getCard(id) };
    },

    recordLaunch(id, { agentId, agentUrl, status, model, runId, runStatus, prUrl }) {
      db.prepare(
        "UPDATE proposals SET agent_id = ?, agent_url = ?, agent_status = ?, agent_model = ?, agent_run_id = ?, agent_run_status = ?, agent_pr_url = ?, launched_at = ?, status = 'in-progress', updated_at = ? WHERE id = ?",
      ).run(
        agentId || "",
        agentUrl || "",
        status || "ACTIVE",
        model || "",
        runId || "",
        runStatus || "",
        prUrl || "",
        nowIso(),
        nowIso(),
        id,
      );
      return getCard(id);
    },

    clearLaunch(id, agentStatus = "launch-failed") {
      db.prepare(
        "UPDATE proposals SET agent_status = ?, status = CASE WHEN status = 'in-progress' THEN 'pending' ELSE status END, updated_at = ? WHERE id = ?",
      ).run(agentStatus, nowIso(), id);
      return getCard(id);
    },

    updateAgentStatus(id, { status, agentUrl, runId, runStatus, prUrl } = {}) {
      db.prepare(
        "UPDATE proposals SET agent_status = COALESCE(?, agent_status), agent_url = COALESCE(?, agent_url), agent_run_id = COALESCE(?, agent_run_id), agent_run_status = COALESCE(?, agent_run_status), agent_pr_url = COALESCE(?, agent_pr_url), updated_at = ? WHERE id = ?",
      ).run(status ?? null, agentUrl ?? null, runId ?? null, runStatus ?? null, prUrl ?? null, nowIso(), id);
      return getCard(id);
    },

    // ---- Runs and spend ----
    startRun(kind) {
      const result = db
        .prepare("INSERT INTO run_log (kind, started_at, status) VALUES (?, ?, 'running')")
        .run(kind, nowIso());
      return asId(result.lastInsertRowid);
    },
    finishRun(runId, { status = "ok", note = "" } = {}) {
      db.prepare("UPDATE run_log SET finished_at = ?, status = ?, note = ? WHERE id = ?").run(
        nowIso(),
        status,
        note.slice(0, 2000),
        runId,
      );
    },
    lastRun(kind) {
      return (
        db
          .prepare("SELECT * FROM run_log WHERE kind = ? ORDER BY id DESC LIMIT 1")
          .get(kind) || null
      );
    },
    logSpend({ engine, model, usage }) {
      db.prepare(
        "INSERT INTO spend_log (at, engine, model, prompt_tokens, completion_tokens, total_tokens) VALUES (?, ?, ?, ?, ?, ?)",
      ).run(
        nowIso(),
        engine,
        model || "",
        usage?.promptTokens ?? 0,
        usage?.completionTokens ?? 0,
        usage?.totalTokens ?? 0,
      );
    },
    spendSince(iso) {
      const row = db
        .prepare("SELECT COALESCE(SUM(total_tokens),0) AS tokens, COUNT(*) AS runs FROM spend_log WHERE at >= ?")
        .get(iso);
      return { tokens: row.tokens ?? 0, runs: row.runs ?? 0 };
    },
    runsSince(kind, iso) {
      const row = db
        .prepare("SELECT COUNT(*) AS n FROM run_log WHERE kind = ? AND started_at >= ?")
        .get(kind, iso);
      return row.n ?? 0;
    },

    // ---- Meta ----
    setMeta(key, value) {
      db.prepare(
        "INSERT INTO meta (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
      ).run(key, typeof value === "string" ? value : JSON.stringify(value), nowIso());
    },
    getMeta(key) {
      const row = db.prepare("SELECT value, updated_at FROM meta WHERE key = ?").get(key);
      return row ? { value: row.value, updatedAt: row.updated_at } : null;
    },
  };

  return store;
}

// ---- Lazy default store + backward-compatible named exports ----
let defaultStore = null;
export function getStore() {
  if (!defaultStore) defaultStore = createStore(dbPath());
  return defaultStore;
}

export const listProposals = (...a) => getStore().listProposals(...a);
export const getProposal = (...a) => getStore().getProposal(...a);
export const createProposal = (...a) => getStore().createProposal(...a);
export const updateProposal = (...a) => getStore().updateProposal(...a);
export const deleteProposal = (...a) => getStore().deleteProposal(...a);
export const starterLabels = (...a) => getStore().starterLabels(...a);
export function closeDatabase() {
  if (defaultStore) {
    defaultStore.close();
    defaultStore = null;
  }
}
