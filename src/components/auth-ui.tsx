import { type Href, router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import type { AuthNext } from '@/lib/sync/core/controller';
import { AuthError, NetworkError } from '@/lib/sync/core/errors';

/** Plain words for whatever went wrong while signing in. */
export function authMessage(error: unknown): string {
  if (error instanceof AuthError) return error.message;
  if (error instanceof NetworkError) return 'No internet connection. Try again when you are online.';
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
    try {
      return await task();
    } catch (cause) {
      setError(authMessage(cause));
      return undefined;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  return { busy, error, run, clear: () => setError(null) };
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <ThemedText type="small" style={styles.error} accessibilityRole="alert">
      {message}
    </ThemedText>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    error: { color: Colors.light.danger, marginBottom: Spacing.two },
  }),
);

/** After a step succeeds: more input needed, or signed in. */
export function goNext(next: AuthNext) {
  if (next.next === 'confirm') router.push('/auth/verify' as Href);
  else if (next.next === 'code') router.push('/auth/phone?step=code' as Href);
  else if (next.localCount > 0) router.replace('/auth/upload' as Href);
  else router.replace('/account' as Href);
}
