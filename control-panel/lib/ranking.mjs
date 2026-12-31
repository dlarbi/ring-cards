const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Stable fingerprint so a refresh updates a card instead of duplicating it.
 * Identity is category|target|engine|action: two different ACTIONS on the same
 * target (e.g. "improve add-to-cart" vs "cut shipping surprise" on the PDP) are
 * distinct cards and must not collapse into one. `action` is optional for
 * backward compatibility; when omitted the key is category|target|engine.
 */
export function fingerprint(category, target, engine, action = "") {
  const base = `${norm(category)}|${norm(target)}|${norm(engine)}`;
  return action ? `${base}|${norm(action)}` : base;
}

const CONFIDENCE_WEIGHT = {
  high: 1,
  medium: 0.6,
  low: 0.35,
  "insufficient-data": 0.15,
};
const PRIORITY_WEIGHT = { now: 1, next: 0.6, later: 0.3 };

/** Transparent score: confidence x priority, on a 0..100 scale. */
export function priorityScore({ confidence, priority }) {
  const c = CONFIDENCE_WEIGHT[confidence] ?? 0.3;
  const p = PRIORITY_WEIGHT[priority] ?? 0.4;
  return Math.round(c * p * 100);
}

/**
 * Reconcile cards from all engines. Only collapse TRUE duplicates: cards with
 * the identical fingerprint (same category, target AND engine) that a single
 * run emitted more than once. Different actions are never merged just because
 * they share a category or a target: two engines proposing different things
 * about the same page stay as separate cards.
 *
 * Cards that share a category+target but differ by engine are cross-linked via
 * `related` (fingerprints) so the UI can show "related to" without hiding one.
 */
export function reconcile(cards) {
  const byFingerprint = new Map();
  for (const card of cards) {
    const key = card.dedupeFingerprint || "";
    const existing = byFingerprint.get(key);
    if (!existing) {
      byFingerprint.set(key, { ...card, origin: [...card.origin] });
      continue;
    }
    // Exact-duplicate emission within one run: keep the stronger, merge origin/evidence.
    for (const o of card.origin) if (!existing.origin.includes(o)) existing.origin.push(o);
    existing.evidence = mergeEvidence(existing.evidence, card.evidence);
    if ((card.priorityScore ?? 0) > (existing.priorityScore ?? 0)) {
      existing.priorityScore = card.priorityScore;
      existing.confidence = card.confidence;
      existing.title = card.title;
      existing.rationale = card.rationale;
      existing.kind = card.kind;
    }
  }

  const result = [...byFingerprint.values()];

  // Cross-link (do not merge) cards that address the same category+target.
  const byTarget = new Map();
  for (const card of result) {
    const parts = (card.dedupeFingerprint || "").split("|");
    const targetKey = `${parts[0]}|${parts[1]}`;
    if (!byTarget.has(targetKey)) byTarget.set(targetKey, []);
    byTarget.get(targetKey).push(card);
  }
  for (const group of byTarget.values()) {
    if (group.length < 2) continue;
    for (const card of group) {
      const related = group
        .filter((c) => c.dedupeFingerprint !== card.dedupeFingerprint)
        .map((c) => c.dedupeFingerprint);
      card.related = related;
      // Mirror into evidence so it survives the DB round-trip (only evidence_json
      // is persisted), letting the UI show "related to" cross-links.
      card.evidence = { ...(card.evidence && typeof card.evidence === "object" ? card.evidence : {}), related };
    }
  }

  return result.sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0));
}

function mergeEvidence(a, b) {
  const base = a && typeof a === "object" ? a : {};
  const extra = b && typeof b === "object" ? b : {};
  return {
    ...base,
    facts: [...new Set([...(base.facts || []), ...(extra.facts || [])])],
    assumptions: [...new Set([...(base.assumptions || []), ...(extra.assumptions || [])])],
    critique: [base.critique, extra.critique].filter(Boolean).join(" "),
    sources: [...new Set([...(base.sources || []), base.source, extra.source].filter(Boolean))],
  };
}
