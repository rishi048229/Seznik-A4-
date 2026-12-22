import { lazy, Suspense } from 'react';
import { Link } from 'react-router';

import { LiveCloud, LiveDrive } from '~/components/icons/live';
import { cloudConfigured } from '~/lib/sync/config';
import { useStoredMode } from '~/lib/sync/status';
import '~/pages/account/account.css';

/** The live chip (sync status, "Sync now") needs the sync code, so it is only downloaded in Cloud mode. */
const CloudChip = lazy(() => import('./CloudChip'));
const SyncToast = lazy(() => import('./SyncToast'));

/**
 * Where this browser's data lives, next to the printer chip. In Offline mode (the default) it is a plain
 * link that loads nothing. When the site has no cloud settings it is not shown at all.
 */
export function SyncChip({ compact }: { compact?: boolean }) {
  const stored = useStoredMode();
  if (!cloudConfigured) return null;
  if (stored.mode === 'cloud') {
    return (
      <Suspense fallback={<LocalChip compact={compact} cloud />}>
        <CloudChip compact={compact} />
      </Suspense>
    );
  }
  return <LocalChip compact={compact} />;
}

function LocalChip({ compact, cloud }: { compact?: boolean; cloud?: boolean }) {
  const Icon = cloud ? LiveCloud : LiveDrive;
  return (
    <Link to="/account" className={`sync-chip${compact ? ' is-compact' : ''}`} aria-label="Storage and sync" title="Storage and sync">
      <Icon size={compact ? 19 : 21} />
      <span className="sync-chip-text">
        <b>{cloud ? 'Cloud' : 'This browser only'}</b>
        <span>{cloud ? 'Loading…' : 'Sign in to sync'}</span>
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
