import { decodePDFRawStream, PDFArray, PDFDict, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFString, PDFHexString, type PDFObject, type PDFDocument } from 'pdf-lib';

import { loadPdf } from './pdf-tools';

/**
 * The pictures stored inside a PDF, as image files (shared by the phone and the website):
 * JPEG pictures come out byte for byte; Flate-compressed ones (RGB, grey, CMYK, palette, with a soft mask
 * for transparency) are written as PNG. JPEG 2000, JBIG2 and fax-coded scans cannot be written here and are counted.
 */

export type ExtractedImage = { name: string; bytes: Uint8Array; type: 'image/jpeg' | 'image/png'; width: number; height: number };
export type ExtractResult = { images: ExtractedImage[]; skipped: number; tiny: number };

const nameOf = (o: PDFObject | undefined) => (o instanceof PDFName ? o.decodeText() : '');
const numOf = (o: PDFObject | undefined, d = 0) => (o instanceof PDFNumber ? o.asNumber() : d);

export function filters(dict: PDFDict): string[] {
  const f = dict.lookup(PDFName.of('Filter'));
  if (f instanceof PDFName) return [f.decodeText()];
  if (f instanceof PDFArray) return f.asArray().map((x) => nameOf(x instanceof PDFRef ? dict.context.lookup(x) : x));
  return [];
}

type ColorSpace = { kind: 'gray' | 'rgb' | 'cmyk'; channels: number } | { kind: 'indexed'; base: 'gray' | 'rgb' | 'cmyk'; hival: number; lookup: Uint8Array } | null;

function lookupBytes(o: PDFObject | undefined, doc: PDFDocument): Uint8Array | null {
  const v = o instanceof PDFRef ? doc.context.lookup(o) : o;
  if (v instanceof PDFString || v instanceof PDFHexString) return v.asBytes();
  if (v instanceof PDFRawStream) return decodePDFRawStream(v).decode();
  return null;
}

export function colorSpace(o: PDFObject | undefined, doc: PDFDocument): ColorSpace {
  const v = o instanceof PDFRef ? doc.context.lookup(o) : o;
  const name = nameOf(v);
  if (name === 'DeviceGray' || name === 'CalGray' || name === 'G') return { kind: 'gray', channels: 1 };
  if (name === 'DeviceRGB' || name === 'CalRGB' || name === 'RGB') return { kind: 'rgb', channels: 3 };
  if (name === 'DeviceCMYK' || name === 'CMYK') return { kind: 'cmyk', channels: 4 };
  if (v instanceof PDFArray && v.size()) {
    const first = nameOf(v.lookup(0));
    if (first === 'ICCBased') {
      const stream = v.lookup(1);
      const n = stream instanceof PDFRawStream ? numOf(stream.dict.lookup(PDFName.of('N')), 3) : 3;
      return n === 1 ? { kind: 'gray', channels: 1 } : n === 4 ? { kind: 'cmyk', channels: 4 } : { kind: 'rgb', channels: 3 };
    }
    if (first === 'CalRGB' || first === 'Lab') return { kind: 'rgb', channels: 3 };
    if (first === 'CalGray') return { kind: 'gray', channels: 1 };
    if (first === 'Indexed' || first === 'I') {
      const base = colorSpace(v.get(1), doc);
      const lookup = lookupBytes(v.get(3), doc);
      if (!base || base.kind === 'indexed' || !lookup) return null;
      return { kind: 'indexed', base: base.kind, hival: numOf(v.lookup(2)), lookup };
    }
  }
  return null;
}

/** Undoes PNG row filters (Predictor ≥ 10): returns plain rows. */
export function unfilterPng(data: Uint8Array, rowBytes: number, bpp: number, height: number): Uint8Array {
  const out = new Uint8Array(rowBytes * height);
  let prev = new Uint8Array(rowBytes);
  for (let y = 0; y < height; y += 1) {
    const at = y * (rowBytes + 1);
    if (at >= data.length) break;
    const type = data[at];
    const row = out.subarray(y * rowBytes, (y + 1) * rowBytes);
    for (let x = 0; x < rowBytes; x += 1) {
      const raw = data[at + 1 + x] ?? 0;
      const a = x >= bpp ? row[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let v = raw;
      if (type === 1) v = raw + a;
      else if (type === 2) v = raw + b;
      else if (type === 3) v = raw + ((a + b) >> 1);
      else if (type === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v = raw + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      }
      row[x] = v & 255;
    }
    prev = row;
  }
  return out;
}

/* ------------------------------------------------------------------ PNG writer */

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array, start: number, end: number) {
  let c = 0xffffffff;
  for (let i = start; i < end; i += 1) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out, 4, 8 + data.length));
  return out;
}

/** PNG from plain rows. colorType: 0 grey, 2 RGB, 3 palette, 4 grey+alpha, 6 RGBA. */
export async function encodePng(rows: Uint8Array, width: number, height: number, bitDepth: number, colorType: 0 | 2 | 3 | 4 | 6, palette?: Uint8Array): Promise<Uint8Array> {
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  const rowBytes = Math.ceil((width * channels * bitDepth) / 8);
  const filtered = new Uint8Array((rowBytes + 1) * height);
  for (let y = 0; y < height; y += 1) filtered.set(rows.subarray(y * rowBytes, (y + 1) * rowBytes), y * (rowBytes + 1) + 1);
  const { zlibSync } = await import('fflate');
  const idat = zlibSync(filtered, { level: 6 });
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, width);
  v.setUint32(4, height);
  ihdr[8] = bitDepth;
  ihdr[9] = colorType;
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr)];
  if (palette) parts.push(chunk('PLTE', palette));
  parts.push(chunk('IDAT', idat), chunk('IEND', new Uint8Array(0)));
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const cmykToRgb = (c: number, m: number, y: number, k: number) => [255 - Math.min(255, c + k), 255 - Math.min(255, m + k), 255 - Math.min(255, y + k)];

/** Decoded sample rows of an image stream (filters and predictor undone), or null. */
function samples(stream: PDFRawStream, width: number, height: number, channels: number, bpc: number): Uint8Array | null {
  let data: Uint8Array;
  try {
    data = decodePDFRawStream(stream).decode();
  } catch {
    return null;
  }
  const rowBytes = Math.ceil((width * channels * bpc) / 8);
  const parms = stream.dict.lookup(PDFName.of('DecodeParms'));
  const parm = parms instanceof PDFArray ? parms.lookup(0) : parms;
  const predictor = parm instanceof PDFDict ? numOf(parm.lookup(PDFName.of('Predictor')), 1) : 1;
  if (predictor >= 10) return unfilterPng(data, rowBytes, Math.max(1, Math.ceil((channels * bpc) / 8)), height);
  if (data.length < rowBytes * height) return null;
  return data;
}

/** A Flate-compressed picture as a PNG file (null for formats that cannot be written). `opaque` leaves its soft mask out. */
export async function toPng(stream: PDFRawStream, doc: PDFDocument, opaque = false): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  const d = stream.dict;
  const width = numOf(d.lookup(PDFName.of('Width')));
  const height = numOf(d.lookup(PDFName.of('Height')));
  const mask = d.lookup(PDFName.of('ImageMask'));
  const isMask = mask && mask.toString() === 'true';
  const bpc = isMask ? 1 : numOf(d.lookup(PDFName.of('BitsPerComponent')), 8);
  const cs = isMask ? ({ kind: 'gray', channels: 1 } as const) : colorSpace(d.get(PDFName.of('ColorSpace')), doc);
  if (!width || !height || !cs) return null;
  const channels = cs.kind === 'indexed' ? 1 : cs.channels;
  const rows = samples(stream, width, height, channels, bpc);
  if (!rows) return null;
  // Optional transparency from a soft mask of the same size.
  let alpha: Uint8Array | null = null;
  const smask = opaque ? undefined : d.lookup(PDFName.of('SMask'));
  if (smask instanceof PDFRawStream && numOf(smask.dict.lookup(PDFName.of('Width'))) === width && numOf(smask.dict.lookup(PDFName.of('Height'))) === height && numOf(smask.dict.lookup(PDFName.of('BitsPerComponent')), 8) === 8 && filters(smask.dict).every((f) => f === 'FlateDecode')) {
    alpha = samples(smask, width, height, 1, 8);
  }
  if (cs.kind === 'indexed') {
    const baseCh = cs.base === 'gray' ? 1 : cs.base === 'rgb' ? 3 : 4;
    const entries = Math.min(256, cs.hival + 1);
    const palette = new Uint8Array(entries * 3);
    for (let i = 0; i < entries; i += 1) {
      const o = i * baseCh;
      const c = cs.base === 'gray' ? [cs.lookup[o], cs.lookup[o], cs.lookup[o]] : cs.base === 'rgb' ? [cs.lookup[o], cs.lookup[o + 1], cs.lookup[o + 2]] : cmykToRgb(cs.lookup[o], cs.lookup[o + 1], cs.lookup[o + 2], cs.lookup[o + 3]);
      palette.set(c.map((x) => x ?? 0), i * 3);
    }
    if (![1, 2, 4, 8].includes(bpc)) return null;
    return { bytes: await encodePng(rows, width, height, bpc, 3, palette), width, height };
  }
  if (cs.kind === 'gray') {
    if (![1, 2, 4, 8, 16].includes(bpc)) return null;
    let data = rows;
    // 0 is black in both PDF (default /Decode [0 1], and the painted part of an image mask) and PNG grey.
    // /Decode [1 0] swaps them; flipping every bit flips every sample, whatever its depth.
    const decode = d.lookup(PDFName.of('Decode'));
    if (decode instanceof PDFArray && numOf(decode.lookup(0)) === 1) data = data.map((b) => 255 - b);
    if (alpha && bpc === 8) {
      const ga = new Uint8Array(width * height * 2);
      for (let i = 0; i < width * height; i += 1) {
        ga[i * 2] = data[i];
        ga[i * 2 + 1] = alpha[i];
      }
      return { bytes: await encodePng(ga, width, height, 8, 4), width, height };
    }
    return { bytes: await encodePng(data, width, height, bpc, 0), width, height };
  }
  if (bpc !== 8 && !(bpc === 16 && cs.kind === 'rgb' && !alpha)) return null;
  if (cs.kind === 'rgb' && !alpha) return { bytes: await encodePng(rows, width, height, bpc, 2), width, height };
  const px = width * height;
  const out = new Uint8Array(px * (alpha ? 4 : 3));
  const step = alpha ? 4 : 3;
  for (let i = 0; i < px; i += 1) {
    const rgb = cs.kind === 'rgb' ? [rows[i * 3], rows[i * 3 + 1], rows[i * 3 + 2]] : cmykToRgb(rows[i * 4], rows[i * 4 + 1], rows[i * 4 + 2], rows[i * 4 + 3]);
    out[i * step] = rgb[0];
    out[i * step + 1] = rgb[1];
    out[i * step + 2] = rgb[2];
    if (alpha) out[i * step + 3] = alpha[i];
  }
  return { bytes: await encodePng(out, width, height, 8, alpha ? 6 : 2), width, height };
}

/** One stored picture as a file: a JPEG as it is, others as PNG. null for formats that cannot be saved. */
export async function pictureFile(stream: PDFRawStream, doc: PDFDocument): Promise<{ bytes: Uint8Array; type: 'image/jpeg' | 'image/png' } | null> {
  const f = filters(stream.dict);
  const last = f[f.length - 1];
  if (last === 'DCTDecode') return { bytes: f.length === 1 ? stream.contents : decodePDFRawStream(stream).decode(), type: 'image/jpeg' };
  if (last === 'JPXDecode' || last === 'JBIG2Decode' || last === 'CCITTFaxDecode') return null;
  const png = await toPng(stream, doc);
  return png && { bytes: png.bytes, type: 'image/png' };
}

/** The pictures in the order they appear: page by page, those inside groups and stamps too. */
function shownOrder(doc: PDFDocument): PDFRawStream[] {
  const order = new Set<PDFRawStream>();
  const seen = new Set<PDFDict>();
  const visit = (resources: PDFObject | undefined, depth: number) => {
    if (!(resources instanceof PDFDict) || seen.has(resources) || depth > 12) return;
    seen.add(resources);
    const list = resources.lookup(PDFName.of('XObject'));
    if (!(list instanceof PDFDict)) return;
    for (const [key] of list.entries()) {
      const item = list.lookup(key);
      if (!(item instanceof PDFRawStream)) continue;
      const kind = nameOf(item.dict.lookup(PDFName.of('Subtype')));
      if (kind === 'Image') order.add(item);
      else if (kind === 'Form') visit(item.dict.lookup(PDFName.of('Resources')), depth + 1);
    }
  };
  for (const page of doc.getPages()) {
    try {
      visit(page.node.Resources(), 0);
    } catch {
      // A page whose resources cannot be read: its pictures come last.
    }
  }
  return [...order];
}

/** Every picture in the PDF, in page order (each stored picture once, even if it is shown on many pages). */
export async function extractPdfImages(bytes: Uint8Array, options: { minSide?: number; baseName?: string; onProgress?: (done: number, total: number) => void } = {}): Promise<ExtractResult> {
  const doc = await loadPdf(bytes);
  const min = options.minSide ?? 24;
  const base = options.baseName ?? 'image';
  const streams: PDFRawStream[] = [];
  const masks = new Set<PDFObject>();
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    if (nameOf(obj.dict.lookup(PDFName.of('Subtype'))) !== 'Image') continue;
    const sm = obj.dict.get(PDFName.of('SMask'));
    if (sm) masks.add(sm instanceof PDFRef ? doc.context.lookup(sm) ?? sm : sm);
    streams.push(obj);
  }
  const place = new Map(shownOrder(doc).map((s, i) => [s, i]));
  streams.sort((a, b) => (place.get(a) ?? Infinity) - (place.get(b) ?? Infinity) || 0);
  const images: ExtractedImage[] = [];
  let skipped = 0;
  let tiny = 0;
  const pad = String(streams.length).length;
  for (const [i, stream] of streams.entries()) {
    options.onProgress?.(i, streams.length);
    // Soft masks are the transparency of another picture, not pictures of their own.
    if (masks.has(stream)) continue;
    const w = numOf(stream.dict.lookup(PDFName.of('Width')));
    const h = numOf(stream.dict.lookup(PDFName.of('Height')));
    if (w < min || h < min) {
      tiny += 1;
      continue;
    }
    const n = String(images.length + 1).padStart(pad, '0');
    try {
      const file = await pictureFile(stream, doc);
      if (file) images.push({ name: `${base} ${n}.${file.type === 'image/png' ? 'png' : 'jpg'}`, ...file, width: w, height: h });
      else skipped += 1;
    } catch {
      skipped += 1;
    }
  }
  options.onProgress?.(streams.length, streams.length);
  return { images, skipped, tiny };
}
