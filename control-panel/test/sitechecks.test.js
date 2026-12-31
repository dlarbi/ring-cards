import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GOOGLE_FEED_PATH,
  PINTEREST_FEED_PATH,
  fetchFeedCounts,
  feedParityCard,
  pageSeoCards,
} from "../lib/sitechecks.mjs";

function feedXml(n) {
  return `<?xml version="1.0"?><rss version="2.0"><channel>${"<item><g:id>x</g:id></item>".repeat(n)}</channel></rss>`;
}

test("fetchFeedCounts reads exactly the two product feeds once each and counts items", async () => {
  const seen = [];
  const fetchImpl = async (url) => {
    seen.push(url);
    const n = url.endsWith(GOOGLE_FEED_PATH) ? 344 : 340;
    return { status: 200, async text() { return feedXml(n); } };
  };
  const { feeds, errors } = await fetchFeedCounts({ baseUrl: "https://shop.example", fetchImpl });
  assert.equal(seen.length, 2, "exactly two feed reads, no payment calls");
  assert.ok(seen[0].endsWith(GOOGLE_FEED_PATH) && seen[1].endsWith(PINTEREST_FEED_PATH));
  assert.deepEqual(errors, []);
  assert.equal(feeds.google.items, 344);
  assert.equal(feeds.pinterest.ok, true);
  assert.equal(feeds.pinterest.items, 340);
});

test("fetchFeedCounts records an unreachable feed without throwing", async () => {
  const fetchImpl = async (url) => {
    if (url.endsWith(GOOGLE_FEED_PATH)) return { status: 500, async text() { return ""; } };
    throw new Error("connection refused");
  };
  const { feeds, errors } = await fetchFeedCounts({ baseUrl: "https://shop.example", fetchImpl });
  assert.equal(feeds.google.ok, false);
  assert.equal(feeds.pinterest.ok, false);
  assert.equal(errors.length, 1);
});

test("feedParityCard flags a mismatch as an actionable republish task", () => {
  const feedCounts = { feeds: { google: { ok: true, status: 200, items: 300 }, pinterest: { ok: true, status: 200, items: 344 } }, errors: [] };
  const card = feedParityCard({ feedCounts, expectedFeedItems: 344 });
  assert.match(card.title, /Republish the product feeds/);
  assert.equal(card.category, "catalog");
  assert.ok(card.evidence.facts.some((f) => /Catalog expects 344/.test(f)));
  // Shares the repo feed-parity identity (no action slug) so it supersedes it.
  assert.equal(card.dedupeFingerprint, "catalog|live-feed-parity|measured");
});

test("feedParityCard verifies parity when counts match", () => {
  const feedCounts = { feeds: { google: { ok: true, status: 200, items: 344 }, pinterest: { ok: true, status: 200, items: 344 } }, errors: [] };
  const card = feedParityCard({ feedCounts, expectedFeedItems: 344 });
  assert.match(card.title, /match the catalog/);
  assert.equal(card.dedupeFingerprint, "catalog|live-feed-parity|measured");
});

test("feedParityCard returns null when neither feed is readable", () => {
  const feedCounts = { feeds: { google: { ok: false, status: 0, items: 0 }, pinterest: { ok: false, status: 0, items: 0 } }, errors: [] };
  assert.equal(feedParityCard({ feedCounts, expectedFeedItems: 344 }), null);
});

test("pageSeoCards flags concrete on-page issues per rendered page", () => {
  const rendered = {
    available: true,
    pages: [
      { ok: true, route: "/", title: "Ring Cards fight covers and prints", metaDescription: "A".repeat(80), h1: ["Ring Cards"] },
      { ok: true, route: "/poster/x", title: "Short", metaDescription: "", h1: [] },
      { ok: false, route: "/down", title: "", h1: [] },
    ],
  };
  const cards = pageSeoCards(rendered);
  // Only the problematic, reachable page yields a card.
  assert.equal(cards.length, 1);
  assert.equal(cards[0].category, "seo");
  assert.match(cards[0].title, /\/poster\/x/);
  assert.equal(cards[0].dedupeFingerprint, "seo|page-poster-x|measured|on-page-seo");
});

test("pageSeoCards returns nothing when the rendered layer is absent", () => {
  assert.deepEqual(pageSeoCards({ available: false, pages: [] }), []);
  assert.deepEqual(pageSeoCards(null), []);
});
