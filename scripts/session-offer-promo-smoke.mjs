/**
 * Local smoke for the session offer floating card.
 * Usage: node scripts/session-offer-promo-smoke.mjs http://127.0.0.1:3011
 */
import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";

const base = (process.argv[2] ?? "http://127.0.0.1:3011").replace(/\/$/, "");
const chrome =
  process.env.PUPPETEER_EXECUTABLE_PATH ||
  ["/usr/bin/chromium-browser", "/usr/bin/chromium", "/usr/bin/google-chrome"].find(existsSync);

const OFFER_SLUGS = new Set([
  "13x19-classic",
  "13x19-classic-wall-mount",
  "13x19-premium-framed",
  "three-classic",
]);

if (!chrome) {
  console.error("No Chromium found");
  process.exit(1);
}

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});

const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });

const fail = async msg => {
  console.error("FAIL:", msg);
  await browser.close();
  process.exit(1);
};

const readPromo = () =>
  page.evaluate(() => {
    const card = document.querySelector('[class*="sessionOfferPromo"]');
    if (!card) {
      return {
        shown: false,
        slug: null,
        legacySlug: sessionStorage.getItem("ring-cards.session-offer-promo.slug.v1"),
        text: "",
      };
    }
    const href = card.querySelector("a")?.getAttribute("href") ?? "";
    const slug = href.startsWith("/offers/") ? href.slice("/offers/".length) : null;
    const rect = card.getBoundingClientRect();
    const bg = getComputedStyle(card).backgroundColor;
    const vw = window.innerWidth;
    return {
      shown: true,
      slug,
      legacySlug: sessionStorage.getItem("ring-cards.session-offer-promo.slug.v1"),
      text: card.textContent ?? "",
      width: rect.width,
      vw,
      inset: rect.left > 4 && rect.right < vw - 4,
      bg,
    };
  });

await page.goto(`${base}/`, { waitUntil: "networkidle0" });
const home = await readPromo();
if (!home.shown) await fail("promo missing on home");
if (!home.slug || !OFFER_SLUGS.has(home.slug)) {
  await fail(`unexpected home slug: ${home.slug}`);
}
if (home.legacySlug) await fail(`legacy slug should be cleared, got ${home.legacySlug}`);
if (!home.inset || home.width > home.vw * 0.9) {
  await fail(`promo should float as a card, not full-bleed: width=${home.width} vw=${home.vw}`);
}
// Accent red (#e30613) — not the giveaway info-blue strip.
if (!/rgb\(\s*227,\s*6,\s*19\s*\)/i.test(home.bg || "")) {
  await fail(`promo should use accent red background, got ${home.bg}`);
}
console.log("home: shown floating accent card, slug=", home.slug);

// Soft nav keeps the same pick for this page load; hard reload may re-roll.
const galleryNav = await page.evaluate(() => {
  const link = document.querySelector('a[href="/gallery"]');
  if (!link) return false;
  link.click();
  return true;
});
if (!galleryNav) await fail("no /gallery link for soft nav");
await page.waitForFunction(() => location.pathname === "/gallery", { timeout: 8000 }).catch(() => null);
await page.waitForSelector('[class*="sessionOfferPromo"]', { timeout: 8000 }).catch(() => null);
const gallery = await readPromo();
if (!gallery.shown) await fail("promo missing on gallery after soft nav");
if (gallery.slug !== home.slug) {
  await fail(`slug changed on soft nav: ${home.slug} -> ${gallery.slug}`);
}
console.log("gallery soft-nav: same slug");

for (const path of ["/offers/13x19-classic", "/products", "/giveaway", "/checkout"]) {
  await page.goto(`${base}${path}`, { waitUntil: "networkidle0" });
  const hidden = await page.evaluate(() => !document.querySelector('[class*="sessionOfferPromo"]'));
  if (!hidden) await fail(`promo should be hidden on ${path}`);
  console.log(`suppressed on ${path}`);
}

await page.goto(`${base}/`, { waitUntil: "networkidle0" });
const dismissed = await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find(el =>
    (el.getAttribute("aria-label") || el.textContent || "").toLowerCase().includes("dismiss offer"),
  );
  if (!btn) return { clicked: false };
  btn.click();
  return { clicked: true };
});
if (!dismissed.clicked) {
  await page.evaluate(() => {
    const bar = document.querySelector('[class*="sessionOfferPromo"]');
    const btn = bar?.querySelector("button");
    btn?.click();
  });
}

await page.waitForFunction(
  () =>
    sessionStorage.getItem("ring-cards.session-offer-promo.dismissed.v1") === "1" ||
    !document.querySelector('[class*="sessionOfferPromo"]'),
  { timeout: 4000 },
).catch(() => null);

const afterDismiss = await page.evaluate(() => ({
  dismissed: sessionStorage.getItem("ring-cards.session-offer-promo.dismissed.v1"),
  shown: Boolean(document.querySelector('[class*="sessionOfferPromo"]')),
}));
if (afterDismiss.shown) await fail(`dismiss failed: ${JSON.stringify(afterDismiss)}`);
if (afterDismiss.dismissed !== "1") {
  await fail(`dismiss storage missing: ${JSON.stringify(afterDismiss)}`);
}
console.log("dismiss persists for session");

await page.goto(`${base}/journal`, { waitUntil: "networkidle0" });
const stillGone = await page.evaluate(() => !document.querySelector('[class*="sessionOfferPromo"]'));
if (!stillGone) await fail("promo returned after dismiss");
console.log("still dismissed on journal");

// Fresh session: phone PDP must stack offer above sticky buy (no vertical overlap).
await page.evaluate(() => sessionStorage.clear());
await page.goto(`${base}/poster/boxing-1974`, { waitUntil: "networkidle0" });
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForFunction(
  () => document.documentElement.getAttribute("data-pdp-sticky-buy") === "1",
  { timeout: 5000 },
).catch(() => null);
const stack = await page.evaluate(() => {
  const offer = document.querySelector('[class*="sessionOfferPromo"]');
  const buy = document.querySelector('[class*="stickyBuy"]');
  if (!offer || !buy) return { ok: false, reason: "missing bars" };
  const o = offer.getBoundingClientRect();
  const b = buy.getBoundingClientRect();
  const gap = b.top - o.bottom;
  const overlap = o.bottom > b.top + 1;
  return {
    ok: !overlap && gap >= -1,
    reason: overlap ? `overlap gap=${gap}` : `stacked gap=${gap}`,
    offerBottom: o.bottom,
    buyTop: b.top,
    stickyVar: getComputedStyle(document.documentElement).getPropertyValue("--sticky-buy-height").trim(),
  };
});
if (!stack.ok) await fail(`phone PDP offer/buy stack: ${JSON.stringify(stack)}`);
console.log("phone PDP stack:", stack.reason, "sticky-buy-height=", stack.stickyVar);

// Fresh loads should rotate among the four landers (not stick on one forever).
const rotationCounts = Object.fromEntries([...OFFER_SLUGS].map(s => [s, 0]));
const rotationPicks = [];
for (let i = 0; i < 16; i++) {
  const tab = await browser.newPage();
  await tab.setViewport({ width: 390, height: 844 });
  await tab.goto(`${base}/`, { waitUntil: "networkidle0" });
  const pick = await tab.evaluate(() => {
    const href =
      document.querySelector('[class*="sessionOfferPromo"] a')?.getAttribute("href") ?? "";
    return href.startsWith("/offers/") ? href.slice("/offers/".length) : null;
  });
  await tab.close();
  if (!pick || !OFFER_SLUGS.has(pick)) await fail(`rotation pick invalid: ${pick}`);
  rotationCounts[pick] += 1;
  rotationPicks.push(pick);
}
const distinct = Object.values(rotationCounts).filter(n => n > 0).length;
if (distinct < 2) {
  await fail(`expected rotation across landers, got ${JSON.stringify({ rotationCounts, rotationPicks })}`);
}
console.log("rotation across fresh loads:", rotationCounts);

await browser.close();
console.log("OK session-offer-promo-smoke");
