import { CloudOff, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, type NavigateFunction } from 'react-router';

import type { AuthNext } from '@/lib/sync/core/controller';
import { AuthError, NetworkError } from '@/lib/sync/core/errors';
import { PageHead } from '~/components/ui';
import { cloudConfigured } from '~/lib/sync/config';
import { startSync, syncController } from '~/lib/sync/manager';
import './account.css';

/** Plain words for whatever went wrong while signing in. */
export function authMessage(error: unknown): string {
  if (error instanceof AuthError) return error.message;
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

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="auth-error" role="alert">
      {message}
    </p>
  );
}

/** After a step succeeds: more input needed, or signed in. */
export function goNext(navigate: NavigateFunction, next: AuthNext) {
  if (next.next === 'confirm') navigate('/auth/verify');
  else if (next.next === 'code') navigate('/auth/phone?step=code');
  else if (next.localCount > 0) navigate('/auth/upload', { replace: true });
  else navigate('/account', { replace: true });
}

/** The centred card every sign-in step sits in. */
export function AuthCard({ title, caption, back = '/auth', children }: { title: string; caption?: string; back?: string; children: ReactNode }) {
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
    <div className="auth-page">
      <PageHead title={title} caption={caption} back={back} eyebrow="Account" />
      <div className="glass-card auth-card fade-in">{cloudConfigured ? children : <NotSetUp />}</div>
      {cloudConfigured ? (
        <p className="caption auth-foot">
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
      <Link to="/studio" className="btn btn-primary btn-sm">
        Back to Studio
      </Link>
    </div>
  );
}
