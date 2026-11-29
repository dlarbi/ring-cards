// Box blur of the known pixels only (normalized), so hole colours never leak in.
function blurKnown(rgb, width, height, hole, radius) {
  const N = width * height;
  const sum = new Float64Array((width + 1) * (height + 1) * 4);
  const s = width + 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const k = hole[i] ? 0 : 1;
      const o = ((y + 1) * s + x + 1) * 4;
      const up = (y * s + x + 1) * 4;
      const lf = ((y + 1) * s + x) * 4;
      const ul = (y * s + x) * 4;
      for (let c = 0; c < 3; c++) sum[o + c] = k * rgb[i * 3 + c] + sum[up + c] + sum[lf + c] - sum[ul + c];
      sum[o + 3] = k + sum[up + 3] + sum[lf + 3] - sum[ul + 3];
    }
  }
  const out = new Float32Array(N * 3);
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      const a = ((y1 + 1) * s + x1 + 1) * 4;
      const b = (y0 * s + x1 + 1) * 4;
      const c = ((y1 + 1) * s + x0) * 4;
      const d = (y0 * s + x0) * 4;
      const n = sum[a + 3] - sum[b + 3] - sum[c + 3] + sum[d + 3] || 1;
      for (let ch = 0; ch < 3; ch++) out[(y * width + x) * 3 + ch] = (sum[a + ch] - sum[b + ch] - sum[c + ch] + sum[d + ch]) / n;
    }
  }
  return out;
}

// Exemplar-based inpainting (Criminisi, Pérez & Toyama 2004) for small holes in
// an RGB buffer. Fills `hole` (1 = missing) in place from patches found nearby.
// An optional `guide` (blurred RGB per pixel, valid where `guideMask` is 1) steers
// the choice of patch towards the colours that belong under the hole.
export function inpaint(
  rgb,
  width,
  height,
  hole,
  { patchRadius = 5, searchMargin = 150, guide = null, guideMask = null, guideBlur = 10, guideWeight = 1 } = {},
) {
  const W = width;
  const H = height;
  const P = patchRadius;
  const N = W * H;
  const known = new Uint8Array(N);
  const confidence = new Float32Array(N);
  const lum = new Float32Array(N);
  const blurred = guide ? blurKnown(rgb, W, H, hole, guideBlur) : null;
  let minX = W;
  let minY = H;
  let maxX = -1;
  let maxY = -1;
  let remaining = 0;

  for (let i = 0; i < N; i++) {
    lum[i] = 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2];
    if (hole[i]) {
      const x = i % W;
      const y = (i - x) / W;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      remaining++;
    } else {
      known[i] = 1;
      confidence[i] = 1;
    }
  }
  if (!remaining) return;
  if (minX < P + 1 || minY < P + 1 || maxX > W - P - 2 || maxY > H - P - 2) {
    throw new Error('inpaint: hole must stay clear of the image edge');
  }

  // Source patches: fully known, inside the image, near the hole.
  const stride = W + 1;
  const holeIntegral = new Int32Array(stride * (H + 1));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      holeIntegral[(y + 1) * stride + x + 1] =
        (hole[y * W + x] ? 1 : 0) +
        holeIntegral[y * stride + x + 1] +
        holeIntegral[(y + 1) * stride + x] -
        holeIntegral[y * stride + x];
    }
  }
  const holeIn = (x0, y0, x1, y1) =>
    holeIntegral[(y1 + 1) * stride + x1 + 1] -
    holeIntegral[y0 * stride + x1 + 1] -
    holeIntegral[(y1 + 1) * stride + x0] +
    holeIntegral[y0 * stride + x0];
  const sources = [];
  for (let y = Math.max(P, minY - searchMargin); y <= Math.min(H - 1 - P, maxY + searchMargin); y++) {
    for (let x = Math.max(P, minX - searchMargin); x <= Math.min(W - 1 - P, maxX + searchMargin); x++) {
      if (holeIn(x - P, y - P, x + P, y + P) === 0) sources.push(y * W + x);
    }
  }
  const sourceCenters = Int32Array.from(sources);

  const offsets = [];
  for (let dy = -P; dy <= P; dy++) for (let dx = -P; dx <= P; dx++) offsets.push(dy * W + dx);
  const patchArea = offsets.length;

  const sobel = i => {
    const gx = lum[i - W + 1] + 2 * lum[i + 1] + lum[i + W + 1] - lum[i - W - 1] - 2 * lum[i - 1] - lum[i + W - 1];
    const gy = lum[i + W - 1] + 2 * lum[i + W] + lum[i + W + 1] - lum[i - W - 1] - 2 * lum[i - W] - lum[i - W + 1];
    return [gx, gy];
  };
  const fullyKnown3x3 = i =>
    known[i - W - 1] && known[i - W] && known[i - W + 1] && known[i - 1] && known[i + 1] && known[i + W - 1] && known[i + W] && known[i + W + 1];

  const knownOffsets = new Int32Array(patchArea);
  const unknownOffsets = new Int32Array(patchArea);
  const guidedOffsets = new Int32Array(patchArea);

  while (remaining > 0) {
    let target = -1;
    let targetConfidence = 0;
    let bestPriority = -1;

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const i = y * W + x;
        if (known[i] || !(known[i - 1] || known[i + 1] || known[i - W] || known[i + W])) continue;

        let c = 0;
        for (const o of offsets) if (known[i + o]) c += confidence[i + o];
        c /= patchArea;

        const nx = known[i - W + 1] + 2 * known[i + 1] + known[i + W + 1] - known[i - W - 1] - 2 * known[i - 1] - known[i + W - 1];
        const ny = known[i + W - 1] + 2 * known[i + W] + known[i + W + 1] - known[i - W - 1] - 2 * known[i - W] - known[i - W + 1];
        const nl = Math.hypot(nx, ny) || 1;

        let gx = 0;
        let gy = 0;
        let g = 0;
        for (const o of offsets) {
          const j = i + o;
          if (!known[j] || !fullyKnown3x3(j)) continue;
          const [sx, sy] = sobel(j);
          const m = sx * sx + sy * sy;
          if (m > g) {
            g = m;
            gx = sx;
            gy = sy;
          }
        }
        // Isophote (-gy, gx) against the fill-front normal.
        const data = Math.abs((-gy * nx + gx * ny) / nl) / (4 * 255);
        const priority = c * (data + 0.001);
        if (priority > bestPriority) {
          bestPriority = priority;
          target = i;
          targetConfidence = c;
        }
      }
    }

    let nKnown = 0;
    let nUnknown = 0;
    for (const o of offsets) {
      if (known[target + o]) knownOffsets[nKnown++] = o;
      else unknownOffsets[nUnknown++] = o;
    }

    let nGuided = 0;
    if (guide) {
      for (let k = 0; k < nUnknown; k++) if (guideMask[target + unknownOffsets[k]]) guidedOffsets[nGuided++] = unknownOffsets[k];
    }

    let bestSource = sourceCenters[0];
    let bestDistance = Infinity;
    for (let s = 0; s < sourceCenters.length; s++) {
      const q = sourceCenters[s];
      let distance = 0;
      for (let k = 0; k < nKnown; k++) {
        const a = (target + knownOffsets[k]) * 3;
        const b = (q + knownOffsets[k]) * 3;
        const dr = rgb[a] - rgb[b];
        const dg = rgb[a + 1] - rgb[b + 1];
        const db = rgb[a + 2] - rgb[b + 2];
        distance += dr * dr + dg * dg + db * db;
        if (distance >= bestDistance) break;
      }
      for (let k = 0; k < nGuided && distance < bestDistance; k++) {
        const a = (target + guidedOffsets[k]) * 3;
        const b = (q + guidedOffsets[k]) * 3;
        const dr = guide[a] - blurred[b];
        const dg = guide[a + 1] - blurred[b + 1];
        const db = guide[a + 2] - blurred[b + 2];
        distance += guideWeight * (dr * dr + dg * dg + db * db);
      }
      if (distance < bestDistance) {
        bestDistance = distance;
        bestSource = q;
      }
    }

    for (let k = 0; k < nUnknown; k++) {
      const t = target + unknownOffsets[k];
      const s = bestSource + unknownOffsets[k];
      rgb[t * 3] = rgb[s * 3];
      rgb[t * 3 + 1] = rgb[s * 3 + 1];
      rgb[t * 3 + 2] = rgb[s * 3 + 2];
      lum[t] = lum[s];
      known[t] = 1;
      confidence[t] = targetConfidence;
      remaining--;
    }
  }
}

// Guided Poisson fill (Pérez, Gangnet & Blake 2003): the hole takes its gradients
// from `guide` where `guideMask` is set (smooth elsewhere) and meets the known
// pixels seamlessly at its edge. Fine grain sampled from the ring around the hole
// keeps the fill from looking airbrushed.
export function poissonFill(rgb, width, height, hole, guide, guideMask, { iterations = 1500, grain = 0.8, seed = 7 } = {}) {
  const W = width;
  const cells = [];
  for (let i = 0; i < W * height; i++) if (hole[i]) cells.push(i);
  if (!cells.length) return;

  const field = new Float32Array(W * height * 3);
  for (let i = 0; i < W * height; i++) for (let c = 0; c < 3; c++) field[i * 3 + c] = rgb[i * 3 + c];
  for (const i of cells) {
    const g = guideMask[i] ? guide : null;
    for (let c = 0; c < 3; c++) field[i * 3 + c] = g ? g[i * 3 + c] : 128;
  }

  const neighbours = i => [i - 1, i + 1, i - W, i + W];
  const omega = 1.9;
  for (let it = 0; it < iterations; it++) {
    for (const i of cells) {
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (const j of neighbours(i)) {
          sum += field[j * 3 + c];
          if (guideMask[i] && guideMask[j]) sum += guide[i * 3 + c] - guide[j * 3 + c];
        }
        const v = sum / 4;
        field[i * 3 + c] += omega * (v - field[i * 3 + c]);
      }
    }
  }

  // Grain: high-pass detail of the ring just outside the hole, re-used at random.
  let minX = W;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  for (const i of cells) {
    const x = i % W;
    const y = (i - x) / W;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const ring = [];
  const pad = 22;
  const lumAt = i => 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2];
  for (let y = Math.max(2, minY - pad); y <= Math.min(height - 3, maxY + pad); y++) {
    for (let x = Math.max(2, minX - pad); x <= Math.min(W - 3, maxX + pad); x++) {
      const i = y * W + x;
      if (hole[i]) continue;
      let blocked = false;
      let local = 0;
      for (let dy = -2; dy <= 2 && !blocked; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const j = i + dy * W + dx;
          if (hole[j]) {
            blocked = true;
            break;
          }
          local += lumAt(j);
        }
      }
      if (!blocked) ring.push(lumAt(i) - local / 25);
    }
  }
  ring.sort((a, b) => a - b);
  // Clip outliers so text edges in the ring don't become speckles.
  const lo = ring[Math.floor(ring.length * 0.15)] ?? 0;
  const hi = ring[Math.floor(ring.length * 0.85)] ?? 0;
  const detail = ring.filter(v => v >= lo && v <= hi);
  let state = seed;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };

  for (const i of cells) {
    const n = detail.length ? grain * detail[Math.floor(random() * detail.length)] : 0;
    for (let c = 0; c < 3; c++) rgb[i * 3 + c] = Math.max(0, Math.min(255, Math.round(field[i * 3 + c] + n)));
  }
}

export function discMask(width, height, { x, y, r }) {
  const mask = new Uint8Array(width * height);
  for (let yy = Math.max(0, Math.floor(y - r)); yy <= Math.min(height - 1, Math.ceil(y + r)); yy++) {
    for (let xx = Math.max(0, Math.floor(x - r)); xx <= Math.min(width - 1, Math.ceil(x + r)); xx++) {
      if ((xx - x) ** 2 + (yy - y) ** 2 <= r * r) mask[yy * width + xx] = 1;
    }
  }
  return mask;
}
