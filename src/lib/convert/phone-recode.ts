import { AlphaType, ColorType, ImageFormat, Skia } from '@shopify/react-native-skia';
import { Directory, File, Paths } from 'expo-file-system';
import type * as ImageManipulatorModule from 'expo-image-manipulator';

import type { Recode } from '@/lib/convert/pdf-compress';
import { asStored } from '@/lib/jpeg';

/**
 * Compress PDF's picture re-encoder on the phone. expo-image-manipulator opens the picture already scaled down, so a
 * full-size scan is never held in memory; greyscale is done by Skia on the small picture. One picture at a time (the
 * engine waits for each), and both temporary files are deleted before the next one starts.
 */

const GREY = [0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0, 0, 0, 1, 0];

/** expo-image-manipulator, or null in an installed app from before the module was added. */
function manipulator(): typeof ImageManipulatorModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-image-manipulator') as typeof ImageManipulatorModule;
  } catch {
    return null;
  }
}

function drop(uri: string | undefined) {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Android clears the cache itself.
  }
}

/** JPEG bytes in shades of grey. */
function greyJpeg(bytes: Uint8Array, quality: number): Uint8Array | null {
  const data = Skia.Data.fromBytes(bytes);
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (!image) return null;
  const width = image.width();
  const height = image.height();
  const surface = Skia.Surface.Make(width, height);
  if (!surface) return null;
  const paint = Skia.Paint();
  paint.setColorFilter(Skia.ColorFilter.MakeMatrix(GREY));
  surface.getCanvas().drawImage(image, 0, 0, paint);
  surface.flush();
  const shot = surface.makeImageSnapshot();
  const pixels = shot.readPixels(0, 0, { width, height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Opaque });
  const raster = pixels instanceof Uint8Array ? Skia.Image.MakeImage({ width, height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Opaque }, Skia.Data.fromBytes(pixels), width * 4) : null;
  const out = raster?.encodeToBytes(ImageFormat.JPEG, Math.round(quality * 100)) ?? null;
  raster?.dispose();
  shot.dispose();
  surface.dispose();
  image.dispose();
  data.dispose();
  return out?.length ? out : null;
}

/** `failed()` says how many pictures this phone could not open, so the screen never blames the file for it. */
export function phoneRecode(): { recode: Recode; failed: () => number } {
  const lib = manipulator();
  if (!lib) throw new Error('This needs the latest Seznik A4 app. Install the new version and try again.');
  const { ImageManipulator, SaveFormat } = lib;
  let failed = 0;
  let seq = 0;
  const dir = new Directory(Paths.cache, 'pdf-compress');
  if (dir.exists) dir.delete();
  dir.create({ intermediates: true });

  const recode: Recode = async (input, target) => {
    seq += 1;
    const source = new File(dir, `${seq}.${input.type === 'image/png' ? 'png' : 'jpg'}`);
    let saved: string | undefined;
    try {
      source.create({ overwrite: true });
      source.write(input.type === 'image/jpeg' ? asStored(input.bytes) : input.bytes);
      const context = ImageManipulator.manipulate(source.uri, { maxWidth: target.maxSide, maxHeight: target.maxSide });
      const image = await context.renderAsync();
      const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: target.gray ? 0.95 : target.quality });
      context.release();
      image.release();
      saved = result.uri;
      let bytes: Uint8Array | null = await new File(saved).bytes();
      if (target.gray) bytes = greyJpeg(bytes, target.quality);
      if (!bytes?.length) throw new Error('empty');
      return { bytes, width: result.width, height: result.height, gray: false };
    } catch (error) {
      failed += 1;
      throw error;
    } finally {
      drop(saved);
      drop(source.uri);
    }
  };
  return { recode, failed: () => failed };
}
