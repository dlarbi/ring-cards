/**
 * Live, capped checks against a running shop (SHOP_BASE_URL) that turn standing
 * "needs a build" placeholders into real, specific actions:
 *   - feed parity: read the two product feeds (Google + Pinterest) ONCE each and
 *     compare the live item counts to the catalog expectation. Exactly two feed
 *     reads, no payment calls.
 *   - page SEO: from the already-fetched rendered sample, flag concrete on-page
 *     issues (missing/short title, missing meta description, missing/duplicate H1).
 * Both produce action cards with a specific target and the measured facts.
 * `fetchImpl` is injectable so tests use fixtures; nothing runs on import.
 */
import { fingerprint, priorityScore } from "./ranking.mjs";

export const GOOGLE_FEED_PATH = "/feeds/google.xml";
export const PINTEREST_FEED_PATH = "/feeds/pinterest.xml";

function countItems(xml) {
  const m = String(xml || "").match(/<item\b/g);
  return m ? m.length : 0;
}

/** Read both product feeds once each (two reads total) and count their items. */
export async function fetchFeedCounts({ baseUrl, fetchImpl = fetch }) {
  const reads = [
    { channel: "google", path: GOOGLE_FEED_PATH },
    { channel: "pinterest", path: PINTEREST_FEED_PATH },
  ];
  const feeds = {};
  const errors = [];
  for (const r of reads) {
    try {
      const res = await fetchImpl(new URL(r.path, baseUrl).toString(), { headers: { accept: "application/xml" } });
      const xml = await res.text();
      feeds[r.channel] = { ok: res.status >= 200 && res.status < 400, status: res.status, items: countItems(xml) };
    } catch (e) {
      feeds[r.channel] = { ok: false, status: 0, items: 0 };
      errors.push(`feed ${r.channel}: ${e.message}`);
    }
  }
  return { feeds, errors };
}

/**
 * One card comparing the live feed item counts to the catalog expectation.
 * Mismatch -> an actionable rebuild/republish task; match -> a verified measured
 * card. Returns null when neither feed could be read.
 */
export function feedParityCard({ feedCounts, expectedFeedItems }) {
  if (expectedFeedItems == null) return null;
  const google = feedCounts.feeds?.google;
  const pinterest = feedCounts.feeds?.pinterest;
  const readable = [google, pinterest].filter((f) => f && f.ok);
  if (!readable.length) return null;

  const facts = [];
  if (google) facts.push(`Google feed: ${google.ok ? `${google.items} items` : `unreachable (HTTP ${google.status})`}`);
  if (pinterest) facts.push(`Pinterest feed: ${pinterest.ok ? `${pinterest.items} items` : `unreachable (HTTP ${pinterest.status})`}`);
  facts.push(`Catalog expects ${expectedFeedItems} items (POSTERS x VARIANTS + LANDERS)`);

  const mismatch = readable.find((f) => f.items !== expectedFeedItems);
  // Same identity as the repo-only feed-parity card, so when the shop is running
  // this live result supersedes the standing "needs a build" expectation rather
  // than sitting beside it as a second card.
  const common = {
    category: "catalog",
    target: "live-feed-parity",
    source: "shop-feeds",
    origin: ["measured"],
    kind: "manual",
    evidence: { facts, dataState: "measured", source: "shop-feeds" },
  };

  if (mismatch) {
    const confidence = "high";
    return {
      title: `Republish the product feeds: live count differs from the catalog (${expectedFeedItems} expected)`,
      ...common,
      rationale: `A live feed read returned a different item count than the catalog expects (${expectedFeedItems}). A stale or partial feed hides or misprices products in Google/Pinterest. Rebuild and republish the feeds, then recheck.`,
      evidence: {
        ...common.evidence,
        critique: "Counts can differ briefly during a deploy; re-read before acting if a build is in flight.",
      },
      confidence,
      priorityScore: priorityScore({ confidence, priority: "now" }),
      dedupeFingerprint: fingerprint(common.category, common.target, "measured"),
    };
  }

  const confidence = "high";
  return {
    title: `Live product feeds match the catalog (${expectedFeedItems} items)`,
    ...common,
    rationale: `Both live feeds serve the expected ${expectedFeedItems} items, so Google/Pinterest see the full catalog. No action needed; this verifies parity rather than assuming it.`,
    evidence: {
      ...common.evidence,
      critique: "Counts match; this does not check per-item field quality, only item parity.",
    },
    confidence,
    priorityScore: priorityScore({ confidence, priority: "later" }),
    dedupeFingerprint: fingerprint(common.category, common.target, "measured"),
  };
}

const TITLE_MIN = 15;
const TITLE_MAX = 65;
const META_MIN = 50;

/** Specific on-page SEO issues from the rendered sample (one card per issue). */
export function pageSeoCards(rendered) {
  if (!rendered?.available || !Array.isArray(rendered.pages)) return [];
  const cards = [];
  for (const page of rendered.pages) {
    if (!page.ok) continue;
    const issues = [];
    if (!page.title) issues.push("missing <title>");
    else if (page.title.length < TITLE_MIN) issues.push(`short title (${page.title.length} chars)`);
    else if (page.title.length > TITLE_MAX) issues.push(`long title (${page.title.length} chars, risks truncation)`);
    if (!page.metaDescription) issues.push("missing meta description");
    else if (page.metaDescription.length < META_MIN) issues.push(`thin meta description (${page.metaDescription.length} chars)`);
    const h1s = Array.isArray(page.h1) ? page.h1.length : 0;
    if (h1s === 0) issues.push("no H1");
    else if (h1s > 1) issues.push(`${h1s} H1s (should be one)`);
    if (!issues.length) continue;

    cards.push({
      title: `Fix on-page SEO on ${page.route}: ${issues[0]}`,
      kind: "code",
      category: "seo",
      origin: ["measured"],
      rationale: `A live fetch of ${page.route} found: ${issues.join("; ")}. These are concrete on-page fixes (title, meta description, single H1) that help this page earn and win impressions.`,
      evidence: {
        facts: [
          `Title: ${page.title ? `"${page.title}" (${page.title.length} chars)` : "missing"}`,
          `Meta description: ${page.metaDescription ? `${page.metaDescription.length} chars` : "missing"}`,
          `H1 count: ${h1s}`,
        ],
        critique: "Rendered HTML may differ from crawler-seen HTML if the page is heavily client-rendered; confirm in a crawl.",
        source: "rendered-page",
        dataState: "measured",
      },
      confidence: "high",
      priorityScore: priorityScore({ confidence: "high", priority: "next" }),
      dedupeFingerprint: fingerprint("seo", `page-${page.route}`, "measured", "on-page-seo"),
    });
  }
  return cards;
}
