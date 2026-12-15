import { useSyncExternalStore } from 'react';

import { cloudConfigured } from './config';

/**
 * The always-loaded, tiny half of cloud sync. It only reads the saved "where does my data live"
 * choice (the same `a4.sync.mode.v1` key the sync core writes), so the first-visit banner, the
 * sidebar chip and the offline default work WITHOUT loading the sync code. In Offline mode the
 * sync code (and its network clients) is never even downloaded.
 */
const MODE_KEY = 'a4.sync.mode.v1';

export type StoredMode = { mode: 'offline' | 'cloud'; chosen: boolean };

let cached: StoredMode | null = null;
const listeners = new Set<() => void>();

function read(): StoredMode {
  try {
    const raw = localStorage.getItem(MODE_KEY);
    const parsed = raw ? (JSON.parse(raw) as { mode?: unknown; chosen?: unknown }) : null;
    return { mode: parsed?.mode === 'cloud' && cloudConfigured ? 'cloud' : 'offline', chosen: parsed?.chosen === true };
  } catch {
    return { mode: 'offline', chosen: false };
  }
}

function current(): StoredMode {
  const next = read();
  if (!cached || cached.mode !== next.mode || cached.chosen !== next.chosen) cached = next;
  return cached;
}

function notify() {
  cached = null;
  for (const listener of listeners) listener();
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === MODE_KEY) notify();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The saved choice. Updates when the sync code (or another tab) changes it. */
export function useStoredMode(): StoredMode {
  return useSyncExternalStore(subscribe, current, () => ({ mode: 'offline', chosen: true }));
}

export function storedMode(): StoredMode {
  return current();
}

/** The sync code calls this after it saves a new mode. */
export function modeChanged() {
  notify();
}

/** "Keep everything on this browser" from the first-visit banner. Writes the same key the core reads. */
export function markChosenOffline() {
  try {
    localStorage.setItem(MODE_KEY, JSON.stringify({ mode: 'offline', chosen: true }));
  } catch {
    // The choice is kept until the page closes.
  }
  notify();
}

/** Downloads and starts the sync code. Only called in Cloud mode or from the sign-in / account pages. */
export function loadSync() {
  return import('./manager');
}

/** Cloud mode was chosen on an earlier visit: start syncing in the background. */
export function startSyncIfCloud() {
  if (cloudConfigured && storedMode().mode === 'cloud') {
    void loadSync().then((m) => m.startSync());
  }
}
