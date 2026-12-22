import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { LiveSync } from '~/components/icons/live';
import { describeSync, syncNowEverywhere, useSync } from '~/lib/sync/manager';
import '~/pages/account/account.css';

/** Cloud mode: status line; a sync problem turns the chip into a retry button. */
export default function CloudChip({ compact }: { compact?: boolean }) {
  const sync = useSync();
  const line = describeSync(sync);
  const status = sync.sync.status;
  const problem = status === 'error' || status === 'signed-out';
  const settled = useSettled(status === 'syncing');
  // The sync icon spins while syncing, draws a tick for a moment when it is done, then rests.
  const iconState = status === 'syncing' ? 'syncing' : problem ? 'error' : status === 'waiting' ? 'off' : settled ? 'done' : 'idle';
  const name = sync.user?.email ?? sync.user?.phone ?? 'Cloud';
  const body = (
    <>
      <LiveSync size={compact ? 19 : 21} state={iconState} />
      <span className="sync-chip-text">
        <b>{name}</b>
        <span>
          <i className={`sync-dot is-${sync.live && status === 'idle' ? 'live' : status}`} aria-hidden />
          {line}
        </span>
      </span>
    </>
  );
  if (status === 'error') {
    return (
      <button type="button" className={`sync-chip${compact ? ' is-compact' : ''}`} onClick={() => syncNowEverywhere()} title={sync.sync.error ?? line}>
        {body}
      </button>
    );
  }
  return (
    <Link to={status === 'signed-out' ? '/auth' : '/account'} className={`sync-chip${compact ? ' is-compact' : ''}`} aria-label={`${name}, ${line}`} title={line}>
      {body}
    </Link>
  );
}

/** True for a short moment after `busy` goes from true to false. */
function useSettled(busy: boolean) {
  const [settled, setSettled] = useState(false);
  const was = useRef(busy);
  useEffect(() => {
    if (was.current && !busy) {
      setSettled(true);
      const timer = window.setTimeout(() => setSettled(false), 1800);
      was.current = busy;
      return () => window.clearTimeout(timer);
    }
    was.current = busy;
  }, [busy]);
  return settled;
}
