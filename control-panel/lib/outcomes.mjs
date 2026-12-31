/**
 * Auto before/after outcomes for completed measurable cards. A "measurable"
 * card carries evidence.metric that a connector can recompute (GA4 sessions,
 * Search Console clicks, Stripe revenue). When such a card is accepted or handed
 * off we snapshot the current value as the "before"; once a full window has
 * passed (or the card is marked done) and enough data backs it, we recompute the
 * "after" and classify the move. This runs only inside a collection/refresh
 * pass, so it never calls out on startup. Attribution is site-wide aggregate, so
 * every verdict carries that caveat; it is directional, not proof.
 */
import { deltaPct } from "./connectors.mjs";

const DAY_MS = 24 * 60 * 60 * 1000;
export const MEASURABLE_STATUSES = ["accepted", "in-progress", "done"];

/** metric id -> how to read its current aggregate value from the connectors. */
export const METRIC_READERS = {
  "ga4.sessions": {
    connector: "ga4",
    async read(connectors, days, now) {
      const b = await connectors.ga4.matchedBaseline(days, now);
      return { value: b.metrics.sessions.current, sampleSize: b.metrics.sessions.current, label: "sessions" };
    },
  },
  "search-console.clicks": {
    connector: "searchConsole",
    async read(connectors, days, now) {
      const b = await connectors.searchConsole.matchedBaseline(days, now);
      return { value: b.metrics.clicks.current, sampleSize: b.metrics.clicks.current, label: "organic clicks" };
    },
  },
  "stripe.revenue": {
    connector: "stripe",
    async read(connectors, days, now) {
      const b = await connectors.stripe.matchedBaseline(days, now);
      return { value: b.metrics.revenue.current, sampleSize: b.metrics.orders.current, label: "revenue" };
    },
  },
};

/** Classify a before/after move. Higher is better for every supported metric. */
export function classifyDelta({ before, after, sampleSize, minSample, threshold = 5 }) {
  if (!(sampleSize >= minSample)) {
    return { outcome: "inconclusive", reason: `sample ${sampleSize} < ${minSample}; not enough data yet` };
  }
  const delta = deltaPct(after, before);
  if (delta == null) return { outcome: "inconclusive", reason: "no before baseline to compare", delta };
  if (Math.abs(delta) < threshold) return { outcome: "no-change", reason: `${delta}% vs before (within noise)`, delta };
  if (delta > 0) return { outcome: "worked", reason: `up ${delta}% vs before`, delta };
  return { outcome: "worse", reason: `down ${Math.abs(delta)}% vs before`, delta };
}

function beforeKey(fp) {
  return `outcome.before.${fp}`;
}

/**
 * Recompute outcomes for every measurable card. Lazily snapshots a "before" the
 * first time a measurable card is active, then finalizes once a window passed or
 * the card is done. Returns a summary; never throws on a single connector error.
 */
export async function computeOutcomes({ store, connectors = {}, days = 28, minSample = 100, now = new Date() }) {
  const summary = { snapshotted: 0, finalized: 0, skipped: 0, errors: [] };
  const cards = store.listCards().filter((c) => {
    const metric = c.evidence?.metric;
    return (
      metric &&
      METRIC_READERS[metric] &&
      MEASURABLE_STATUSES.includes(c.status) &&
      c.dedupeFingerprint
    );
  });

  for (const card of cards) {
    const metric = card.evidence.metric;
    const reader = METRIC_READERS[metric];
    const connector = connectors[reader.connector];
    if (!connector) {
      summary.skipped += 1;
      continue;
    }
    let current;
    try {
      current = await reader.read(connectors, days, now);
    } catch (e) {
      summary.errors.push(`${metric}: ${e.message}`);
      continue;
    }

    const key = beforeKey(card.dedupeFingerprint);
    const beforeMeta = store.getMeta(key);
    if (!beforeMeta) {
      // First sighting while active: freeze the "before".
      store.setMeta(key, { value: current.value, at: now.toISOString(), metric, label: current.label });
      summary.snapshotted += 1;
      continue;
    }

    let before;
    try {
      before = JSON.parse(beforeMeta.value);
    } catch {
      before = null;
    }
    if (!before) {
      summary.skipped += 1;
      continue;
    }

    const windowElapsed = now.getTime() - new Date(before.at).getTime() >= days * DAY_MS;
    if (!windowElapsed && card.status !== "done") {
      summary.skipped += 1; // still inside the measurement window
      continue;
    }

    const verdict = classifyDelta({ before: before.value, after: current.value, sampleSize: current.sampleSize, minSample });
    const note =
      `${current.label}: before ${before.value} -> after ${current.value} (${verdict.reason}). ` +
      `Site-wide aggregate over the ${days}-day window; attribution to this card alone is not certain.`;
    store.setOutcome(card.id, { outcome: verdict.outcome, outcomeNote: note.slice(0, 280) });
    summary.finalized += 1;
  }

  return summary;
}
