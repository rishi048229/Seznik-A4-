import { Cloud, CloudAlert, CloudOff, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';

import { describeSync, syncNowEverywhere, useSync } from '~/lib/sync/manager';
import '~/pages/account/account.css';

/** Cloud mode: status line; a sync problem turns the chip into a retry button. */
export default function CloudChip({ compact }: { compact?: boolean }) {
  const sync = useSync();
  const line = describeSync(sync);
  const problem = sync.sync.status === 'error' || sync.sync.status === 'signed-out';
  const Icon = sync.sync.status === 'syncing' ? RefreshCw : problem ? CloudAlert : sync.sync.status === 'waiting' ? CloudOff : Cloud;
  const name = sync.user?.email ?? sync.user?.phone ?? 'Cloud';
  const body = (
    <>
      <Icon size={compact ? 18 : 20} />
      <span className="sync-chip-text">
        <b>{name}</b>
        <span>
          <i className={`sync-dot is-${sync.live && sync.sync.status === 'idle' ? 'live' : sync.sync.status}`} aria-hidden />
          {line}
        </span>
      </span>
    </>
  );
  if (sync.sync.status === 'error') {
    return (
      <button type="button" className={`sync-chip${compact ? ' is-compact' : ''}`} onClick={() => syncNowEverywhere()} title={sync.sync.error ?? line}>
        {body}
      </button>
    );
  }
  return (
    <Link to={sync.sync.status === 'signed-out' ? '/auth' : '/account'} className={`sync-chip${compact ? ' is-compact' : ''}`} aria-label={`${name}, ${line}`} title={line}>
      {body}
    </Link>
  );
}
