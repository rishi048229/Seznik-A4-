import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, Paths } from 'expo-file-system';

import { EMPTY_PROFILE, syncPutBusiness } from '@/lib/bills/store';
import { MY_DETAILS_KEY } from '@/lib/canvas/my-details';
import { PROFESSION_KEY } from '@/lib/canvas/professions';
import { forgetShop } from '@/lib/paper-reminder';

import { createAdapters } from './adapters';

/** Everything on this phone that would sync, as the cloud export lists it. Pictures are named, not included. */
export async function exportLocalData() {
  const items: { collection: string; id: string; updatedAt?: number; data: unknown }[] = [];
  for (const adapter of createAdapters()) {
    for (const id of await adapter.list()) {
      const data = await adapter.read(id);
      if (data !== null && data !== undefined) items.push({ collection: adapter.collection, id, updatedAt: adapter.updatedAt?.(id, data), data });
    }
  }
  return items;
}

/** How this phone's printer is set up, not whose data it is: kept when the account's data is removed. */
const DEVICE_SETTING = /^k:a4\.print\.(settings|notice)/;

/** Personal lists that never sync, so no adapter knows them. */
const LOCAL_KEYS = [MY_DETAILS_KEY, PROFESSION_KEY, 'a4.print.jobs', 'a4.print.recents'];

/** Our own copies of photos, stencils and printed pages (all under the app's documents folder). */
const LOCAL_FOLDERS = ['photos', 'tattoos', 'stencils', 'recents', 'canvas-media', 'sync-media'];

/**
 * Removes the documents, designs, photos, shop profile and history from this phone. Call it only after signing out:
 * while Cloud is on, a removal could be mistaken for a delete.
 */
export async function removeLocalData(): Promise<void> {
  for (const adapter of createAdapters()) {
    for (const id of await adapter.list()) {
      if (!DEVICE_SETTING.test(id)) await adapter.remove(id);
    }
  }
  // The adapter never deletes the shop profile, so it is written back empty.
  await syncPutBusiness(EMPTY_PROFILE);
  await forgetShop();
  for (const key of LOCAL_KEYS) await AsyncStorage.removeItem(key);
  for (const name of LOCAL_FOLDERS) {
    const dir = new Directory(Paths.document, name);
    if (dir.exists) dir.delete();
  }
}
