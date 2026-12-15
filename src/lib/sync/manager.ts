import * as WebBrowser from 'expo-web-browser';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { createAdapters } from './adapters';
import { SyncController, type ControllerSnapshot } from './core/controller';
import type { ConflictInfo } from './core/types';
import { GOOGLE_REDIRECT_URI, readCloudConfig } from './config';
import { setSyncNotifier } from './hooks';
import { phoneBlobs, phoneCrypto, phoneFetch, phoneKv, phoneSecure } from './phone-ports';

/** Wait this long after the last edit before sending (so typing does not send every key). */
const DEBOUNCE_MS = 4_000;
const INTERVAL_MS = 5 * 60_000;

type View = ControllerSnapshot & { ready: boolean; conflicts: ConflictInfo[]; devUser: string | null; google: boolean };

const config = readCloudConfig();

let conflicts: ConflictInfo[] = [];
let ready = false;
let view: View | null = null;
const listeners = new Set<() => void>();

const controller = new SyncController({
  kv: phoneKv,
  secure: phoneSecure,
  crypto: phoneCrypto,
  blobPort: phoneBlobs,
  fetch: phoneFetch,
  adapters: createAdapters(),
  config,
  onConflicts: (list) => {
    conflicts = [...conflicts, ...list];
    emit();
  },
});

function emit() {
  view = null;
  for (const listener of listeners) listener();
}

function current(): View {
  const snap = controller.getSnapshot();
  if (!view || view.mode !== snap.mode || view.sync !== snap.sync || view.user !== snap.user || view.chosen !== snap.chosen || view.configured !== snap.configured || view.ready !== ready || view.conflicts !== conflicts) {
    view = { ...snap, ready, conflicts, devUser: config?.devUser ?? null, google: !!config?.domain };
  }
  return view;
}

controller.subscribe(emit);

let timer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let started = false;

function trySync(manual = false) {
  if (controller.getSnapshot().mode !== 'cloud') return;
  controller.syncNow({ manual }).catch(() => undefined);
}

function scheduleRetry() {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  const at = controller.getSnapshot().sync.nextRetryAt;
  if (controller.getSnapshot().mode !== 'cloud' || !at) return;
  retryTimer = setTimeout(() => trySync(), Math.max(1_000, at - Date.now()));
}

/** Called once from the root layout. Safe to call again. */
export async function startSync(): Promise<void> {
  if (started) return;
  started = true;
  const queue = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => trySync(), DEBOUNCE_MS);
  };
  setSyncNotifier({
    changed(collection, id) {
      if (controller.getSnapshot().mode !== 'cloud') return;
      controller.localChanged(collection, id);
      queue();
    },
    deleted(collection, id) {
      if (controller.getSnapshot().mode !== 'cloud') return;
      controller.localDeleted(collection, id);
      queue();
    },
  });
  controller.subscribe(scheduleRetry);
  AppState.addEventListener('change', (state) => {
    if (state === 'active') trySync();
  });
  setInterval(() => trySync(), INTERVAL_MS);
  try {
    await controller.load();
  } finally {
    ready = true;
    emit();
  }
  trySync();
}

export function syncController(): SyncController {
  return controller;
}

export function useSync(): View {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    current,
    current,
  );
}

export function dismissConflicts() {
  conflicts = [];
  emit();
}

/** Opens Google's sign-in page and returns where it sent the browser back to (null: closed). */
export async function openGoogle(authorizeUrl: string, redirectUri: string = GOOGLE_REDIRECT_URI): Promise<string | null> {
  const result = await WebBrowser.openAuthSessionAsync(authorizeUrl, redirectUri);
  return result.type === 'success' ? result.url : null;
}

/** One line for the sync indicator. */
export function describeSync(v: Pick<View, 'mode' | 'sync' | 'configured'>): string {
  if (v.mode === 'offline') return v.configured ? 'This phone only' : 'This phone only · cloud not set up';
  if (v.mode === 'connecting') return 'Signing in…';
  switch (v.sync.status) {
    case 'syncing':
      return 'Syncing…';
    case 'signed-out':
      return 'Sign in again to sync';
    case 'waiting':
      return 'Offline – will sync later';
    case 'error':
      return 'Sync problem – tap to retry';
    default:
      if (v.sync.pending > 0) return 'Waiting to sync…';
      return v.sync.lastSyncAt ? `Synced ${ago(v.sync.lastSyncAt)}` : 'Cloud on';
  }
}

function ago(at: number): string {
  const seconds = Math.max(0, Math.round((Date.now() - at) / 1000));
  if (seconds < 45) return 'just now';
  if (seconds < 3600) return `${Math.max(1, Math.round(seconds / 60))} min ago`;
  if (seconds < 86_400) return `${Math.round(seconds / 3600)} h ago`;
  return `${Math.round(seconds / 86_400)} d ago`;
}
