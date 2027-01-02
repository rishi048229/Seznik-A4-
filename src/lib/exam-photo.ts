import { padJpeg, readJpeg, setJpegDpi } from '@/lib/jpeg';
import type { Crop } from '@/lib/printables/id-photos';

/**
 * Photo and signature for exam and job forms: the sizes the forms ask for, the search for a JPEG that fits the
 * KB range, and the signature clean-up. Pure code for the phone and the website; each brings its own encoder.
 * Tests: npx tsx scripts/exam-photo/check.ts
 */

export type ExamKind = 'photo' | 'signature';

export type ExamSpec = {
  /** Pixels of the finished JPEG. */
  w: number;
  h: number;
  /** File size the form accepts, in KB. 0 = no minimum. */
  minKb: number;
  maxKb: number;
  /** Written into the file when the form gives its size in cm. */
  dpi?: number;
};

export type ExamPreset = {
  id: string;
  label: string;
  /** Extra words on the chip's line, e.g. which notice. */
  from: string;
  source: string;
  photo?: ExamSpec & { note: string };
  signature?: ExamSpec & { note: string };
};

/** The day every source below was opened and read. */
export const PRESETS_READ = '1 January 2027';

/**
 * Only forms whose official notice was read (all on 2027-01-01). `note` says what the notice itself fixes, so a
 * size we picked inside a range is never passed off as the form's own.
 */
export const EXAM_PRESETS: readonly ExamPreset[] = [
  {
    // SSC JE 2026 notice: "signature in JPEG format (10 to 20 KB) … about 6.0 cm (width) x 2.0 cm (height)". Same in the
    // Stenographer, CHSL, CGL 2026 and GD notices; the GD notice (notice_01122025.pdf) adds "at a resolution of 300 DPI".
    // The CGL and CHSL 2026 annexures say 4.0 x 2.0 cm in one place. The photo is taken live in the form.
    id: 'ssc',
    label: 'SSC',
    from: 'SSC notices of 2026 (CGL, CHSL, JE, Stenographer)',
    source: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_je_2026.pdf',
    signature: { w: 709, h: 236, minKb: 10, maxKb: 20, dpi: 300, note: 'The notice asks for about 6 × 2 cm. SSC takes your photo live in the form.' },
  },
  {
    // UPSC "Instructions for uploading the photo & signature": photo jpg 20–200 KB, face 75%; signature 20–100 KB,
    // "350 - 500 pixels", three signatures one below the other. Each side 350–1000 px: upsconline.gov.in/upsc/OTRP/candidate/faq.php
    id: 'upsc',
    label: 'UPSC',
    from: 'UPSC instructions for uploading the photo and signature',
    source: 'https://upsconline.nic.in/caf/assets/PDF/instruction-photo-signature-upload-upsc.pdf',
    photo: { w: 700, h: 900, minKb: 20, maxKb: 200, note: 'UPSC allows 350 to 1000 pixels a side. The face should fill three quarters of the photo, on plain white.' },
    signature: { w: 450, h: 450, minKb: 20, maxKb: 100, note: 'UPSC allows 350 to 500 pixels. Sign three times, one below the other, in black ink, and take all three in one picture.' },
  },
  {
    // RRB CEN 01/2026 (ALP) para 13.5: "JPG/JPEG only", "Between 30 KB and 49 KB", "Minimum 140 pixels (width) x 60 pixels
    // (height)", box 35 x 20 mm. Same in CEN 09/2025 and CEN 05/2025. The RRB sites did not answer on that day, so the PDFs
    // were read from the Internet Archive's copies of this address (17 June 2026). The photo is taken live in the form.
    id: 'rrb',
    label: 'Railway RRB',
    from: 'RRB notice CEN 01/2026',
    source: 'https://www.rrbchennai.gov.in/downloads/detail%20cen%2001%202026%20eng%20.pdf',
    signature: { w: 420, h: 240, minKb: 30, maxKb: 49, dpi: 300, note: 'At least 140 × 60 pixels, in a 35 × 20 mm box. Black ink, running hand. RRB takes your photo live in the form.' },
  },
  {
    // IBPS CRP PO/MT-XVI notification (30.06.2026), scanning annexure: photo 200 x 230 px (preferred), 20–50 KB; signature
    // 140 x 60 px (preferred), 10–20 KB. The RBI (Jan 2026) and Punjab & Sind Bank (Mar 2026) guidelines on ibpsreg.ibps.in match.
    id: 'ibps',
    label: 'IBPS & banks',
    from: 'IBPS PO/MT-XVI notification, 2026',
    source: 'https://www.ibps.in/wp-content/uploads/Detailed-Notification_CRP-PO-XVI_Final_V1_30.06.2026.pdf',
    photo: { w: 200, h: 230, minKb: 20, maxKb: 50, dpi: 200, note: 'The size IBPS prefers. RBI and other bank forms run by IBPS ask for the same.' },
    signature: { w: 140, h: 60, minKb: 10, maxKb: 20, dpi: 200, note: 'The size IBPS prefers. Black ink on white paper, not in capital letters.' },
  },
  {
    // NEET (UG) 2026 information bulletin: photo JPG 10–200 kb, 80% face, white background; signature JPG 10–100 kb. No pixel size.
    id: 'neet',
    label: 'NEET UG',
    from: 'NEET (UG) 2026 information bulletin',
    source: 'https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2026/02/202602231394640855.pdf',
    photo: { w: 413, h: 531, minKb: 10, maxKb: 200, dpi: 300, note: 'The bulletin fixes only the KB, so this is passport shape (3.5 × 4.5 cm). Face about 80%, ears visible, white background.' },
    signature: { w: 413, h: 177, minKb: 10, maxKb: 100, dpi: 300, note: 'The bulletin fixes only the KB, so this is a common signature shape (3.5 × 1.5 cm).' },
  },
  {
    // JEE (Main) 2027 information bulletin: photo JPG/JPEG 10–200 kB, 80% face, white background; signature 10–100 kB. No pixel size.
    id: 'jee',
    label: 'JEE Main',
    from: 'JEE (Main) 2027 information bulletin',
    source: 'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/10/202610241890224107.pdf',
    photo: { w: 413, h: 531, minKb: 10, maxKb: 200, dpi: 300, note: 'The bulletin fixes only the KB, so this is passport shape (3.5 × 4.5 cm). Face about 80%, ears visible, white background.' },
    signature: { w: 413, h: 177, minKb: 10, maxKb: 100, dpi: 300, note: 'The bulletin fixes only the KB, so this is a common signature shape (3.5 × 1.5 cm).' },
  },
  {
    // CUET (PG) 2026 information bulletin: photo 10–200 kb, signature 10–50 kb, JPG/JPEG. No pixel size.
    id: 'cuet-pg',
    label: 'CUET PG',
    from: 'CUET (PG) 2026 information bulletin',
    source: 'https://cdnbbsr.s3waas.gov.in/s388a839f2f6f1427879fc33ee4acf4f66/uploads/2025/12/202512131214057027.pdf',
    photo: { w: 413, h: 531, minKb: 10, maxKb: 200, dpi: 300, note: 'The bulletin fixes only the KB, so this is passport shape (3.5 × 4.5 cm).' },
    signature: { w: 413, h: 177, minKb: 10, maxKb: 50, dpi: 300, note: 'The bulletin fixes only the KB, so this is a common signature shape (3.5 × 1.5 cm).' },
  },
  {
    // Joint CSIR-UGC NET December 2025 information bulletin: photo 10–200 kb, signature 4–30 kb, JPG only. No pixel size.
    id: 'csir-net',
    label: 'CSIR NET',
    from: 'Joint CSIR-UGC NET December 2025 bulletin',
    source: 'https://csirnet.nta.ac.in/images/information-bulletin-csir-december-2025.pdf',
    photo: { w: 413, h: 531, minKb: 10, maxKb: 200, dpi: 300, note: 'The bulletin fixes only the KB, so this is passport shape (3.5 × 4.5 cm).' },
    signature: { w: 413, h: 177, minKb: 4, maxKb: 30, dpi: 300, note: 'The bulletin fixes only the KB, so this is a common signature shape (3.5 × 1.5 cm).' },
  },
  {
    // GATE 2027 (IIT Madras): photo 200 x 260 to 530 x 690 px, aspect 0.66–0.89, 5–600 kB, face 60–70%;
    // signature 250 x 80 to 580 x 180 px, 3–300 kB, covering 70–80% of the picture, black or dark blue ink.
    id: 'gate',
    label: 'GATE',
    from: 'GATE 2027 photograph and signature page',
    source: 'https://gate2027.iitm.ac.in/photograph_and_signature',
    photo: { w: 480, h: 600, minKb: 5, maxKb: 600, note: 'GATE allows 200 × 260 to 530 × 690 pixels. The face should cover 60 to 70% of the photo.' },
    signature: { w: 560, h: 175, minKb: 3, maxKb: 300, note: 'GATE allows 250 × 80 to 580 × 180 pixels. The signature should fill 70 to 80% of the picture.' },
  },
  {
    // Protean (NSDL) online PAN application, scan specifications: 200 DPI, colour JPEG; photo 3.5 x 2.5 cm, max 20 KB;
    // signature 2 x 4.5 cm, max 10 KB. (UTIITSL is a different portal: its sizes were not found on a page we could read.)
    id: 'pan',
    label: 'PAN card',
    from: 'Protean (NSDL) online PAN instructions',
    source: 'https://tin.tin.proteantech.in/pan/InstructionDSC.html',
    photo: { w: 197, h: 276, minKb: 0, maxKb: 20, dpi: 200, note: '2.5 × 3.5 cm at 200 DPI, in colour. For the Protean (NSDL) site; UTIITSL may differ.' },
    signature: { w: 354, h: 157, minKb: 0, maxKb: 10, dpi: 200, note: '4.5 × 2 cm at 200 DPI. For the Protean (NSDL) site; UTIITSL may differ.' },
  },
];

/** What the custom boxes start with. */
export const CUSTOM_START: Record<ExamKind, ExamSpec> = {
  photo: { w: 200, h: 230, minKb: 20, maxKb: 50 },
  signature: { w: 140, h: 60, minKb: 10, maxKb: 20 },
};

export const presetsFor = (kind: ExamKind) => EXAM_PRESETS.filter((p) => p[kind]);

/** "20 to 50 KB", "up to 20 KB" */
export const kbRange = (spec: Pick<ExamSpec, 'minKb' | 'maxKb'>) => (spec.minKb > 0 ? `${spec.minKb} to ${spec.maxKb} KB` : `up to ${spec.maxKb} KB`);

/** "23.4 KB", of 1024 bytes like a phone or computer shows it. */
export const kbText = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

/** What is wrong with typed numbers, in plain words, or null. */
export function specProblem(spec: ExamSpec): string | null {
  const whole = (n: number) => Number.isInteger(n);
  if (!whole(spec.w) || !whole(spec.h) || spec.w < 30 || spec.h < 30 || spec.w > 4000 || spec.h > 4000) return 'Width and height must be between 30 and 4000 pixels.';
  if (!(spec.maxKb > 0) || spec.maxKb > 10_000) return 'Type the largest size in KB, up to 10000.';
  if (!(spec.minKb >= 0)) return 'Type the smallest size in KB, or 0.';
  if (spec.minKb > spec.maxKb) return 'The smallest KB is more than the largest.';
  return null;
}

/**
 * The bytes to aim for. Some sites count a KB as 1000 bytes and some as 1024, so the file is kept inside both
 * readings of the range whenever the range is wide enough for that.
 */
export function byteRange(spec: Pick<ExamSpec, 'minKb' | 'maxKb'>): { min: number; max: number } {
  const min = Math.ceil(spec.minKb * 1024);
  const max = Math.floor(spec.maxKb * 1000);
  return min <= max ? { min, max } : { min, max: Math.floor(spec.maxKb * 1024) };
}

export type FitResult =
  | { ok: true; bytes: Uint8Array; width: number; height: number; quality: number; padded: boolean }
  | { ok: false; /** The smallest file that could be made, in bytes. */ smallest: number; reason: 'too-big' | 'broken' };

/** Below this the picture falls apart, so the form's limit cannot honestly be met at that pixel size. */
const LOWEST = 12;

/**
 * Finds the best JPEG inside the form's KB range: the highest quality that fits; and when even the best quality
 * is under the minimum, blank filler is added (the picture is not touched). The finished bytes are read back:
 * `ok` means they were measured, not assumed.
 */
export async function fitJpeg(spec: ExamSpec, encode: (quality: number) => Promise<Uint8Array> | Uint8Array): Promise<FitResult> {
  const { min, max } = byteRange(spec);
  const made = new Map<number, Uint8Array>();
  const at = async (q: number) => {
    const have = made.get(q);
    if (have) return have;
    const raw = await encode(q);
    const bytes = spec.dpi ? setJpegDpi(raw, spec.dpi) : raw;
    made.clear();
    made.set(q, bytes);
    return bytes;
  };
  // Filler needs 4 bytes, so a file just under the minimum must leave that much room below the maximum.
  const fits = (n: number) => (n >= min && n <= max) || n <= max - 4;

  let best: { q: number; bytes: Uint8Array } | null = null;
  const first = await at(92);
  if (fits(first.length)) best = { q: 92, bytes: first };
  // Too big: look lower. Too small: look higher before adding filler.
  let lo = best ? 93 : LOWEST;
  let hi = best ? (first.length < min ? 100 : 92) : 91;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const bytes = await at(mid);
    if (fits(bytes.length)) {
      if (!best || mid > best.q) best = { q: mid, bytes };
      if (mid > 92 && bytes.length >= min) break;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (!best) return { ok: false, reason: 'too-big', smallest: (await at(LOWEST)).length };

  let out: Uint8Array | null = best.bytes;
  const padded = out.length < min;
  if (padded) out = padJpeg(out, Math.max(out.length + 4, Math.min(min + 200, Math.floor((min + max) / 2))));
  const read = out && readJpeg(out);
  if (!out || !read || read.width !== spec.w || read.height !== spec.h || out.length < min || out.length > max) return { ok: false, reason: 'broken', smallest: best.bytes.length };
  return { ok: true, bytes: out, width: read.width, height: read.height, quality: best.q, padded };
}

/** What to say when no file could be made. */
export function fitProblem(spec: ExamSpec, result: Extract<FitResult, { ok: false }>): string {
  return result.reason === 'too-big'
    ? `This picture cannot go under ${spec.maxKb} KB at ${spec.w} × ${spec.h} pixels without falling apart (the smallest is ${kbText(result.smallest)}). Use a plainer background, fewer pixels or a larger KB limit.`
    : 'The finished file did not pass the size check, so it was not saved. Try again with another photo.';
}

/* ------------------------------------------------------------------ crop */

/** Picture size relative to the frame at scale 1, as in printables/id-photos.ts (which cannot be imported in a plain script). */
function coverFactors(imageAspect: number, frameAspect: number) {
  return { cw: Math.max(1, imageAspect / frameAspect), ch: Math.max(1, frameAspect / imageAspect) };
}

/** A signature is small on the page, so it can be zoomed further in; and it may sit on white with space around it. */
export function zoomLimits(kind: ExamKind, imageAspect: number, frameAspect: number) {
  if (kind === 'photo') return { min: 1, max: 4 };
  const { cw, ch } = coverFactors(imageAspect, frameAspect);
  return { min: 1 / Math.max(cw, ch), max: 10 };
}

/** Keeps the picture over the frame (or inside it, where it is smaller than the frame). */
export function clampExamCrop(crop: Crop, cw: number, ch: number, limits: { min: number; max: number }): Crop {
  const scale = Math.min(limits.max, Math.max(limits.min, crop.scale));
  const mx = Math.abs(cw * scale - 1) / 2;
  const my = Math.abs(ch * scale - 1) / 2;
  return { scale, x: Math.min(mx, Math.max(-mx, crop.x)), y: Math.min(my, Math.max(-my, crop.y)) };
}

/** True when the chosen part of the photo has clearly fewer pixels than the form wants, so it will look soft. */
export function looksSoft(spec: ExamSpec, image: { width: number; height: number }, crop: Crop): boolean {
  const { cw } = coverFactors(image.width / image.height, spec.w / spec.h);
  return image.width / (cw * crop.scale) < spec.w * 0.6;
}

/* ------------------------------------------------------------------ signature */

/**
 * Turns a photo of a signature into dark ink on clean white, in place (RGBA). The paper's brightness is measured
 * in small squares, so a shadow across the page goes away with it. Returns false, and changes nothing, when no ink
 * is found.
 */
export function cleanInk(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number): boolean {
  const n = width * height;
  const lum = new Uint8Array(n);
  for (let i = 0, p = 0; i < n; i += 1, p += 4) lum[i] = (rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8;

  // Paper brightness: a high percentile of each square, read smoothly in between.
  const cell = Math.max(12, Math.round(Math.min(width, height) / 5));
  const cols = Math.max(1, Math.ceil(width / cell));
  const rows = Math.max(1, Math.ceil(height / cell));
  const paper = new Float32Array(cols * rows);
  const hist = new Uint32Array(256);
  for (let r = 0; r < rows; r += 1)
    for (let c = 0; c < cols; c += 1) {
      hist.fill(0);
      let count = 0;
      for (let y = r * cell; y < Math.min(height, (r + 1) * cell); y += 1)
        for (let x = c * cell; x < Math.min(width, (c + 1) * cell); x += 1) {
          hist[lum[y * width + x]] += 1;
          count += 1;
        }
      let seen = 0;
      let v = 255;
      for (; v > 0 && seen + hist[v] < count * 0.2; v -= 1) seen += hist[v];
      paper[r * cols + c] = Math.max(24, v);
    }
  const paperAt = (x: number, y: number) => {
    const fx = Math.min(cols - 1, Math.max(0, x / cell - 0.5));
    const fy = Math.min(rows - 1, Math.max(0, y / cell - 0.5));
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(cols - 1, x0 + 1);
    const y1 = Math.min(rows - 1, y0 + 1);
    const top = paper[y0 * cols + x0] * (1 - fx + x0) + paper[y0 * cols + x1] * (fx - x0);
    const bottom = paper[y1 * cols + x0] * (1 - fx + x0) + paper[y1 * cols + x1] * (fx - x0);
    return top * (1 - fy + y0) + bottom * (fy - y0);
  };

  hist.fill(0);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      const v = Math.min(255, Math.round((lum[i] / paperAt(x, y)) * 255));
      lum[i] = v;
      hist[v] += 1;
    }
  let seen = 0;
  let ink = 0;
  for (; ink < 255 && seen + hist[ink] < n * 0.005; ink += 1) seen += hist[ink];
  if (ink > 215) return false;
  const dark = ink + (255 - ink) * 0.3;
  const light = ink + (255 - ink) * 0.68;
  for (let i = 0, p = 0; i < n; i += 1, p += 4) {
    const t = Math.min(1, Math.max(0, (lum[i] - dark) / (light - dark)));
    rgba[p] = rgba[p + 1] = Math.round(16 + 239 * t);
    rgba[p + 2] = Math.round(24 + 231 * t);
    rgba[p + 3] = 255;
  }
  return true;
}

/**
 * `cleanInk` for a frame the photo may not fill (a signature can be zoomed out onto white). Only the photo's own
 * part is measured: blank margin counted as paper would make the real paper beside it look grey. `box` is the
 * photo's place as fractions of the frame, as from `cropBox`.
 */
export function cleanSignature(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number, box: { left: number; top: number; width: number; height: number }): boolean {
  // One pixel in from a visible edge, where the photo is blended with the margin.
  const near = (v: number) => (v > 0.001 ? Math.ceil(v) + 1 : 0);
  const far = (v: number, size: number) => (v < size - 0.001 ? Math.floor(v) - 1 : size);
  const x0 = near(box.left * width);
  const y0 = near(box.top * height);
  const w = far((box.left + box.width) * width, width) - x0;
  const h = far((box.top + box.height) * height, height) - y0;
  if (w < 1 || h < 1) return false;
  if (w === width && h === height) return cleanInk(rgba, width, height);
  const part = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    const from = ((y + y0) * width + x0) * 4;
    part.set(rgba.subarray(from, from + w * 4), y * w * 4);
  }
  if (!cleanInk(part, w, h)) return false;
  rgba.fill(255);
  for (let y = 0; y < h; y += 1) rgba.set(part.subarray(y * w * 4, (y + 1) * w * 4), ((y + y0) * width + x0) * 4);
  return true;
}
