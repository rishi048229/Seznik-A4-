import { CloudOff } from '~/components/icons/glyph';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';

import { useStudioAccess } from '~/lib/sync/status';

/**
 * The whole Studio needs an account. Who is signed in is read from this browser's storage, so there is no
 * loading state: neither the tool nor the sign-in page flashes, and a signed-in browser works offline.
 * Signed out: the sign-in page, which returns to the page that was asked for.
 */
export function AccountGate({ children }: { children: ReactNode }) {
  const access = useStudioAccess();
  const { pathname, search, hash } = useLocation();
  if (access === 'in') return children;
  if (access === 'closed') return <Closed />;
  const next = `${pathname}${search}${hash}`;
  return <Navigate to={`/auth?next=${encodeURIComponent(next)}`} replace />;
}

/** A published site without a server to sign in to (a missing build setting). */
function Closed() {
  return (
    <main className="gate-closed">
      <div className="card empty">
        <CloudOff size={34} aria-hidden />
        <h1 className="title">The Workspace is closed right now</h1>
        <p className="small muted">You need to sign in to use the Workspace, and sign-in is not available on this site at the moment. Please try again later. Work saved in this browser is safe.</p>
        <div className="gate-actions">
          <Link to="/" className="btn btn-primary">
            Seznik website
          </Link>
          <Link to="/support" className="btn btn-ghost">
            Get help
          </Link>
        </div>
      </div>
    </main>
  );
}
