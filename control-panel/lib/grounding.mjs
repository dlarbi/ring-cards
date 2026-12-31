import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { PANEL_ROOT } from "./config.mjs";

/** The shop repo root is the parent of the control-panel folder. */
export const SHOP_ROOT = join(PANEL_ROOT, "..");

function readIfExists(relPath) {
  const full = join(SHOP_ROOT, relPath);
  if (!existsSync(full)) return null;
  try {
    return readFileSync(full, "utf8");
  } catch {
    return null;
  }
}

function matchAll(text, re) {
  const out = [];
  let m;
  while ((m = re.exec(text)) !== null) out.push(m);
  return out;
}

function extractSlugs(text) {
  if (!text) return [];
  const seen = new Set();
  for (const m of matchAll(text, /slug:\s*"([a-z0-9-]+)"/g)) seen.add(m[1]);
  return [...seen];
}

/**
 * Return the source of `export const NAME ... = [ ... ]`, bracket-matched so a
 * nested array does not end the slice early. Lets us count real array entries
 * instead of guessing from loose substring matches.
 */
function sliceExportArray(text, name) {
  if (!text) return "";
  const start = text.indexOf(`export const ${name}`);
  if (start === -1) return "";
  // Skip past the `=` so a type annotation like `readonly Poster[]` is not
  // mistaken for the array literal.
  const eq = text.indexOf("=", start);
  if (eq === -1) return "";
  const open = text.indexOf("[", eq);
  if (open === -1) return "";
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === "[") depth++;
    else if (c === "]" && --depth === 0) return text.slice(open, i + 1);
  }
  return text.slice(open);
}

/** Count how many top-level entries carry `key:` inside an export-array slice. */
function countEntries(text, name, key) {
  const block = sliceExportArray(text, name);
  if (!block) return 0;
  return matchAll(block, new RegExp(`\\b${key}:\\s*["'\`]`, "g")).length;
}

/** The ids (first capture of `id: "..."`) declared in an export-array slice. */
function idsInArray(text, name) {
  const block = sliceExportArray(text, name);
  if (!block) return [];
  const seen = new Set();
  for (const m of matchAll(block, /\bid:\s*"([a-z0-9_]+)"/g)) seen.add(m[1]);
  return [...seen];
}

function listRoutes() {
  const appDir = join(SHOP_ROOT, "src", "app");
  if (!existsSync(appDir)) return [];
  const routes = [];
  const walk = (dir, prefix) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      let s;
      try {
        s = statSync(full);
      } catch {
        continue;
      }
      if (!s.isDirectory()) continue;
      if (entry === "api") {
        routes.push(`${prefix}/api/*`);
        continue;
      }
      const seg = `${prefix}/${entry}`;
      routes.push(seg);
      walk(full, seg);
    }
  };
  walk(appDir, "");
  return routes.map((r) => r || "/").sort();
}

/**
 * Build a grounded, PII-free context pack from the shop repo. Everything here
 * is read from committed source files; no network, no customer data.
 */
export function buildContextPack() {
  const postersSrc = readIfExists("src/data/posters.ts");
  const collectionsSrc = readIfExists("src/data/collections.ts");
  const offersSrc = readIfExists("src/data/offers.ts");
  const landersSrc = readIfExists("src/data/landers.ts");
  const journalSrc = readIfExists("src/data/journal.ts");
  const siteSrc = readIfExists("src/data/site.ts");

  const collectionSlugs = extractSlugs(collectionsSrc);
  const journalSlugs = extractSlugs(journalSrc);

  // Offer campaign mechanics (pdp_stall, returning_bag, lander_collection). This
  // is the promo logic the experts reason about, NOT the number of feed items.
  const offerCampaigns = offersSrc
    ? [...new Set(matchAll(offersSrc, /"(pdp_stall|returning_bag|lander_collection)"/g).map((m) => m[1]))]
    : [];

  // Feed parity mirrors src/lib/feed.ts exactly:
  //   catalog items = POSTERS.length * VARIANTS.length
  //   VARIANTS      = SIZES * FINISHES * CATALOG_FRAMES
  //   offer items   = LANDERS.length (Phase 2 offer landers, one feed item each)
  // Counts come from the real array definitions, not loose substring guesses.
  const coverCount = countEntries(postersSrc, "POSTERS", "id");
  const postersBlock = sliceExportArray(postersSrc, "POSTERS");
  const coverIds = [...new Set(matchAll(postersBlock, /\bid:\s*"([a-z0-9-]+)"/g).map((m) => m[1]))];
  const sizes = idsInArray(postersSrc, "SIZES");
  const finishes = idsInArray(postersSrc, "FINISHES");
  const frames = idsInArray(postersSrc, "CATALOG_FRAMES");
  const variantsPerCover = sizes.length * finishes.length * frames.length;
  const offerLanders = countEntries(landersSrc, "LANDERS", "slug");

  const catalogReadable = coverCount > 0 && variantsPerCover > 0;
  const expectedFeedItems = catalogReadable ? coverCount * variantsPerCover + offerLanders : null;

  return {
    builtAt: new Date().toISOString(),
    available: {
      posters: !!postersSrc,
      collections: !!collectionsSrc,
      offers: !!offersSrc,
      landers: !!landersSrc,
      journal: !!journalSrc,
      site: !!siteSrc,
    },
    catalog: {
      coverCount,
      coverIds,
      sizes,
      finishes,
      frames,
      variantsPerCover,
      catalogFeedItems: catalogReadable ? coverCount * variantsPerCover : null,
      offerFeedItems: offerLanders,
      expectedFeedItems,
    },
    collections: collectionSlugs,
    journal: journalSlugs,
    offerCampaigns,
    routes: listRoutes(),
  };
}

/**
 * Stable fingerprint of the shop context that matters to the experts. A change
 * here means a substantive shop change (catalog, collections, offers, journal,
 * routes) and is what lets a model run fire off-cadence when the shop changes.
 * PII-free and deterministic; order-independent for the slug/id lists.
 */
export function contextFingerprint(pack) {
  const sorted = (xs) => [...(xs || [])].sort();
  const basis = JSON.stringify({
    coverCount: pack.catalog.coverCount,
    variantsPerCover: pack.catalog.variantsPerCover,
    offerFeedItems: pack.catalog.offerFeedItems,
    collections: sorted(pack.collections),
    journal: sorted(pack.journal),
    offerCampaigns: sorted(pack.offerCampaigns),
    routes: sorted(pack.routes),
  });
  return createHash("sha256").update(basis).digest("hex").slice(0, 16);
}

/** Compact JSON string for a model prompt. */
export function contextPackForPrompt(pack) {
  return JSON.stringify(
    {
      catalog: pack.catalog,
      collections: pack.collections,
      journal: pack.journal,
      offerCampaigns: pack.offerCampaigns,
      routes: pack.routes,
    },
    null,
    0,
  );
}
