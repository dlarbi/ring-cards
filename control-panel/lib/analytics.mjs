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

/** Confidence from how much data backs a signal. */
function sampleConfidence(sampleSize, minSample) {
  if (!sampleSize) return "insufficient-data";
  if (sampleSize < minSample) return "low";
  if (sampleSize < minSample * 5) return "medium";
  return "high";
}

/** Build one action card. Every card names a specific task, target and metric. */
function actionCard({ title, category, target, action, metric, rationale, facts, assumptions = [], critique, confidence, priority, source, window, kind = "manual" }) {
  return {
    title: title.slice(0, 120),
    kind,
    category,
    origin: ["measured"],
    rationale: rationale.slice(0, 4000),
    evidence: {
      facts: facts.map((f) => String(f).slice(0, 400)).slice(0, 12),
      assumptions,
      critique,
      ...(metric ? { metric } : {}),
      source,
      window,
      dataState: "measured",
    },
    confidence,
    priorityScore: priorityScore({ confidence, priority }),
    dedupeFingerprint: fingerprint(category, target, "measured", action),
  };
}

/**
 * A short, non-actionable "not enough data" note for a connector that is
 * connected but whose window is thin or empty. We never turn thin/stale data
 * into an action claim; this card explains the silence instead.
 */
function thinDataCard({ source, category, sampleLabel, sampleSize, days, window }) {
  return actionCard({
    title: `${source}: not enough ${sampleLabel} yet to recommend an action`,
    category,
    target: `${source}-insufficient-data`,
    action: "await-more-data",
    rationale: `${source} is connected, but the last ${days} days hold only ${sampleSize} ${sampleLabel}. That is too thin to attribute a change or justify a specific action, so no recommendation is made yet. Revisit once volume builds.`,
    facts: [`${sampleSize} ${sampleLabel} in the last ${days} days`],
    critique: "This is a data-sufficiency note, not a recommendation; it makes no claim about what to change.",
    confidence: "insufficient-data",
    priority: "later",
    source,
    window,
  });
}

const pct = (n) => `${n}%`;

/** GA4 action cards: the weakest funnel step, a channel gap, a landing-page gap. */
async function ga4Cards({ connectors, days, minSample, now }) {
  const cards = [];
  const funnel = await connectors.ga4.funnel(days, now);
  const sessions = funnel.sampleSize;
  const window = funnel.window;

  // Thin/stale: too few sessions to attribute anything. No action claim.
  if (sessions < minSample) {
    cards.push(thinDataCard({ source: "GA4", category: "analytics", sampleLabel: "sessions", sampleSize: sessions, days, window }));
    return cards;
  }

  const hasEcommerce = funnel.metrics.addToCarts > 0 || funnel.metrics.checkouts > 0 || funnel.metrics.purchases > 0;
  if (!hasEcommerce) {
    // Sessions exist but no funnel events: the specific task is instrumentation.
    cards.push(
      actionCard({
        title: "Instrument GA4 ecommerce events so the funnel is measurable",
        category: "analytics",
        target: "ga4-ecommerce-events",
        action: "instrument-ecommerce",
        rationale: `GA4 recorded ${sessions} sessions in the last ${days} days but zero add_to_cart, begin_checkout or purchase events. Add the GA4 ecommerce events so drop-off between steps can be measured and acted on.`,
        facts: [`${sessions} sessions, 0 add_to_cart / begin_checkout / purchase events in ${days} days`],
        critique: "The events may exist under custom names; confirm the GA4 event taxonomy before wiring new tags.",
        confidence: sampleConfidence(sessions, minSample),
        priority: "now",
        source: "ga4",
        window,
        kind: "code",
      }),
    );
    return cards;
  }

  // Weakest measured funnel step (lowest step rate among steps with real volume).
  const measurable = funnel.steps.filter((s) => s.rate != null && s.a >= Math.max(10, Math.round(minSample / 10)));
  const weakest = measurable.sort((a, b) => a.rate - b.rate)[0];
  if (weakest) {
    cards.push(
      actionCard({
        title: `Lift the ${weakest.from} to ${weakest.to} step (only ${pct(weakest.rate)} continue)`,
        category: "cro",
        target: `funnel-${weakest.from}-${weakest.to}`,
        action: `improve-${weakest.to}`,
        metric: "ga4.conversions",
        rationale: `In the GA4 funnel, ${weakest.b} of ${weakest.a} ${weakest.from} reached ${weakest.to} (${pct(weakest.rate)}) over ${days} days. This is the weakest step, so a fix here moves the most qualified buyers downstream. Target the ${weakest.to} step specifically (the page/interaction where ${weakest.from} drop off).`,
        facts: [
          `${weakest.from} -> ${weakest.to}: ${weakest.b}/${weakest.a} = ${pct(weakest.rate)}`,
          `Funnel over ${days} days: ${funnel.metrics.sessions} sessions, ${funnel.metrics.addToCarts} add-to-cart, ${funnel.metrics.checkouts} checkout, ${funnel.metrics.purchases} purchase`,
        ],
        critique: "A low step rate can reflect intent mix, not just UX; confirm against the specific page before a redesign.",
        confidence: sampleConfidence(weakest.a, Math.max(10, Math.round(minSample / 10))),
        priority: "now",
        source: "ga4",
        window,
      }),
    );
  }

  // Channel gap: a high-traffic channel converting below the site rate.
  try {
    const ch = await connectors.ga4.byChannel(days, now);
    const siteCvr = funnel.metrics.sessions > 0 ? (funnel.metrics.purchases / funnel.metrics.sessions) * 100 : 0;
    const laggard = ch.rows
      .filter((r) => r.sessions >= Math.max(minSample / 2, 20))
      .filter((r) => r.cvr < siteCvr * 0.6)
      .sort((a, b) => b.sessions - a.sessions)[0];
    if (laggard) {
      cards.push(
        actionCard({
          title: `Fix conversion for ${laggard.channel} traffic (${pct(laggard.cvr)} vs site ${pct(Number(siteCvr.toFixed(2)))})`,
          category: "cro",
          target: `channel-${laggard.channel}`,
          action: "improve-channel-conversion",
          rationale: `${laggard.channel} sent ${laggard.sessions} sessions in ${days} days but converts at ${pct(laggard.cvr)}, well below the site's ${pct(Number(siteCvr.toFixed(2)))}. Align the landing experience and offer to what this channel's visitors expect.`,
          facts: [
            `${laggard.channel}: ${laggard.sessions} sessions, ${laggard.purchases} purchases, ${pct(laggard.cvr)} CVR`,
            `Site CVR ${pct(Number(siteCvr.toFixed(2)))}`,
          ],
          critique: "Channel CVR gaps can be intent-driven (e.g. top-of-funnel social); verify the landing pages this channel hits.",
          confidence: sampleConfidence(laggard.sessions, Math.max(minSample / 2, 20)),
          priority: "next",
          source: "ga4",
          window,
        }),
      );
    }
  } catch (e) {
    cards.push({ __error: `ga4.byChannel: ${e.message}` });
  }

  // Landing-page gap: a high-traffic entry page converting poorly.
  try {
    const lp = await connectors.ga4.byLandingPage(days, now);
    const page = lp.rows
      .filter((r) => r.sessions >= Math.max(minSample / 2, 20) && r.page && r.page !== "(not set)")
      .sort((a, b) => b.sessions - a.sessions)
      .filter((r) => r.cvr < 1)[0];
    if (page) {
      cards.push(
        actionCard({
          title: `Improve the landing page ${page.page} (${page.sessions} sessions, ${pct(page.cvr)} CVR)`,
          category: "cro",
          target: `landing-${page.page}`,
          action: "improve-landing-conversion",
          rationale: `${page.page} is a top entry page with ${page.sessions} sessions but only ${pct(page.cvr)} conversion over ${days} days. Tighten its above-the-fold offer, proof and primary call to action.`,
          facts: [`${page.page}: ${page.sessions} sessions, ${page.purchases} purchases, ${pct(page.cvr)} CVR`],
          critique: "Entry-page CVR depends on the mix of queries that land here; check Search Console for this page too.",
          confidence: sampleConfidence(page.sessions, Math.max(minSample / 2, 20)),
          priority: "next",
          source: "ga4",
          window,
        }),
      );
    }
  } catch (e) {
    cards.push({ __error: `ga4.byLandingPage: ${e.message}` });
  }

  return cards;
}

/** Search Console action cards: striking-distance queries and weak pages. */
async function searchConsoleCards({ connectors, days, minSample, now }) {
  const cards = [];
  const base = await connectors.searchConsole.matchedBaseline(days, now);
  const window = base.window;
  const impressions = base.metrics.impressions.current;
  const minImpr = Math.max(20, Math.round(minSample / 5));

  if (impressions < minImpr) {
    cards.push(thinDataCard({ source: "Search Console", category: "seo", sampleLabel: "impressions", sampleSize: impressions, days, window }));
    return cards;
  }

  const queries = await connectors.searchConsole.queryOpportunities(days, now, { minImpressions: minImpr, topN: 3 });
  for (const q of queries) {
    cards.push(
      actionCard({
        title: `Win the query "${q.query}" (position ${q.position.toFixed(1)}, ${q.impressions} impressions)`,
        category: "seo",
        target: `query-${q.query}`,
        action: "capture-striking-distance-query",
        rationale: `"${q.query}" already earns ${q.impressions} impressions at position ${q.position.toFixed(1)} but only ${pct((q.ctr * 100).toFixed(1))} CTR and ${q.clicks} clicks over ${days} days. It is in striking distance: strengthen the best-matching page's title, copy and internal links for this query to convert existing impressions into clicks.`,
        facts: [
          `"${q.query}": ${q.impressions} impressions, ${q.clicks} clicks, ${pct((q.ctr * 100).toFixed(1))} CTR, position ${q.position.toFixed(1)}`,
        ],
        critique: "Confirm which page ranks for this query; do not create a new page if an existing one already targets the intent.",
        confidence: sampleConfidence(q.impressions, minImpr),
        priority: "next",
        source: "search-console",
        window,
      }),
    );
  }

  const pages = await connectors.searchConsole.pageOpportunities(days, now, { minImpressions: minImpr, topN: 2 });
  for (const p of pages) {
    cards.push(
      actionCard({
        title: `Strengthen the page ${p.page} (position ${p.position.toFixed(1)}, ${p.impressions} impressions)`,
        category: "seo",
        target: `page-${p.page}`,
        action: "strengthen-ranking-page",
        rationale: `${p.page} earns ${p.impressions} impressions at position ${p.position.toFixed(1)} with ${p.clicks} clicks over ${days} days. Improve its title/meta, on-page copy and internal links to climb and win more of the impressions it already has.`,
        facts: [`${p.page}: ${p.impressions} impressions, ${p.clicks} clicks, position ${p.position.toFixed(1)}`],
        critique: "Position is an average across queries for the page; the biggest win may be one query, not the whole page.",
        confidence: sampleConfidence(p.impressions, minImpr),
        priority: "next",
        source: "search-console",
        window,
      }),
    );
  }

  return cards;
}

/** Stripe action cards: AOV lift and refund-rate investigation (not gross only). */
async function stripeCards({ connectors, days, minSample, now }) {
  const cards = [];
  const b = await connectors.stripe.matchedBaseline(days, now);
  const window = b.window;
  const orders = b.metrics.orders.current;
  const minOrders = Math.max(10, Math.round(minSample / 10));

  if (orders < minOrders) {
    cards.push(thinDataCard({ source: "Stripe", category: "revenue", sampleLabel: "orders", sampleSize: orders, days, window }));
    return cards;
  }

  const aov = b.current.aov;
  const aovDelta = b.metrics.aov.deltaPct;
  cards.push(
    actionCard({
      title: `Lift average order value (currently $${aov.toFixed(2)})`,
      category: "revenue",
      target: "aov",
      action: "lift-aov",
      metric: "stripe.aov",
      rationale: `Across ${orders} orders in ${days} days the average order value is $${aov.toFixed(2)} (${deltaPhrase(aovDelta)}). Add a grounded bundle or add-on (e.g. a second print or a frame upgrade) to raise AOV without buying more traffic.`,
      facts: [
        `AOV $${aov.toFixed(2)} over ${orders} orders (${deltaPhrase(aovDelta)})`,
        `Net revenue $${b.current.revenue.toFixed(2)}, gross $${b.current.gross.toFixed(2)} in ${days} days`,
      ],
      assumptions: b.sampled ? ["Totals are a lower bound: the charge list hit the page cap."] : [],
      critique: "AOV moves with product mix and promotions; confirm the bundle fits the catalog before building it.",
      confidence: sampleConfidence(orders, minOrders),
      priority: "next",
      source: "stripe",
      window,
    }),
  );

  const refundRate = b.current.refundRate;
  if (refundRate >= 5) {
    cards.push(
      actionCard({
        title: `Investigate the ${pct(refundRate)} refund rate (${b.current.refundCount} of ${orders} orders)`,
        category: "revenue",
        target: "refund-rate",
        action: "reduce-refunds",
        metric: "stripe.refundRate",
        rationale: `${b.current.refundCount} of ${orders} orders were refunded ($${b.current.refundAmount.toFixed(2)}) in ${days} days, a ${pct(refundRate)} rate (${deltaPhrase(b.metrics.refundRate.deltaPct)}). Review sizing/shipping/quality or the specific SKUs driving refunds and fix the root cause.`,
        facts: [
          `Refund rate ${pct(refundRate)}: ${b.current.refundCount}/${orders} orders`,
          `Refunded $${b.current.refundAmount.toFixed(2)} of gross $${b.current.gross.toFixed(2)}`,
        ],
        critique: "Refund reasons are not in this aggregate; confirm the cause (sizing, damage, delay) before acting.",
        confidence: sampleConfidence(orders, minOrders),
        priority: "now",
        source: "stripe",
        window,
      }),
    );
  }

  return cards;
}

/**
 * Build measured ACTION cards from the live connectors. Each card names a
 * specific task, target and metric drawn from real aggregate data; it is never
 * a bare status report. Thin or empty windows yield a "not enough data" note,
 * never an action claim. Never throws on a single connector error.
 */
export async function measuredSignalCards({ connectors, days = 28, minSample = 100, now = new Date() }) {
  const cards = [];
  const errors = [];
  const run = async (name, fn) => {
    if (!connectors[name === "search-console" ? "searchConsole" : name]) return;
    try {
      const produced = await fn({ connectors, days, minSample, now });
      for (const c of produced) {
        if (c.__error) errors.push(c.__error);
        else cards.push(c);
      }
    } catch (e) {
      errors.push(`${name}: ${e.message}`);
    }
  };
  await run("ga4", ga4Cards);
  await run("search-console", searchConsoleCards);
  await run("stripe", stripeCards);
  return { cards, errors };
}
