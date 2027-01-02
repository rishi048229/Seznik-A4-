import { AlphaType, ColorType, FilterMode, ImageFormat, MipmapMode, Skia } from '@shopify/react-native-skia';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { clampExamCrop, cleanSignature, fitJpeg, zoomLimits, type ExamKind, type ExamSpec, type FitResult } from '@/lib/exam-photo';
import { coverFactors, cropBox, type Crop } from '@/lib/printables/id-photos';

/**
 * The phone's side of the exam photo tool: opening the photo, drawing the chosen part at the exact pixels and
 * encoding it (Skia). The sizes and the KB search are in lib/exam-photo.ts. Everything stays in this phone's cache.
 */

export type ExamImage = { uri: string; width: number; height: number };

/** Enough for a 4× zoom into any form's photo, and small enough for a cheap phone. */
const WORK_SIDE = 2400;
const RGBA = { colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul } as const;

const root = () => new Directory(Paths.cache, 'exam-photo');

/** Throws away the copies and results of earlier photos. Call when a new photo is open. */
export function clearExamFiles(keep: string) {
  try {
    for (const dir of root().list()) if (!keep.includes(`/${dir.name}/`)) dir.delete();
  } catch {
    // Android clears the cache itself.
  }
}

let seq = 0;
function place(name: string) {
  seq += 1;
  const dir = new Directory(root(), `${Date.now()}-${seq}`);
  dir.create({ intermediates: true });
  return new File(dir, name);
}

/** The photo upright (the camera's turn note applied), at working size. `turn` is clockwise. */
export async function openExamImage(uri: string, turn: 0 | 90 = 0): Promise<ExamImage> {
  const context = ImageManipulator.manipulate(uri, { maxWidth: WORK_SIDE, maxHeight: WORK_SIDE });
  if (turn) context.rotate(turn);
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 });
  context.release();
  image.release();
  const temp = new File(saved.uri);
  const file = place('photo.jpg');
  await temp.copy(file);
  temp.delete();
  return { uri: file.uri, width: saved.width, height: saved.height };
}

export type ExamFile = { uri: string; name: string; bytes: number; width: number; height: number; padded: boolean; /** Signature clean-up was asked for but no ink was seen. */ noInk: boolean };

/** Draws the chosen part at the form's pixels, then finds the JPEG that fits its KB range. */
export async function makeExamJpeg(image: ExamImage, crop: Crop, kind: ExamKind, spec: ExamSpec, clean: boolean): Promise<{ result: FitResult; file?: ExamFile }> {
  const data = Skia.Data.fromBytes(await new File(image.uri).bytes());
  const photo = Skia.Image.MakeImageFromEncoded(data);
  const surface = Skia.Surface.Make(spec.w, spec.h);
  if (!photo || !surface) throw new Error('This photo could not be opened. Try another one.');
  const aspect = photo.width() / photo.height();
  const { cw, ch } = coverFactors(aspect, spec.w / spec.h);
  const box = cropBox(clampExamCrop(crop, cw, ch, zoomLimits(kind, aspect, spec.w / spec.h)), cw, ch);
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('#ffffff'));
  canvas.drawImageRectOptions(
    photo,
    { x: 0, y: 0, width: photo.width(), height: photo.height() },
    { x: box.left * spec.w, y: box.top * spec.h, width: box.width * spec.w, height: box.height * spec.h },
    FilterMode.Linear,
    MipmapMode.Linear,
    Skia.Paint()
  );
  surface.flush();
  const shot = surface.makeImageSnapshot();
  const info = { width: spec.w, height: spec.h, ...RGBA };
  const pixels = shot.readPixels(0, 0, info);
  shot.dispose();
  surface.dispose();
  photo.dispose();
  data.dispose();
  if (!(pixels instanceof Uint8Array)) throw new Error('This photo could not be read. Try another one.');
  const noInk = clean && !cleanSignature(pixels, spec.w, spec.h, box);
  const ready = Skia.Image.MakeImage(info, Skia.Data.fromBytes(pixels), spec.w * 4);
  if (!ready) throw new Error('This photo could not be prepared. Try another one.');
  const result = await fitJpeg(spec, (quality) => {
    const bytes = ready.encodeToBytes(ImageFormat.JPEG, quality);
    if (!bytes?.length) throw new Error('This photo could not be saved as a JPEG.');
    return bytes;
  });
  ready.dispose();
  if (!result.ok) return { result };
  const name = `${kind}.jpg`;
  const file = place(name);
  file.create({ overwrite: true });
  file.write(result.bytes);
  // The size that matters is the one on disk.
  const size = file.size;
  if (size !== result.bytes.length) throw new Error('The file was not saved completely. Check the free space on this phone.');
  return { result, file: { uri: file.uri, name, bytes: size, width: result.width, height: result.height, padded: result.padded, noInk } };
}
