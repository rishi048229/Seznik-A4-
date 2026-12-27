import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { Alert } from '@/lib/dialog';
import { startSync } from '@/lib/sync/manager';

/*
 * Start-up guard for cloud sync (audit APP-14). The sign-in tokens live in the Android Keystore through
 * expo-secure-store. After a backup restore to a new phone, an OEM Keystore bug or a system update, reading
 * them can throw (DecryptException). The sync session then fails to load, the engine never starts and edits
 * silently stop syncing. Before sync starts, every token key is read once; if any cannot be read, all of
 * them are removed, so the session loads as "signed out" and the user is asked to sign in again.
 *
 * The key names mirror src/lib/sync/core/session.ts (K_ACCESS, K_REFRESH, K_EXPIRES, K_USER).
 */
const TOKEN_KEYS = ['a4.sync.auth.access', 'a4.sync.auth.refresh', 'a4.sync.auth.expires', 'a4.sync.auth.user'];

/** True when saved sign-in data could not be read and was removed. */
async function clearUnreadableTokens(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  let broken = false;
  for (const key of TOKEN_KEYS) {
    try {
      await SecureStore.getItemAsync(key);
    } catch {
      broken = true;
    }
  }
  if (!broken) return false;
  for (const key of TOKEN_KEYS) {
    await SecureStore.deleteItemAsync(key).catch(() => undefined);
  }
  return true;
}

let starting: Promise<void> | null = null;

/** Starts cloud sync once, after making sure the saved sign-in can be read. Never rejects. */
export function startSyncSafely(): Promise<void> {
  if (starting) return starting;
  starting = (async () => {
    const cleared = await clearUnreadableTokens().catch(() => false);
    try {
      await startSync();
    } catch {
      // Sync stays off for this run; the rest of the app works on the phone's own data.
    }
    if (cleared) {
      Alert.alert(
        'Please sign in again',
        'This phone could not read your saved sign-in (this can happen after restoring a backup or a system update). Your files on this phone are safe. Sign in again from Me → Account to keep syncing.'
      );
    }
  })();
  return starting;
}
