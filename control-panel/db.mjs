import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
export const DATA_DIR = join(ROOT, "data");
export const DB_PATH = join(DATA_DIR, "proposals.sqlite");

const STARTER_LABELS = ["copy", "catalog", "shipping"];

function openDatabase() {
  mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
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
  `);
  return db;
}

const db = openDatabase();

function nowIso() {
  return new Date().toISOString();
}

function asId(value) {
  return typeof value === "bigint" ? Number(value) : value;
}

function normalizeTitle(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeDescription(value) {
  return typeof value === "string" ? value.trim() : "";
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

function parseProposalInput(body) {
  const title = normalizeTitle(body?.title);
  if (!title) {
    return { error: "Title is required." };
  }
  if (title.length > 120) {
    return { error: "Title is too long." };
  }
  const description = normalizeDescription(body?.description);
  if (description.length > 4000) {
    return { error: "Description is too long." };
  }
  return {
    title,
    description,
    labels: normalizeLabels(body?.labels),
  };
}

function labelsFor(proposalId) {
  return db
    .prepare(
      "SELECT label FROM proposal_labels WHERE proposal_id = ? ORDER BY label COLLATE NOCASE",
    )
    .all(proposalId)
    .map((row) => row.label);
}

function rowToProposal(row) {
  return {
    id: asId(row.id),
    title: row.title,
    description: row.description,
    labels: labelsFor(row.id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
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

function replaceLabels(proposalId, labels) {
  db.prepare("DELETE FROM proposal_labels WHERE proposal_id = ?").run(proposalId);
  const insert = db.prepare(
    "INSERT INTO proposal_labels (proposal_id, label) VALUES (?, ?)",
  );
  for (const label of labels) {
    insert.run(proposalId, label);
  }
}

export function listProposals() {
  const rows = db
    .prepare("SELECT id, title, description, created_at, updated_at FROM proposals ORDER BY id DESC")
    .all();
  return rows.map(rowToProposal);
}

export function getProposal(id) {
  const row = db
    .prepare(
      "SELECT id, title, description, created_at, updated_at FROM proposals WHERE id = ?",
    )
    .get(id);
  return row ? rowToProposal(row) : null;
}

export function createProposal(body) {
  const parsed = parseProposalInput(body);
  if (parsed.error) return parsed;
  const stamp = nowIso();
  const id = withTransaction(() => {
    const result = db
      .prepare(
        "INSERT INTO proposals (title, description, created_at, updated_at) VALUES (?, ?, ?, ?)",
      )
      .run(parsed.title, parsed.description, stamp, stamp);
    const proposalId = asId(result.lastInsertRowid);
    replaceLabels(proposalId, parsed.labels);
    return proposalId;
  });
  return { proposal: getProposal(id) };
}

export function updateProposal(id, body) {
  const existing = getProposal(id);
  if (!existing) return { missing: true };
  const parsed = parseProposalInput(body);
  if (parsed.error) return parsed;
  withTransaction(() => {
    db.prepare(
      "UPDATE proposals SET title = ?, description = ?, updated_at = ? WHERE id = ?",
    ).run(parsed.title, parsed.description, nowIso(), id);
    replaceLabels(id, parsed.labels);
  });
  return { proposal: getProposal(id) };
}

export function deleteProposal(id) {
  const result = db.prepare("DELETE FROM proposals WHERE id = ?").run(id);
  return result.changes > 0;
}

export function starterLabels() {
  return [...STARTER_LABELS];
}

export function closeDatabase() {
  db.close();
}

export function databaseDir() {
  return dirname(DB_PATH);
}
