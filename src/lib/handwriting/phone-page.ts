import { AlphaType, ColorType, FilterMode, ImageFormat, MipmapMode, PaintStyle, Skia, StrokeCap, StrokeJoin, TileMode, type SkCanvas, type SkImage } from '@shopify/react-native-skia';
import { vision, type CleanedPage } from 'thermal-printer';

import { readBytes, writeFile } from '@/lib/convert/phone-files';
import { openPhoto } from '@/lib/photo-draw';

import { CLEAN_MAX_PX, cleanPage } from './clean-page';
import type { HandEdit, Stroke } from './edit';
import { RUB_SKSL, rubUniforms } from './rub-shader';

/** "Remove handwriting" on the phone: finds the writing natively, and draws the page with and without it in Skia. */

/** Without the native version the same sums run in JavaScript: a smaller page, so it takes seconds and not half a minute. */
const SLOW_MAX_PX = 1240;
const RGBA = { colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul } as const;

/** The page and its map as files. The slow step: once a page. */
export async function findWriting(uri: string): Promise<CleanedPage> {
  if (vision.canCleanPage()) return vision.cleanPage(uri, CLEAN_MAX_PX);
  const photo = await openPhoto(uri);
  const scale = Math.min(1, SLOW_MAX_PX / Math.max(photo.w, photo.h));
  const width = Math.max(1, Math.round(photo.w * scale));
  const height = Math.max(1, Math.round(photo.h * scale));
  const surface = Skia.Surface.Make(width, height);
  if (!surface) throw new Error('Not enough memory for this picture. Try a smaller one.');
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('#ffffff'));
  canvas.drawImageRectOptions(photo.image, Skia.XYWHRect(0, 0, photo.w, photo.h), Skia.XYWHRect(0, 0, width, height), FilterMode.Linear, MipmapMode.Linear, null);
  surface.flush();
  const pixels = surface.makeImageSnapshot().readPixels(0, 0, { width, height, ...RGBA });
  if (!(pixels instanceof Uint8Array)) throw new Error('Could not read this picture.');
  const done = cleanPage(pixels, width, height);
  const save = (data: Uint8ClampedArray, format: ImageFormat, name: string) => {
    const image = Skia.Image.MakeImage({ width, height, ...RGBA }, Skia.Data.fromBytes(new Uint8Array(data.buffer as ArrayBuffer, data.byteOffset, data.byteLength)), width * 4);
    const bytes = image?.encodeToBytes(format, 95);
    if (!bytes?.length) throw new Error('Could not save this page.');
    return writeFile(bytes, name);
  };
  return { page: save(done.page, ImageFormat.JPEG, 'page.jpg'), map: save(done.map, ImageFormat.PNG, 'map.png'), width, height, found: done.found };
}

/** A page opened for drawing. Over 20 MB, so only the one on screen is kept. */
export type Sheet = { width: number; height: number; found: number[]; page: SkImage; map: SkImage };

export async function openSheet(from: CleanedPage): Promise<Sheet> {
  const [page, map] = [await picture(from.page), await picture(from.map)];
  return { width: from.width, height: from.height, found: from.found, page, map };
}

async function picture(uri: string) {
  const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(await readBytes(uri)));
  if (!image) throw new Error('This page could not be opened. Try the photo again.');
  return image;
}

const effect = Skia.RuntimeEffect.Make(RUB_SKSL);

/** Draws the page in its own dots from (0, 0). `dot` is how many page dots one screen dot covers. */
export function drawSheet(canvas: SkCanvas, sheet: Sheet, edit: HandEdit, dot: number, live: Stroke | null = null) {
  if (!effect) throw new Error('This phone could not draw the page.');
  const plain = (image: SkImage) => image.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Nearest, MipmapMode.None);
  const all = Skia.XYWHRect(0, 0, sheet.width, sheet.height);
  const paint = Skia.Paint();
  paint.setShader(effect.makeShaderWithChildren(rubUniforms(edit, dot), [plain(sheet.page), plain(sheet.map)]));
  canvas.save();
  canvas.clipRect(all, 1, true);
  canvas.drawRect(all, paint);
  for (const stroke of live ? [...edit.strokes, live] : edit.strokes) {
    const pen = Skia.Paint();
    pen.setAntiAlias(true);
    pen.setStyle(PaintStyle.Stroke);
    pen.setStrokeCap(StrokeCap.Round);
    pen.setStrokeJoin(StrokeJoin.Round);
    pen.setStrokeWidth(stroke.width);
    if (stroke.kind === 'rub') pen.setColor(Skia.Color('#FFFFFF'));
    // Strength 0 takes nothing away: the page as it was.
    else pen.setShader(effect.makeShaderWithChildren(rubUniforms({ strength: 0, off: [] }, dot), [plain(sheet.page), plain(sheet.map)]));
    const path = Skia.PathBuilder.Make();
    path.moveTo(stroke.points[0], stroke.points[1]);
    // A tap is a very short line.
    if (stroke.points.length === 2) path.lineTo(stroke.points[0] + 0.1, stroke.points[1]);
    for (let i = 2; i < stroke.points.length; i += 2) path.lineTo(stroke.points[i], stroke.points[i + 1]);
    canvas.drawPath(path.build(), pen);
  }
  canvas.restore();
}

/** The finished page as a new JPG file. */
export function saveSheet(sheet: Sheet, edit: HandEdit, name: string): string {
  const surface = Skia.Surface.MakeOffscreen(sheet.width, sheet.height) ?? Skia.Surface.Make(sheet.width, sheet.height);
  if (!surface) throw new Error('Not enough memory for this page. Close other apps and try again.');
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('#FFFFFF'));
  drawSheet(canvas, sheet, edit, 0);
  surface.flush();
  const bytes = surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, 92);
  if (!bytes?.length) throw new Error('This page could not be saved.');
  return writeFile(bytes, name);
}
