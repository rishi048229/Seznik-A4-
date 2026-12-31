import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { createAdapters } from './adapters';
import { nextGate, type GateState } from './core/app-gate';
import { GOOGLE_CALLBACK, readCloudConfig, readGoogleHost } from './config';
import { SyncController, type AuthNext, type ControllerSnapshot } from './core/controller';
import { getGoogleIdToken } from './core/google';
import type { AuthCapabilities, ConflictInfo } from './core/types';
import { setSyncNotifier } from './hooks';
import { phoneBlobs, phoneCrypto, phoneFetch, phoneKv, phoneSecure, phoneSocket } from './phone-ports';

/** Wait this long after the last edit before sending (so typing does not send every key). */
const DEBOUNCE_MS = 4_000;

type View = ControllerSnapshot & { ready: boolean; conflicts: ConflictInfo[]; devUser: string | null; googleConfigured: boolean };

const config = readCloudConfig();
const googleHost = readGoogleHost();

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
  platform: 'android',
  deviceName: () => Device.modelName ?? undefined,
  appVersion: Constants.expoConfig?.version,
  socket: phoneSocket,
  onConflicts: (list) => {
    conflicts = [...conflicts, ...list];
    emit();
  },
});

let gate: GateState = 'loading';
/** Sign-in steps still playing their finish. */
let holds = 0;

function emit() {
  gate = nextGate(gate, { ready, signedIn: controller.getSnapshot().signedIn, finishing: holds > 0 });
  view = null;
  for (const listener of listeners) listener();
}

function current(): View {
  const snap = controller.getSnapshot();
  if (!view || view.mode !== snap.mode || view.sync !== snap.sync || view.user !== snap.user || view.signedIn !== snap.signedIn || view.otherData !== snap.otherData || view.chosen !== snap.chosen || view.configured !== snap.configured || view.live !== snap.live || view.syncOff !== snap.syncOff || view.ready !== ready || view.conflicts !== conflicts) {
    view = { ...snap, ready, conflicts, devUser: config?.devUser ?? null, googleConfigured: googleHost !== null };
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
  controller.subscribe(applyForeground);
  AppState.addEventListener('change', (state) => {
    foreground = state === 'active';
    if (foreground) trySync();
    applyForeground();
  });
  try {
    await controller.load();
  } finally {
    ready = true;
    emit();
  }
  trySync();
  applyForeground();
}

let foreground = AppState.currentState === 'active';

/** The realtime channel runs only while the app is on screen and Cloud is on. */
function applyForeground() {
  if (foreground && controller.getSnapshot().mode === 'cloud') controller.startRealtime();
  else controller.stopRealtime();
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

/** The login rule (core/app-gate.ts): which half of the app exists right now. */
export function useAppGate(): GateState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => gate,
    () => gate,
  );
}

/** Keeps the sign-in screens up until the returned function is called, so a finished step can play its stamp. */
export function holdGate(): () => void {
  let held = true;
  holds += 1;
  emit();
  return () => {
    if (!held) return;
    held = false;
    holds -= 1;
    emit();
  };
}

export function dismissConflicts() {
  conflicts = [];
  emit();
}

/** Google sign-in in the system browser; resolves like the other sign-in steps. Needs the Google env settings. */
export function signInWithGoogle(): Promise<AuthNext> {
  const host = googleHost;
  return controller.signInWithGoogle(async () => {
    if (!host) return null;
    return getGoogleIdToken(host, phoneCrypto, 'app', async (url) => {
      const result = await WebBrowser.openAuthSessionAsync(url, GOOGLE_CALLBACK);
      return result.type === 'success' ? result.url : null;
    });
  });
}

/** What the server can do (Google, phone). Asks once when the sign-in screen opens. */
export function useCapabilities(): { caps: AuthCapabilities | null; google: boolean } {
  const [caps, setCaps] = useState<AuthCapabilities | null>(null);
  useEffect(() => {
    let live = true;
    controller.capabilities().then(
      (value) => live && setCaps(value),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, []);
  return { caps, google: !!caps?.google && googleHost !== null };
}

/** One line for the sync indicator. */
export function describeSync(v: Pick<View, 'mode' | 'sync' | 'configured' | 'live' | 'syncOff'>): string {
  if (v.mode === 'offline') return 'On this phone only';
  if (v.mode === 'connecting') return 'Signing in…';
  if (v.syncOff && v.sync.status !== 'signed-out' && v.sync.status !== 'plan-required') return 'Sync is off · on this phone only';
  switch (v.sync.status) {
    case 'syncing':
      return 'Syncing…';
    case 'signed-out':
      return 'Sign in again to sync';
    case 'plan-required':
      return 'On this phone only';
    case 'waiting':
      return 'Offline – will sync later';
    case 'error':
      return 'Sync problem – tap to retry';
    default:
      if (v.sync.readOnly) return 'Read-only · your plan has ended';
      if (v.sync.pending > 0) return 'Waiting to sync…';
      if (v.live) return 'Live';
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
