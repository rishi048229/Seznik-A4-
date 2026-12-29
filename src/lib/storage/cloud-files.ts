import AsyncStorage from '@react-native-async-storage/async-storage';

import { createFileStore } from '@/lib/cloud-files';
import { notifyLocalChange, notifyLocalDelete } from '@/lib/sync/hooks';

/** The phone's copy of the Cloud files list. */
export const cloudFiles = createFileStore(
  { get: (key) => AsyncStorage.getItem(key), set: (key, value) => AsyncStorage.setItem(key, value), remove: (key) => AsyncStorage.removeItem(key) },
  { changed: (id) => notifyLocalChange('documents', id), deleted: (id) => notifyLocalDelete('documents', id) },
);
