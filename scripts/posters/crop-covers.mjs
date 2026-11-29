// Crops Dean's cover screenshots (assets/sources/uploads/) to the cover art only:
// drops the status bar, the black viewer background and the home indicator,
// trims any dark border left around the art, and paints out the iOS Live Text
// button the viewer drew over the art. Run: npm run posters
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { discMask, inpaint, poissonFill } from './inpaint.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(root, 'package.json'));
const sharp = require('sharp');

const SRC = path.join(root, 'assets/sources/uploads');
const OUT = path.join(root, 'public/posters');
fs.mkdirSync(OUT, { recursive: true });

// The phone UI lives in the top and bottom bands of every screenshot.
const STATUS_BAR = 160;
const HOME_INDICATOR = 140;
const VIEWER_BLACK = 6;
const ART_INK = 32;
const BORDER_SHARE = 0.015;
// Viewer scaling blends the art into the black background along each edge.
const EDGE_BLEND = 1;

// Live Text button, in screenshot pixels: a light disc (radius ~52) whose glyph
// has dark rules at the rows below with light glass between them.
const LIVE_TEXT = { x: 1231.5, y: 2224.5, r: 58 };
const GLYPH_RULES = [2213, 2224];
const GLYPH_GAPS = [2219, 2230];
const GLYPH_HALF_WIDTH = 12;

function hasLiveTextButton(data, W, H) {
  const rowLum = y => {
    let sum = 0;
    for (let x = Math.round(LIVE_TEXT.x) - GLYPH_HALF_WIDTH; x <= Math.round(LIVE_TEXT.x) + GLYPH_HALF_WIDTH; x++) {
      const i = (y * W + x) * 3;
      sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }
    return sum / (2 * GLYPH_HALF_WIDTH + 1);
  };
  if (H <= GLYPH_GAPS[1] + 1) return false;
  return (
    GLYPH_RULES.every(y => Math.min(rowLum(y), rowLum(y + 1)) < 40) &&
    GLYPH_GAPS.every(y => rowLum(y) > 120)
  );
}

// The button is frosted glass: a heavily blurred copy of the art under it, washed
// towards white. Un-tinting its inner part gives the colours that belong there,
// which steers the inpainting away from pasting unrelated details into the hole.
const GLASS_INNER = 46;
const GLASS_GLYPH_LUM = 150;

function glassGuide(image, W, H, { x: cx, y: cy }) {
  const N = W * H;
  const lumAt = i => 0.299 * image[i * 3] + 0.587 * image[i * 3 + 1] + 0.114 * image[i * 3 + 2];
  const radius = i => Math.hypot((i % W) - cx, Math.floor(i / W) - cy);
  const ring = [];
  for (let y = Math.floor(cy - 72); y <= Math.ceil(cy + 72); y++) {
    for (let x = Math.floor(cx - 72); x <= Math.ceil(cx + 72); x++) {
      if (x >= 0 && y >= 0 && x < W && y < H) ring.push(y * W + x);
    }
  }

  // Fit the wash: the un-tinted inner rim should match the art just outside.
  const SECTORS = 24;
  const sector = i => Math.floor(((Math.atan2(Math.floor(i / W) - cy, (i % W) - cx) + Math.PI) / (2 * Math.PI)) * SECTORS) % SECTORS;
  const inner = Array.from({ length: SECTORS }, () => [0, 0, 0, 0]);
  const outer = Array.from({ length: SECTORS }, () => [0, 0, 0, 0]);
  for (const i of ring) {
    const r = radius(i);
    const bucket = r >= 40 && r <= GLASS_INNER ? inner : r >= 60 && r <= 70 ? outer : null;
    if (!bucket) continue;
    const s = bucket[sector(i)];
    for (let c = 0; c < 3; c++) s[c] += image[i * 3 + c];
    s[3]++;
  }
  let alpha = 0.6;
  let bestError = Infinity;
  for (let a = 0.4; a <= 0.85; a += 0.025) {
    let error = 0;
    for (let s = 0; s < SECTORS; s++) {
      for (let c = 0; c < 3; c++) {
        const g = inner[s][c] / inner[s][3];
        const o = outer[s][c] / outer[s][3];
        error += ((g - a * 255) / (1 - a) - o) ** 2;
      }
    }
    if (error < bestError) {
      bestError = error;
      alpha = a;
    }
  }

  const guide = new Float32Array(N * 3);
  const guideMask = new Uint8Array(N);
  const pending = new Set();
  for (const i of ring) {
    if (radius(i) > GLASS_INNER) continue;
    guideMask[i] = 1;
    let glyph = false;
    for (let dy = -2; dy <= 2 && !glyph; dy++) for (let dx = -2; dx <= 2 && !glyph; dx++) glyph = lumAt(i + dy * W + dx) < GLASS_GLYPH_LUM;
    if (glyph) {
      pending.add(i);
      continue;
    }
    for (let c = 0; c < 3; c++) guide[i * 3 + c] = Math.min(255, Math.max(0, (image[i * 3 + c] - alpha * 255) / (1 - alpha)));
  }
  // Fill the glyph strokes from the surrounding glass, then soften.
  while (pending.size) {
    const filled = [];
    for (const i of pending) {
      let n = 0;
      const acc = [0, 0, 0];
      for (const j of [i - 1, i + 1, i - W, i + W]) {
        if (!guideMask[j] || pending.has(j)) continue;
        for (let c = 0; c < 3; c++) acc[c] += guide[j * 3 + c];
        n++;
      }
      if (n) filled.push([i, acc.map(v => v / n)]);
    }
    if (!filled.length) break;
    for (const [i, rgb] of filled) {
      for (let c = 0; c < 3; c++) guide[i * 3 + c] = rgb[c];
      pending.delete(i);
    }
  }
  const soft = new Float32Array(guide);
  const BLUR = 6;
  for (const i of ring) {
    if (!guideMask[i]) continue;
    const acc = [0, 0, 0];
    let n = 0;
    for (let dy = -BLUR; dy <= BLUR; dy++) {
      for (let dx = -BLUR; dx <= BLUR; dx++) {
        const j = i + dy * W + dx;
        if (!guideMask[j]) continue;
        for (let c = 0; c < 3; c++) acc[c] += guide[j * 3 + c];
        n++;
      }
    }
    for (let c = 0; c < 3; c++) soft[i * 3 + c] = acc[c] / n;
  }
  return { guide: soft, guideMask, alpha };
}

function coverage(data, W) {
  const ink = (x, y) => {
    const i = (y * W + x) * 3;
    return Math.max(data[i], data[i + 1], data[i + 2]);
  };
  return {
    row(y, x0, x1, t) {
      let n = 0;
      for (let x = x0; x <= x1; x++) if (ink(x, y) > t) n++;
      return n / (x1 - x0 + 1);
    },
    col(x, y0, y1, t) {
      let n = 0;
      for (let y = y0; y <= y1; y++) if (ink(x, y) > t) n++;
      return n / (y1 - y0 + 1);
    },
  };
}

function extract(data, W, { left, top, width, height }) {
  const out = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    data.copy(out, y * width * 3, ((top + y) * W + left) * 3, ((top + y) * W + left + width) * 3);
  }
  return out;
}

async function cropCover(file) {
  const { data, info } = await sharp(path.join(SRC, file)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;

  // 1. The image the viewer drew: rows that are mostly non-black.
  const screen = coverage(data, W);
  let top = STATUS_BAR;
  while (top < H - HOME_INDICATOR && screen.row(top, 0, W - 1, VIEWER_BLACK) < 0.5) top++;
  let bottom = H - HOME_INDICATOR;
  while (bottom > top && screen.row(bottom, 0, W - 1, VIEWER_BLACK) < 0.5) bottom--;
  let left = 0;
  while (left < W - 1 && screen.col(left, top, bottom, VIEWER_BLACK) < 0.5) left++;
  let right = W - 1;
  while (right > left && screen.col(right, top, bottom, VIEWER_BLACK) < 0.5) right--;
  const viewer = { left, top, width: right - left + 1, height: bottom - top + 1 };
  const image = extract(data, W, viewer);

  // 2. Paint out the Live Text button before trimming, while it sits clear of the edges.
  const hasButton = hasLiveTextButton(data, W, H);
  let wash = null;
  if (hasButton) {
    const button = { x: LIVE_TEXT.x - viewer.left, y: LIVE_TEXT.y - viewer.top, r: LIVE_TEXT.r };
    const { guide, guideMask, alpha } = glassGuide(image, viewer.width, viewer.height, button);
    wash = alpha;
    const hole = discMask(viewer.width, viewer.height, button);
    // A seamless, smooth estimate of the whole hole steers patch choice, so the
    // texture that fills it keeps the colours that belong there.
    const smooth = Buffer.from(image);
    poissonFill(smooth, viewer.width, viewer.height, hole, guide, guideMask, { grain: 0 });
    const lowFrequency = Float32Array.from(smooth);
    inpaint(image, viewer.width, viewer.height, hole, {
      guide: lowFrequency,
      guideMask: hole,
      guideBlur: 8,
      guideWeight: 6,
      patchRadius: 4,
    });
  }

  // 3. Trim dark borders inside the image, then the blended edge pixels.
  const art = coverage(image, viewer.width);
  let t = 0;
  let b = viewer.height - 1;
  let l = 0;
  let r = viewer.width - 1;
  while (t < b && art.row(t, l, r, ART_INK) < BORDER_SHARE) t++;
  while (b > t && art.row(b, l, r, ART_INK) < BORDER_SHARE) b--;
  while (l < r && art.col(l, t, b, ART_INK) < BORDER_SHARE) l++;
  while (r > l && art.col(r, t, b, ART_INK) < BORDER_SHARE) r--;
  t += EDGE_BLEND;
  b -= EDGE_BLEND;
  if (viewer.left + l > 0) l += EDGE_BLEND;
  if (viewer.left + r < W - 1) r -= EDGE_BLEND;
  const crop = { left: l, top: t, width: r - l + 1, height: b - t + 1 };

  const out = path.join(OUT, file);
  const result = await sharp(extract(image, viewer.width, crop), { raw: { width: crop.width, height: crop.height, channels: 3 } })
    .jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(out);
  console.log(
    path.relative(root, out),
    `${result.width}x${result.height}`,
    `from y ${viewer.top + t}-${viewer.top + b}, x ${viewer.left + l}-${viewer.left + r}`,
    hasButton ? `Live Text button painted out (glass wash ${wash.toFixed(3)})` : 'no Live Text button',
    `${Math.round(result.size / 1024)}KB`,
  );
}

const only = process.argv.slice(2);
for (const file of fs.readdirSync(SRC).filter(name => name.endsWith('.jpg')).sort()) {
  if (only.length && !only.some(name => file.startsWith(name))) continue;
  await cropCover(file);
}
