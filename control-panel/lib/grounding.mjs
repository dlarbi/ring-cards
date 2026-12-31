import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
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

function extractIds(text) {
  if (!text) return [];
  const seen = new Set();
  for (const m of matchAll(text, /\bid:\s*"([a-z0-9-]+)"/g)) seen.add(m[1]);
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
  const journalSrc = readIfExists("src/data/journal.ts");
  const siteSrc = readIfExists("src/data/site.ts");

  const posterIds = extractIds(postersSrc).filter(
    (id) => !["a4", "a2", "a1", "s13x19", "s30x40", "classic", "premium", "unframed", "framed"].includes(id),
  );
  const collectionSlugs = extractSlugs(collectionsSrc);
  const journalSlugs = extractSlugs(journalSrc);

  const offerCampaigns = offersSrc
    ? matchAll(offersSrc, /"(pdp_stall|returning_bag|lander_collection)"/g).map((m) => m[1])
    : [];
  const uniqueCampaigns = [...new Set(offerCampaigns)];

  // Variant math is read from the catalog shape, not hardcoded: 5 sizes x 2
  // finishes x 2 frames = 20 variants per cover. Feed count is covers x 20
  // plus offer items; the true live number must come from a build or a live
  // fetch, which this read-only pack does not perform.
  const sizes = ["a4", "s13x19", "a2", "a1", "s30x40"].filter((s) => (postersSrc || "").includes(`"${s}"`));
  const finishes = ["classic", "premium"].filter((s) => (postersSrc || "").includes(`"${s}"`));
  const frames = ["unframed", "framed"].filter((s) => (postersSrc || "").includes(`"${s}"`));
  const variantsPerCover = (sizes.length || 5) * (finishes.length || 2) * (frames.length || 2);

  return {
    builtAt: new Date().toISOString(),
    available: {
      posters: !!postersSrc,
      collections: !!collectionsSrc,
      offers: !!offersSrc,
      journal: !!journalSrc,
      site: !!siteSrc,
    },
    catalog: {
      coverCount: posterIds.length,
      coverIds: posterIds,
      sizes,
      finishes,
      frames,
      variantsPerCover,
      expectedFeedItems: posterIds.length ? posterIds.length * variantsPerCover + uniqueCampaigns.length : null,
    },
    collections: collectionSlugs,
    journal: journalSlugs,
    offerCampaigns: uniqueCampaigns,
    routes: listRoutes(),
  };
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
