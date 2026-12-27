import { Directory, File, Paths } from 'expo-file-system';

/**
 * Copies a picked file (the image picker hands out files in the cache, which Android may clear at
 * any time) into the app's own documents folder, so saved designs and photos stay readable.
 * Returns the new file:// URI. `previous`, when it is an earlier copy in the same folder, is deleted.
 */
export function keepFile(uri: string, folderName: string, id: string, previous?: string | null): string {
  const folder = new Directory(Paths.document, folderName);
  if (!folder.exists) folder.create({ intermediates: true });
  const ext = (uri.split('?')[0].match(/\.([a-z0-9]{2,5})$/i)?.[1] ?? 'jpg').toLowerCase();
  const safeId = id.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64) || 'file';
  const target = new File(folder, `${safeId}.${ext}`);
  if (target.exists) target.delete();
  new File(uri).copySync(target);
  if (previous && previous !== target.uri && previous.startsWith(folder.uri)) {
    try {
      const old = new File(previous);
      if (old.exists) old.delete();
    } catch {
      // An old copy left behind only costs a little space.
    }
  }
  return target.uri;
}

/** `keepFile` that never throws: falls back to the original URI when the copy fails (full disk). */
export function keepFileOr(uri: string, folderName: string, id: string, previous?: string | null): string {
  try {
    return keepFile(uri, folderName, id, previous);
  } catch {
    return uri;
  }
}
