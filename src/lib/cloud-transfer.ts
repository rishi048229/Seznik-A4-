import { ImageFormat, Skia } from '@shopify/react-native-skia';

import { blobKeyOf, MAX_FILE_BYTES, storedType, type CloudFile } from '@/lib/cloud-files';
import { readBytes, writeFile } from '@/lib/convert/phone-files';
import { cloudFiles } from '@/lib/storage/cloud-files';
import { bytesToBase64 } from '@/lib/sync/core/base64';
import { ApiError } from '@/lib/sync/core/errors';
import { CLOUD_FILE_PREFIX } from '@/lib/sync/core/types';
import { syncController } from '@/lib/sync/manager';

/** Moving Cloud files between this phone and the account. */

function thumbOf(bytes: Uint8Array): string | undefined {
  try {
    const picture = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(bytes));
    if (!picture) return undefined;
    const scale = Math.min(1, 240 / Math.max(picture.width(), picture.height()));
    const width = Math.max(1, Math.round(picture.width() * scale));
    const height = Math.max(1, Math.round(picture.height() * scale));
    const surface = Skia.Surface.Make(width, height);
    if (!surface) return undefined;
    const canvas = surface.getCanvas();
    canvas.drawColor(Skia.Color('#FFFFFF'));
    canvas.drawImageRect(picture, Skia.XYWHRect(0, 0, picture.width(), picture.height()), Skia.XYWHRect(0, 0, width, height), Skia.Paint());
    surface.flush();
    return bytesToBase64(surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, 70));
  } catch {
    return undefined; // It shows the photo icon instead.
  }
}

export async function saveToCloud(file: { uri: string; name: string; type?: string | null }, folder?: string): Promise<CloudFile> {
  const bytes = await readBytes(file.uri);
  if (!bytes.length) throw new Error(`${file.name} is empty.`);
  if (bytes.length > MAX_FILE_BYTES) throw new Error(`${file.name} is larger than ${MAX_FILE_BYTES / 1024 / 1024} MB.`);
  const type = storedType(file.name, bytes.length);
  let key: string;
  try {
    key = await syncController().uploadFile(bytes, type);
  } catch (error) {
    // A server from before this page only takes PDFs and photos.
    if (error instanceof ApiError && error.status === 400 && !/pdf|image/.test(type)) throw new Error('Cloud files cannot keep this kind of file yet. PDFs and photos work.');
    throw error;
  }
  const kind = file.type || type;
  return cloudFiles.add({ name: file.name, type: kind, size: bytes.length, ref: CLOUD_FILE_PREFIX + key, thumb: kind.startsWith('image/') ? thumbOf(bytes) : undefined, folder });
}

/** Downloads the file to the phone's cache and returns where it is. */
export async function openFromCloud(file: CloudFile): Promise<string> {
  const bytes = await syncController().downloadFile(blobKeyOf(file));
  return writeFile(bytes, file.name.replace(/[\\/:*?"<>|%#]+/g, ' ').trim() || 'file');
}
