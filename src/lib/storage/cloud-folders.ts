import AsyncStorage from '@react-native-async-storage/async-storage';

import { createFolderStore } from '@/lib/cloud-folders';
import { notifyLocalChange, notifyLocalDelete } from '@/lib/sync/hooks';

/** The phone's copy of the folders of Cloud files. */
export const cloudFolders = createFolderStore(
  { get: (key) => AsyncStorage.getItem(key), set: (key, value) => AsyncStorage.setItem(key, value), remove: (key) => AsyncStorage.removeItem(key) },
  { changed: (id) => notifyLocalChange('documents', id), deleted: (id) => notifyLocalDelete('documents', id) },
);
