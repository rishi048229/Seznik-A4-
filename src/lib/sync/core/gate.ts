import { OfflineModeError } from './errors';
import type { FetchLike } from './ports';
import type { SyncMode } from './types';

/**
 * The one place that decides whether the network may be used.
 *
 * - `api`  (the Seznik backend and the storage URLs it hands out): only in Cloud mode.
 * - `auth` (the sign-in service): in Cloud mode, or while the person is signing in ('connecting').
 *
 * Every client in this folder is given one of these two gated fetches and nothing else, so in
 * Offline mode no request can leave the device, whatever the rest of the app does.
 */
export function createGate(getMode: () => SyncMode, underlying: FetchLike) {
  let attempts = 0;
  let sent = 0;
  const wrap =
    (scope: 'api' | 'auth'): FetchLike =>
    async (url, init) => {
      attempts += 1;
      const mode = getMode();
      const allowed = scope === 'api' ? mode === 'cloud' : mode !== 'offline';
      if (!allowed) throw new OfflineModeError();
      sent += 1;
      return underlying(url, init);
    };
  return {
    api: wrap('api'),
    auth: wrap('auth'),
    /** For tests and diagnostics: how many requests were tried and how many were let through. */
    stats: () => ({ attempts, sent }),
  };
}

export type Gate = ReturnType<typeof createGate>;
