import { AlphaType, ColorType, ImageFormat, Skia, type SkCanvas } from '@shopify/react-native-skia';
import { Directory, File, Paths } from 'expo-file-system';

import { fitSize, maskToRgba, type InkMask, type Pixels } from '@/lib/tattoos/stencil-core';

/**
 * Pixels in and out of the shared stencil maths on the phone, through Skia (no native stencil module needed):
 * photo or SVG → RGBA bytes → stencil-core → PNG file for the preview and the print.
 */

const RGBA = { colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul } as const;

/** Draws onto white paper and reads the bytes back. */
function rasterize(width: number, height: number, draw: (canvas: SkCanvas) => void): Pixels {
  const surface = Skia.Surface.Make(width, height);
  if (!surface) throw new Error('Not enough memory for this picture. Try a smaller one.');
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('#ffffff'));
  draw(canvas);
  surface.flush();
  const bytes = surface.makeImageSnapshot().readPixels(0, 0, { width, height, ...RGBA });
  if (!bytes || !(bytes instanceof Uint8Array)) throw new Error('Could not read this picture.');
  return { width, height, data: bytes };
}

/** A photo or drawing file as pixels, at most `maxSide` on its long side. */
export async function photoPixels(uri: string, maxSide = 1400): Promise<Pixels> {
  const data = await Skia.Data.fromURI(uri);
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (!image) throw new Error('Could not open this picture. Try a JPG or PNG.');
  const size = fitSize(image.width(), image.height(), maxSide);
  return rasterize(size.width, size.height, (canvas) =>
    canvas.drawImageRect(image, { x: 0, y: 0, width: image.width(), height: image.height() }, { x: 0, y: 0, width: size.width, height: size.height }, Skia.Paint())
  );
}

/** A sanitized SVG drawn as pixels, its long side `maxSide`. */
export function svgPixels(svg: string, width: number, height: number, maxSide = 1400): Pixels {
  const dom = Skia.SVG.MakeFromString(svg);
  if (!dom) throw new Error('Could not draw this SVG. Export it again as plain SVG, or as a PNG.');
  const long = Math.max(width, height);
  const scale = maxSide / long;
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  return rasterize(w, h, (canvas) => canvas.drawSvg(dom, w, h));
}

let counter = 0;

/** Saves the stencil as a PNG in the cache (or `folder`), returning its file URI. */
export function maskToPngFile(mask: InkMask, folder?: Directory): string {
  const rgba = maskToRgba(mask);
  const image = Skia.Image.MakeImage({ width: mask.width, height: mask.height, ...RGBA }, Skia.Data.fromBytes(new Uint8Array(rgba.buffer)), mask.width * 4);
  if (!image) throw new Error('Could not save the stencil.');
  const base64 = image.encodeToBase64(ImageFormat.PNG, 100);
  const dir = folder ?? new Directory(Paths.cache, 'stencil-maker');
  if (!dir.exists) dir.create({ intermediates: true });
  counter += 1;
  const file = new File(dir, `stencil-${Date.now()}-${counter}.png`);
  file.writeSync(base64, { encoding: 'base64' });
  return file.uri;
}

/** The text of a picked SVG file. */
export async function readText(uri: string) {
  return new File(uri).text();
}
