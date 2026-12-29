import { useCallback, useEffect, useState } from 'react';

import { activityText, agentName, canPrintNow, deviceName, lastSeen } from '@/lib/far-print';
import type { AccountActivity, DeviceInfo } from '@/lib/sync/core/types';
import { MonitorSmartphone } from '~/components/icons/glyph';
import { StoryBox, StoryIcon } from '~/components/icons/story/StoryIcon';
import { confirm, showError, toast } from '~/lib/dialog';
import { setWebAuto, useWebInbox } from '~/lib/remote-print/inbox';
import { syncController } from '~/lib/sync/manager';
import '~/components/far-print.css';

/** Everyone signed in to this account, live: how many, which have a printer, what happened lately, and signing them out. */
export function DevicesCard({ plus }: { plus: boolean }) {
  const [devices, setDevices] = useState<DeviceInfo[] | null>(null);
  const [activity, setActivity] = useState<AccountActivity[] | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const inbox = useWebInbox();
  const me = syncController().deviceId();

  const read = useCallback(() => {
    void syncController().devices().then(
      (list) => {
        setDevices(list);
        setNow(Date.now());
      },
      () => setDevices((old) => old ?? []),
    );
  }, []);
  useEffect(() => {
    read();
    const off = syncController().onDevices(read);
    const timer = setInterval(read, 60_000);
    return () => {
      off();
      clearInterval(timer);
    };
  }, [read]);

  async function run(title: string, message: string, label: string, done: string, task: () => Promise<void>) {
    if (!(await confirm({ title, message, confirmLabel: label, cancelLabel: 'Cancel', tone: 'danger' }))) return;
    setBusy(true);
    try {
      await task();
      toast({ message: done, tone: 'success' });
    } catch (error) {
      showError('That did not work', error, 'Check the internet and try again.');
    }
    setBusy(false);
    read();
  }

  const others = devices?.filter((d) => d.deviceId !== me) ?? [];
  const sorted = devices ? [...devices.filter((d) => d.deviceId === me), ...others.sort((a, b) => Number(b.online ?? 0) - Number(a.online ?? 0) || (b.lastSeenAt ?? 0) - (a.lastSeenAt ?? 0))] : [];
  return (
    <div className="glass-card account-card" id="devices">
      <StoryBox className="account-icon">
        <MonitorSmartphone size={22} />
      </StoryBox>
      <div className="grow">
        <b>{devices?.length ? `Signed in on ${devices.length} ${devices.length === 1 ? 'device' : 'devices'}` : 'Your devices'}</b>
        <p className="small muted">Every phone and browser using this account. Sign out any you do not know, then change your password.</p>
        {devices === null ? <p className="small muted">Loading…</p> : null}
        <div className="device-list">
          {sorted.map((device) => {
            const mine = device.deviceId === me;
            return (
              <div className="device-row" key={device.deviceId}>
                <span className={`fp-dot${mine || device.online ? ' is-on' : ''}`} aria-hidden />
                <div style={{ flex: 1 }}>
                  <b>
                    {deviceName(device)}
                    {mine ? ' · this browser' : ''}
                  </b>
                  <span className="caption">
                    {mine || device.online ? 'Online now' : `Last active ${lastSeen(device.lastSeenAt, now)}`}
                    {canPrintNow(device) ? ` · ${device.printer!.name} connected` : ''}
                  </span>
                </div>
                {mine ? null : (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busy}
                    onClick={() =>
                      void run('Sign out this device?', `${deviceName(device)} will be signed out. It can take up to 15 minutes to stop completely. To stop it at once, use “Sign out all others”.`, 'Sign it out', 'Device signed out', () => syncController().revokeDevice(device.deviceId))
                    }>
                    Sign out
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {plus ? (
          <label className="device-row" style={{ marginTop: 10, cursor: 'pointer' }}>
            <StoryIcon name="print" size={30} />
            <div style={{ flex: 1 }}>
              <b>Print here without asking</b>
              <span className="caption">Pages your own devices send to this browser print at once when its printer is connected.</span>
            </div>
            <input type="checkbox" checked={inbox.auto} onChange={(e) => setWebAuto(e.target.checked)} style={{ width: 20, height: 20 }} />
          </label>
        ) : null}
        <div className="account-actions">
          {others.length ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={busy}
              onClick={() => void run('Sign out all other devices?', 'Every other phone and browser is signed out at once. You stay signed in here.', 'Sign out all others', 'All other devices are signed out', () => syncController().signOutOthers())}>
              Sign out all others
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-expanded={activity !== null}
            onClick={() =>
              activity
                ? setActivity(null)
                : void syncController().accountActivity().then(setActivity, (error) => showError('Could not read the activity', error, 'Check the internet and try again.'))
            }>
            {activity ? 'Hide activity' : 'Recent activity'}
          </button>
        </div>
        {activity ? (
          <div className="device-list">
            {activity.map((item, i) => (
              <div className="device-row" key={i}>
                <div>
                  <b>{activityText(item.action)}</b>
                  <span className="caption">{[agentName(item.userAgent), new Date(item.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })].filter(Boolean).join(' · ')}</span>
                </div>
              </div>
            ))}
            {activity.length ? null : <p className="small muted">Nothing yet.</p>}
          </div>
        ) : null}
      </div>
    </div>
  );
}
