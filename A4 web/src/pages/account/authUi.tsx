import { CloudOff, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { type NavigateFunction } from 'react-router';
import { useReducedMotion } from 'motion/react';

import type { AuthNext } from '@/lib/sync/core/controller';
import { ApiError, AuthError, authErrorFrom, NetworkError, OfflineModeError } from '@/lib/sync/core/errors';
import { AuthScene, SCENE_TIMING, type SceneDone } from '~/components/auth-scene/AuthScene';
import { GhostButton, SceneError } from '~/components/auth-scene/fields';
import { cloudConfigured } from '~/lib/sync/config';
import { startSync, syncController } from '~/lib/sync/manager';
import './account.css';

/** Plain words for whatever went wrong while signing in. */
export function authMessage(error: unknown): string {
  if (error instanceof AuthError) return error.message;
  if (error instanceof ApiError) return authErrorFrom(error.status, error.code, error.message, error.retryAfterSec).message;
  if (error instanceof OfflineModeError) return 'Cloud sync is off. Sign in to turn it on.';
  if (error instanceof NetworkError) return 'No internet connection. Try again when you are online.';
  return 'Something went wrong. Please try again.';
}

/** Runs one sign-in step: busy flag, error text, and no double clicks. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);

  const run = useCallback(async <T,>(task: () => Promise<T>): Promise<T | undefined> => {
    if (running.current) return undefined;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      return await task();
    } catch (cause) {
      // Closing the Google window is not an error worth showing.
      if (cause instanceof AuthError && cause.code === 'cancelled') return undefined;
      setError(authMessage(cause));
      return undefined;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  return { busy, error, run };
}

/** The step's error, read out; the scene stamps REJECTED at the same time. */
export function ErrorText({ message }: { message: string | null }) {
  return <SceneError message={message} />;
}

/**
 * Where to go once signed in. A page that needs an account (for example the AI consent page) sends people to
 * `/auth?next=<its own path>`; the sign-in pages remember it for this tab, through verify / SMS / upload steps.
 */
const NEXT_KEY = 'a4.auth.next';

/** Only paths on this site: never another origin (`//evil.example`, `/\\evil`). */
export function safeNext(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null;
  return value;
}

/** Keeps `?next=` for the rest of this sign-in (called by the sign-in pages). */
export function rememberNext(value: string | null | undefined) {
  const next = safeNext(value);
  if (!next) return;
  try {
    sessionStorage.setItem(NEXT_KEY, next);
  } catch {
    // Without storage the person lands on the account page, as before.
  }
}

/** The remembered page (once), or the account page. */
export function takeNext(): string {
  try {
    const next = safeNext(sessionStorage.getItem(NEXT_KEY));
    sessionStorage.removeItem(NEXT_KEY);
    return next ?? '/account';
  } catch {
    return '/account';
  }
}

/** After a step succeeds: more input needed, or signed in. */
export function goNext(navigate: NavigateFunction, next: AuthNext) {
  if (next.next === 'confirm') navigate('/auth/verify');
  else if (next.next === 'code') navigate('/auth/phone?step=code');
  else if (next.localCount > 0) navigate('/auth/upload', { replace: true });
  else navigate(takeNext(), { replace: true });
}

/** How long to let the scene's finish play before moving on. */
function finishMs(kind: 'signed' | 'sent', reduced: boolean) {
  if (reduced) return kind === 'signed' ? SCENE_TIMING.reducedSigned : SCENE_TIMING.reducedSent;
  return kind === 'signed' ? SCENE_TIMING.signed : SCENE_TIMING.sent;
}

/** The scene's stamp for where a step leads: signed in, or a code went out. */
export function nextKind(next: AuthNext): 'signed' | 'sent' {
  return next.next === 'done' ? 'signed' : 'sent';
}

/**
 * Plays the scene's finish (SIGNED IN + paper plane, or a SENT stamp), then runs `then`.
 * Call it inside action.run so the button stays busy and nothing can be pressed twice meanwhile.
 */
export function useFinish() {
  const [done, setDone] = useState<SceneDone>(null);
  const reduced = !!useReducedMotion();
  const finish = useCallback(
    async (kind: 'signed' | 'sent', then: () => void) => {
      setDone(kind);
      await new Promise((resolve) => setTimeout(resolve, finishMs(kind, reduced)));
      then();
      setDone(null);
    },
    [reduced],
  );
  return { done, finish };
}

type AuthCardProps = {
  title: string;
  caption?: ReactNode;
  back?: string | null;
  /** Changing it turns the sheet over (a new step on the same page). Defaults to the title. */
  screenKey?: string;
  busy?: boolean;
  error?: string | null;
  done?: SceneDone;
  doneTitle?: string;
  doneSub?: string;
  children: ReactNode;
};

/** Every sign-in step: the Stamped Stack scene with the step on its front sheet. */
export function AuthCard({ title, caption, back = '/auth', screenKey, busy, error, done, doneTitle, doneSub, children }: AuthCardProps) {
  useEffect(() => {
    void startSync();
    return () => {
      // Leaving the sign-in area without finishing puts the site back to "this browser only".
      setTimeout(() => {
        if (!window.location.pathname.startsWith('/auth')) void syncController().cancelAuth();
      }, 0);
    };
  }, []);
  return (
    <div className="auth-scene-page fade-in">
      <AuthScene screenKey={screenKey ?? title} title={cloudConfigured ? title : 'Cloud sync'} sub={cloudConfigured ? caption : undefined} back={back} busy={busy} error={error} done={done} doneTitle={doneTitle} doneSub={doneSub}>
        {cloudConfigured ? children : <NotSetUp />}
      </AuthScene>
      {cloudConfigured ? (
        <p className="as-trust">
          <ShieldCheck size={14} /> Your files are sent over an encrypted connection and only you can open them.
        </p>
      ) : null}
    </div>
  );
}

/** Shown when this build of the site has no cloud settings. */
export function NotSetUp() {
  return (
    <div className="auth-empty">
      <CloudOff size={30} />
      <b>Cloud sync is not set up yet</b>
      <p className="small muted">Everything you make stays in this browser, as before. Nothing is sent anywhere.</p>
      <GhostButton to="/studio">Back to Studio</GhostButton>
    </div>
  );
}
