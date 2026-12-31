/** Stable fingerprint so a refresh updates a card instead of duplicating it. */
export function fingerprint(category, target, engine) {
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  return `${norm(category)}|${norm(target)}|${norm(engine)}`;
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
 * Reconcile cards from all engines. When two engines produce the same
 * category+target, collapse into one card with a combined origin, merged
 * evidence, and the higher score. The "target" is read from the fingerprint's
 * middle segment so measured/ecommerce/seo hits on one target merge.
 */
export function reconcile(cards) {
  const byTarget = new Map();
  for (const card of cards) {
    const parts = (card.dedupeFingerprint || "").split("|");
    const key = `${parts[0]}|${parts[1]}`; // category|target, ignoring engine
    const existing = byTarget.get(key);
    if (!existing) {
      byTarget.set(key, { ...card, origin: [...card.origin] });
      continue;
    }
    for (const o of card.origin) if (!existing.origin.includes(o)) existing.origin.push(o);
    existing.evidence = mergeEvidence(existing.evidence, card.evidence);
    if ((card.priorityScore ?? 0) > (existing.priorityScore ?? 0)) {
      existing.priorityScore = card.priorityScore;
      existing.confidence = card.confidence;
      existing.title = card.title;
      existing.rationale = card.rationale;
      existing.kind = card.kind;
    }
    // Keep a stable single fingerprint for the merged card.
    existing.dedupeFingerprint = `${parts[0]}|${parts[1]}|combined`;
  }
  return [...byTarget.values()].sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0));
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
