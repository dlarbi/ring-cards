/**
 * Phone + desktop screenshots of offer lander image pickers.
 * Usage: node scripts/lander-picker-screenshots.mjs [baseUrl] [outDir]
 */
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const baseUrl = (process.argv[2] ?? "http://127.0.0.1:3010").replace(/\/$/, "");
const outDir = path.resolve(process.argv[3] ?? "screenshots/lander-picker");
fs.mkdirSync(outDir, { recursive: true });

const chrome =
  process.env.CHROME_PATH ||
  [
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
    "/usr/bin/google-chrome-stable",
  ].find(p => fs.existsSync(p));

if (!chrome) {
  console.error("No Chrome/Chromium found");
  process.exit(1);
}

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});

async function shot(name, url, viewport) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.goto(url, { waitUntil: "networkidle2", timeout: 60_000 });
  await page.waitForSelector('[role="radiogroup"], [role="group"]', { timeout: 20_000 });
  // Let blur placeholders settle.
  await new Promise(r => setTimeout(r, 600));
  const file = path.join(outDir, name);
  await page.screenshot({ path: file, fullPage: true });
  console.log(`wrote ${file}`);
  await page.close();
}

const classic = `${baseUrl}/offers/13x19-classic`;
const three = `${baseUrl}/offers/three-classic`;

await shot("lander-image-picker-classic-phone.png", classic, {
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await shot("lander-image-picker-classic-desktop.png", classic, {
  width: 1280,
  height: 900,
  deviceScaleFactor: 1,
});
await shot("lander-image-picker-three-phone.png", three, {
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await shot("lander-image-picker-three-desktop.png", three, {
  width: 1280,
  height: 900,
  deviceScaleFactor: 1,
});

// Smoke: full catalog thumbs present + collection quote with alternate picks.
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.goto(classic, { waitUntil: "networkidle2" });
const thumbCount = await page.$$eval('[role="radio"]', nodes => nodes.length);
if (thumbCount < 18) {
  console.error(`FAIL expected >=18 cover thumbs, got ${thumbCount}`);
  process.exitCode = 1;
} else {
  console.log(`ok   classic lander shows ${thumbCount} covers`);
}

await page.goto(three, { waitUntil: "networkidle2" });
const boxes = await page.$$eval('[role="checkbox"]', nodes => nodes.length);
if (boxes < 18) {
  console.error(`FAIL expected >=18 collection checkboxes, got ${boxes}`);
  process.exitCode = 1;
} else {
  console.log(`ok   three-classic lander shows ${boxes} covers`);
}

const quote = await page.evaluate(async () => {
  const res = await fetch("/api/offers/quote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      campaignId: "lander_collection",
      landerSlug: "three-classic",
      posterIds: ["champion-green", "dual-fighters", "samson-roi-et"],
    }),
  });
  return res.json();
});
if (quote.status !== "ready" || !quote.claim?.posterIds?.includes("champion-green")) {
  console.error("FAIL collection quote with alternate picks", quote);
  process.exitCode = 1;
} else {
  console.log("ok   collection quote binds alternate posterIds");
}

await page.close();
await browser.close();
