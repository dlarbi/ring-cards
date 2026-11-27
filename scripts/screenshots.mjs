// Mobile screenshots of the running shop. Usage:
//   node scripts/screenshots.mjs [baseUrl] [outDir]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const baseUrl = process.argv[2] ?? 'http://localhost:3000';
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

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setUserAgent(
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
);
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });

const settle = ms => new Promise(resolve => setTimeout(resolve, ms));
const shot = async name => {
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file });
  console.log(file);
};

await page.goto(baseUrl, { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready);
await settle(2200);
await shot('shop-mobile-hero');

await page.evaluate(() => {
  document.documentElement.style.scrollBehavior = 'auto';
  const cards = document.getElementById('cards');
  window.scrollTo(0, cards.getBoundingClientRect().top + window.scrollY - 24);
});
await settle(1500);
await shot('shop-mobile-catalog');

if (process.env.SHOOT_FLOWS) {
  await page.evaluate(() => window.scrollTo(0, document.getElementById('cards').offsetTop + 600));
  await settle(800);
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent?.trim() === 'Choose size')?.click());
  await settle(1200);
  await shot('flow-size-sheet');
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent?.includes('Add to bag'))?.click());
  await settle(1400);
  await shot('flow-toast');
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent?.trim().startsWith('Bag'))?.click());
  await settle(1200);
  await shot('flow-bag');
}

await browser.close();
