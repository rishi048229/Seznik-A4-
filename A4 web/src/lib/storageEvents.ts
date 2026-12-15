/**
 * A tiny bus between the website's local stores and the optional cloud sync.
 *
 * - `emitStorageWrite(key)`: a store or form saved something under this localStorage key. The sync
 *   bridge (loaded only in Cloud mode) listens. When nothing listens (Offline mode) the call costs a
 *   few bytes and does nothing: nothing is sent anywhere.
 * - `emitExternalWrite(key)`: sync (or another tab) changed this key behind the store's back, so the
 *   store should read it again. This never triggers `emitStorageWrite`, so it cannot echo.
 *
 * This file must stay free of sync imports so the always-loaded stores can use it cheaply.
 */

type Listener = (key: string) => void;

const writeListeners = new Set<Listener>();
const externalListeners = new Set<Listener>();
/** Writes that happened before the sync bridge attached (page just opened). Replayed once. */
const pending = new Set<string>();
const MAX_PENDING = 100;

export function emitStorageWrite(key: string) {
  if (writeListeners.size === 0) {
    if (pending.size < MAX_PENDING) pending.add(key);
    return;
  }
  for (const listener of writeListeners) {
    try {
      listener(key);
    } catch {
      // Sync must never break saving.
    }
  }
}

export function onStorageWrite(listener: Listener): () => void {
  writeListeners.add(listener);
  // Replay what was saved before this listener existed.
  const replay = [...pending];
  pending.clear();
  for (const key of replay) {
    try {
      listener(key);
    } catch {
      // ignore
    }
  }
  return () => writeListeners.delete(listener);
}

export function emitExternalWrite(key: string) {
  for (const listener of externalListeners) {
    try {
      listener(key);
    } catch {
      // ignore
    }
  }
}

export function onExternalWrite(listener: Listener): () => void {
  externalListeners.add(listener);
  return () => externalListeners.delete(listener);
}

/** Another tab changed localStorage: stores in this tab read the key again. */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key) emitExternalWrite(event.key);
  });
}
