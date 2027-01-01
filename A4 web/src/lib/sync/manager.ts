import { useEffect, useState, useSyncExternalStore } from 'react';

import { isPaid } from '@/lib/plan';
import { SyncController, type AuthNext, type ControllerSnapshot } from '@/lib/sync/core/controller';
import { AuthError } from '@/lib/sync/core/errors';
import { getGoogleIdToken } from '@/lib/sync/core/google';
import type { PrintJobHint } from '@/lib/sync/core/print-jobs';
import { setSyncNotifier } from '@/lib/sync/hooks';
import type { AuthCapabilities, Collection, ConflictInfo, SyncSnapshot } from '@/lib/sync/core/types';
import { refreshCanvasLists } from '~/lib/canvas-store';
import { onExternalWrite, onStorageWrite } from '~/lib/storageEvents';
import { readCloudConfig, readGoogleHost } from './config';
import { claimBrowser } from './owner';
import { modeChanged } from './status';
import { createWebAdapters, signaturesOf, WATCHED_KEYS, type ItemSignatures } from './webData';
import { webBlobs, webCrypto, webFetch, webKv, webLock, webSecure, webSocket } from './webPorts';

/**
 * The website's cloud sync. It drives the same SyncController the phone uses, with browser ports.
 *
 * Several tabs can be open at once, so exactly ONE tab (the "leader", chosen with a Web Lock) talks to
 * the cloud. Other tabs forward their changes to it over a BroadcastChannel and show the leader's status.
 * Nothing here runs while signed out: the file is not even downloaded unless someone is signed in or the
 * sign-in / account pages are open.
 *
 * On the FREE plan nothing syncs: the account is signed in, this browser shows only its own work, and no sync
 * state or error is ever shown. The plan is asked for now and then, and the moment it becomes Plus everything in
 * this browser is uploaded and the other devices' work arrives.
 *
 * Changes made on the phone arrive within a second or two while the tab is visible (a WebSocket nudge, then a
 * pull); while the socket is down the controller polls every 45 seconds.
 */

const DEBOUNCE_MS = 4_000;

export type SyncView = ControllerSnapshot & {
  ready: boolean;
  isLeader: boolean;
  conflicts: ConflictInfo[];
  devUser: string | null;
  googleConfigured: boolean;
};

const config = readCloudConfig();
const googleHost = readGoogleHost();
let conflicts: ConflictInfo[] = [];
let ready = false;
let isLeader = true;
let remoteSync: SyncSnapshot | null = null;
let remoteLive = false;
let view: SyncView | null = null;
const listeners = new Set<() => void>();

const channel: BroadcastChannel | null = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('a4-sync');

type Message =
  | { t: 'changed'; c: Collection; id: string }
  | { t: 'deleted'; c: Collection; id: string }
  | { t: 'reload' }
  | { t: 'syncnow' }
  | { t: 'syncchoice'; on: boolean }
  | { t: 'designs' }
  | { t: 'status'; sync: SyncSnapshot; live?: boolean }
  | { t: 'conflicts'; list: ConflictInfo[] }
  | { t: 'printjob'; hint: PrintJobHint }
  | { t: 'devices' }
  /** A tab has a printer connected: the live connection stays up while it is in the background. */
  | { t: 'printer'; on: boolean }
  | { t: 'who' };

const send = (message: Message) => {
  try {
    channel?.postMessage(message);
  } catch {
    // A closed channel only means the other tabs do not hear about it.
  }
};

const controller = new SyncController({
  kv: webKv,
  secure: webSecure,
  crypto: webCrypto,
  blobPort: webBlobs,
  fetch: webFetch,
  adapters: createWebAdapters(),
  config,
  platform: 'web',
  deviceName: browserName,
  socket: webSocket,
  lock: webLock,
  onConflicts: (list) => {
    conflicts = [...conflicts, ...list];
    send({ t: 'conflicts', list });
    emit();
  },
});

/** "Chrome on Windows": what the device list shows for this browser. */
function browserName(): string {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  return os ? `${browser} on ${os}` : browser;
}

function emit() {
  view = null;
  for (const listener of listeners) listener();
}

const freeUser = (snap: ControllerSnapshot) => !!snap.user && !isPaid(snap.user.plan);

/** What a free account sees: no "syncing", nothing waiting, no errors. Its work simply stays in this browser. */
const NO_SYNC: SyncSnapshot = { status: 'plan-required', lastSyncAt: null, pending: 0, rejected: 0, error: null, nextRetryAt: null, readOnly: false };

function current(): SyncView {
  const snap = controller.getSnapshot();
  const sync = freeUser(snap) ? NO_SYNC : !isLeader && remoteSync && snap.mode === 'cloud' ? remoteSync : snap.sync;
  const live = !isLeader && snap.mode === 'cloud' ? remoteLive : snap.live;
  if (
    !view ||
    view.mode !== snap.mode ||
    view.sync !== sync ||
    view.live !== live ||
    view.syncOff !== snap.syncOff ||
    view.user !== snap.user ||
    view.chosen !== snap.chosen ||
    view.configured !== snap.configured ||
    view.ready !== ready ||
    view.isLeader !== isLeader ||
    view.conflicts !== conflicts
  ) {
    view = { ...snap, sync, live, ready, isLeader, conflicts, devUser: config?.devUser ?? null, googleConfigured: googleHost !== null };
  }
  return view;
}

// ---- background syncing (leader only) ---------------------------------------------------

let debounce: ReturnType<typeof setTimeout> | null = null;
let retry: ReturnType<typeof setTimeout> | null = null;
let started = false;
let lockRequested = false;
let lastKey = '';
let lastSyncAt: number | null = null;

function cloudOn() {
  return controller.getSnapshot().mode === 'cloud';
}

const PLAN_CHECK_MS = 5 * 60_000;
let lastPlanCheck = 0;

/** Free plan: has it become Plus? me() saves the new plan and starts the first sync. */
export function checkPlan(force = false) {
  if (!cloudOn() || !isLeader || (!force && Date.now() - lastPlanCheck < PLAN_CHECK_MS)) return;
  lastPlanCheck = Date.now();
  controller.me().catch(() => undefined);
}

function trySync(manual = false) {
  if (!cloudOn() || !isLeader) return;
  if (freeUser(controller.getSnapshot())) {
    checkPlan(manual);
    return;
  }
  controller.syncNow({ manual }).catch(() => undefined);
}

function queue() {
  if (debounce) clearTimeout(debounce);
  debounce = setTimeout(() => trySync(), DEBOUNCE_MS);
}

function scheduleRetry() {
  if (retry) clearTimeout(retry);
  retry = null;
  const at = controller.getSnapshot().sync.nextRetryAt;
  if (!cloudOn() || freeUser(controller.getSnapshot()) || !isLeader || !at) return;
  retry = setTimeout(() => trySync(), Math.max(1_000, at - Date.now()));
}

/** A local record changed: the leader records it; other tabs pass it on. */
function localChange(collection: Collection, id: string, deleted: boolean) {
  if (!cloudOn()) return;
  if (isLeader) {
    if (deleted) controller.localDeleted(collection, id);
    else controller.localChanged(collection, id);
    queue();
  } else {
    send({ t: deleted ? 'deleted' : 'changed', c: collection, id });
  }
}

// ---- which tab talks to the cloud -------------------------------------------------------

function becomeLeaderWhenFree() {
  if (lockRequested) return;
  if (!('locks' in navigator)) {
    // No Web Locks: assume this tab is the only one. Worst case two tabs sync; the server resolves it.
    lockRequested = true;
    isLeader = true;
    return;
  }
  lockRequested = true;
  isLeader = false;
  void navigator.locks
    .request('a4-sync-leader', () => {
      isLeader = true;
      remoteSync = null;
      emit();
      // The previous leader may have left changes in the saved state: read it fresh, then sync.
      printerElsewhere = false;
      send({ t: 'who' });
      setTimeout(() => {
        if (!printerHere && !printerElsewhere) void controller.reportPrinter(null, false);
      }, 2000);
      void controller.load().then(() => {
        trySync();
        applyRealtime();
      });
      // Hold the lock until this tab closes.
      return new Promise<void>(() => undefined);
    })
    .catch(() => {
      isLeader = true;
    });
}

if (channel) {
  channel.onmessage = (event: MessageEvent<Message>) => {
    const message = event.data;
    if (!message || typeof message !== 'object') return;
    switch (message.t) {
      case 'changed':
        if (isLeader && cloudOn()) {
          controller.localChanged(message.c, message.id);
          queue();
        }
        break;
      case 'deleted':
        if (isLeader && cloudOn()) {
          controller.localDeleted(message.c, message.id);
          queue();
        }
        break;
      case 'syncnow':
        if (isLeader) trySync(true);
        break;
      case 'syncchoice':
        void controller.setSyncOn(message.on, false);
        break;
      case 'reload':
        // Signed in/out, or switched mode, in another tab.
        void reloadFromStorage();
        break;
      case 'designs':
        refreshCanvasLists();
        break;
      case 'status':
        if (!isLeader) {
          remoteSync = message.sync;
          remoteLive = message.live === true;
          emit();
        }
        break;
      case 'conflicts':
        if (!isLeader) {
          conflicts = [...conflicts, ...message.list];
          emit();
        }
        break;
      case 'printjob':
        if (!isLeader) controller.emitPrintHint(message.hint);
        break;
      case 'devices':
        if (!isLeader) controller.emitDevices();
        break;
      case 'printer':
        printerElsewhere = message.on;
        // That tab was closed: nobody else would tell the account its printer is gone.
        if (!message.on && isLeader && !printerHere) void controller.reportPrinter(null, false);
        applyRealtime();
        break;
      case 'who':
        if (printerHere) send({ t: 'printer', on: true });
        if (isLeader) send({ t: 'status', sync: controller.getSnapshot().sync, live: controller.getSnapshot().live });
        break;
    }
  };
}

let applyingRemote = false;
let claimed = '';
let switchedAccount = false;
let lastPlan = '';

async function reloadFromStorage() {
  applyingRemote = true;
  try {
    await controller.load();
  } finally {
    applyingRemote = false;
  }
  react();
}

/** Runs whenever the controller changes: mode/user changes, syncs, errors. */
function react() {
  const snap = controller.getSnapshot();
  // Before anything reads or sends this browser's work: is it this account's? (Not in answer to another tab: that tab did it.)
  if (snap.user && snap.user.sub !== claimed) {
    claimed = snap.user.sub;
    if (claimBrowser(claimed)) switchedAccount = true;
    // The other account's work was put aside, so everything still here is this account's own.
    controller.engine.claimAll();
  }
  if (!snap.user) claimed = '';
  const plan = snap.user ? `${snap.user.sub}|${snap.user.plan}` : '';
  const upgraded = snap.mode === 'cloud' && !!snap.user && isPaid(snap.user.plan) && lastPlan === `${snap.user.sub}|free`;
  lastPlan = plan;
  const key = `${snap.mode}|${plan}|${snap.chosen}|${snap.syncOff}`;
  if (key !== lastKey) {
    lastKey = key;
    modeChanged();
    // Tell the other tabs (but not in answer to their own message).
    if (!applyingRemote && ready) send({ t: 'reload' });
    if (snap.mode === 'cloud') {
      becomeLeaderWhenFree();
      attachBridge();
    } else {
      detachBridge();
    }
  }
  if (isLeader && snap.mode === 'cloud') {
    send({ t: 'status', sync: snap.sync, live: snap.live });
    if (snap.sync.lastSyncAt !== lastSyncAt) {
      lastSyncAt = snap.sync.lastSyncAt;
      refreshCanvasLists();
      send({ t: 'designs' });
    }
  }
  scheduleRetry();
  applyRealtime();
  emit();
  // Free became Plus: the engine now uploads everything made in this browser and brings the other devices' work.
  if (upgraded) trySync(true);
}

/** The sign-in that just finished was for a different account than this browser's last one (asked once). */
export function takeSwitched(): boolean {
  const was = switchedAccount;
  switchedAccount = false;
  return was;
}

/** The server refused this sign-in: forget it, which opens the sign-in page. Unsent work stays queued. */
export function signInAgain() {
  void controller.signInAgain();
}

/** The realtime channel runs only in the one leader tab, while that tab is visible, with Cloud on. */
let printerHere = false;
let printerElsewhere = false;

/** Far print: this tab has (or no longer has) a printer, so pages must reach it also while it is in the background. */
export function keepLiveForPrinter(on: boolean) {
  if (printerHere === on) return;
  printerHere = on;
  send({ t: 'printer', on });
  applyRealtime();
}

/** Print job and device news, whichever tab holds the live connection. */
export const onAnyPrintJob = (listener: (hint: PrintJobHint) => void) => controller.onPrintJob(listener);
export const onAnyDevices = (listener: () => void) => controller.onDevices(listener);

function applyRealtime() {
  const snap = controller.getSnapshot();
  if (cloudOn() && !freeUser(snap) && isLeader && (document.visibilityState === 'visible' || printerHere || printerElsewhere)) controller.startRealtime();
  else controller.stopRealtime();
}

// ---- noticing local edits ---------------------------------------------------------------

let snapshots = new Map<string, ItemSignatures>();
let detachWrite: (() => void) | null = null;
let detachExternal: (() => void) | null = null;

function handleKey(key: string) {
  if (!WATCHED_KEYS.includes(key)) return;
  const next = signaturesOf(key);
  const before = snapshots.get(key) ?? new Map<string, string>();
  snapshots.set(key, next);
  for (const [item, signature] of next) {
    if (before.get(item) === signature) continue;
    const slash = item.indexOf('/');
    localChange(item.slice(0, slash) as Collection, item.slice(slash + 1), false);
  }
  for (const item of before.keys()) {
    if (next.has(item)) continue;
    const slash = item.indexOf('/');
    localChange(item.slice(0, slash) as Collection, item.slice(slash + 1), true);
  }
}

function attachBridge() {
  if (detachWrite) return;
  const early = new Set<string>();
  let warm = false;
  detachWrite = onStorageWrite((key) => {
    if (!warm) early.add(key);
    else handleKey(key);
  });
  warm = true;
  // What was already here is the starting point; things saved before this point are compared with "nothing".
  snapshots = new Map();
  for (const key of WATCHED_KEYS) if (!early.has(key)) snapshots.set(key, signaturesOf(key));
  for (const key of early) handleKey(key);
  // Sync or another tab rewrote a key: that is the new starting point (it must not echo back).
  detachExternal = onExternalWrite((key) => {
    if (WATCHED_KEYS.includes(key)) snapshots.set(key, signaturesOf(key));
  });
}

function detachBridge() {
  detachWrite?.();
  detachExternal?.();
  detachWrite = null;
  detachExternal = null;
  snapshots = new Map();
}

// ---- starting ---------------------------------------------------------------------------

/** Called once at startup in Cloud mode, and by the sign-in / account pages. Safe to call again. */
export async function startSync(): Promise<void> {
  if (started) return;
  started = true;
  setSyncNotifier({
    changed: (collection, id) => localChange(collection, id, false),
    deleted: (collection, id) => localChange(collection, id, true),
  });
  controller.subscribe(react);
  controller.onPrintJob((hint) => {
    if (isLeader) send({ t: 'printjob', hint });
  });
  controller.onDevices(() => {
    if (isLeader) send({ t: 'devices' });
  });
  window.addEventListener('online', () => trySync());
  window.addEventListener('focus', () => trySync());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') trySync();
    applyRealtime();
  });
  try {
    await controller.load();
  } finally {
    ready = true;
    react();
  }
  if (cloudOn()) {
    send({ t: 'who' });
    trySync();
  }
}

export function syncController(): SyncController {
  return controller;
}

export function useSync(): SyncView {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    current,
    current
  );
}

export function dismissConflicts() {
  conflicts = [];
  emit();
}

/** "Sync now": the leader tab does it (this tab, if it is the leader). */
/** Sync on this browser, on or off, in every open tab. */
export async function setSyncEverywhere(on: boolean) {
  await controller.setSyncOn(on, false);
  send({ t: 'syncchoice', on });
  if (on) syncNowEverywhere();
}

export function syncNowEverywhere() {
  if (isLeader) trySync(true);
  else send({ t: 'syncnow' });
}

/** One sync round before a saved page is printed, given at most 15 seconds. Never throws. */
export async function pullLatest(): Promise<void> {
  const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  if (isLeader) await Promise.race([controller.syncNow({ manual: true }).catch(() => undefined), wait(15_000)]);
  else {
    // Another tab talks to the cloud: ask it, and give it a moment to write.
    send({ t: 'syncnow' });
    await wait(4_000);
  }
}

// ---- Google (a pop-up that returns an ID token) ---------------------------------------------

let cancelGoogle: (() => void) | null = null;

/** Stops waiting for the Google pop-up (the "Cancel" link). */
export function cancelGooglePopup() {
  cancelGoogle?.();
}

/**
 * Must be called straight from a click: the pop-up is opened first, before any waiting, or the browser blocks
 * it. Google returns to `/auth/google-return`, which hands the address back over a BroadcastChannel.
 */
export function signInWithGooglePopup(): Promise<AuthNext> {
  const host = googleHost;
  if (!host) return Promise.reject(new AuthError('google_not_configured', 'Google sign-in is not available right now. Use your email instead.'));
  const popup = window.open('', 'a4-google', 'popup=yes,width=480,height=680');
  if (!popup) {
    return Promise.reject(new AuthError('other', 'Your browser blocked the Google window. Allow pop-ups for this site and try again.'));
  }
  return controller.signInWithGoogle(() =>
    getGoogleIdToken(
      host,
      webCrypto,
      'web',
      (url) =>
        new Promise<string | null>((resolve) => {
          const callback = new BroadcastChannel('a4-auth');
          let finished = false;
          const finish = (result: string | null) => {
            if (finished) return;
            finished = true;
            clearTimeout(timeout);
            callback.close();
            cancelGoogle = null;
            try {
              if (!popup.closed) popup.close();
            } catch {
              // Already gone.
            }
            resolve(result);
          };
          // Browsers hide whether a Google window is still open, so the person can also press Cancel.
          const timeout = setTimeout(() => finish(null), 10 * 60_000);
          cancelGoogle = () => finish(null);
          callback.onmessage = (event: MessageEvent<{ url?: unknown }>) => {
            if (typeof event.data?.url === 'string') finish(event.data.url);
          };
          popup.location.href = url;
        }),
    ),
  );
}

/** What the server can do (Google, phone). Asks once when a sign-in page opens. */
export function useCapabilities(): { caps: AuthCapabilities | null; google: boolean } {
  const [caps, setCaps] = useState<AuthCapabilities | null>(null);
  useEffect(() => {
    let alive = true;
    controller.capabilities().then(
      (value) => alive && setCaps(value),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, []);
  return { caps, google: !!caps?.google && googleHost !== null };
}

/** One line for the sync chip. */
export function describeSync(v: Pick<SyncView, 'mode' | 'sync' | 'configured' | 'live' | 'user' | 'syncOff'>): string {
  if (v.mode === 'offline') return v.configured ? 'This browser only' : 'This browser only · cloud not set up';
  if (v.mode === 'connecting') return 'Signing in…';
  if (v.user && !isPaid(v.user.plan)) return 'Starter · this browser only';
  if (v.syncOff && v.sync.status !== 'signed-out') return 'Sync is off · this browser only';
  switch (v.sync.status) {
    case 'syncing':
      return 'Syncing…';
    case 'signed-out':
      return 'Sign in again to sync';
    case 'plan-required':
      return 'Cloud sync is part of Professional';
    case 'waiting':
      return 'Offline – will sync later';
    case 'error':
      return 'Sync problem – click to retry';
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
