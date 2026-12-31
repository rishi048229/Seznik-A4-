import { Morph, Cloud, Download, KeyRound, LogOut, MonitorSmartphone, Plug, RefreshCw, Sparkles, Trash2, User } from '~/components/icons/glyph';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { FEATURE_ORDER, isPaid, PLAN_FEATURES } from '@/lib/plan';
import { passwordProblem } from '@/lib/sync/core/identity';
import type { DeviceInfo, MeResponse } from '@/lib/sync/core/types';
import { FreePlanNote } from '~/components/studio/FreePlanNote';
import { Rise } from '~/components/studio/SectionCard';
import { PageHead, TextField } from '~/components/ui';
import { confirm, toast } from '~/lib/dialog';
import { cloudConfigured } from '~/lib/sync/config';
import { describeSync, dismissConflicts, startSync, setSyncEverywhere, syncController, syncNowEverywhere, useSync } from '~/lib/sync/manager';
import { hasOtherWork, releaseBrowser } from '~/lib/sync/owner';
import { ErrorText, NotSetUp, useAction } from './authUi';
import { DevicesCard } from './DevicesCard';
import './account.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** /account: who is signed in, the plan, where the work lives, devices, password and leaving. */
export function Account() {
  const sync = useSync();
  const navigate = useNavigate();
  const action = useAction();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [understood, setUnderstood] = useState(false);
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

  const downloadAccount = () =>
    void action.run(async () => {
      const items = await syncController().exportAll();
      const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), items }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'seznik-a4-data.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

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
      navigate('/auth', { replace: true });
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

  const free = !!sync.user && !isPaid(sync.user.plan);
  // Plus has ended: this browser works like Free, and the account still holds what was synced before.
  const ended = me?.planStatus === 'lapsed' || sync.sync.readOnly;
  const [otherWork] = useState(hasOtherWork);
  const newProblem = newPassword ? passwordProblem(newPassword) : null;

  return (
    <div className="account-page">
      <PageHead title="Account" caption={free ? 'Your sign-in, your plan and where your work is kept.' : 'Your sign-in, sync and devices.'} back="/profile" eyebrow="Me" />

      {!cloudConfigured ? (
        <Rise>
          <div className="glass-card auth-card">
            <NotSetUp />
          </div>
        </Rise>
      ) : null}

      {cloudConfigured && !cloud ? (
        <p className="small muted" role="status">
          Loading your account…
        </p>
      ) : null}

      {cloud ? (
        <>
          {ended ? (
            <Rise>
              <div className="glass-card account-card is-notice">
                <div className="grow">
                  <b>Your plan has ended</b>
                  <p className="small muted">Everything keeps working in this browser, and nothing here is removed. New changes stay here only. What you synced before is still in your account and can be downloaded.</p>
                  <div className="account-actions">
                    <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={downloadAccount}>
                      <Download size={16} /> Download what is in my account
                    </button>
                  </div>
                </div>
              </div>
            </Rise>
          ) : null}

          <Rise>
            <div className="glass-card account-card">
              <span className={`account-icon${free ? '' : ' is-cloud'}`}><Morph when={free} on={User} off={Cloud} size={24} /></span>
              <div className="grow">
                <b>{sync.user?.email ?? sync.user?.phone ?? 'Signed in'}</b>
                <p className="small muted">
                  <span className={`sync-dot is-${sync.live && sync.sync.status === 'idle' ? 'live' : sync.sync.status}`} aria-hidden /> {describeSync(sync)}
                  {sync.sync.pending > 0 ? ` · ${sync.sync.pending} waiting` : ''}
                </p>
                {sync.sync.error ? <p className="auth-error">{sync.sync.error}</p> : null}
                {free ? <FreePlanNote /> : null}
                {!free && sync.syncOff ? <p className="small muted">New work stays in this browser only. Turn sync on and it goes to your account and your other devices.</p> : null}
                {otherWork ? <p className="caption">Work made here with another account is kept in this browser and shows again when that account signs in.</p> : null}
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
                {!free ? (
                  <div className="account-actions">
                    {sync.syncOff ? null : (
                      <button type="button" className="btn btn-primary btn-sm" disabled={sync.sync.status === 'syncing'} onClick={() => syncNowEverywhere()}>
                        <RefreshCw size={16} /> Sync now
                      </button>
                    )}
                    <button type="button" className={`btn btn-sm ${sync.syncOff ? 'btn-primary' : 'btn-ghost'}`} disabled={action.busy} onClick={() => void action.run(() => setSyncEverywhere(sync.syncOff))}>
                      {sync.syncOff ? 'Turn sync on' : 'Work offline: turn sync off'}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </Rise>

          {free ? (
            <Rise delay={0.03}>
              <div className="glass-card account-card">
                <StoryBox className="account-icon">
                  <Sparkles size={22} />
                </StoryBox>
                <div className="grow">
                  <b>Seznik Professional</b>
                  <ul className="account-perks">
                    {FEATURE_ORDER.map((feature) => (
                      <li key={feature}>{PLAN_FEATURES[feature].title}</li>
                    ))}
                  </ul>
                  <p className="caption">When Professional starts, what is in this browser is uploaded and your other devices’ work appears here.</p>
                  <div className="account-actions">
                    <Link to="/account/plus" className="btn btn-primary btn-sm">
                      See Professional
                    </Link>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={action.busy}
                      onClick={() =>
                        void action.run(async () => {
                          const next = await syncController().me();
                          setMe(next);
                          toast(!isPaid(next.plan) ? { message: 'Your account is on Starter' } : { message: 'Professional is on. Syncing your work now.', tone: 'success' });
                        })
                      }>
                      <RefreshCw size={16} /> Check my plan again
                    </button>
                  </div>
                </div>
              </div>
            </Rise>
          ) : (
            <Rise delay={0.03}>
              <div className="glass-card account-card">
                <StoryBox className="account-icon">
                  <Plug size={22} />
                </StoryBox>
                <div className="grow">
                  <b>Connect an AI app</b>
                  <p className="small muted">An AI app you already use can make and print documents in your account (MCP). You choose what it may do and can remove it any time.</p>
                  <div className="account-actions">
                    <Link to="/account/ai" className="btn btn-ghost btn-sm">
                      Set it up
                    </Link>
                  </div>
                </div>
              </div>
            </Rise>
          )}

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

          {!free ? (
          <>
          <Rise delay={0.05}>
            <div className="glass-card account-card">
              <StoryBox className="account-icon is-cloud">
                <Cloud size={22} />
              </StoryBox>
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
              <StoryBox className="account-icon">
                <Download size={22} />
              </StoryBox>
              <div className="grow">
                <b>Download my data</b>
                <p className="small muted">A JSON file with everything stored in your account.</p>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={action.busy}
                  onClick={downloadAccount}>
                  {action.busy ? 'Preparing…' : 'Download JSON'}
                </button>
              </div>
            </div>
          </Rise>
          </>
          ) : null}
          {/* With a form open, the error shows in that form, next to the button that was pressed. */}
          {showPassword || confirmDelete ? null : <ErrorText message={action.error} />}

          <Rise delay={0.08}>
            <DevicesCard plus={!free} />
          </Rise>

          <Rise delay={0.085}>
            <div className="glass-card account-card">
              <StoryBox className="account-icon">
                <KeyRound size={22} />
              </StoryBox>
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
                    <ErrorText message={action.error} />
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
              <StoryBox className="account-icon">
                <LogOut size={22} />
              </StoryBox>
              <div className="grow">
                <b>Sign out</b>
                <p className="small muted">The Workspace closes in this browser until someone signs in. Your work here is kept and shows again when you sign in with this account.</p>
                <div className="account-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={action.busy}
                    onClick={() =>
                      void action.run(async () => {
                        await syncController().signOut();
                        navigate('/auth', { replace: true });
                      })
                    }>
                    Sign out
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={() => void signOutEverywhere()}>
                    Sign out everywhere
                  </button>
                </div>
              </div>
            </div>
          </Rise>

          <Rise delay={0.11}>
            <div className="glass-card account-card is-danger">
              <StoryBox className="account-icon is-danger">
                <Trash2 size={22} />
              </StoryBox>
              <div className="grow">
                <b>Delete my account</b>
                <p className="small muted">Erases your account{free ? '' : ' and every item stored in the cloud'}. Copies in this browser and on your phone are kept.</p>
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
                      I understand {free ? 'my account' : 'my account and its cloud copy'} will be gone for good
                      <input type="checkbox" checked={understood} onChange={(event) => setUnderstood(event.target.checked)} />
                    </label>
                    {hasPassword && codeTo === null ? (
                      <TextField label="Your password" type="password" value={proofPassword} onChange={setProofPassword} autoComplete="current-password" />
                    ) : null}
                    {codeStep}
                    <ErrorText message={action.error} />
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
                            // What is left in this browser belongs to nobody now.
                            releaseBrowser();
                            await syncController().forgetLastAccount();
                            navigate('/auth', { replace: true });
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
