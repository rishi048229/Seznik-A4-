import { FontWeight, ImageFormat, PaintStyle, Skia, StrokeCap, StrokeJoin } from '@shopify/react-native-skia';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import { shareBridge } from 'thermal-printer';

import type { PdfImage, TextRaster } from '@/lib/convert/pdf-tools';

/**
 * Files for the phone's PDF & Convert tools: reading picked files, writing results to the cache, HTML → PDF
 * through expo-print (the same path the preview screen uses), and photos ready for pdf-lib.
 *
 * pdf-lib, marked, mammoth (its browser build, which Metro picks through the package's "browser" field) and
 * SheetJS are plain JavaScript and run on Hermes. PDF pages are drawn by the printer module's own renderer
 * (thermalPrinter.renderPreview), so no WebView or pdf.js is needed on the phone.
 */

const A4 = { width: 595, height: 842 } as const;
const MAX_PHOTO_PX = 3000;

function folder() {
  const dir = new Directory(Paths.cache, 'pdf-tools');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

let seq = 0;

/** A safe file name: letters, numbers, spaces, dashes. */
export function safeName(name: string, ext = 'pdf') {
  const base = name.replace(/\.[^./\\]+$/, '').replace(/[^\p{L}\p{M}\p{N} _.-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'document';
  return `${base}.${ext}`;
}

export async function readBytes(uri: string): Promise<Uint8Array> {
  return new File(uri).bytes();
}

export async function readText(uri: string): Promise<string> {
  return new File(uri).text();
}

/** Writes bytes to the cache as `name` (a fresh copy each time) and returns its file URI. */
export function writeFile(bytes: Uint8Array, name: string): string {
  seq += 1;
  const dir = new Directory(folder(), `${Date.now()}-${seq}`);
  dir.create({ intermediates: true });
  const file = new File(dir, name);
  file.create();
  file.write(bytes);
  return file.uri;
}

/** A4 HTML → PDF file (text stays text). Landscape when asked. */
export async function htmlToPdfFile(html: string, name: string, landscape = false): Promise<string> {
  const size = landscape ? { width: A4.height, height: A4.width } : A4;
  const { uri } = await Print.printToFileAsync({ html, width: size.width, height: size.height });
  seq += 1;
  const dir = new Directory(folder(), `${Date.now()}-${seq}`);
  dir.create({ intermediates: true });
  const target = new File(dir, name);
  await new File(uri).copy(target);
  return target.uri;
}

export async function sharePdf(uri: string, title: string) {
  return shareBridge.shareFile({ uri, mimeType: 'application/pdf', title, target: 'any' });
}

export async function shareFileAny(uri: string, mimeType: string, title: string) {
  return shareBridge.shareFile({ uri, mimeType, title, target: 'any' });
}

/** EXIF orientation of a JPEG (1 = upright). */
function jpegOrientation(bytes: Uint8Array): number {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return 1;
  const view = new DataView(bytes.buffer, bytes.byteOffset, Math.min(bytes.byteLength, 65536));
  let offset = 2;
  while (offset + 4 < view.byteLength) {
    const marker = view.getUint16(offset);
    const size = view.getUint16(offset + 2);
    if (marker === 0xffe1 && view.getUint32(offset + 4) === 0x45786966) {
      const tiff = offset + 10;
      const little = view.getUint16(tiff) === 0x4949;
      const ifd = tiff + view.getUint32(tiff + 4, little);
      const entries = view.getUint16(ifd, little);
      for (let i = 0; i < entries; i += 1) {
        const entry = ifd + 2 + i * 12;
        if (entry + 10 > view.byteLength) break;
        if (view.getUint16(entry, little) === 0x0112) return view.getUint16(entry + 8, little);
      }
      return 1;
    }
    if ((marker & 0xff00) !== 0xff00) break;
    offset += 2 + size;
  }
  return 1;
}

/**
 * A picked photo as an image pdf-lib can embed. Upright JPEG and PNG pass through untouched; WebP, HEIC,
 * turned or very large photos are redrawn by Skia (which applies the EXIF turn) as JPEG, or PNG when the
 * source was a PNG.
 */
export async function photoForPdf(uri: string): Promise<PdfImage> {
  const bytes = await readBytes(uri);
  const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(bytes));
  if (!image) throw new Error('This picture could not be opened. Try a JPG or PNG.');
  const width = image.width();
  const height = image.height();
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
  const longest = Math.max(width, height);
  if (longest <= MAX_PHOTO_PX && ((isJpeg && jpegOrientation(bytes) === 1) || isPng)) {
    return { bytes, format: isPng ? 'png' : 'jpg', width, height };
  }
  const scale = Math.min(1, MAX_PHOTO_PX / longest);
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const surface = Skia.Surface.MakeOffscreen(w, h) ?? Skia.Surface.Make(w, h);
  if (!surface) throw new Error('Not enough memory for this picture. Try a smaller one.');
  const canvas = surface.getCanvas();
  if (!isPng) canvas.clear(Skia.Color('#ffffff'));
  canvas.drawImageRect(image, { x: 0, y: 0, width, height }, { x: 0, y: 0, width: w, height: h }, Skia.Paint());
  surface.flush();
  const out = surface.makeImageSnapshot().encodeToBytes(isPng ? ImageFormat.PNG : ImageFormat.JPEG, 90);
  if (!out || !out.length) throw new Error('This picture could not be converted.');
  return { bytes: out, format: isPng ? 'png' : 'jpg', width: w, height: h };
}

/** A small PNG/JPEG as a data URI (signatures and images placed on a PDF page). */
export async function imageDataUri(uri: string, maxSide = 1600): Promise<{ src: string; width: number; height: number }> {
  const img = await photoForPdf(uri);
  let { bytes, width, height } = img;
  if (Math.max(width, height) > maxSide) {
    const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(bytes));
    const scale = maxSide / Math.max(width, height);
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    const surface = Skia.Surface.MakeOffscreen(w, h) ?? Skia.Surface.Make(w, h);
    if (image && surface) {
      surface.getCanvas().drawImageRect(image, { x: 0, y: 0, width, height }, { x: 0, y: 0, width: w, height: h }, Skia.Paint());
      surface.flush();
      const out = surface.makeImageSnapshot().encodeToBytes(img.format === 'png' ? ImageFormat.PNG : ImageFormat.JPEG, 90);
      if (out?.length) {
        bytes = out;
        width = w;
        height = h;
      }
    }
  }
  return { src: `data:image/${img.format === 'png' ? 'png' : 'jpeg'};base64,${toBase64(bytes)}`, width, height };
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function toBase64(bytes: Uint8Array) {
  let out = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63];
  }
  if (i < bytes.length) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=') + '=';
  }
  return out;
}

/**
 * Words the PDF fonts cannot write (Hindi and other scripts), drawn by Skia with the phone's own fonts at 4 px per
 * point. Same box as the website's canvasTextRaster: 1.3 lines high, baseline at 78 percent.
 */
export const skiaTextRaster: TextRaster = async (text, style) => {
  const k = 4;
  const builder = Skia.ParagraphBuilder.Make({ maxLines: 1 });
  builder.pushStyle({
    color: Skia.Color(style.color),
    fontFamilies: ['sans-serif'],
    fontSize: style.sizePt * k,
    fontStyle: { weight: style.bold ? FontWeight.Bold : FontWeight.Normal },
  });
  builder.addText(text);
  builder.pop();
  const paragraph = builder.build();
  paragraph.layout(100_000);
  const line = paragraph.getLineMetrics()[0];
  const w = Math.max(1, Math.ceil(line?.width ?? paragraph.getLongestLine()) + 2);
  const h = Math.max(1, Math.ceil(style.sizePt * k * 1.3));
  const surface = Skia.Surface.MakeOffscreen(w, h) ?? Skia.Surface.Make(w, h);
  if (!surface) return null;
  surface.getCanvas().clear(Skia.Color('transparent'));
  paragraph.paint(surface.getCanvas(), 1, Math.round(h * 0.78) - (line?.baseline ?? h * 0.78));
  surface.flush();
  const png = surface.makeImageSnapshot().encodeToBytes(ImageFormat.PNG, 100);
  return png?.length ? { png, widthPt: w / k, heightPt: h / k } : null;
};

/** A signature drawn on the pad (SVG paths in a 300×120 box) as a cropped transparent PNG data URI. */
export function signatureDataUri(strokes: string[], color: string): { src: string; width: number; height: number } | null {
  if (!strokes.length) return null;
  const k = 4;
  const W = 300 * k;
  const H = 120 * k;
  const surface = Skia.Surface.MakeOffscreen(W, H) ?? Skia.Surface.Make(W, H);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('transparent'));
  const paint = Skia.Paint();
  paint.setColor(Skia.Color(color));
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeWidth(2.6);
  paint.setStrokeCap(StrokeCap.Round);
  paint.setStrokeJoin(StrokeJoin.Round);
  paint.setAntiAlias(true);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const d of strokes) {
    const path = Skia.Path.MakeFromSVGString(d);
    if (!path) continue;
    const b = path.computeTightBounds();
    minX = Math.min(minX, b.x * k);
    minY = Math.min(minY, b.y * k);
    maxX = Math.max(maxX, (b.x + b.width) * k);
    maxY = Math.max(maxY, (b.y + b.height) * k);
    canvas.save();
    canvas.scale(k, k);
    canvas.drawPath(path, paint);
    canvas.restore();
  }
  if (!Number.isFinite(minX)) return null;
  surface.flush();
  const pad = 8 * k;
  const x = Math.max(0, Math.floor(minX - pad));
  const y = Math.max(0, Math.floor(minY - pad));
  const w = Math.min(W, Math.ceil(maxX + pad)) - x;
  const h = Math.min(H, Math.ceil(maxY + pad)) - y;
  const crop = Skia.Surface.MakeOffscreen(w, h) ?? Skia.Surface.Make(w, h);
  if (!crop) return null;
  crop.getCanvas().clear(Skia.Color('transparent'));
  crop.getCanvas().drawImageRect(surface.makeImageSnapshot(), { x, y, width: w, height: h }, { x: 0, y: 0, width: w, height: h }, Skia.Paint());
  crop.flush();
  const png = crop.makeImageSnapshot().encodeToBytes(ImageFormat.PNG, 100);
  if (!png?.length) return null;
  return { src: `data:image/png;base64,${toBase64(png)}`, width: w, height: h };
}
