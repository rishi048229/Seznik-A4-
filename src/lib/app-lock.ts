import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { AppState } from 'react-native';
import { useSyncExternalStore } from 'react';

/**
 * App lock: the phone's own fingerprint, face or screen lock is asked for when the app starts and when it was away
 * for a minute. Nothing is stored or checked by us; the phone decides. The account stays signed in behind it.
 */
const KEY = 'a4.appLock.v1';
/** Picking a file or taking a photo leaves the app for a moment: that must not lock it. */
const AWAY_MS = 60_000;

type LockState = { ready: boolean; on: boolean; locked: boolean };
let state: LockState = { ready: false, on: false, locked: false };
let leftAt: number | null = null;
let started = false;
let asking = false;
const listeners = new Set<() => void>();

function set(patch: Partial<LockState>) {
  state = { ...state, ...patch };
  for (const l of [...listeners]) l();
}

function start() {
  if (started) return;
  started = true;
  AsyncStorage.getItem(KEY).then(
    (v) => set({ ready: true, on: v === '1', locked: v === '1' }),
    () => set({ ready: true }),
  );
  AppState.addEventListener('change', (now) => {
    // The fingerprint window itself makes the app inactive: that is not leaving.
    if (now === 'background') leftAt ??= Date.now();
    if (now !== 'active') return;
    if (state.on && !asking && leftAt !== null && Date.now() - leftAt > AWAY_MS) set({ locked: true });
    leftAt = null;
  });
}

export function useAppLock(): LockState {
  return useSyncExternalStore(
    (l) => {
      start();
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

async function ask(promptMessage: string): Promise<'yes' | 'no' | 'none'> {
  if (asking) return 'no';
  asking = true;
  try {
    if ((await LocalAuthentication.getEnrolledLevelAsync()) === LocalAuthentication.SecurityLevel.NONE) return 'none';
    const r = await LocalAuthentication.authenticateAsync({ promptMessage, cancelLabel: 'Cancel' });
    return r.success ? 'yes' : 'no';
  } finally {
    asking = false;
  }
}

export async function unlock(): Promise<void> {
  const answer = await ask('Unlock Seznik A4').catch(() => 'no' as const);
  // The phone's screen lock was removed (that needs its PIN), so there is nothing left to ask for.
  if (answer !== 'no') set({ locked: false });
}

/** Turns the lock on or off, after the phone confirmed its owner. Returns why not, in plain words, or null. */
export async function setAppLock(on: boolean): Promise<string | null> {
  const answer = await ask(on ? 'Confirm to switch App lock on' : 'Confirm to switch App lock off');
  if (answer === 'no') return 'App lock was not changed.';
  if (answer === 'none' && on) return 'Set a screen lock (PIN, pattern or fingerprint) in your phone settings first.';
  await AsyncStorage.setItem(KEY, on ? '1' : '0');
  set({ on, locked: false });
  return null;
}
