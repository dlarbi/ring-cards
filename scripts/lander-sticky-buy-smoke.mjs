/**
 * Phone viewport: sticky Add to bag appears on every offer lander after the
 * main CTA scrolls away (same pattern as print PDPs).
 *
 * Usage: node scripts/lander-sticky-buy-smoke.mjs http://127.0.0.1:3012
 */
import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";

const base = (process.argv[2] ?? "http://127.0.0.1:3012").replace(/\/$/, "");
const chrome =
  process.env.PUPPETEER_EXECUTABLE_PATH ||
  ["/usr/bin/chromium-browser", "/usr/bin/chromium", "/usr/bin/google-chrome"].find(existsSync);

const LANDERS = [
  "/offers/13x19-classic",
  "/offers/13x19-classic-wall-mount",
  "/offers/13x19-premium-framed",
  "/offers/three-classic",
];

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

let failed = 0;
for (const path of LANDERS) {
  await page.goto(`${base}${path}`, { waitUntil: "networkidle0" });
  await page.waitForSelector("button", { timeout: 8000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(
    () => document.documentElement.getAttribute("data-pdp-sticky-buy") === "1",
    { timeout: 5000 },
  ).catch(() => null);

  // At the top the in-page CTA sits below the fold, so the sticky bar pins (same as PDPs).
  const atTop = await page.evaluate(() => {
    const bar = document.querySelector('[class*="stickyBuy"]');
    const btn = [...(bar?.querySelectorAll("button") ?? [])].find(el =>
      /add to bag|add the set/i.test(el.textContent || ""),
    );
    return {
      sticky: Boolean(bar),
      attr: document.documentElement.getAttribute("data-pdp-sticky-buy"),
      height: getComputedStyle(document.documentElement).getPropertyValue("--sticky-buy-height").trim(),
      cta: btn?.textContent?.trim() ?? null,
      top: bar ? Math.round(bar.getBoundingClientRect().top) : null,
      viewport: window.innerHeight,
    };
  });

  const pinned =
    atTop.sticky &&
    atTop.attr === "1" &&
    atTop.cta &&
    atTop.top !== null &&
    atTop.top > atTop.viewport - 160 &&
    Number.parseFloat(atTop.height) > 0;

  if (!pinned) {
    console.error(`FAIL ${path} at top: ${JSON.stringify(atTop)}`);
    failed += 1;
    continue;
  }

  // Bring the in-page CTA on screen: sticky buy should hide.
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll("button")];
    const cta = buttons.find(el => /add to bag|add the set/i.test(el.textContent || ""));
    cta?.scrollIntoView({ block: "center" });
  });
  await page.waitForFunction(
    () => !document.querySelector('[class*="stickyBuy"]'),
    { timeout: 5000 },
  ).catch(() => null);

  const atCta = await page.evaluate(() => Boolean(document.querySelector('[class*="stickyBuy"]')));
  if (atCta) {
    console.error(`FAIL ${path}: sticky buy still visible while in-page CTA is on screen`);
    failed += 1;
    continue;
  }

  console.log(`OK   ${path}: sticky "${atTop.cta}" height=${atTop.height} (hides at CTA)`);
}

// Sitemap + feed offer coverage (no extra browser pages)
const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
const productsOk = sitemap.includes(`${base.replace("127.0.0.1:3012", "muaythairingcards.com")}/products`) ||
  /https:\/\/muaythairingcards\.com\/products</.test(sitemap);
const landerOk = LANDERS.every(path =>
  sitemap.includes(`https://muaythairingcards.com${path}`),
);
if (!productsOk || !landerOk) {
  console.error(`FAIL sitemap coverage products=${productsOk} landers=${landerOk}`);
  failed += 1;
} else {
  console.log("OK   sitemap lists /products and four offer landers");
}

for (const feed of ["/feeds/google.xml", "/feeds/pinterest.xml"]) {
  const xml = await (await fetch(`${base}${feed}`)).text();
  const missing = LANDERS.map(path => `offer-${path.slice("/offers/".length)}`).filter(
    id => !xml.includes(`<g:id>${id}</g:id>`),
  );
  if (missing.length) {
    console.error(`FAIL ${feed} missing ${missing.join(", ")}`);
    failed += 1;
  } else {
    console.log(`OK   ${feed} lists four offer-* items`);
  }
}

await browser.close();
console.log(failed === 0 ? "\nAll lander sticky / catalog checks passed." : `\n${failed} check(s) failed.`);
process.exit(failed === 0 ? 0 : 1);
