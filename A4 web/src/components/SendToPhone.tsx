import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';

import { canPrintNow, deviceName, jobEnded, printTargets, targetLine, watchJob } from '@/lib/far-print';
import type { PrintJob } from '@/lib/sync/core/print-jobs';
import type { DeviceInfo } from '@/lib/sync/core/types';
import { MonitorSmartphone, X } from '~/components/icons/glyph';
import { StoryIcon } from '~/components/icons/story/StoryIcon';
import { PlusTag } from '~/components/PlusTag';
import { useFreePlan, useStoredMode } from '~/lib/sync/status';
import './far-print.css';
import './send-to-phone.css';

/**
 * Far print, sending side: pick any other phone or browser of the account and the page prints on the printer
 * connected to it. The list is live (devices coming, going, changing printer), and so is the job's status.
 * Plus only: on the free plan the button carries a Plus tag. The sync code is only downloaded when it is pressed.
 */

type Controller = ReturnType<(typeof import('~/lib/sync/manager'))['syncController']>;
type Phase =
  | { kind: 'idle' }
  | { kind: 'busy'; label: string }
  | { kind: 'job'; job: PrintJob; to: string }
  | { kind: 'error'; message: string; action?: 'signin' | 'plan' };

export function SendToPhone({
  html,
  name,
  disabled,
  before,
}: {
  html: string;
  name: string;
  disabled?: boolean;
  /** Runs first (e.g. the thermal-paper notice); false stops the send. */
  before?: () => Promise<boolean>;
}) {
  const mode = useStoredMode();
  const free = useFreePlan();
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [picking, setPicking] = useState<Controller | null>(null);
  const stopWatch = useRef<(() => void) | null>(null);
  const closePicker = useCallback(() => setPicking(null), []);

  useEffect(() => () => stopWatch.current?.(), []);

  if (mode.mode !== 'cloud') return null;
  if (free) return <SendToPhoneLocked />;

  async function open() {
    stopWatch.current?.();
    setPhase({ kind: 'busy', label: 'Finding printers…' });
    try {
      const sync = await import('~/lib/sync/manager');
      await sync.startSync();
      const controller = sync.syncController();
      if (!controller.getSnapshot().user) return setPhase({ kind: 'error', message: 'Sign in to print on your other devices.', action: 'signin' });
      if (!controller.canPrintRemotely()) return setPhase({ kind: 'error', message: 'Printing on another device is part of Professional.', action: 'plan' });
      setPhase({ kind: 'idle' });
      setPicking(controller);
    } catch (error) {
      setPhase({ kind: 'error', message: friendly(error) });
    }
  }

  function follow(controller: Controller, job: PrintJob, to: string) {
    setPhase({ kind: 'job', job, to });
    stopWatch.current?.();
    stopWatch.current = watchJob(controller, job.id, (next) => setPhase({ kind: 'job', job: next, to }));
  }

  async function send(controller: Controller, device: DeviceInfo) {
    setPicking(null);
    if (before && !(await before())) return;
    setPhase({ kind: 'busy', label: 'Preparing…' });
    try {
      const { htmlToPdf } = await import('~/lib/remote-print/pdf');
      const pdf = await htmlToPdf(html, (done, total) => setPhase({ kind: 'busy', label: total > 1 ? `Preparing ${done}/${total}…` : 'Preparing…' }));
      setPhase({ kind: 'busy', label: 'Sending…' });
      follow(controller, await controller.sendPrintJob({ pdf: pdf.bytes, title: name || 'Document', pageCount: pdf.pageCount, targetDevice: device.deviceId }), deviceName(device));
    } catch (error) {
      setPhase({ kind: 'error', message: friendly(error) });
    }
  }

  async function change(job: PrintJob, status: 'queued' | 'cancelled', to: string) {
    try {
      const { syncController } = await import('~/lib/sync/manager');
      follow(syncController(), await syncController().setPrintJobStatus(job.id, status), to);
    } catch (error) {
      setPhase({ kind: 'error', message: friendly(error) });
    }
  }

  return (
    <>
      <button type="button" className="btn btn-ghost send-phone" disabled={disabled || phase.kind === 'busy'} onClick={() => void open()} title="Print on the printer connected to your phone or another browser, from anywhere">
        <MonitorSmartphone size={18} /> {phase.kind === 'busy' ? phase.label : 'Print on another device'}
      </button>
      {picking ? <DevicePicker controller={picking} onPick={(device) => void send(picking, device)} onClose={closePicker} /> : null}
      {phase.kind === 'job' || phase.kind === 'error' ? (
        <div className={`send-phone-status is-${phase.kind === 'job' ? phase.job.status : 'error'}`} role="status" aria-live="polite">
          <span className="dot" aria-hidden />
          <span>{phase.kind === 'job' ? statusText(phase.job, phase.to) : phase.message}</span>
          {phase.kind === 'error' && phase.action === 'signin' ? <Link to="/auth">Sign in</Link> : null}
          {phase.kind === 'error' && phase.action === 'plan' ? <Link to="/account/plus">See Professional</Link> : null}
          {phase.kind === 'job' && phase.job.status === 'failed' ? (
            <button type="button" className="linkish" onClick={() => void change(phase.job, 'queued', phase.to)}>
              Send again
            </button>
          ) : null}
          {phase.kind === 'job' && phase.job.status === 'queued' ? (
            <button type="button" className="linkish" onClick={() => void change(phase.job, 'cancelled', phase.to)}>
              Cancel
            </button>
          ) : null}
          {phase.kind === 'error' || jobEnded(phase.job) ? (
            <button type="button" className="linkish" aria-label="Close" onClick={() => (stopWatch.current?.(), setPhase({ kind: 'idle' }))}>
              ✕
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function DevicePicker({ controller, onPick, onClose }: { controller: Controller; onPick: (device: DeviceInfo) => void; onClose: () => void }) {
  const [devices, setDevices] = useState<DeviceInfo[] | null>(null);
  const [failed, setFailed] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    const read = () =>
      void controller.devices().then(
        (list) => {
          if (!alive) return;
          setDevices(printTargets(list, controller.deviceId()));
          setFailed(false);
        },
        () => alive && setFailed(true),
      );
    read();
    const off = controller.onDevices(read);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    panel.current?.focus();
    return () => {
      alive = false;
      off();
      window.removeEventListener('keydown', onKey);
    };
  }, [controller, onClose]);

  // On <body>: print bars sit in transformed panels that would trap a fixed overlay.
  return createPortal(
    <div className="fp-scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} className="fp-pick" role="dialog" aria-modal="true" aria-label="Print on another device" tabIndex={-1}>
        <header>
          <h2>Where should it print?</h2>
          <button type="button" className="fp-x" onClick={onClose} aria-label="Close">
            <X size={19} />
          </button>
        </header>
        <p>Your phones and browsers signed in to this account. Seznik A4 must be open there, with the printer connected.</p>
        {failed ? (
          <p role="alert">Could not read your devices. Check the internet and try again.</p>
        ) : devices === null ? (
          <p>Looking for your devices…</p>
        ) : devices.length === 0 ? (
          <p>No other device yet. Sign in with this account in the Seznik A4 app or another browser and it appears here.</p>
        ) : (
          <ul className="fp-list">
            {devices.map((device) => (
              <li key={device.deviceId}>
                <button type="button" className={`fp-dev${canPrintNow(device) ? ' is-ready' : ''}`} onClick={() => onPick(device)}>
                  <StoryIcon name={canPrintNow(device) ? 'print' : 'phone'} size={36} />
                  <span>
                    <b>{deviceName(device)}</b>
                    <small>{targetLine(device)}</small>
                  </span>
                  <i className={`fp-dot${device.online ? ' is-on' : ''}`} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>,
    document.body
  );
}

/** The same button on the free plan. `newTab` keeps a page whose file is only in memory. */
export function SendToPhoneLocked({ newTab }: { newTab?: boolean }) {
  return (
    <Link className="btn btn-ghost send-phone" to="/account/plus" target={newTab ? '_blank' : undefined} title="Print from anywhere is part of Seznik Professional">
      <MonitorSmartphone size={18} /> Print on another device <PlusTag />
    </Link>
  );
}

function statusText(job: PrintJob, to: string): string {
  switch (job.status) {
    case 'queued':
      return `Sent to ${to}. It prints when that device takes it.`;
    case 'received':
      return `${to} has it…`;
    case 'printing':
      return `Printing on ${to}…`;
    case 'done':
      return `Printed on ${to}.`;
    case 'failed':
      return `${to} could not print it${job.error ? `: ${job.error}` : '.'}`;
    case 'cancelled':
      return 'Cancelled. Nothing was printed.';
  }
}

function friendly(error: unknown): string {
  const code = (error as { code?: string })?.code;
  if (code === 'plan_required') return 'Printing on another device is part of Professional.';
  if (code === 'too_large') return 'This document is too large to send. Try fewer pages or smaller photos.';
  if (code === 'quota') return (error as Error).message || 'Your cloud storage is full.';
  if ((error as Error)?.name === 'NetworkError') return 'No connection. Check the internet and try again.';
  return error instanceof Error && error.message ? error.message : 'Could not send it. Try again.';
}
