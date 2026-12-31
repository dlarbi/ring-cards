/**
 * Auto outcomes for COMPLETED measurable cards, measured over a post-completion
 * window only. The rule the earlier version got wrong: a card must never be
 * credited (or blamed) for a change that happened before it was completed. So:
 *
 *   - Only cards with status "done" are ever finalized. We record the moment a
 *     card first becomes done (completedAt).
 *   - The verdict compares the window AFTER completion against the equal window
 *     BEFORE completion, anchored at completedAt. Nothing straddles completion.
 *   - We wait until the full post-completion window has elapsed. Until then, and
 *     whenever the data is too thin, the outcome is "inconclusive", never a lift.
 *
 * Attribution is still site-wide aggregate, so every verdict says so; it is
 * directional, not proof. Runs only inside a collection/refresh pass.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

import { deltaPct } from "./connectors.mjs";

/**
 * metric id -> how to read it from a connector's matched baseline, and which
 * direction counts as improvement. All of these come from matchedBaseline, so a
 * single anchored call yields both the post (current) and pre (prior) window.
 */
export const METRIC_READERS = {
  "ga4.sessions": { connector: "ga4", metric: "sessions", label: "sessions", higherIsBetter: true },
  "ga4.conversions": { connector: "ga4", metric: "conversions", label: "conversions", higherIsBetter: true },
  "search-console.clicks": { connector: "searchConsole", metric: "clicks", label: "organic clicks", higherIsBetter: true },
  "search-console.position": { connector: "searchConsole", metric: "position", label: "avg position", higherIsBetter: false },
  "stripe.revenue": { connector: "stripe", metric: "revenue", label: "net revenue", higherIsBetter: true },
  "stripe.aov": { connector: "stripe", metric: "aov", label: "average order value", higherIsBetter: true },
  "stripe.refundRate": { connector: "stripe", metric: "refundRate", label: "refund rate", higherIsBetter: false },
};

/**
 * Classify a pre->post move. `higherIsBetter` flips direction for metrics like
 * refund rate and search position, where a decrease is the win.
 */
export function classifyDelta({ before, after, sampleSize, minSample, threshold = 5, higherIsBetter = true }) {
  if (!(sampleSize >= minSample)) {
    return { outcome: "inconclusive", reason: `sample ${sampleSize} < ${minSample}; inadequate data` };
  }
  const delta = deltaPct(after, before);
  if (delta == null) return { outcome: "inconclusive", reason: "no pre-completion baseline to compare", delta };
  const improvement = higherIsBetter ? delta : -delta;
  if (Math.abs(delta) < threshold) return { outcome: "no-change", reason: `${delta}% vs the pre-completion window (within noise)`, delta };
  if (improvement > 0) return { outcome: "worked", reason: `improved ${Math.abs(delta)}% vs the pre-completion window`, delta };
  return { outcome: "worse", reason: `worsened ${Math.abs(delta)}% vs the pre-completion window`, delta };
}

function completedKey(fp) {
  return `outcome.completedAt.${fp}`;
}

/**
 * Finalize outcomes for completed measurable cards. Returns a summary; never
 * throws on a single connector error.
 */
export async function computeOutcomes({ store, connectors = {}, days = 28, minSample = 100, now = new Date() }) {
  const summary = { marked: 0, finalized: 0, waiting: 0, skipped: 0, errors: [] };
  const cards = store.listCards().filter((c) => {
    const metric = c.evidence?.metric;
    return metric && METRIC_READERS[metric] && c.status === "done" && c.dedupeFingerprint;
  });

  for (const card of cards) {
    const reader = METRIC_READERS[card.evidence.metric];
    const connector = connectors[reader.connector];
    if (!connector) {
      summary.skipped += 1;
      continue;
    }

    // Record when this card first became done; that anchors the measurement.
    const key = completedKey(card.dedupeFingerprint);
    let completedAt = store.getMeta(key)?.value;
    if (!completedAt) {
      completedAt = now.toISOString();
      store.setMeta(key, completedAt);
      summary.marked += 1;
    }

    const anchorMs = new Date(completedAt).getTime() + days * DAY_MS;
    if (now.getTime() < anchorMs) {
      // Post-completion window is still accumulating: inconclusive, no lift.
      const daysLeft = Math.ceil((anchorMs - now.getTime()) / DAY_MS);
      store.setOutcome(card.id, {
        outcome: "inconclusive",
        outcomeNote: `${reader.label}: waiting for the post-completion window (~${daysLeft} day(s) left). No lift is credited before then.`.slice(0, 280),
      });
      summary.waiting += 1;
      continue;
    }

    // Full post window elapsed: compare post vs pre, anchored at completion.
    let baseline;
    try {
      baseline = await connector.matchedBaseline(days, new Date(anchorMs));
    } catch (e) {
      summary.errors.push(`${card.evidence.metric}: ${e.message}`);
      continue;
    }
    const m = baseline.metrics?.[reader.metric];
    if (!m) {
      summary.skipped += 1;
      continue;
    }
    const verdict = classifyDelta({
      before: m.prior,
      after: m.current,
      sampleSize: baseline.sampleSize,
      minSample,
      higherIsBetter: reader.higherIsBetter,
    });
    const note =
      `${reader.label}: pre-completion ${m.prior} -> post-completion ${m.current} (${verdict.reason}). ` +
      `Site-wide aggregate over a ${days}-day window after completion; attribution to this card alone is not certain.`;
    store.setOutcome(card.id, { outcome: verdict.outcome, outcomeNote: note.slice(0, 280) });
    summary.finalized += 1;
  }

  return summary;
}
