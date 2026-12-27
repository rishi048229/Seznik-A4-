import { PDFName, PDFNumber, PDFRawStream, PDFRef } from 'pdf-lib';

import { filters, toPng } from './pdf-images';
import { loadPdf, savePdf } from './pdf-tools';

/**
 * Compress a PDF by making its pictures smaller, and nothing else: text, fonts, links, forms and vector
 * drawings stay exactly as they are (still selectable and sharp). Each photo or scan is scaled down to the
 * chosen sharpness and saved again as JPEG; a picture is only replaced when that makes it smaller.
 * Decoding and encoding pictures is the app's job (`recode`: canvas on the web).
 */

export type Recode = (
  input: { bytes: Uint8Array; type: 'image/jpeg' | 'image/png'; width: number; height: number },
  target: { maxSide: number; quality: number; gray: boolean }
) => Promise<{ bytes: Uint8Array; width: number; height: number; gray: boolean } | null>;

export type CompressOptions = {
  /** Longest side of a picture, in pixels, after compression. */
  maxSide: number;
  /** JPEG quality, 0–1. */
  quality: number;
  /** Pictures in shades of grey. */
  gray?: boolean;
  onProgress?: (done: number, total: number) => void;
};

export type CompressResult = { bytes: Uint8Array; images: number; recoded: number };

const numOf = (v: unknown, d = 0) => (v instanceof PDFNumber ? v.asNumber() : d);

export async function compressPdf(bytes: Uint8Array, options: CompressOptions, recode: Recode): Promise<CompressResult> {
  const doc = await loadPdf(bytes);
  const context = doc.context;
  const masks = new Set<PDFRawStream>();
  const images: [PDFRef, PDFRawStream][] = [];
  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const subtype = obj.dict.lookup(PDFName.of('Subtype'));
    if (!(subtype instanceof PDFName) || subtype.asString() !== '/Image') continue;
    const sm = obj.dict.lookup(PDFName.of('SMask'));
    if (sm instanceof PDFRawStream) masks.add(sm);
    images.push([ref, obj]);
  }
  let recoded = 0;
  for (const [i, [ref, stream]] of images.entries()) {
    options.onProgress?.(i, images.length);
    if (masks.has(stream)) continue;
    const d = stream.dict;
    const width = numOf(d.lookup(PDFName.of('Width')));
    const height = numOf(d.lookup(PDFName.of('Height')));
    const imageMask = d.lookup(PDFName.of('ImageMask'));
    if (!width || !height || width * height < 96 * 96 || (imageMask && imageMask.toString() === 'true')) continue;
    if (d.lookup(PDFName.of('Decode'))) continue;
    const f = filters(d);
    let input: Parameters<Recode>[0] | null = null;
    try {
      if (f.length === 1 && f[0] === 'DCTDecode') {
        input = { bytes: stream.contents, type: 'image/jpeg', width, height };
      } else if (f.every((x) => x === 'FlateDecode' || x === 'LZWDecode') && !d.lookup(PDFName.of('SMask')) && numOf(d.lookup(PDFName.of('BitsPerComponent')), 8) === 8) {
        const png = await toPng(stream, doc);
        if (png) input = { bytes: png.bytes, type: 'image/png', width: png.width, height: png.height };
      }
    } catch {
      input = null;
    }
    if (!input) continue;
    // Already small enough and not being turned grey: leave it alone.
    if (Math.max(width, height) <= options.maxSide && input.type === 'image/jpeg' && !options.gray && stream.contents.length < width * height * 0.25) continue;
    const out = await recode(input, { maxSide: options.maxSide, quality: options.quality, gray: !!options.gray }).catch(() => null);
    if (!out || out.bytes.length >= stream.contents.length * 0.9) continue;
    const next = context.stream(out.bytes, {
      Type: 'XObject',
      Subtype: 'Image',
      Width: out.width,
      Height: out.height,
      BitsPerComponent: 8,
      ColorSpace: out.gray ? 'DeviceGray' : 'DeviceRGB',
      Filter: 'DCTDecode',
    });
    const smask = d.get(PDFName.of('SMask'));
    if (smask) next.dict.set(PDFName.of('SMask'), smask);
    const interpolate = d.get(PDFName.of('Interpolate'));
    if (interpolate) next.dict.set(PDFName.of('Interpolate'), interpolate);
    context.assign(ref, next);
    recoded += 1;
  }
  options.onProgress?.(images.length, images.length);
  return { bytes: await savePdf(doc), images: images.length - masks.size, recoded };
}
