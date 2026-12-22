import { useEffect, useRef, useState } from 'react';
import { Smartphone } from 'lucide-react';
import { Link } from 'react-router';

import { useStoredMode } from '~/lib/sync/status';
import type { PrintJob } from '@/lib/sync/core/print-jobs';
import './send-to-phone.css';

/**
 * "Send to my phone" (print from anywhere). Renders the page exactly like Print on Seznik, sends it to the
 * account's phones and shows the job's status live until it is printed. Hidden in Offline mode; the sync code
 * is only downloaded when the button is pressed.
 */

type Phase =
  | { kind: 'idle' }
  | { kind: 'rendering'; done: number; total: number }
  | { kind: 'sending' }
  | { kind: 'job'; job: PrintJob }
  | { kind: 'error'; message: string; action?: 'signin' | 'plan' };

const TERMINAL = new Set(['done', 'failed', 'cancelled']);
const WATCH_MS = 10 * 60_000;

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
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const stopWatch = useRef<(() => void) | null>(null);

  useEffect(() => () => stopWatch.current?.(), []);

  if (mode.mode !== 'cloud') return null;

  async function send() {
    if (before && !(await before())) return;
    stopWatch.current?.();
    setPhase({ kind: 'rendering', done: 0, total: 1 });
    try {
      const [{ htmlToPdf }, sync] = await Promise.all([import('~/lib/remote-print/pdf'), import('~/lib/sync/manager')]);
      await sync.startSync();
      const controller = sync.syncController();
      const snap = controller.getSnapshot();
      if (!snap.user) {
        setPhase({ kind: 'error', message: 'Sign in to send pages to your phone.', action: 'signin' });
        return;
      }
      if (!controller.canPrintRemotely()) {
        setPhase({ kind: 'error', message: 'Print from anywhere comes with Cloud sync, a Plus feature.', action: 'plan' });
        return;
      }
      const pdf = await htmlToPdf(html, (done, total) => setPhase({ kind: 'rendering', done, total }));
      setPhase({ kind: 'sending' });
      const job = await controller.sendPrintJob({ pdf: pdf.bytes, title: name || 'Document', pageCount: pdf.pageCount });
      setPhase({ kind: 'job', job });
      stopWatch.current = watch(controller, job.id, (next) => setPhase({ kind: 'job', job: next }));
    } catch (error) {
      setPhase({ kind: 'error', message: friendly(error) });
    }
  }

  const busy = phase.kind === 'rendering' || phase.kind === 'sending';
  const label =
    phase.kind === 'rendering'
      ? phase.total > 1
        ? `Preparing ${phase.done}/${phase.total}…`
        : 'Preparing…'
      : phase.kind === 'sending'
        ? 'Sending…'
        : 'Send to my phone';

  return (
    <>
      <button className="btn btn-ghost send-phone" disabled={disabled || busy} onClick={() => void send()} title="Print it on the Seznik printer connected to your phone, from anywhere">
        <Smartphone size={18} /> {label}
      </button>
      {phase.kind === 'job' || phase.kind === 'error' ? (
        <div className={`send-phone-status is-${phase.kind === 'job' ? phase.job.status : 'error'}`} role="status" aria-live="polite">
          <span className="dot" aria-hidden />
          <span>{phase.kind === 'job' ? statusText(phase.job) : phase.message}</span>
          {phase.kind === 'error' && phase.action === 'signin' ? <Link to="/auth">Sign in</Link> : null}
          {phase.kind === 'error' && phase.action === 'plan' ? <Link to="/account">See plans</Link> : null}
          {phase.kind === 'job' && phase.job.status === 'failed' ? (
            <button className="linkish" onClick={() => void retry(phase.job, setPhase, stopWatch)}>
              Send again
            </button>
          ) : null}
          {phase.kind === 'job' && (TERMINAL.has(phase.job.status) || phase.job.status === 'queued') ? (
            <button className="linkish" aria-label="Close" onClick={() => (stopWatch.current?.(), setPhase({ kind: 'idle' }))}>
              ✕
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

type Controller = ReturnType<(typeof import('~/lib/sync/manager'))['syncController']>;

/** Live status: socket hints when this tab holds the realtime channel, and a light poll as the fallback. */
function watch(controller: Controller, id: string, onJob: (job: PrintJob) => void): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const started = Date.now();
  const check = async () => {
    if (stopped) return;
    try {
      const job = await controller.printJob(id);
      if (stopped) return;
      onJob(job);
      if (TERMINAL.has(job.status)) return stop();
    } catch {
      // Try again at the next tick.
    }
    if (Date.now() - started > WATCH_MS) return stop();
    timer = setTimeout(() => void check(), document.visibilityState === 'visible' ? 2500 : 10_000);
  };
  const off = controller.onPrintJob((hint) => {
    if (hint.id === id) {
      if (timer) clearTimeout(timer);
      void check();
    }
  });
  function stop() {
    stopped = true;
    if (timer) clearTimeout(timer);
    off();
  }
  timer = setTimeout(() => void check(), 1500);
  return stop;
}

async function retry(job: PrintJob, setPhase: (p: Phase) => void, stopWatch: { current: (() => void) | null }) {
  try {
    const sync = await import('~/lib/sync/manager');
    const controller = sync.syncController();
    const next = await controller.setPrintJobStatus(job.id, 'queued');
    setPhase({ kind: 'job', job: next });
    stopWatch.current?.();
    stopWatch.current = watch(controller, job.id, (j) => setPhase({ kind: 'job', job: j }));
  } catch (error) {
    setPhase({ kind: 'error', message: friendly(error) });
  }
}

function statusText(job: PrintJob): string {
  switch (job.status) {
    case 'queued':
      return 'Sent. Open the A4 app on your phone (connected to the printer) to print it.';
    case 'received':
      return 'Your phone has it…';
    case 'printing':
      return 'Printing on your phone…';
    case 'done':
      return 'Printed on your phone.';
    case 'failed':
      return job.error ? `The phone could not print: ${job.error}` : 'The phone could not print it.';
    case 'cancelled':
      return 'Dismissed on the phone.';
  }
}

function friendly(error: unknown): string {
  const code = (error as { code?: string })?.code;
  if (code === 'plan_required') return 'Print from anywhere comes with Cloud sync, a Plus feature.';
  if (code === 'too_large') return 'This document is too large to send. Try fewer pages or smaller photos.';
  if (code === 'quota') return (error as Error).message || 'Your cloud storage is full.';
  if ((error as Error)?.name === 'NetworkError') return 'No connection. Check the internet and try again.';
  return error instanceof Error && error.message ? error.message : 'Could not send it. Try again.';
}
