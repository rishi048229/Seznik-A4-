import { Link } from 'react-router';

import { MonitorSmartphone } from '~/components/icons/glyph';

import { useFreePlan } from '~/lib/sync/status';
import './free-plan-note.css';

/** Free accounts, said once where it matters (Me, Account, empty lists): nothing syncs without Plus. */
export function FreePlanNote({ className }: { className?: string }) {
  if (!useFreePlan()) return null;
  return (
    <p className={`free-note${className ? ` ${className}` : ''}`}>
      <MonitorSmartphone size={18} aria-hidden />
      <span>Work from your phone doesn’t show here on Starter. Professional keeps your devices in sync. <Link to="/account/plus">See Professional</Link></span>
    </p>
  );
}
