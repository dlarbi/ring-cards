// Mobile screenshots of the running shop. Usage:
//   node scripts/screenshots.mjs [baseUrl] [outDir]
// SHOOT_FLOWS=1 adds the quick-add sheet, bag, Apple Pay sheet and receipt.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const baseUrl = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '');
const outDir = path.resolve(process.argv[3] ?? 'screenshots');
fs.mkdirSync(outDir, { recursive: true });

const chrome =
  process.env.CHROME_PATH ??
  ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
    .map(bin => {
      try {
        return execFileSync('which', [bin], { encoding: 'utf8' }).trim();
      } catch {
        return null;
      }
    })
    .find(Boolean);

const PDP_SLUG = 'saengsak-jao-ruean-1993';
const DEMO_BAG = [
  { posterId: 'saengsak-jao-ruean-1993', sizeId: 'a2', quantity: 1 },
  { posterId: 'lumpini-classic-2026', sizeId: 'a3', quantity: 2 },
];
const DEMO_ADDRESS = {
  email: 'buyer@example.com',
  name: 'Sam Chaiyo',
  line1: '1200 Woodward Ave',
  city: 'Detroit',
  region: 'MI',
  postalCode: '48226',
};

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setUserAgent(
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
);
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });

const settle = ms => new Promise(resolve => setTimeout(resolve, ms));
const shot = async (name, options = {}) => {
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, ...options });
  console.log(file);
};
const open = async route => {
  await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  await settle(1800);
};
const clickButton = text =>
  page.evaluate(label => {
    const target = [...document.querySelectorAll('button, a')].find(el => el.textContent?.trim().startsWith(label));
    target?.click();
    return Boolean(target);
  }, text);

await open('/');
await shot('shop-mobile-hero');

const scrollToCatalog = () =>
  page.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto';
    const cards = document.getElementById('cards');
    window.scrollTo(0, cards.getBoundingClientRect().top + window.scrollY - 64);
  });
// The whole catalog in one frame: the viewport grows until every tile fits under the header.
const mobileViewport = page.viewport();
const catalogHeight = await page.evaluate(() => Math.ceil(document.getElementById('cards').getBoundingClientRect().height));
await page.setViewport({ ...mobileViewport, height: Math.max(mobileViewport.height, catalogHeight + 64) });
await scrollToCatalog();
await settle(1500);
await shot('shop-mobile-catalog');
await page.setViewport(mobileViewport);
await scrollToCatalog();
await settle(600);

if (process.env.SHOOT_FLOWS) {
  await clickButton('Choose size');
  await settle(1200);
  await shot('flow-size-sheet');
}

await open(`/poster/${PDP_SLUG}`);
await shot('shop-mobile-pdp');
await page.evaluate(() => {
  document.documentElement.style.scrollBehavior = 'auto';
  window.scrollTo(0, document.querySelector('[role="radiogroup"]')?.getBoundingClientRect().top + window.scrollY - 220);
});
await settle(800);
await shot('shop-mobile-pdp-sizes');

await page.evaluate(bag => localStorage.setItem('ring-cards.bag.v1', JSON.stringify(bag)), DEMO_BAG);
if (process.env.SHOOT_FLOWS) {
  await page.reload({ waitUntil: 'networkidle0' });
  await settle(1200);
  await clickButton('Bag');
  await settle(1200);
  await shot('flow-bag');
}

await open('/checkout');
for (const [field, value] of Object.entries(DEMO_ADDRESS)) {
  const autocomplete = {
    email: 'email',
    name: 'name',
    line1: 'address-line1',
    city: 'address-level2',
    region: 'address-level1',
    postalCode: 'postal-code',
  }[field];
  await page.type(`input[autocomplete="${autocomplete}"]`, value, { delay: 5 });
}
await page.evaluate(() => {
  document.activeElement?.blur();
  document.documentElement.style.scrollBehavior = 'auto';
  window.scrollTo(0, 0);
});
await settle(600);
await shot('shop-mobile-checkout');
// The whole checkout down to the Apple Pay button, without the footer's credit list.
const checkoutEnd = await page.evaluate(() => {
  window.scrollTo(0, 0);
  const main = document.querySelector('main, [role="main"]');
  return main ? Math.ceil(main.getBoundingClientRect().bottom) : document.body.scrollHeight;
});
await shot('shop-mobile-checkout-full', {
  clip: { x: 0, y: 0, width: page.viewport().width, height: checkoutEnd },
  captureBeyondViewport: true,
});

if (process.env.SHOOT_FLOWS) {
  await page.evaluate(() => document.querySelector('#shipping-form button[type="submit"]')?.click());
  await settle(1400);
  await shot('flow-apple-pay');
  await clickButton('Pay $');
  await page.waitForFunction(() => location.pathname === '/checkout/confirmation', { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await settle(1600);
  await shot('flow-confirmation');
}

await browser.close();
