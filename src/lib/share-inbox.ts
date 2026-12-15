import { type Href, router, useRootNavigationState } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { shareBridge, type SharedPayload } from 'thermal-printer';

/*
 * What other apps (WhatsApp first) sent to A4 Print. The native side hands each
 * share over once; it waits here until the Share screen is done with it.
 */

let inbox: SharedPayload | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

export function getInbox() {
  return inbox;
}

export function clearInbox() {
  inbox = null;
  notify();
}

export function subscribeInbox(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let pulling: Promise<boolean> | null = null;

/** Asks the native side for a new share. True when one arrived. */
export function pullShared(): Promise<boolean> {
  if (pulling) return pulling;
  pulling = shareBridge
    .takeShared()
    .then((payload) => {
      if (!payload || (payload.files.length === 0 && !payload.text)) return false;
      inbox = payload;
      notify();
      return true;
    })
    .catch(() => false)
    .finally(() => {
      pulling = null;
    });
  return pulling;
}

/** Mounted once in the root layout: opens the Share screen whenever something arrives. */
export function useIncomingShares() {
  const navigation = useRootNavigationState();
  const ready = Boolean(navigation?.key);

  useEffect(() => {
    if (!ready || !shareBridge.isAvailable()) return;
    const check = () => {
      void pullShared().then((arrived) => {
        if (arrived) router.navigate('/share' as Href);
      });
    };
    check();
    const share = shareBridge.addShareListener(check);
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      share.remove();
      app.remove();
    };
  }, [ready]);
}
