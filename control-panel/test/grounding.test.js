import { test } from "node:test";
import assert from "node:assert/strict";
import { buildContextPack, contextFingerprint } from "../lib/grounding.mjs";

test("feed parity mirrors src/lib/feed.ts: POSTERS x VARIANTS + LANDERS", () => {
  const { catalog } = buildContextPack();
  // 17 covers x 20 variants (5 sizes x 2 finishes x 2 catalog frames) = 340
  // catalog items, plus 4 offer landers = 344. Verified live on 2026-12-31.
  assert.equal(catalog.coverCount, 17);
  assert.equal(catalog.sizes.length, 5);
  assert.equal(catalog.finishes.length, 2);
  assert.equal(catalog.frames.length, 2);
  assert.equal(catalog.variantsPerCover, 20);
  assert.equal(catalog.catalogFeedItems, 340);
  assert.equal(catalog.offerFeedItems, 4);
  assert.equal(catalog.expectedFeedItems, 344);
});

test("contextFingerprint is stable and changes when the context changes", () => {
  const pack = buildContextPack();
  const a = contextFingerprint(pack);
  const b = contextFingerprint(buildContextPack());
  assert.equal(a, b, "same context yields the same fingerprint");
  const changed = contextFingerprint({ ...pack, routes: [...pack.routes, "/new-route"] });
  assert.notEqual(a, changed, "a route change moves the fingerprint");
});
