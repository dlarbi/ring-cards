/**
 * Gather the live inputs for a recommendation pass: matched-baseline measured
 * cards from the configured connectors, a compact analytics summary and top
 * search queries for the model prompt, and rendered journey pages from a
 * running shop. Everything here makes network calls, so it is only ever called
 * explicitly from the collector or a user-triggered refresh, never on import or
 * server startup. `fetchImpl`/`now`/`sleep` are injectable for tests.
 */
import { buildConnectors, measuredSignalCards } from "./analytics.mjs";
import { fetchRenderedPages, journeyRoutes } from "./render.mjs";
import { fetchFeedCounts, feedParityCard, pageSeoCards } from "./sitechecks.mjs";

/**
 * @param {object} args
 * @param {object} args.cfg - resolved connector config (ids, keys, paths, windows).
 * @param {object} args.pack - the context pack (for journey routes).
 */
export async function gatherLiveInputs({ cfg = {}, pack, fetchImpl = fetch, now = new Date(), sleep } = {}) {
  const result = {
    measuredExtra: [],
    rendered: null,
    analytics: null,
    searchConsole: null,
    sources: {},
    errors: [],
  };

  const { connectors } = buildConnectors(cfg, { fetchImpl });
  const days = cfg.baselineWindowDays ?? 28;
  const minSample = cfg.minOutcomeSampleSize ?? 100;

  if (Object.keys(connectors).length) {
    const { cards, errors } = await measuredSignalCards({ connectors, days, minSample, now });
    result.measuredExtra.push(...cards);
    result.errors.push(...errors);
    // Compact, citable analytics summary for the ecommerce prompt (the specific
    // action facts, not a vanity total).
    const analytics = cards
      .filter((c) => ["ga4", "stripe"].includes(c.evidence?.source) && c.evidence?.facts?.length)
      .map((c) => ({ task: c.title, facts: c.evidence.facts }));
    if (analytics.length) result.analytics = analytics;
  }

  // Search Console top queries are real demand the SEO engine may cite.
  if (connectors.searchConsole) {
    try {
      result.searchConsole = { topQueries: await connectors.searchConsole.topQueries(days, now) };
    } catch (e) {
      result.errors.push(`search-console-queries: ${e.message}`);
    }
  }

  // Rendered pages: opt-in via SHOP_BASE_URL. Sequential + capped.
  if (cfg.shopBaseUrl) {
    result.rendered = await fetchRenderedPages({
      baseUrl: cfg.shopBaseUrl,
      routes: journeyRoutes(pack),
      fetchImpl,
      sleep,
    });
    if (result.rendered.errors?.length) result.errors.push(...result.rendered.errors.map((e) => `render ${e}`));

    // Page SEO checks from the rendered sample (no extra requests).
    result.measuredExtra.push(...pageSeoCards(result.rendered));

    // Live feed parity: exactly two feed reads, compared to the catalog.
    try {
      const feedCounts = await fetchFeedCounts({ baseUrl: cfg.shopBaseUrl, fetchImpl });
      if (feedCounts.errors?.length) result.errors.push(...feedCounts.errors);
      const card = feedParityCard({ feedCounts, expectedFeedItems: pack?.catalog?.expectedFeedItems ?? null });
      if (card) result.measuredExtra.push(card);
    } catch (e) {
      result.errors.push(`feeds: ${e.message}`);
    }
  }

  return result;
}

/** Run a single connector's connection test. Returns a stored-test shape. */
export async function testConnector({ id, cfg, fetchImpl = fetch }) {
  const { connectors } = buildConnectors(cfg, { fetchImpl });
  const connector = connectors[id] || (id === "search-console" ? connectors.searchConsole : null);
  if (!connector) {
    return { ok: false, at: new Date().toISOString(), detail: "Not configured. Set the credentials first." };
  }
  try {
    const res = await connector.test();
    return { ok: true, at: new Date().toISOString(), detail: res.detail || "Reachable." };
  } catch (e) {
    return { ok: false, at: new Date().toISOString(), detail: e.message };
  }
}
