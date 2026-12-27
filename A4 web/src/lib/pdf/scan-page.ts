import type { PreparedImage } from './images';

/**
 * Scan to PDF: finds the sheet of paper in a camera photo and straightens it, so the table around the page is
 * not printed. Plain canvas work, no library: a bright four-cornered shape on a darker background is taken as the
 * page. When that is not clear the photo is left whole and the corners can be set by hand.
 */

export type Corner = { x: number; y: number };
/** Top-left, top-right, bottom-right, bottom-left, as fractions (0 to 1) of the picture. */
export type Corners = [Corner, Corner, Corner, Corner];

export const WHOLE: Corners = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

const LOOK_SIDE = 320;
const MAX_SIDE = 2600;

const blobOf = (img: PreparedImage) => new Blob([img.bytes as BlobPart], { type: img.format === 'png' ? 'image/png' : 'image/jpeg' });

async function pixels(img: PreparedImage, maxSide: number) {
  const bitmap = await createImageBitmap(blobOf(img));
  const k = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * k));
  canvas.height = Math.max(1, Math.round(bitmap.height * k));
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  canvas.width = canvas.height = 0;
  return data;
}

/** Otsu's threshold, with the mean brightness on each side of it. */
function split(grey: Uint8Array) {
  const hist = new Uint32Array(256);
  let sum = 0;
  for (const v of grey) {
    hist[v] += 1;
    sum += v;
  }
  let best = { level: 127, dark: 0, light: 0, score: -1 };
  let n = 0;
  let s = 0;
  for (let v = 0; v < 255; v += 1) {
    n += hist[v];
    s += v * hist[v];
    const rest = grey.length - n;
    if (!n || !rest) continue;
    const dark = s / n;
    const light = (sum - s) / rest;
    const score = n * rest * (light - dark) ** 2;
    if (score > best.score) best = { level: v, dark, light, score };
  }
  return best;
}

export function quadArea(c: Corners) {
  let a = 0;
  for (let i = 0; i < 4; i += 1) a += c[i].x * c[(i + 1) % 4].y - c[(i + 1) % 4].x * c[i].y;
  return a / 2;
}

/** Four corners in order, none folded in or crossing. */
export function isConvex(c: Corners) {
  return c.every((p, i) => {
    const q = c[(i + 1) % 4];
    const r = c[(i + 2) % 4];
    return (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x) > 0.002;
  });
}

/**
 * Paper ends abruptly: just inside each side it is bright, just outside dark, along nearly the whole side. A sky or
 * a lit wall fades instead. Sides that run off the photo are not judged; at least two must be visible.
 */
function sharpEdges(grey: Uint8Array, w: number, h: number, c: Corners, step: number) {
  const mid = { x: c.reduce((s, p) => s + p.x * w, 0) / 4, y: c.reduce((s, p) => s + p.y * h, 0) / 4 };
  let sides = 0;
  for (let i = 0; i < 4; i += 1) {
    const a = { x: c[i].x * w, y: c[i].y * h };
    const b = { x: c[(i + 1) % 4].x * w, y: c[(i + 1) % 4].y * h };
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let nx = -(b.y - a.y) / len;
    let ny = (b.x - a.x) / len;
    if (nx * (mid.x - a.x) + ny * (mid.y - a.y) < 0) {
      nx = -nx;
      ny = -ny;
    }
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : grey[(y | 0) * w + (x | 0)]);
    let good = 0;
    let judged = 0;
    for (let t = 0.06; t < 0.95; t += 0.03) {
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      const outside = at(x - nx * 4, y - ny * 4);
      if (outside < 0) continue;
      judged += 1;
      if (at(x + nx * 4, y + ny * 4) - outside >= step) good += 1;
    }
    if (judged < 15) continue;
    if (good / judged < 0.8) return false;
    sides += 1;
  }
  return sides >= 2;
}

/** The page in the photo, or null when there is no clear bright sheet on a darker background. */
export async function findPage(img: PreparedImage): Promise<Corners | null> {
  const { data, width: w, height: h } = await pixels(img, LOOK_SIDE);
  const grey = new Uint8Array(w * h);
  for (let i = 0; i < grey.length; i += 1) grey[i] = (data[i * 4] * 77 + data[i * 4 + 1] * 150 + data[i * 4 + 2] * 29) >> 8;
  const cut = split(grey);
  if (cut.light - cut.dark < 45) return null;

  // Largest connected bright area. For each, the furthest point towards each corner of the picture.
  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let page: { size: number; corners: Corners } | null = null;
  for (let start = 0; start < grey.length; start += 1) {
    if (seen[start] || grey[start] <= cut.level) continue;
    let top = 0;
    let size = 0;
    stack[top++] = start;
    seen[start] = 1;
    const far = [-Infinity, -Infinity, -Infinity, -Infinity];
    const at = [start, start, start, start];
    while (top) {
      const i = stack[--top];
      const x = i % w;
      const y = (i - x) / w;
      size += 1;
      const reach = [-(x + y), x - y, x + y, y - x];
      for (let k = 0; k < 4; k += 1) {
        if (reach[k] > far[k]) {
          far[k] = reach[k];
          at[k] = i;
        }
      }
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (n < 0 || seen[n] || grey[n] <= cut.level) continue;
        seen[n] = 1;
        stack[top++] = n;
      }
    }
    if (!page || size > page.size) {
      page = { size, corners: at.map((i) => ({ x: ((i % w) + 0.5) / w, y: (Math.floor(i / w) + 0.5) / h })) as Corners };
    }
  }
  if (!page || !isConvex(page.corners)) return null;
  const area = quadArea(page.corners);
  const filled = page.size / (w * h) / area;
  // Too small to be the page, already the whole photo, or not a four-sided sheet (print leaves holes, so some slack).
  if (area < 0.15 || area > 0.96 || filled < 0.72 || filled > 1.08) return null;
  return sharpEdges(grey, w, h, page.corners, (cut.light - cut.dark) * 0.4) ? page.corners : null;
}

/** Maps the unit square onto the four corners (projective), as the 8 numbers of the matrix. */
function squareTo(c: { x: number; y: number }[]) {
  const [p0, p1, p2, p3] = c;
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const sx = p0.x - p1.x + p2.x - p3.x;
  const sy = p0.y - p1.y + p2.y - p3.y;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  return { a: p1.x - p0.x + g * p1.x, b: p3.x - p0.x + h * p3.x, c: p0.x, d: p1.y - p0.y + g * p1.y, e: p3.y - p0.y + h * p3.y, f: p0.y, g, h };
}

/** The page inside the corners, pulled straight. The result has its own `url`, for the caller to revoke. */
export async function cropPage(img: PreparedImage, corners: Corners): Promise<PreparedImage> {
  const src = await pixels(img, 4000);
  const px = corners.map((p) => ({ x: p.x * (src.width - 1), y: p.y * (src.height - 1) }));
  const side = (i: number, j: number) => Math.hypot(px[i].x - px[j].x, px[i].y - px[j].y);
  let w = Math.max(side(0, 1), side(3, 2));
  let h = Math.max(side(0, 3), side(1, 2));
  // A sheet close to A4 becomes exactly A4: a photo from an angle shortens one side.
  const ratio = Math.max(w, h) / Math.min(w, h);
  if (Math.abs(ratio - Math.SQRT2) < 0.12) {
    if (h >= w) h = w * Math.SQRT2;
    else w = h * Math.SQRT2;
  }
  const k = Math.min(1, MAX_SIDE / Math.max(w, h));
  const W = Math.max(8, Math.round(w * k));
  const H = Math.max(8, Math.round(h * k));
  const m = squareTo(px);
  const out = new ImageData(W, H);
  const from = src.data;
  const to = out.data;
  const sw = src.width;
  for (let y = 0; y < H; y += 1) {
    const v = (y + 0.5) / H;
    for (let x = 0; x < W; x += 1) {
      const u = (x + 0.5) / W;
      const z = m.g * u + m.h * v + 1;
      const X = Math.min(sw - 1.001, Math.max(0, (m.a * u + m.b * v + m.c) / z));
      const Y = Math.min(src.height - 1.001, Math.max(0, (m.d * u + m.e * v + m.f) / z));
      const x0 = X | 0;
      const y0 = Y | 0;
      const fx = X - x0;
      const fy = Y - y0;
      const i = (y0 * sw + x0) * 4;
      const o = (y * W + x) * 4;
      for (let ch = 0; ch < 3; ch += 1) {
        const top = from[i + ch] * (1 - fx) + from[i + 4 + ch] * fx;
        const low = from[i + sw * 4 + ch] * (1 - fx) + from[i + sw * 4 + 4 + ch] * fx;
        to[o + ch] = top * (1 - fy) + low * fy;
      }
      to[o + 3] = 255;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.getContext('2d')!.putImageData(out, 0, 0);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error('Could not cut out the page.');
  return { bytes: new Uint8Array(await blob.arrayBuffer()), format: 'jpg', width: W, height: H, name: img.name, url: URL.createObjectURL(blob) };
}

/** Automatic crop: a hair inside the found edge, so no line of table shows. */
export function inset(c: Corners, by = 0.008): Corners {
  const cx = c.reduce((s, p) => s + p.x, 0) / 4;
  const cy = c.reduce((s, p) => s + p.y, 0) / 4;
  return c.map((p) => ({ x: p.x + (cx - p.x) * by * 2, y: p.y + (cy - p.y) * by * 2 })) as Corners;
}
