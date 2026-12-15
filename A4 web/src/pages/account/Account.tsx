import { Cloud, CloudOff, Download, HardDrive, LogOut, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import type { MeResponse } from '@/lib/sync/core/types';
import { Rise } from '~/components/studio/SectionCard';
import { PageHead } from '~/components/ui';
import { cloudConfigured } from '~/lib/sync/config';
import { describeSync, dismissConflicts, startSync, syncController, syncNowEverywhere, useSync } from '~/lib/sync/manager';
import { ErrorText, NotSetUp, useAction } from './authUi';
import './account.css';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** /account: where this browser's data lives, and everything about the cloud copy. */
export function Account() {
  const sync = useSync();
  const navigate = useNavigate();
  const action = useAction();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const cloud = sync.mode === 'cloud' && sync.user !== null;
  const lastSyncAt = sync.sync.lastSyncAt;

  useEffect(() => {
    void startSync();
  }, []);

  // Usage numbers come from the server; refresh them after each finished sync.
  useEffect(() => {
    if (!cloud) return;
    let alive = true;
    syncController()
      .me()
      .then((value) => alive && setMe(value))
      .catch(() => alive && setMe(null));
    return () => {
      alive = false;
    };
  }, [cloud, lastSyncAt]);

  return (
    <div className="account-page">
      <PageHead title="Storage & sync" caption="Choose where your documents and designs are kept." back="/profile" eyebrow="Me" />

      {!cloudConfigured ? (
        <Rise>
          <div className="glass-card auth-card">
            <NotSetUp />
          </div>
        </Rise>
      ) : null}

      {cloudConfigured && !cloud ? (
        <>
          <Rise>
            <div className="glass-card account-card">
              <span className="account-icon">
                <HardDrive size={24} />
              </span>
              <div className="grow">
                <b>This browser only</b>
                <p className="small muted">Your documents, designs and settings are saved in this browser on this device. Nothing is sent to us.</p>
              </div>
            </div>
          </Rise>
          <Rise delay={0.05}>
            <div className="glass-card account-card">
              <span className="account-icon is-cloud">
                <Cloud size={24} />
              </span>
              <div className="grow">
                <b>Sync with your account</b>
                <p className="small muted">Sign in to keep your bills, saved designs, shop details and settings in your account. They show up on your phone and on any browser where you sign in.</p>
                <div className="account-actions">
                  <Link to="/auth" className="btn btn-primary btn-sm">
                    Sign in
                  </Link>
                  <Link to="/auth/sign-up" className="btn btn-ghost btn-sm">
                    Create account
                  </Link>
                </div>
              </div>
            </div>
          </Rise>
        </>
      ) : null}

      {cloud ? (
        <>
          <Rise>
            <div className="glass-card account-card">
              <span className="account-icon is-cloud">
                <Cloud size={24} />
              </span>
              <div className="grow">
                <b>{sync.user?.email ?? sync.user?.phone ?? 'Signed in'}</b>
                <p className="small muted">
                  <span className={`sync-dot is-${sync.sync.status}`} aria-hidden /> {describeSync(sync)}
                  {sync.sync.pending > 0 ? ` · ${sync.sync.pending} waiting` : ''}
                </p>
                {sync.sync.error ? <p className="auth-error">{sync.sync.error}</p> : null}
                {sync.sync.rejected > 0 ? (
                  <details className="caption">
                    <summary>
                      {sync.sync.rejected} {sync.sync.rejected === 1 ? 'item' : 'items'} could not be synced · Details
                    </summary>
                    <ul>
                      {syncController()
                        .failures()
                        .slice(0, 20)
                        .map((f) => (
                          <li key={`${f.collection}/${f.id}`}>
                            {f.title || 'Untitled'} ({f.collection === 'designs' ? 'design' : f.collection}): {f.reason}
                          </li>
                        ))}
                    </ul>
                    <p>They stay in this browser. Edit one to try again.</p>
                  </details>
                ) : null}
                <div className="account-actions">
                  <button type="button" className="btn btn-primary btn-sm" disabled={sync.sync.status === 'syncing'} onClick={() => syncNowEverywhere()}>
                    <RefreshCw size={16} /> Sync now
                  </button>
                </div>
              </div>
            </div>
          </Rise>

          {sync.conflicts.length > 0 ? (
            <Rise delay={0.03}>
              <div className="glass-card account-card is-notice">
                <div className="grow">
                  <b>Edited in two places</b>
                  <p className="small muted">
                    {sync.conflicts.length === 1 ? 'One item was' : `${sync.conflicts.length} items were`} changed on this browser and elsewhere. The newer version won; your version was kept as a copy
                    {sync.conflicts.some((c) => c.title) ? `: ${sync.conflicts.map((c) => c.title).filter(Boolean).slice(0, 3).join(', ')}` : ''}.
                  </p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={dismissConflicts}>
                    OK
                  </button>
                </div>
              </div>
            </Rise>
          ) : null}

          <Rise delay={0.05}>
            <div className="glass-card account-card">
              <div className="grow">
                <b>What is stored</b>
                {me ? (
                  <>
                    <div className="usage-bar" role="progressbar" aria-valuemin={0} aria-valuemax={me.usage.quotaBytes} aria-valuenow={me.usage.bytes}>
                      <span style={{ width: `${Math.min(100, (me.usage.bytes / Math.max(1, me.usage.quotaBytes)) * 100)}%` }} />
                    </div>
                    <p className="small muted">
                      {me.usage.items} item{me.usage.items === 1 ? '' : 's'} · {formatBytes(me.usage.bytes)} of {formatBytes(me.usage.quotaBytes)}
                    </p>
                  </>
                ) : (
                  <p className="small muted">Loading…</p>
                )}
                <p className="caption">Synced: saved bills, shop details, Canvas designs, custom tattoos, tool options and recent prints. Printer settings and the theme stay on each device.</p>
              </div>
            </div>
          </Rise>

          <Rise delay={0.07}>
            <div className="glass-card account-card">
              <span className="account-icon">
                <Download size={22} />
              </span>
              <div className="grow">
                <b>Download my data</b>
                <p className="small muted">A JSON file with everything stored in your account.</p>
                <ErrorText message={action.error} />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={action.busy}
                  onClick={() =>
                    void action.run(async () => {
                      const items = await syncController().exportAll();
                      const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), items }, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement('a');
                      link.href = url;
                      link.download = 'seznik-a4-data.json';
                      link.click();
                      setTimeout(() => URL.revokeObjectURL(url), 1000);
                    })
                  }>
                  {action.busy ? 'Preparing…' : 'Download JSON'}
                </button>
              </div>
            </div>
          </Rise>

          <Rise delay={0.09}>
            <div className="glass-card account-card">
              <span className="account-icon">
                <CloudOff size={22} />
              </span>
              <div className="grow">
                <b>Switch back to this browser only</b>
                <p className="small muted">Signs you out and stops syncing. Everything on this browser stays; your account and its copy are kept, so you can sign in again later.</p>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={action.busy}
                  onClick={() =>
                    void action.run(async () => {
                      await syncController().signOut();
                      navigate('/account', { replace: true });
                    })
                  }>
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            </div>
          </Rise>

          <Rise delay={0.11}>
            <div className="glass-card account-card is-danger">
              <span className="account-icon is-danger">
                <Trash2 size={22} />
              </span>
              <div className="grow">
                <b>Delete my account</b>
                <p className="small muted">Erases your account and every item stored in the cloud. Copies on this browser and on your phone are kept.</p>
                {!confirmDelete ? (
                  <button type="button" className="btn btn-ghost btn-sm danger" onClick={() => setConfirmDelete(true)}>
                    Delete account…
                  </button>
                ) : (
                  <div className="account-confirm">
                    <label className="toggle">
                      I understand the cloud copy will be gone for good
                      <input type="checkbox" checked={understood} onChange={(event) => setUnderstood(event.target.checked)} />
                    </label>
                    <div className="account-actions">
                      <button
                        type="button"
                        className="btn btn-sm danger-solid"
                        disabled={!understood || action.busy}
                        onClick={() =>
                          void action.run(async () => {
                            await syncController().signOut({ deleteCloud: true });
                            setConfirmDelete(false);
                            setUnderstood(false);
                            navigate('/account', { replace: true });
                          })
                        }>
                        {action.busy ? 'Deleting…' : 'Yes, delete my account'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setConfirmDelete(false);
                          setUnderstood(false);
                        }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Rise>
        </>
      ) : null}
    </div>
  );
}
