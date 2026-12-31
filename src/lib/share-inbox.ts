import { type Href, router, useRootNavigationState } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { shareBridge, type SharedPayload } from 'thermal-printer';

import { Alert } from '@/lib/dialog';

/*
 * What other apps (WhatsApp first) sent to Seznik A4. The native side hands each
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

/** Tells the user when some shared files were left out (too large, or could not be read). */
function explainSkipped(payload: SharedPayload) {
  const big = payload.tooLarge ?? 0;
  const bad = payload.failed ?? 0;
  if (!big && !bad) return;
  const parts: string[] = [];
  if (big) parts.push(`${big === 1 ? 'One file is' : `${big} files are`} over 50 MB`);
  if (bad) parts.push(`${bad === 1 ? 'one file' : `${bad} files`} could not be opened`);
  const sentence = parts.join(' and ');
  Alert.alert('Some files were left out', `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}. Share a smaller file, or open it from the app that has it.`);
}

let pulling: Promise<boolean> | null = null;

/** Asks the native side for a new share. True when one arrived. */
export function pullShared(): Promise<boolean> {
  if (pulling) return pulling;
  pulling = shareBridge
    .takeShared()
    .then((payload) => {
      if (payload) explainSkipped(payload);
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
