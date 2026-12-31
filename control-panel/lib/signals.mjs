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
export function sourceStates(pack) {
  const cred = (name) => (envValue(name) ? "configured" : "needs-access");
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
      state: envValue("GA4_PROPERTY_ID") ? "configured" : "needs-access",
      detail: envValue("GA4_PROPERTY_ID")
        ? "Property id set; Data API read is unverified here."
        : "Needs a GA4 Data API service account and property id. No data assumed.",
    },
    {
      id: "search-console",
      label: "Search Console (queries, CTR, position)",
      state: cred("SEARCH_CONSOLE_SITE"),
      detail: envValue("SEARCH_CONSOLE_SITE")
        ? "Site set; API read is unverified here."
        : "Needs Search Console API access. SEO figures stay assumption-only until connected.",
    },
    {
      id: "stripe",
      label: "Stripe (orders, revenue, refunds)",
      state: cred("STRIPE_READONLY_KEY"),
      detail: envValue("STRIPE_READONLY_KEY")
        ? "Read-only key set; API read is unverified here."
        : "Needs a restricted read-only Stripe key. No sales totals assumed.",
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
