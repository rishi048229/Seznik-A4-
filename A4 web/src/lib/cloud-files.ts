import { useEffect, useSyncExternalStore } from 'react';

import { blobKeyOf, createFileStore, FILES_KEY, MAX_FILE_BYTES, storedType, type CloudFile } from '@/lib/cloud-files';
import { createFolderStore, FOLDERS_KEY, type FolderRecord } from '@/lib/cloud-folders';
import { ApiError } from '@/lib/sync/core/errors';
import { notifyLocalChange, notifyLocalDelete } from '@/lib/sync/hooks';
import { CLOUD_FILE_PREFIX } from '@/lib/sync/core/types';
import { onExternalWrite } from '~/lib/storageEvents';
import { webKv } from '~/lib/sync/webPorts';

/** The website's copy of the Cloud files list, and moving files up and down. */
export const cloudFiles = createFileStore(webKv, {
  changed: (id) => notifyLocalChange('documents', id),
  deleted: (id) => notifyLocalDelete('documents', id),
});
export const cloudFolders = createFolderStore(webKv, {
  changed: (id) => notifyLocalChange('documents', id),
  deleted: (id) => notifyLocalDelete('documents', id),
});

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === FILES_KEY) void cloudFiles.reload();
    if (event.key === null || event.key === FOLDERS_KEY) void cloudFolders.reload();
  });
  // Another account signed in here: its own list takes this one's place.
  onExternalWrite((key) => {
    if (key === FILES_KEY) void cloudFiles.reload();
    if (key === FOLDERS_KEY) void cloudFolders.reload();
  });
}

export function useCloudFiles(): CloudFile[] {
  useEffect(() => void cloudFiles.load(), []);
  return useSyncExternalStore(cloudFiles.subscribe, cloudFiles.get, cloudFiles.get);
}

export function useFolderRecords(): FolderRecord[] {
  useEffect(() => void cloudFolders.load(), []);
  return useSyncExternalStore(cloudFolders.subscribe, cloudFolders.get, cloudFolders.get);
}

/** The sync code is large: it loads when a file really moves. */
const cloud = async () => {
  const manager = await import('~/lib/sync/manager');
  await manager.startSync();
  return manager.syncController();
};

async function thumbOf(file: File): Promise<string | undefined> {
  if (!file.type.startsWith('image/')) return undefined;
  try {
    const picture = await createImageBitmap(file);
    const scale = Math.min(1, 240 / Math.max(picture.width, picture.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    const draw = canvas.getContext('2d');
    if (!draw) return undefined;
    draw.fillStyle = '#fff';
    draw.fillRect(0, 0, canvas.width, canvas.height);
    draw.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    return canvas.toDataURL('image/jpeg', 0.7).split(',')[1];
  } catch {
    return undefined; // A photo this browser cannot draw still uploads; it shows the photo icon.
  }
}

export async function saveToCloud(file: File, folder?: string): Promise<CloudFile> {
  if (!file.size) throw new Error(`${file.name} is empty.`);
  if (file.size > MAX_FILE_BYTES) throw new Error(`${file.name} is larger than ${MAX_FILE_BYTES / 1024 / 1024} MB.`);
  const type = storedType(file.name, file.size);
  const controller = await cloud();
  const key = await controller.uploadFile(new Uint8Array(await file.arrayBuffer()), type).catch((error: unknown) => {
    // A server from before this page only takes PDFs and photos.
    if (error instanceof ApiError && error.status === 400 && !/pdf|image/.test(type)) throw new Error('Cloud files cannot keep this kind of file yet. PDFs and photos work.');
    throw error;
  });
  return cloudFiles.add({ name: file.name, type: file.type || type, size: file.size, ref: CLOUD_FILE_PREFIX + key, thumb: await thumbOf(file), folder });
}

const recent = new Map<string, File>();

export async function openFromCloud(file: CloudFile): Promise<File> {
  const key = blobKeyOf(file);
  let got = recent.get(key);
  if (!got) {
    const bytes = await (await cloud()).downloadFile(key);
    got = new File([bytes as BlobPart], file.name, { type: file.type });
    recent.set(key, got);
    if (recent.size > 6) recent.delete(recent.keys().next().value!);
  }
  return got.name === file.name ? got : new File([got], file.name, { type: file.type });
}

export async function cloudSpace(): Promise<{ used: number; quota: number }> {
  const { usage } = await (await cloud()).me();
  return { used: usage.bytes, quota: usage.quotaBytes };
}
