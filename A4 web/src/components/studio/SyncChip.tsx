import { lazy, Suspense } from 'react';
import { Link } from 'react-router';

import { isPaid } from '@/lib/plan';
import { UserRound } from '~/components/icons/glyph';
import { LiveCloud } from '~/components/icons/live';
import { cloudConfigured } from '~/lib/sync/config';
import { useAccountUser, useStoredMode } from '~/lib/sync/status';
import '~/pages/account/account.css';

/** The live chip (sync status, retry) needs the sync code, which loads after the page. */
const CloudChip = lazy(() => import('./CloudChip'));
const SyncToast = lazy(() => import('./SyncToast'));

/**
 * The signed-in account next to the printer chip, with its sync status (Plus) or "this browser only" (free).
 * Not shown when the site has no server to sign in to.
 */
export function SyncChip({ compact }: { compact?: boolean }) {
  const user = useAccountUser();
  if (!cloudConfigured || !user) return null;
  return (
    <Suspense fallback={<WaitChip compact={compact} name={user.name ?? user.email ?? user.phone ?? 'Account'} free={!isPaid(user.plan)} />}>
      <CloudChip compact={compact} />
    </Suspense>
  );
}

/** The same chip before the sync code has loaded. */
function WaitChip({ compact, name, free }: { compact?: boolean; name: string; free: boolean }) {
  return (
    <Link to="/account" className={`sync-chip${compact ? ' is-compact' : ''}`} aria-label={`${name}, your account`} title="Your account">
      {free ? <UserRound size={compact ? 19 : 21} /> : <LiveCloud size={compact ? 19 : 21} />}
      <span className="sync-chip-text">
        <b>{name}</b>
        <span>{free ? 'Free plan · this browser only' : 'Cloud on'}</span>
      </span>
    </Link>
  );
}

/** Mounted once in the studio shell: tells the person when a clash was resolved. */
export function SyncWatcher() {
  const stored = useStoredMode();
  if (!cloudConfigured || stored.mode !== 'cloud') return null;
  return (
    <Suspense fallback={null}>
      <SyncToast />
    </Suspense>
  );
}
