import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import type * as ImageManipulatorModule from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { ensurePermission } from '@/lib/permissions';

export type PickedPhoto = {
  uri: string;
  width: number;
  height: number;
  mimeType: string;
  name: string;
};

/**
 * Photos from the gallery or camera. The picker re-encodes at quality 0.8; `toDataUri` then
 * scales each picture down to print resolution before it is embedded in print HTML.
 */
export async function pickPhotos({
  camera = false,
  multiple = false,
  limit = 1,
}: { camera?: boolean; multiple?: boolean; limit?: number } = {}): Promise<PickedPhoto[]> {
  if (camera) {
    if (!(await ensurePermission('camera', 'to take a photo for printing'))) return [];
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (result.canceled) return [];
    return result.assets.map((asset) => toPicked(asset, 'Camera photo'));
  }

  if (!(await ensurePermission('photos', 'to pick pictures from your gallery'))) return [];
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
    allowsMultipleSelection: multiple,
    selectionLimit: multiple ? limit : 1,
  });
  if (result.canceled) return [];
  return result.assets.slice(0, multiple ? limit : 1).map((asset) => toPicked(asset, 'Photo'));
}

function toPicked(asset: ImagePicker.ImagePickerAsset, fallbackName: string): PickedPhoto {
  return {
    uri: asset.uri,
    width: asset.width,
    height: asset.height,
    mimeType: asset.mimeType ?? mimeFor(asset.uri),
    name: asset.fileName ?? fallbackName,
  };
}

/** The photo's upright size in pixels (decoded, so EXIF rotation is applied). */
export async function measurePhoto(uri: string, fallback?: { width: number; height: number }) {
  try {
    const ref = await Image.loadAsync(uri, { maxWidth: 1600, maxHeight: 1600 });
    if (ref.width > 0 && ref.height > 0) return { width: ref.width, height: ref.height };
  } catch {
    // Fall through to the picker's numbers.
  }
  if (fallback && fallback.width > 0 && fallback.height > 0) return fallback;
  return { width: 1, height: 1 };
}

export function mimeFor(uri: string, mimeType?: string) {
  if (mimeType) return mimeType;
  const ext = uri.toLowerCase().split('?')[0].split('.').pop() ?? '';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  return 'image/jpeg';
}

/**
 * Longest side, in pixels, of a picture embedded in print HTML: A4 is 210 x 297 mm and the heads
 * print 8 dots/mm (about 200 dpi, 1680 dots across), so 1700 px is print quality while a 12 MP
 * photo shrinks from about 5 MB to a few hundred KB.
 */
export const PRINT_MAX_PX = 1700;

/**
 * expo-image-manipulator, loaded on first use: an installed app built before the module was added (and
 * running newer JS) has no native side for it, and a top-level import would then break every screen
 * that prints a picture. Without it, pictures are embedded at full size as before.
 */
let manipulatorLib: typeof ImageManipulatorModule | null | undefined;
function manipulator() {
  if (manipulatorLib === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      manipulatorLib = require('expo-image-manipulator') as typeof ImageManipulatorModule;
    } catch {
      manipulatorLib = null;
    }
  }
  return manipulatorLib;
}

/** Files this small are embedded as they are (re-encoding would only cost time and quality). */
const SMALL_FILE_BYTES = 400 * 1024;

/**
 * Scales a picture down to print resolution (at most `maxPx` on the long side) and re-encodes it:
 * JPEG for photos, PNG for pictures that may be transparent (PNG, WebP). The image is downsampled
 * while decoding, so a full-size photo is never held in memory. Returns null when it cannot (the
 * caller then embeds the original).
 */
export async function downscaleForPrint(uri: string, mimeType?: string, maxPx = PRINT_MAX_PX) {
  const lib = manipulator();
  if (!lib) return null;
  const { ImageManipulator, SaveFormat } = lib;
  const mime = mimeFor(uri, mimeType);
  if (mime === 'image/gif' || mime === 'image/svg+xml') return null;
  const transparent = mime === 'image/png' || mime === 'image/webp';
  try {
    const context = ImageManipulator.manipulate(uri, { maxWidth: maxPx, maxHeight: maxPx });
    const image = await context.renderAsync();
    const saved = await image.saveAsync({
      format: transparent ? SaveFormat.PNG : SaveFormat.JPEG,
      compress: transparent ? 1 : 0.85,
      base64: true,
    });
    context.release();
    image.release();
    if (!saved.base64) return null;
    return { base64: saved.base64, mimeType: transparent ? 'image/png' : 'image/jpeg', width: saved.width, height: saved.height };
  } catch {
    return null;
  }
}

/**
 * expo-print renders HTML in a WebView that cannot always read local file:// URIs on
 * Android, so images are embedded as base64 data URIs, scaled down to print resolution
 * first (full-size photos as base64 can run a low-end phone out of memory).
 */
export async function toDataUri(uri: string, mimeType?: string, maxPx = PRINT_MAX_PX) {
  if (uri.startsWith('data:')) return uri;
  const file = new File(uri);
  let small = false;
  try {
    small = file.size > 0 && file.size <= SMALL_FILE_BYTES;
  } catch {
    small = false;
  }
  if (!small) {
    const scaled = await downscaleForPrint(uri, mimeType, maxPx);
    if (scaled) return `data:${scaled.mimeType};base64,${scaled.base64}`;
  }
  const base64 = await file.base64();
  return `data:${mimeFor(uri, mimeType)};base64,${base64}`;
}

/** `toDataUri` for many pictures, one at a time (in parallel the decodes would pile up in memory). */
export async function toDataUris(items: { uri: string; mimeType?: string }[], maxPx = PRINT_MAX_PX) {
  const out: string[] = [];
  for (const item of items) out.push(await toDataUri(item.uri, item.mimeType, maxPx));
  return out;
}

/** Trims numbers for SVG/CSS so the markup stays short. */
export function mm(value: number) {
  return Math.round(value * 100) / 100;
}

/** CSS shared by the photo layouts: 8 mm page margins and exact-size SVG tiles. */
export const PHOTO_PAGE_CSS = `
  @page { size: A4; margin: 8mm; }
  body { padding: 0; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { position: relative; width: 194mm; margin: 0 auto; overflow: hidden; }
  .page > svg, .page > div { position: absolute; display: block; }
  svg { overflow: hidden; }
`;
