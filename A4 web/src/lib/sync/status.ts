import { useSyncExternalStore } from 'react';

import { asPlan, isPaid } from '@/lib/plan';
import type { AuthUser } from '@/lib/sync/core/types';
import { cloudConfigured } from './config';
import './owner';

/**
 * The always-loaded, tiny half of cloud sync. It only reads the saved "where does my data live"
 * choice (the same `a4.sync.mode.v1` key the sync core writes), so the first-visit banner, the
 * sidebar chip and the offline default work WITHOUT loading the sync code. In Offline mode the
 * sync code (and its network clients) is never even downloaded.
 */
const MODE_KEY = 'a4.sync.mode.v1';
/** Where the sync core's session keeps the sign-in (src/lib/sync/core/session.ts). Read here, written there. */
const REFRESH_KEY = 'a4.sync.auth.refresh';
const USER_KEY = 'a4.sync.auth.user';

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
    if (event.key === null || event.key === MODE_KEY || event.key === REFRESH_KEY || event.key === USER_KEY) notify();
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

/** The sync code calls this when the mode or the signed-in account changes. */
export function modeChanged() {
  notify();
  // The core tells us a moment before it saves the new mode: look again once it has.
  queueMicrotask(notify);
}

// ---- who is signed in ---------------------------------------------------------------------

let account: { raw: string; user: AuthUser } | null = null;

/**
 * The signed-in account, straight from this browser's storage: known at once (no loading state) and offline.
 * Null when signed out, or when the server ended the session (the core then removes the sign-in).
 */
function currentAccount(): AuthUser | null {
  if (read().mode !== 'cloud') return null;
  try {
    const raw = localStorage.getItem(REFRESH_KEY) ? localStorage.getItem(USER_KEY) : null;
    if (!raw) return null;
    if (account?.raw === raw) return account.user;
    const user = JSON.parse(raw) as Partial<AuthUser> | null;
    if (!user || typeof user.sub !== 'string' || !user.sub) return null;
    account = { raw, user: { ...user, sub: user.sub, plan: asPlan(user.plan) } };
    return account.user;
  } catch {
    return null;
  }
}

export function useAccountUser(): AuthUser | null {
  return useSyncExternalStore(subscribe, currentAccount, () => null);
}

/** Free plan: this browser shows only its own work. (False when signed out.) */
export function useFreePlan(): boolean {
  const user = useAccountUser();
  return !!user && !isPaid(user.plan);
}

/**
 * May the Studio open? It needs an account.
 * - `in`: signed in on this browser (also offline, or while the server is down).
 * - `out`: sign in first.
 * - `closed`: this build has no server to sign in to. On the development server the Studio opens instead.
 */
export type StudioAccess = 'in' | 'out' | 'closed';

export function useStudioAccess(): StudioAccess {
  const user = useAccountUser();
  if (!cloudConfigured) return import.meta.env.DEV ? 'in' : 'closed';
  return user ? 'in' : 'out';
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
