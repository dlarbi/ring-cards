import { envValue } from "./config.mjs";
import { fingerprint, priorityScore } from "./ranking.mjs";

/**
 * Report the state of every data source without making any network call. We
 * report whether a credential is configured locally, not whether it works; a
 * real connection test is a separate, explicit action. States are honest:
 *   connected    - data is available from the repo right now
 *   configured   - a credential is present locally but unverified here
 *   needs-access  - no credential / account yet; nothing is assumed
 */
export function sourceStates(pack, tests = {}) {
  // A configured credential resolves to "configured" until a real connection
  // test runs; the test result (stored in meta) promotes it to "connected" or
  // demotes it to "error". No network call happens here.
  const resolve = (name, test) => {
    if (!envValue(name)) return "needs-access";
    if (test?.ok === true) return "connected";
    if (test?.ok === false) return "error";
    return "configured";
  };
  const testDetail = (test) =>
    test?.ok === true
      ? ` Last test OK${test.at ? ` (${test.at})` : ""}.`
      : test?.ok === false
        ? ` Last test FAILED: ${test.detail || "unknown error"}.`
        : "";
  return [
    {
      id: "catalog",
      label: "Shop catalog + pages (repo)",
      state: pack.available.posters ? "connected" : "needs-access",
      detail: pack.available.posters
        ? `${pack.catalog.coverCount} covers, ${pack.collections.length} collections, ${pack.routes.length} routes`
        : "Could not read src/data from the shop repo.",
    },
    {
      id: "ga4",
      label: "GA4 (sessions, funnel)",
      state: resolve("GA4_PROPERTY_ID", tests.ga4),
      detail:
        (envValue("GA4_PROPERTY_ID")
          ? "Property id + service account set; aggregate Data API read."
          : "Needs a GA4 Data API service account and property id. No data assumed.") + testDetail(tests.ga4),
    },
    {
      id: "search-console",
      label: "Search Console (queries, CTR, position)",
      state: resolve("SEARCH_CONSOLE_SITE", tests["search-console"]),
      detail:
        (envValue("SEARCH_CONSOLE_SITE")
          ? "Site + service account set; aggregate Search Analytics read."
          : "Needs Search Console API access. SEO figures stay assumption-only until connected.") +
        testDetail(tests["search-console"]),
    },
    {
      id: "stripe",
      label: "Stripe (orders, revenue, refunds)",
      state: resolve("STRIPE_READONLY_KEY", tests.stripe),
      detail:
        (envValue("STRIPE_READONLY_KEY")
          ? "Read-only key set; aggregate succeeded-charge totals."
          : "Needs a restricted read-only Stripe key. No sales totals assumed.") + testDetail(tests.stripe),
    },
    {
      id: "feeds-live",
      label: "Live product feeds",
      state: "needs-build",
      detail:
        pack.catalog.expectedFeedItems != null
          ? `Catalog expects ${pack.catalog.expectedFeedItems} feed items; the live count needs a build or live fetch, not done in a routine read.`
          : "Catalog unreadable; cannot compute expected feed items.",
    },
  ];
}

/**
 * Deterministic, genuinely-true cards derived from the repo alone (Engine A).
 * These never invent analytics; where live data is missing they say so and
 * carry data_state "no-data" with insufficient-data confidence.
 */
export function measuredCards(pack) {
  const cards = [];
  if (pack.catalog.expectedFeedItems != null) {
    const target = "live-feed-parity";
    const c = pack.catalog;
    const evidence = {
      facts: [
        `${c.coverCount} covers x ${c.variantsPerCover} variants = ${c.catalogFeedItems} catalog items` +
          (c.offerFeedItems ? ` plus ${c.offerFeedItems} offer-lander items` : ""),
        `Expected feed items: ${c.expectedFeedItems} (matches src/lib/feed.ts: POSTERS x VARIANTS + LANDERS)`,
      ],
      assumptions: [],
      critique:
        "The expected count is computed from the catalog source; the live feeds could differ only if a build is stale.",
      metric: "feed_item_count",
      source: "repo:src/data + src/lib/feed.ts",
      dataState: "no-data",
      window: "n/a (needs a build or live fetch)",
    };
    cards.push({
      title: "Confirm live feed item count matches the catalog",
      kind: "manual",
      category: "catalog",
      origin: ["measured"],
      rationale:
        "Catalog, feeds and structured data all read from src/data, so a stale build can drift. Verify the live feed count against the catalog expectation after any catalog change.",
      evidence,
      confidence: "insufficient-data",
      priorityScore: priorityScore({ confidence: "insufficient-data", priority: "later" }),
      dedupeFingerprint: fingerprint("catalog", target, "measured"),
    });
  }
  return cards;
}
