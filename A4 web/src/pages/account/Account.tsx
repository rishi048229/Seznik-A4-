import { Cloud, CloudOff, Download, HardDrive, KeyRound, LogOut, MonitorSmartphone, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { passwordProblem } from '@/lib/sync/core/identity';
import type { DeviceInfo, MeResponse } from '@/lib/sync/core/types';
import { Rise } from '~/components/studio/SectionCard';
import { PageHead, TextField } from '~/components/ui';
import { confirm, toast } from '~/lib/dialog';
import { cloudConfigured, cloudHost } from '~/lib/sync/config';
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
  const [devices, setDevices] = useState<DeviceInfo[] | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  // A code sent to the account's own email or phone: instead of a password for deleting, or to set a first one.
  const [proofPassword, setProofPassword] = useState('');
  const [proofCode, setProofCode] = useState('');
  const [codeTo, setCodeTo] = useState<string | null>(null);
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

  const loadDevices = () =>
    void action.run(async () => {
      setDevices(await syncController().devices());
    });

  const revoke = async (device: DeviceInfo) => {
    const yes = await confirm({
      title: 'Sign out this device?',
      message: `${device.name || 'This device'} will be signed out. It can sign in again any time. This can take up to 15 minutes to reach a device that is online.`,
      confirmLabel: 'Sign it out',
      cancelLabel: 'Keep it',
      tone: 'danger',
    });
    if (!yes) return;
    await action.run(async () => {
      await syncController().revokeDevice(device.deviceId);
      setDevices(await syncController().devices());
    });
  };

  const signOutEverywhere = async () => {
    const yes = await confirm({
      title: 'Sign out everywhere?',
      message: 'Every phone, tablet and browser signed in to this account is signed out, including this one. Your data stays in your account and in this browser.',
      confirmLabel: 'Sign out everywhere',
      cancelLabel: 'Cancel',
      tone: 'danger',
    });
    if (!yes) return;
    await action.run(async () => {
      await syncController().signOutEverywhere();
      navigate('/account', { replace: true });
    });
  };

  const hasPassword = me?.hasPassword !== false;
  const codeReady = codeTo !== null && /^\d{6}$/.test(proofCode);
  const sendCode = () =>
    void action.run(async () => {
      setCodeTo((await syncController().sendConfirmCode()).to);
      setProofCode('');
    });
  const resetProof = () => {
    setProofPassword('');
    setProofCode('');
    setCodeTo(null);
  };
  const codeStep = codeTo === null ? (
    <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={sendCode}>
      {hasPassword ? 'Use a code instead' : 'Send me a code'}
    </button>
  ) : (
    <>
      <TextField label="6-digit code" value={proofCode} onChange={(v) => setProofCode(v.replace(/\D/g, '').slice(0, 6))} hint={`sent to ${codeTo}`} autoComplete="one-time-code" />
      <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={sendCode}>
        Send a new code
      </button>
    </>
  );

  const planProblem = sync.sync.status === 'plan-required';
  const newProblem = newPassword ? passwordProblem(newPassword) : null;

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
          {planProblem ? (
            <Rise>
              <div className="glass-card account-card is-notice">
                <span className="account-icon is-cloud">
                  <Sparkles size={22} />
                </span>
                <div className="grow">
                  <b>Cloud sync is a Plus feature</b>
                  <p className="small muted">
                    Your account is on the free plan. Everything keeps working in this browser and nothing is lost. Plus saves your data to your account and shows it on your phone and every browser you sign in on.
                  </p>
                  <div className="account-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={action.busy}
                      onClick={() =>
                        void action.run(async () => {
                          setMe(await syncController().me());
                        })
                      }>
                      <RefreshCw size={16} /> Check my plan again
                    </button>
                  </div>
                </div>
              </div>
            </Rise>
          ) : null}

          {sync.sync.readOnly ? (
            <Rise>
              <div className="glass-card account-card is-notice">
                <div className="grow">
                  <b>Your plan has ended</b>
                  <p className="small muted">You can still see and download everything. New changes stay in this browser until the plan is renewed.</p>
                </div>
              </div>
            </Rise>
          ) : null}

          <Rise>
            <div className="glass-card account-card">
              <span className="account-icon is-cloud">
                <Cloud size={24} />
              </span>
              <div className="grow">
                <b>{sync.user?.email ?? sync.user?.phone ?? 'Signed in'}</b>
                <p className="small muted">
                  <span className={`sync-dot is-${sync.live && sync.sync.status === 'idle' ? 'live' : sync.sync.status}`} aria-hidden /> {describeSync(sync)}
                  {sync.sync.pending > 0 ? ` · ${sync.sync.pending} waiting` : ''}
                </p>
                {sync.sync.error ? <p className="auth-error">{sync.sync.error}</p> : null}
                {cloudHost() ? <p className="caption muted">Cloud: connected to {cloudHost()}</p> : null}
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

          <Rise delay={0.08}>
            <div className="glass-card account-card">
              <span className="account-icon">
                <MonitorSmartphone size={22} />
              </span>
              <div className="grow">
                <b>My devices</b>
                <p className="small muted">Phones and browsers signed in to this account.</p>
                {devices === null ? (
                  <div className="account-actions">
                    <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={loadDevices}>
                      Show my devices
                    </button>
                  </div>
                ) : (
                  <div className="device-list">
                    {devices.map((device) => (
                      <div className="device-row" key={device.deviceId}>
                        <div>
                          <b>
                            {device.name || (device.platform === 'web' ? 'Web browser' : device.platform === 'android' ? 'Android phone' : 'Device')}
                            {device.deviceId === syncController().deviceId() ? ' · this browser' : ''}
                          </b>
                          <span className="caption">Last active {device.lastSeenAt ? new Date(device.lastSeenAt).toLocaleString() : 'unknown'}</span>
                        </div>
                        {device.deviceId === syncController().deviceId() ? null : (
                          <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={() => void revoke(device)}>
                            Sign out
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Rise>

          <Rise delay={0.085}>
            <div className="glass-card account-card">
              <span className="account-icon">
                <KeyRound size={22} />
              </span>
              <div className="grow">
                <b>{hasPassword ? 'Change password' : 'Set a password'}</b>
                <p className="small muted">Your other devices are signed out when you change it.</p>
                {!showPassword ? (
                  <div className="account-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
                        resetProof();
                        setConfirmDelete(false);
                        setShowPassword(true);
                      }}>
                      {hasPassword ? 'Change password…' : 'Set a password…'}
                    </button>
                  </div>
                ) : (
                  <form
                    className="password-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void action.run(async () => {
                        await syncController().changePassword(hasPassword ? currentPassword : undefined, newPassword, hasPassword ? undefined : proofCode);
                        resetProof();
                        setMe((value) => (value ? { ...value, hasPassword: true } : value));
                        setCurrentPassword('');
                        setNewPassword('');
                        setShowPassword(false);
                        toast({ message: hasPassword ? 'Password changed' : 'Password set', tone: 'success' });
                      });
                    }}>
                    {hasPassword ? (
                      <TextField label="Current password" type="password" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
                    ) : (
                      codeStep
                    )}
                    <TextField label="New password" type="password" value={newPassword} onChange={setNewPassword} hint={newProblem ?? 'at least 8 characters'} autoComplete="new-password" />
                    <div className="account-actions">
                      <button type="submit" className="btn btn-primary btn-sm" disabled={action.busy || !newPassword || !!newProblem || (hasPassword ? !currentPassword : !codeReady)}>
                        {action.busy ? 'Saving…' : hasPassword ? 'Change password' : 'Set password'}
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowPassword(false)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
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
                </button>{' '}
                <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={() => void signOutEverywhere()}>
                  <LogOut size={16} /> Sign out everywhere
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
                  <button type="button" className="btn btn-ghost btn-sm danger" onClick={() => {
                    resetProof();
                    setShowPassword(false);
                    setConfirmDelete(true);
                  }}>
                    Delete account…
                  </button>
                ) : (
                  <div className="account-confirm">
                    <label className="toggle">
                      I understand the cloud copy will be gone for good
                      <input type="checkbox" checked={understood} onChange={(event) => setUnderstood(event.target.checked)} />
                    </label>
                    {hasPassword && codeTo === null ? (
                      <TextField label="Your password" type="password" value={proofPassword} onChange={setProofPassword} autoComplete="current-password" />
                    ) : null}
                    {codeStep}
                    <div className="account-actions">
                      <button
                        type="button"
                        className="btn btn-sm danger-solid"
                        disabled={!understood || action.busy || (codeTo === null ? !proofPassword : !codeReady)}
                        onClick={() =>
                          void action.run(async () => {
                            await syncController().signOut({ deleteCloud: codeTo === null ? { password: proofPassword } : { code: proofCode } });
                            resetProof();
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
                          resetProof();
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
