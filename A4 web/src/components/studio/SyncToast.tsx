import { dismissConflicts, useSync } from '~/lib/sync/manager';
import '~/pages/account/account.css';

/** A clash between this browser and another device was settled: say so, once. */
export default function SyncToast() {
  const sync = useSync();
  if (sync.conflicts.length === 0) return null;
  const count = sync.conflicts.length;
  return (
    <div className="sync-toast" role="status">
      <span className="grow">
        {count === 1 ? 'One item was' : `${count} items were`} edited in two places. The newer version was kept and yours was saved as a copy.
      </span>
      <button type="button" onClick={dismissConflicts}>
        OK
      </button>
    </div>
  );
}
