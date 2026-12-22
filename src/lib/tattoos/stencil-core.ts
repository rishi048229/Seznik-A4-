/**
 * Picture → black-on-white tattoo stencil, as plain pixel maths on RGBA bytes. No DOM, no React Native:
 * the phone app feeds it pixels from Skia, the website from a <canvas>, tests from a PNG decoder.
 *
 * Modes (the first three are a line-for-line port of the app's native Stencil.make in VisionModule.kt):
 *  - lines:     pencil sketch (colour-dodge the image with its blurred negative, then threshold)
 *  - outline:   Sobel edges, keeping the strongest 3–15 % by detail
 *  - solid:     blur + Otsu threshold (blackwork)
 *  - threshold: plain cut at a grey level the artist picks (clean line art, scans of drawings, SVG)
 * then optional speck removal, line thickness (dilation) and invert.
 */

export type StencilMode = 'lines' | 'outline' | 'solid' | 'threshold';

export type StencilOptions = {
  mode: StencilMode;
  /** 1 (only the strongest lines) to 5 (every detail). */
  detail: number;
  /** 1 (as found) to 5 (thickest). */
  thickness: number;
  /** Remove tiny dots and noise. */
  clean: boolean;
  /**
   * 0–100. In "threshold" mode, the grey level that becomes ink (higher = more ink).
   * In the other modes it nudges the cut either way around the automatic value; 50 = automatic.
   */
  threshold?: number;
  /** White lines on black (for dark designs drawn as negatives). */
  invert?: boolean;
};

export type Pixels = { width: number; height: number; data: Uint8Array | Uint8ClampedArray };

/** 1 = ink, 0 = paper. */
export type InkMask = { width: number; height: number; ink: Uint8Array };

export const DEFAULT_STENCIL: StencilOptions = { mode: 'lines', detail: 3, thickness: 2, clean: true, threshold: 50, invert: false };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Luminance 0–255, with transparent pixels counted as white paper. */
export function toGray({ width, height, data }: Pixels) {
  const gray = new Int32Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const a = data[i * 4 + 3];
    const lum = Math.floor((r * 299 + g * 587 + b * 114) / 1000);
    gray[i] = Math.floor((lum * a + 255 * (255 - a)) / 255);
  }
  return gray;
}

export function makeStencilMask(pixels: Pixels, options: StencilOptions): InkMask {
  const w = pixels.width;
  const h = pixels.height;
  const gray = toGray(pixels);
  const d = clamp(Math.round(options.detail), 1, 5);
  const unit = Math.max(1, Math.floor(Math.max(w, h) / 400));
  // -1 … +1 around the automatic cut.
  const bias = (clamp(options.threshold ?? 50, 0, 100) - 50) / 50;
  let ink = new Uint8Array(w * h);

  if (options.mode === 'threshold') {
    const cut = Math.round(clamp(options.threshold ?? 50, 0, 100) * 2.55);
    for (let i = 0; i < gray.length; i += 1) ink[i] = gray[i] < cut ? 1 : 0;
  } else if (options.mode === 'solid') {
    const soft = blur(gray, w, h, unit);
    const cut = otsu(soft) + (d - 3) * 12 + Math.round(bias * 40);
    for (let i = 0; i < soft.length; i += 1) ink[i] = soft[i] < cut ? 1 : 0;
  } else if (options.mode === 'outline') {
    const soft = blur(gray, w, h, Math.floor((unit * (7 - d)) / 2) + 1);
    const mag = new Int32Array(w * h);
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        const i = y * w + x;
        const gx = -soft[i - w - 1] - 2 * soft[i - 1] - soft[i + w - 1] + soft[i - w + 1] + 2 * soft[i + 1] + soft[i + w + 1];
        const gy = -soft[i - w - 1] - 2 * soft[i - w] - soft[i - w + 1] + soft[i + w - 1] + 2 * soft[i + w] + soft[i + w + 1];
        mag[i] = Math.min(2040, Math.abs(gx) + Math.abs(gy));
      }
    }
    // Keep the strongest edges: 3 % of the picture at detail 1 up to 15 % at detail 5 (bias widens or narrows it).
    const share = clamp(0.03 * d * (1 + bias * 0.6), 0.01, 0.3);
    const cut = Math.max(percentile(mag, 1 - share), 40);
    for (let i = 0; i < mag.length; i += 1) ink[i] = mag[i] > cut ? 1 : 0;
  } else {
    // Pencil sketch: colour-dodge the image with its blurred negative, then threshold.
    const negative = new Int32Array(w * h);
    for (let i = 0; i < negative.length; i += 1) negative[i] = 255 - gray[i];
    const soft = blur(negative, w, h, unit * 3);
    const cut = clamp(236 + d * 3 + Math.round(bias * 14), 200, 254);
    for (let i = 0; i < gray.length; i += 1) {
      const dodge = Math.min(255, Math.floor((gray[i] * 255) / Math.max(1, 255 - soft[i])));
      ink[i] = dodge < cut ? 1 : 0;
    }
  }

  if (options.clean) removeSpecks(ink, w, h, unit * unit * (8 - d) * 3);
  for (let pass = 1; pass < clamp(Math.round(options.thickness), 1, 5); pass += 1) ink = dilate(ink, w, h);
  if (options.invert) for (let i = 0; i < ink.length; i += 1) ink[i] = ink[i] ? 0 : 1;
  return { width: w, height: h, ink };
}

/** Black ink on white paper, as RGBA bytes. */
export function maskToRgba(mask: InkMask): Uint8ClampedArray {
  const out = new Uint8ClampedArray(mask.width * mask.height * 4);
  for (let i = 0; i < mask.ink.length; i += 1) {
    const value = mask.ink[i] ? 0 : 255;
    out[i * 4] = value;
    out[i * 4 + 1] = value;
    out[i * 4 + 2] = value;
    out[i * 4 + 3] = 255;
  }
  return out;
}

/** Share of the picture that is ink, 0–1. Too much ink smudges on skin. */
export function inkCoverage(mask: InkMask) {
  let count = 0;
  for (let i = 0; i < mask.ink.length; i += 1) count += mask.ink[i];
  return mask.ink.length ? count / mask.ink.length : 0;
}

/** The box around the ink (with a margin of `pad` pixels), or the whole picture when there is no ink. */
export function inkBounds(mask: InkMask, pad = 0) {
  const { width: w, height: h, ink } = mask;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      if (!ink[row + x]) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return { x: 0, y: 0, width: w, height: h };
  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  return { x, y, width: Math.min(w, maxX + pad + 1) - x, height: Math.min(h, maxY + pad + 1) - y };
}

/** A part of the mask, e.g. trimmed to the ink so "9 cm wide" means the design itself is 9 cm. */
export function cropMask(mask: InkMask, box: { x: number; y: number; width: number; height: number }): InkMask {
  const ink = new Uint8Array(box.width * box.height);
  for (let y = 0; y < box.height; y += 1) {
    const from = (box.y + y) * mask.width + box.x;
    ink.set(mask.ink.subarray(from, from + box.width), y * box.width);
  }
  return { width: box.width, height: box.height, ink };
}

/** Trims the paper around the design, keeping 2 % of breathing room. */
export function trimToInk(mask: InkMask): InkMask {
  const pad = Math.round(Math.max(mask.width, mask.height) * 0.02);
  const box = inkBounds(mask, pad);
  if (box.width === mask.width && box.height === mask.height) return mask;
  return cropMask(mask, box);
}

/** Largest size that fits in maxSide on its long side, keeping the shape. */
export function fitSize(width: number, height: number, maxSide: number) {
  const long = Math.max(width, height);
  const scale = long > maxSide ? maxSide / long : 1;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)), scale };
}

/* ---------- maths ---------- */

/** Three box blurs ≈ a Gaussian blur. */
export function blur(input: Int32Array, w: number, h: number, radius: number) {
  if (radius < 1) return input.slice();
  const a = input.slice();
  const b = new Int32Array(input.length);
  for (let pass = 0; pass < 3; pass += 1) {
    boxH(a, b, w, h, radius);
    boxV(b, a, w, h, radius);
  }
  return a;
}

function boxH(src: Int32Array, dst: Int32Array, w: number, h: number, r: number) {
  const span = 2 * r + 1;
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    let sum = 0;
    for (let k = -r; k <= r; k += 1) sum += src[row + clamp(k, 0, w - 1)];
    for (let x = 0; x < w; x += 1) {
      dst[row + x] = Math.floor(sum / span);
      sum += src[row + Math.min(x + r + 1, w - 1)] - src[row + Math.max(x - r, 0)];
    }
  }
}

function boxV(src: Int32Array, dst: Int32Array, w: number, h: number, r: number) {
  const span = 2 * r + 1;
  for (let x = 0; x < w; x += 1) {
    let sum = 0;
    for (let k = -r; k <= r; k += 1) sum += src[clamp(k, 0, h - 1) * w + x];
    for (let y = 0; y < h; y += 1) {
      dst[y * w + x] = Math.floor(sum / span);
      sum += src[Math.min(y + r + 1, h - 1) * w + x] - src[Math.max(y - r, 0) * w + x];
    }
  }
}

export function otsu(values: Int32Array) {
  const hist = new Float64Array(256);
  for (let i = 0; i < values.length; i += 1) hist[clamp(values[i], 0, 255)] += 1;
  const total = values.length;
  let sumAll = 0;
  for (let i = 0; i < 256; i += 1) sumAll += i * hist[i];
  let sumB = 0;
  let weightB = 0;
  let best = 0;
  let threshold = 128;
  for (let t = 0; t < 256; t += 1) {
    weightB += hist[t];
    if (weightB === 0) continue;
    const weightF = total - weightB;
    if (weightF === 0) break;
    sumB += t * hist[t];
    const meanB = sumB / weightB;
    const meanF = (sumAll - sumB) / weightF;
    const between = weightB * weightF * (meanB - meanF) * (meanB - meanF);
    if (between > best) {
      best = between;
      threshold = t;
    }
  }
  return threshold;
}

function percentile(values: Int32Array, fraction: number) {
  const hist = new Float64Array(2041);
  for (let i = 0; i < values.length; i += 1) hist[clamp(values[i], 0, 2040)] += 1;
  const target = Math.floor(values.length * fraction);
  let seen = 0;
  for (let i = 0; i < hist.length; i += 1) {
    seen += hist[i];
    if (seen >= target) return i;
  }
  return 2040;
}

function dilate(src: Uint8Array, w: number, h: number) {
  const out = new Uint8Array(src.length);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      out[i] =
        src[i] || (x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y > 0 && src[i - w]) || (y < h - 1 && src[i + w]) ? 1 : 0;
    }
  }
  return out;
}

/** Clears ink islands smaller than `minArea` pixels. */
function removeSpecks(ink: Uint8Array, w: number, h: number, minArea: number) {
  if (minArea <= 1) return;
  const seen = new Uint8Array(ink.length);
  const stack = new Int32Array(ink.length);
  const island = new Int32Array(ink.length);
  for (let start = 0; start < ink.length; start += 1) {
    if (!ink[start] || seen[start]) continue;
    let top = 0;
    let count = 0;
    stack[top++] = start;
    seen[start] = 1;
    while (top > 0) {
      const i = stack[--top];
      island[count++] = i;
      const x = i % w;
      if (x > 0 && ink[i - 1] && !seen[i - 1]) {
        seen[i - 1] = 1;
        stack[top++] = i - 1;
      }
      if (x < w - 1 && ink[i + 1] && !seen[i + 1]) {
        seen[i + 1] = 1;
        stack[top++] = i + 1;
      }
      if (i >= w && ink[i - w] && !seen[i - w]) {
        seen[i - w] = 1;
        stack[top++] = i - w;
      }
      if (i + w < ink.length && ink[i + w] && !seen[i + w]) {
        seen[i + w] = 1;
        stack[top++] = i + w;
      }
    }
    if (count < minArea) for (let k = 0; k < count; k += 1) ink[island[k]] = 0;
  }
  void h;
}
