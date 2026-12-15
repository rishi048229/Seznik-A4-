import { File } from 'expo-file-system';
import { Image } from 'expo-image';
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
 * Photos from the gallery or camera. The picker re-encodes at quality 0.8, which keeps
 * the base64 we embed in print HTML reasonably small. There is no image-resize module in
 * this app (no expo-image-manipulator), so full-resolution photos are embedded as they are;
 * expo-print copes, it is just slower for very large pictures.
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
 * expo-print renders HTML in a WebView that cannot always read local file:// URIs on
 * Android, so images are embedded as base64 data URIs.
 */
export async function toDataUri(uri: string, mimeType?: string) {
  if (uri.startsWith('data:')) return uri;
  const base64 = await new File(uri).base64();
  return `data:${mimeFor(uri, mimeType)};base64,${base64}`;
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
