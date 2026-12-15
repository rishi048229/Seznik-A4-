import AsyncStorage from '@react-native-async-storage/async-storage';

import { kvKeyToItem } from './core/keymap';
import { notifyLocalChange, notifyLocalDelete } from './hooks';

/**
 * Drop-in for AsyncStorage (getItem / setItem / removeItem) that tells the sync engine when a
 * synced key changed. Keys that are not in core/keymap.ts (print jobs, cart...) stay device-only.
 */
const syncedStorage = {
  getItem: (key: string) => AsyncStorage.getItem(key),
  async setItem(key: string, value: string) {
    await AsyncStorage.setItem(key, value);
    const item = kvKeyToItem(key);
    if (item) notifyLocalChange(item.collection, item.id);
  },
  async removeItem(key: string) {
    await AsyncStorage.removeItem(key);
    const item = kvKeyToItem(key);
    if (item) notifyLocalDelete(item.collection, item.id);
  },
};

export default syncedStorage;
