import { type Href, router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { SCENE_TIMING, type SceneDone } from '@/components/auth-scene/auth-shell';
import { SceneError } from '@/components/auth-scene/scene-fields';
import { openAfterLogin } from '@/lib/nav-guard';
import type { AuthNext } from '@/lib/sync/core/controller';
import { ApiError, AuthError, authErrorFrom, NetworkError, OfflineModeError } from '@/lib/sync/core/errors';
import { holdGate, syncController } from '@/lib/sync/manager';
import { useUiPrefs } from '@/lib/ui-prefs';

/** A build without a sync server: nobody can sign in with it. */
export const NO_SERVER = 'This version of the app was built without its account server, so nobody can sign in. Install the latest Seznik A4 Print from the Play Store or ask Seznik for help. Anything already on this phone is kept.';

/** Plain words for whatever went wrong while signing in. */
export function authMessage(error: unknown): string {
  if (error instanceof AuthError) return error.message;
  if (error instanceof ApiError) return authErrorFrom(error.status, error.code, error.message, error.retryAfterSec).message;
  if (error instanceof NetworkError) return 'No internet connection. Signing in needs internet once; after that the app works offline.';
  if (error instanceof OfflineModeError) return 'Sign in to continue.';
  return 'Something went wrong. Please try again.';
}

/** Runs one sign-in step: busy flag, error text, and no double taps. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);

  const run = useCallback(async <T,>(task: () => Promise<T>): Promise<T | undefined> => {
    if (running.current) return undefined;
    running.current = true;
    setBusy(true);
    setError(null);
    // Signing in opens the app: not before the finish has played.
    const release = holdGate();
    let result: T | undefined;
    try {
      result = await task();
    } catch (cause) {
      setError(authMessage(cause));
    }
    running.current = false;
    setBusy(false);
    release();
    return result;
  }, []);

  return { busy, error, run, clear: () => setError(null) };
}

/** The step's error, read out; the scene stamps REJECTED at the same time. */
export function ErrorText({ message }: { message: string | null }) {
  return <SceneError message={message} />;
}

/** The scene's stamp for where a step leads: signed in, or a code went out. */
export function nextKind(next: AuthNext): 'signed' | 'sent' {
  return next.next === 'done' ? 'signed' : 'sent';
}

/**
 * Plays the scene's finish (SIGNED IN + paper plane, or a SENT stamp), then runs `then`.
 * Call it inside run() so the button stays busy and nothing can be pressed twice meanwhile.
 */
export function useFinish() {
  const [done, setDone] = useState<SceneDone>(null);
  const { reduceMotion } = useUiPrefs();
  const finish = useCallback(
    async (kind: 'signed' | 'sent', then: () => void) => {
      setDone(kind);
      const ms = reduceMotion ? (kind === 'signed' ? SCENE_TIMING.stillSigned : SCENE_TIMING.stillSent) : SCENE_TIMING[kind];
      await new Promise((resolve) => setTimeout(resolve, ms));
      then();
      setDone(null);
    },
    [reduceMotion],
  );
  return { done, finish };
}

/**
 * After a step succeeds: more input needed, or signed in. Once signed in the login gate opens Home by itself.
 * What was on the phone before the first account belongs to that account; work made with another account is only
 * added when the person says it is theirs.
 */
export function goNext(next: AuthNext) {
  if (next.next === 'confirm') router.push('/auth/verify' as Href);
  else if (next.next === 'code') router.push('/auth/phone?step=code' as Href);
  else if (next.localCount > 0) {
    if (next.otherAccount) openAfterLogin('/auth/upload' as Href);
    else void syncController().uploadLocalAndSync().catch(() => undefined);
  }
}
