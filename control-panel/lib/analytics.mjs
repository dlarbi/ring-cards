import { readFileSync } from "node:fs";
import { createGoogleTokenProvider, loadServiceAccount } from "./oauth.mjs";
import { createGa4Connector, createSearchConsoleConnector, createStripeConnector } from "./connectors.mjs";
import { fingerprint, priorityScore } from "./ranking.mjs";

/**
 * Assemble the configured read-only connectors. Returns only the connectors
 * whose credentials are present; absence is honest, not an error. `fetchImpl`
 * is injectable so tests use fixtures. Nothing is called here.
 */
export function buildConnectors(cfg, { fetchImpl = fetch } = {}) {
  const connectors = {};
  const serviceAccount = loadServiceAccount({
    inlineJson: cfg.googleServiceAccountJson,
    filePath: cfg.googleServiceAccountPath,
    readFileSync,
  });
  const tokenProvider = serviceAccount ? createGoogleTokenProvider({ credentials: serviceAccount, fetchImpl }) : null;

  if (cfg.ga4PropertyId && tokenProvider) {
    connectors.ga4 = createGa4Connector({ propertyId: cfg.ga4PropertyId, tokenProvider, fetchImpl });
  }
  if (cfg.searchConsoleSite && tokenProvider) {
    connectors.searchConsole = createSearchConsoleConnector({ siteUrl: cfg.searchConsoleSite, tokenProvider, fetchImpl });
  }
  if (cfg.stripeReadonlyKey) {
    connectors.stripe = createStripeConnector({ apiKey: cfg.stripeReadonlyKey, fetchImpl });
  }
  return { connectors, hasGoogleCreds: !!serviceAccount };
}

/** Human sentence for a matched metric delta. */
function deltaPhrase(delta) {
  if (delta == null) return "no prior-period baseline";
  if (delta === 0) return "flat vs the prior period";
  return `${delta > 0 ? "up" : "down"} ${Math.abs(delta)}% vs the prior period`;
}

/** Confidence from how much data backs a baseline. */
function baselineConfidence(sampleSize, minSample) {
  if (!sampleSize) return "insufficient-data";
  if (sampleSize < minSample) return "low";
  if (sampleSize < minSample * 5) return "medium";
  return "high";
}

/**
 * Turn each connector's matched baseline into a measured card with real
 * aggregate numbers. These are genuine (not hypothetical) and carry the metric,
 * window and sample size so the outcome engine can recompute before/after.
 */
export async function matchedBaselineCards({ connectors, days = 28, minSample = 100, now = new Date() }) {
  const cards = [];
  const errors = [];

  if (connectors.ga4) {
    try {
      const b = await connectors.ga4.matchedBaseline(days, now);
      const s = b.metrics.sessions;
      const conv = b.metrics.conversions;
      const confidence = baselineConfidence(b.sampleSize, minSample);
      cards.push({
        title: `Sessions ${deltaPhrase(s.deltaPct)} (GA4)`,
        kind: "manual",
        category: "analytics",
        origin: ["measured"],
        rationale:
          `GA4 ${b.window.days}-day window: ${s.current} sessions (prior ${s.prior}), ` +
          `${conv.current} conversions (prior ${conv.prior}). Investigate what moved and whether it is worth acting on.`,
        evidence: {
          facts: [
            `Sessions ${s.current} vs ${s.prior} (${deltaPhrase(s.deltaPct)})`,
            `Conversions ${conv.current} vs ${conv.prior} (${deltaPhrase(conv.deltaPct)})`,
          ],
          assumptions: [],
          critique: confidence === "low" || confidence === "insufficient-data"
            ? "Traffic is low, so period-over-period moves can be noise."
            : "Aggregate only; segment before acting.",
          metric: "ga4.sessions",
          source: "ga4",
          window: b.window,
          dataState: "measured",
          baseline: { current: s.current, prior: s.prior, window: b.window },
        },
        confidence,
        priorityScore: priorityScore({ confidence, priority: "next" }),
        dedupeFingerprint: fingerprint("analytics", "ga4-sessions", "measured"),
      });
    } catch (e) {
      errors.push(`ga4: ${e.message}`);
    }
  }

  if (connectors.searchConsole) {
    try {
      const b = await connectors.searchConsole.matchedBaseline(days, now);
      const clicks = b.metrics.clicks;
      const pos = b.metrics.position;
      const confidence = baselineConfidence(b.sampleSize, minSample);
      cards.push({
        title: `Organic clicks ${deltaPhrase(clicks.deltaPct)} (Search Console)`,
        kind: "manual",
        category: "seo",
        origin: ["measured"],
        rationale:
          `Search Console ${b.window.days}-day window: ${clicks.current} clicks (prior ${clicks.prior}), ` +
          `avg position ${pos.current.toFixed(1)} (prior ${pos.prior.toFixed(1)}).`,
        evidence: {
          facts: [
            `Clicks ${clicks.current} vs ${clicks.prior} (${deltaPhrase(clicks.deltaPct)})`,
            `Impressions ${b.metrics.impressions.current} vs ${b.metrics.impressions.prior}`,
            `Avg position ${pos.current.toFixed(1)} vs ${pos.prior.toFixed(1)}`,
          ],
          assumptions: [],
          critique: "Aggregate site totals; drill into queries/pages before acting.",
          metric: "search-console.clicks",
          source: "search-console",
          window: b.window,
          dataState: "measured",
          baseline: { current: clicks.current, prior: clicks.prior, window: b.window },
        },
        confidence,
        priorityScore: priorityScore({ confidence, priority: "next" }),
        dedupeFingerprint: fingerprint("seo", "sc-clicks", "measured"),
      });
    } catch (e) {
      errors.push(`search-console: ${e.message}`);
    }
  }

  if (connectors.stripe) {
    try {
      const b = await connectors.stripe.matchedBaseline(days, now);
      const rev = b.metrics.revenue;
      const orders = b.metrics.orders;
      const confidence = baselineConfidence(b.sampleSize, Math.max(10, Math.round(minSample / 10)));
      cards.push({
        title: `Revenue ${deltaPhrase(rev.deltaPct)} (Stripe)`,
        kind: "manual",
        category: "revenue",
        origin: ["measured"],
        rationale:
          `Stripe ${b.window.days}-day window: ${orders.current} orders (prior ${orders.prior}), ` +
          `$${rev.current.toFixed(2)} revenue (prior $${rev.prior.toFixed(2)}).` +
          (b.sampled ? " Sampled (hit the page cap); treat as a lower bound." : ""),
        evidence: {
          facts: [
            `Orders ${orders.current} vs ${orders.prior} (${deltaPhrase(orders.deltaPct)})`,
            `Revenue $${rev.current.toFixed(2)} vs $${rev.prior.toFixed(2)} (${deltaPhrase(rev.deltaPct)})`,
          ],
          assumptions: b.sampled ? ["Revenue is a lower bound: more pages than the cap exist."] : [],
          critique: "Aggregate succeeded charges only; refunds netted out.",
          metric: "stripe.revenue",
          source: "stripe",
          window: b.window,
          dataState: "measured",
          baseline: { current: rev.current, prior: rev.prior, window: b.window },
        },
        confidence,
        priorityScore: priorityScore({ confidence, priority: "next" }),
        dedupeFingerprint: fingerprint("revenue", "stripe-revenue", "measured"),
      });
    } catch (e) {
      errors.push(`stripe: ${e.message}`);
    }
  }

  return { cards, errors };
}
