// Renders the catalog poster art, hero and heritage images from assets/sources/
// with headless Chrome (HTML/CSS layouts) + sharp. Run: npm run posters
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(root, 'package.json'));
const sharp = require('sharp');

const SRC = path.join(root, 'assets/sources');
const BUILD = path.join(root, 'scripts/posters/.build');
const OUT_POSTERS = path.join(root, 'public/posters');
const OUT_IMAGES = path.join(root, 'public/images');
fs.mkdirSync(BUILD, { recursive: true });
fs.mkdirSync(OUT_POSTERS, { recursive: true });
fs.mkdirSync(OUT_IMAGES, { recursive: true });

const CHROME =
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
if (!CHROME) throw new Error('Chrome/Chromium is required to render posters (set CHROME_PATH)');

const W = 1414;
const H = 2000;
const INK = '#0c0a09';
const RED = '#d7261e';
const GOLD = '#f2c230';
const BLUE = '#1f3f9c';
const PAPER = '#ece3cf';

const font = (pkg, file) => `<link rel="stylesheet" href="${pathToFileURL(path.join(root, 'node_modules/@fontsource', pkg, file)).href}">`;
const FONTS = [
  font('kanit', '600.css'),
  font('kanit', '700.css'),
  font('kanit', '800.css'),
  font('kanit', '900.css'),
  font('kanit', '800-italic.css'),
  font('kanit', '900-italic.css'),
  font('chonburi', '400.css'),
  font('sarabun', '600.css'),
].join('\n');

const src = name => pathToFileURL(path.join(SRC, name)).href;
const tmp = name => pathToFileURL(path.join(BUILD, name)).href;

const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .6 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
)}")`;

const BASE_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${W}px; height: ${H}px; overflow: hidden; }
  body { -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision; }
  .poster { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; }
  .grain { position: absolute; inset: 0; background-image: ${GRAIN}; mix-blend-mode: multiply; opacity: .32; pointer-events: none; }
  .grain.light { mix-blend-mode: screen; opacity: .12; }
  .halftone { position: absolute; inset: 0; background: radial-gradient(rgba(0,0,0,.5) 28%, transparent 31%) 0 0 / 7px 7px; mix-blend-mode: multiply; opacity: .22; }
  .duo { position: relative; overflow: hidden; }
  .duo img { display: block; width: 100%; height: 100%; object-fit: cover; mix-blend-mode: multiply; }
  .thai-display { font-family: 'Chonburi', serif; font-weight: 400; }
  .kanit { font-family: 'Kanit', sans-serif; }
`;

function page(body, css) {
  return `<!doctype html><html lang="th"><head><meta charset="utf-8">${FONTS}<style>${BASE_CSS}${css}</style></head><body>${body}</body></html>`;
}

// ── Pair No. 6 · c.1915 — letterpress card, black + red + blue on newsprint ──
const pairNo6 = page(
  `<div class="poster">
    <div class="frame">
      <header>
        <p class="kicker kanit">SIAM <i>✦</i> ศึกมวยไทย <i>✦</i> c. 1915</p>
        <h1 class="thai-display">มวยไทย</h1>
        <h2 class="kanit">MUAY THAI</h2>
      </header>
      <figure class="duo photo">
        <img src="${src('bang-vs-tian-1915.jpg')}" alt="">
        <div class="halftone"></div>
        <div class="badge"><b class="thai-display">คู่ที่ ๖</b><small class="kanit">PAIR No. 6</small></div>
      </figure>
      <section class="corners">
        <div class="corner blue">
          <p class="label kanit">มุมน้ำเงิน · BLUE CORNER</p>
          <p class="name kanit">BANG</p>
          <p class="surname kanit">MALIKHAM</p>
          <p class="from kanit">UBON</p>
        </div>
        <div class="vs kanit">VS</div>
        <div class="corner red">
          <p class="label kanit">มุมแดง · RED CORNER</p>
          <p class="name kanit">TIAN</p>
          <p class="surname kanit">HEMASIDON</p>
          <p class="from kanit">PHRA NAKHON</p>
        </div>
      </section>
      <footer class="kanit">FIGHT CARD SERIES <i>★</i> No. 01 <i>★</i> DEAN LARBI</footer>
    </div>
    <div class="grain"></div>
  </div>`,
  `
  .poster { background: ${PAPER}; color: ${INK}; }
  .frame { position: absolute; inset: 52px; border: 9px solid ${INK}; outline: 3px solid ${INK}; outline-offset: -24px; padding: 54px 52px 0; display: flex; flex-direction: column; align-items: center; }
  .kicker { font-weight: 700; font-size: 38px; letter-spacing: .32em; margin-top: 6px; }
  .kicker i { color: ${RED}; font-style: normal; }
  h1 { font-size: 286px; line-height: 1.16; margin-top: 6px; letter-spacing: -.01em; }
  h2 { font-weight: 900; font-style: italic; font-size: 176px; line-height: .86; color: ${RED}; letter-spacing: -.015em; margin-top: -26px; }
  .photo { width: 100%; aspect-ratio: 2400 / 1524; margin-top: 40px; background: ${PAPER}; border: 6px solid ${INK}; }
  .photo img { filter: grayscale(1) sepia(.25) contrast(1.28) brightness(1.06); }
  .badge { position: absolute; right: 28px; bottom: 26px; width: 236px; height: 236px; border-radius: 50%; background: ${RED}; color: ${PAPER}; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 0 0 7px ${PAPER}, 0 0 0 11px ${INK}; transform: rotate(-8deg); }
  .badge b { font-size: 78px; line-height: 1.2; font-weight: 400; }
  .badge small { font-weight: 800; font-size: 27px; letter-spacing: .16em; }
  .corners { width: 100%; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 24px; margin-top: 38px; }
  .corner { text-align: center; }
  .corner .label { font-weight: 700; font-size: 29px; letter-spacing: .08em; padding: 8px 0; color: ${PAPER}; }
  .corner.blue .label { background: ${BLUE}; }
  .corner.red .label { background: ${RED}; }
  .corner .name { font-weight: 900; font-size: 150px; line-height: .98; margin-top: 18px; }
  .corner.blue .name { color: ${BLUE}; }
  .corner.red .name { color: ${RED}; }
  .corner .surname { font-weight: 800; font-size: 54px; letter-spacing: .06em; line-height: 1.05; }
  .corner .from { font-weight: 600; font-size: 34px; letter-spacing: .3em; margin-top: 6px; }
  .vs { font-weight: 900; font-style: italic; font-size: 92px; width: 150px; height: 150px; border: 7px solid ${INK}; display: grid; place-items: center; transform: rotate(45deg); }
  .vs { font-size: 0; }
  .vs::after { content: 'VS'; font-size: 74px; transform: rotate(-45deg); }
  footer { margin-top: auto; width: calc(100% + 104px); background: ${INK}; color: ${PAPER}; font-weight: 700; font-size: 34px; letter-spacing: .36em; text-align: center; padding: 26px 0 28px; }
  footer i { color: ${RED}; font-style: normal; }
  `,
);

// ── Siamese Boxing · Bangkok 1920s — gold duotone on black ──
const siameseBoxing = page(
  `<div class="poster">
    <div class="frame">
      <span class="orn tl"></span><span class="orn tr"></span><span class="orn bl"></span><span class="orn br"></span>
      <p class="top thai-display">มวยไทย <i>·</i> พระนคร</p>
      <h1 class="kanit">SIAMESE</h1>
      <h1 class="kanit outline">BOXING</h1>
      <figure class="duo photo"><img src="${src('bangkok-1920s.jpg')}" alt=""><div class="halftone"></div></figure>
      <p class="place kanit">BANGKOK <i>◆</i> 1920s</p>
      <p class="thai-sub thai-display">ศิลปะการต่อสู้แห่งสยาม</p>
      <footer class="kanit">FIGHT CARD SERIES · No. 02 · DEAN LARBI</footer>
    </div>
    <div class="grain light"></div>
  </div>`,
  `
  .poster { background: ${INK}; color: #f6f1e7; }
  .frame { position: absolute; inset: 56px; border: 4px solid ${GOLD}; outline: 2px solid ${GOLD}; outline-offset: -20px; padding: 70px 70px 54px; display: flex; flex-direction: column; align-items: center; }
  .orn { position: absolute; width: 46px; height: 46px; background: ${GOLD}; transform: rotate(45deg); }
  .orn.tl { top: -25px; left: -25px; } .orn.tr { top: -25px; right: -25px; } .orn.bl { bottom: -25px; left: -25px; } .orn.br { bottom: -25px; right: -25px; }
  .top { color: ${GOLD}; font-size: 96px; line-height: 1.3; }
  .top i { font-style: normal; opacity: .7; }
  h1 { font-weight: 900; font-size: 236px; line-height: .86; letter-spacing: .01em; }
  h1.outline { color: transparent; -webkit-text-stroke: 5px ${GOLD}; margin-top: 8px; }
  .photo { width: 100%; aspect-ratio: 2400 / 1516; margin-top: 52px; background: ${GOLD}; }
  .photo img { filter: grayscale(1) contrast(1.42) brightness(1.08); }
  .place { margin-top: 44px; font-weight: 800; font-size: 72px; letter-spacing: .24em; }
  .place i { color: ${GOLD}; font-style: normal; font-size: 46px; vertical-align: middle; }
  .thai-sub { color: ${GOLD}; font-size: 64px; line-height: 1.35; margin-top: 6px; }
  footer { margin-top: auto; font-weight: 700; font-size: 30px; letter-spacing: .38em; color: ${GOLD}; }
  `,
);

// ── Siam 1865 — black photo pressed into fight-card red ──
const siam1865 = page(
  `<div class="poster">
    <div class="sheet">
      <header>
        <h1 class="thai-display">มวยสยาม</h1>
        <p class="be kanit">พ.ศ. ๒๔๐๘ <i>·</i> SIAM</p>
      </header>
      <figure class="duo photo"><img src="${src('siam-1865.jpg')}" alt=""><div class="halftone"></div></figure>
      <p class="year kanit">1865</p>
      <p class="caption kanit">AFTER A PHOTOGRAPH BY JOHN THOMSON</p>
      <footer class="kanit"><span>FIGHT CARD SERIES · No. 03</span><span>DEAN LARBI</span></footer>
    </div>
    <div class="grain"></div>
  </div>`,
  `
  .poster { background: ${RED}; color: #fff7ec; }
  .sheet { position: absolute; inset: 70px; display: flex; flex-direction: column; }
  header { display: flex; flex-direction: column; align-items: flex-start; }
  h1 { font-size: 300px; line-height: 1.12; color: #fff7ec; margin-left: -6px; }
  .be { font-weight: 800; font-size: 56px; letter-spacing: .22em; color: ${INK}; margin-top: -10px; }
  .be i { font-style: normal; color: #fff7ec; }
  .photo { width: calc(100% + 140px); margin-left: -70px; aspect-ratio: 2400 / 1768; margin-top: 56px; background: ${RED}; }
  .photo img { filter: grayscale(1) contrast(1.55) brightness(1.12); }
  .year { font-weight: 900; font-size: 440px; line-height: .8; color: ${INK}; letter-spacing: -.03em; margin-top: -150px; position: relative; text-align: right; }
  .caption { font-weight: 700; font-size: 34px; letter-spacing: .3em; margin-top: 34px; text-align: right; }
  footer { margin-top: auto; display: flex; justify-content: space-between; border-top: 5px solid ${INK}; padding-top: 22px; font-weight: 800; font-size: 32px; letter-spacing: .3em; color: ${INK}; }
  `,
);

// ── Bangla Nights · Patong — modern stadium card, yellow + red + blue ──
const banglaNights = page(
  `<div class="poster">
    <div class="band red">
      <p class="thai kanit">ศึกมวยไทย</p>
      <p class="eng kanit">FIGHT NIGHT <i>★</i> PATONG</p>
    </div>
    <figure class="photo">
      <img src="${src('bangla-phuket-2016.jpg')}" alt="">
      <span class="tag blue kanit">มุมน้ำเงิน BLUE</span>
      <span class="tag red kanit">มุมแดง RED</span>
    </figure>
    <div class="burst kanit"><span>VS</span></div>
    <h1 class="kanit">BANGLA</h1>
    <p class="sub kanit">BOXING STADIUM · PHUKET</p>
    <p class="thai2 kanit">เวทีมวยบางลา ภูเก็ต</p>
    <div class="band blue kanit"><span>★ 5 ยก · 5 ROUNDS ★ มวยไทยอาชีพ</span><span>No. 04 · DEAN LARBI</span></div>
    <div class="grain"></div>
  </div>`,
  `
  .poster { background: ${GOLD}; color: ${INK}; display: flex; flex-direction: column; align-items: center; }
  .band.red { width: 100%; background: ${RED}; color: #fff; text-align: center; padding: 34px 0 40px; }
  .band.red .thai { font-weight: 900; font-style: italic; font-size: 214px; line-height: 1.18; text-shadow: 10px 10px 0 ${INK}; }
  .band.red .eng { font-weight: 900; font-style: italic; font-size: 76px; letter-spacing: .14em; color: ${GOLD}; margin-top: -10px; }
  .band.red .eng i { color: #fff; font-style: normal; }
  .photo { position: relative; width: 1200px; height: 800px; margin-top: 64px; border: 12px solid ${INK}; box-shadow: 26px 26px 0 ${BLUE}; background: ${INK}; }
  .photo img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 42%; filter: saturate(1.25) contrast(1.12); display: block; }
  .tag { position: absolute; top: 24px; font-weight: 800; font-size: 38px; letter-spacing: .06em; color: #fff; padding: 8px 20px; }
  .tag.blue { left: 24px; background: ${BLUE}; }
  .tag.red { right: 24px; background: ${RED}; }
  .burst { position: absolute; top: 1060px; left: 50%; width: 250px; height: 250px; margin-left: -125px; background: ${RED}; clip-path: polygon(50% 0%, 61% 18%, 82% 9%, 79% 31%, 100% 38%, 84% 54%, 97% 73%, 74% 75%, 69% 98%, 50% 85%, 31% 98%, 26% 75%, 3% 73%, 16% 54%, 0% 38%, 21% 31%, 18% 9%, 39% 18%); display: grid; place-items: center; transform: rotate(-10deg); }
  .burst span { font-weight: 900; font-style: italic; font-size: 92px; color: ${GOLD}; }
  h1 { font-weight: 900; font-style: italic; font-size: 318px; line-height: .9; letter-spacing: -.02em; margin-top: 96px; }
  .sub { font-weight: 800; font-size: 54px; letter-spacing: .2em; margin-top: 8px; }
  .thai2 { font-weight: 800; font-size: 92px; line-height: 1.3; color: ${RED}; margin-top: 4px; }
  .band.blue { margin-top: auto; width: 100%; background: ${BLUE}; color: #fff; display: flex; justify-content: space-between; padding: 30px 64px 34px; font-weight: 700; font-size: 34px; letter-spacing: .12em; }
  `,
);

// ── Archive reprints — found posters matted on black with a museum caption ──
const archive = ({ image, place, date, credit }) =>
  page(
    `<div class="poster">
      <figure><img src="${image}" alt=""></figure>
      <div class="cap kanit"><span>${place}</span><span>${date}</span></div>
      <p class="mark kanit"><span>ARCHIVE REPRINT</span><span>${credit}</span><span>DEAN LARBI</span></p>
      <div class="grain light"></div>
    </div>`,
    `
    .poster { background: ${INK}; color: #f6f1e7; padding: 92px 92px 0; display: flex; flex-direction: column; }
    figure { position: relative; flex: none; width: 100%; height: 1620px; background: #050404; }
    figure img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; display: block; filter: drop-shadow(0 30px 60px rgba(0,0,0,.6)); }
    .cap { display: flex; justify-content: space-between; border-top: 4px solid ${RED}; margin-top: 52px; padding-top: 26px; font-weight: 800; font-size: 40px; letter-spacing: .2em; }
    .cap span:last-child { color: ${GOLD}; }
    .mark { display: flex; justify-content: space-between; margin-top: 18px; font-weight: 600; font-size: 24px; letter-spacing: .28em; color: #a29c96; }
    `,
  );

// ── Hero — red/black screenprint duotone of a Bangla Stadium bout ──
const hero = (w, h, position) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>
    * { margin: 0; padding: 0; } html, body { width: ${w}px; height: ${h}px; overflow: hidden; }
    .hero { position: relative; width: ${w}px; height: ${h}px; background: #b3180f; overflow: hidden; }
    .hero img { width: 100%; height: 100%; object-fit: cover; object-position: ${position}; filter: grayscale(1) contrast(1.85) brightness(1.08); mix-blend-mode: multiply; display: block; }
    .halftone { position: absolute; inset: 0; background: radial-gradient(rgba(0,0,0,.55) 26%, transparent 30%) 0 0 / 6px 6px; mix-blend-mode: multiply; opacity: .3; }
    .grain { position: absolute; inset: 0; background-image: ${GRAIN}; mix-blend-mode: multiply; opacity: .35; }
    .fade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(12,10,9,.35) 0%, rgba(12,10,9,0) 22%, rgba(12,10,9,0) 48%, rgba(12,10,9,.92) 100%); }
  </style></head><body><div class="hero"><img src="${src('bangla-ring-2016.jpg')}" alt=""><div class="halftone"></div><div class="grain"></div><div class="fade"></div></div></body></html>`;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files', '--disable-web-security'],
});

async function shoot(name, html, width = W, height = H) {
  const htmlPath = path.join(BUILD, `${name}.html`);
  const pngPath = path.join(BUILD, `${name}.png`);
  fs.writeFileSync(htmlPath, html);
  const tab = await browser.newPage();
  await tab.setViewport({ width, height, deviceScaleFactor: 1 });
  await tab.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: pngPath, clip: { x: 0, y: 0, width, height } });
  await tab.close();
  return pngPath;
}

async function toJpeg(png, out, width, height) {
  const info = await sharp(png).resize(width, height, { fit: 'cover' }).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(out);
  console.log(path.relative(root, out), `${info.width}x${info.height}`, `${Math.round(info.size / 1024)}KB`);
}

// Kalare: trim the neighbouring poster pasted on the right of the photo.
await sharp(path.join(SRC, 'kalare-poster-2014.jpg')).extract({ left: 10, top: 0, width: 690, height: 1024 }).toFile(path.join(BUILD, 'kalare-trim.jpg'));

const posters = [
  ['pair-no-6', pairNo6],
  ['siamese-boxing', siameseBoxing],
  ['siam-1865', siam1865],
  ['bangla-nights', banglaNights],
  ['kalare-night', archive({ image: tmp('kalare-trim.jpg'), place: 'KALARE STADIUM · CHIANG MAI', date: '24 · 01 · 2014', credit: 'PHOTO J. ANTROBUS · CC BY 2.0' })],
  ['rajadamnern', archive({ image: src('rajadamnern-facade-2014.jpg'), place: 'RAJADAMNERN · BANGKOK', date: '10 · 2014', credit: 'PHOTO กสิณธร ราชโอรส · CC BY-SA 4.0' })],
];

const only = process.argv.slice(2);
for (const [name, html] of posters) {
  if (only.length && !only.includes(name)) continue;
  await toJpeg(await shoot(name, html), path.join(OUT_POSTERS, `${name}.jpg`), W, H);
}

if (!only.length || only.includes('hero')) {
  await toJpeg(await shoot('hero-portrait', hero(1080, 1920, '52% 50%'), 1080, 1920), path.join(OUT_IMAGES, 'hero-portrait.jpg'), 1080, 1920);
  await toJpeg(await shoot('hero-landscape', hero(2400, 1350, '50% 45%'), 2400, 1350), path.join(OUT_IMAGES, 'hero-landscape.jpg'), 2400, 1350);
}
await browser.close();

if (!only.length || only.includes('heritage')) {
  const info = await sharp(path.join(SRC, 'ayutthaya-1907.jpg'))
    .grayscale()
    .linear(1.12, -10)
    .tint({ r: 236, g: 222, b: 196 })
    .resize(1600)
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(path.join(OUT_IMAGES, 'ayutthaya-1907.jpg'));
  console.log('public/images/ayutthaya-1907.jpg', `${info.width}x${info.height}`, `${Math.round(info.size / 1024)}KB`);
}
