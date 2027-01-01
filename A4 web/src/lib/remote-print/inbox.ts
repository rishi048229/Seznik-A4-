import { useSyncExternalStore } from 'react';

import { offerJob, printJobPlan, type PrintJob } from '@/lib/sync/core/print-jobs';
import { getPrinter, onPrinterChange, printHtmlToPrinter } from '~/lib/printer';
import { keepLiveForPrinter, onAnyDevices, onAnyPrintJob, syncController } from '~/lib/sync/manager';

/**
 * Far print, receiving side of the website: while this tab has a printer connected, pages sent from the account's
 * phones and other browsers print here. The tab tells the account which printer it has, so the sender can pick it.
 * It asks first unless the person switched "Print by itself" on in this browser.
 */
export type WebInbox = {
  jobs: PrintJob[];
  active: { id: string; step: 'getting' | 'printing' } | null;
  auto: boolean;
};

const AUTO_KEY = 'a4.farPrint.auto';
/** Slow check for when no live message comes (another tab holds the connection, or it is down). */
const CHECK_MS = 20_000;

const stored = () => {
  try {
    return localStorage.getItem(AUTO_KEY) === '1';
  } catch {
    return false;
  }
};

let state: WebInbox = { jobs: [], active: null, auto: stored() };
const listeners = new Set<() => void>();
const handled = new Map<string, number>();
let users = 0;
let stopAll: (() => void) | null = null;
let asking = false;
let again = false;

function set(patch: Partial<WebInbox>) {
  state = { ...state, ...patch };
  for (const l of [...listeners]) l();
}

export const useWebInbox = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );

const connected = () => ['connected', 'printing'].includes(getPrinter().status);

function tellPrinter() {
  const { status, device } = getPrinter();
  const on = connected();
  keepLiveForPrinter(on);
  void syncController().reportPrinter(on ? { name: device?.modelLabel ?? device?.name ?? 'Printer', state: status === 'printing' ? 'printing' : 'ready' } : null, state.auto);
}

async function refresh(): Promise<void> {
  if (asking) {
    again = true;
    return;
  }
  asking = true;
  do {
    again = false;
    const controller = syncController();
    // Only the tab with the printer takes jobs: two tabs of one browser are the same device to the server.
    if (!controller.canPrintRemotely() || !connected()) {
      if (state.jobs.length) set({ jobs: [] });
      continue;
    }
    try {
      const jobs = await controller.incomingPrintJobs();
      set({ jobs: jobs.filter((j) => printJobPlan(j).kind !== 'unsupported' && offerJob(j, controller.deviceId(), handled.get(j.id))).sort((a, b) => a.createdAt - b.createdAt) });
    } catch {
      // No internet for a moment: the next message or check asks again.
    }
  } while (again);
  asking = false;
  const next = state.jobs.find((j) => j.status === 'queued');
  if (state.auto && next && !state.active && getPrinter().status === 'connected') void printJob(next).catch(() => undefined);
}

/** Runs while the Studio is open. Returns stop. */
export function startWebInbox(): () => void {
  users += 1;
  if (!stopAll) {
    let was = '';
    const offs = [
      onPrinterChange(() => {
        const { status, device } = getPrinter();
        const now = `${status}|${device?.name ?? ''}`;
        if (now === was) return; // progress only
        was = now;
        tellPrinter();
        void refresh();
      }),
      onAnyPrintJob(() => void refresh()),
    ];
    const timer = setInterval(() => void refresh(), CHECK_MS);
    const leave = () => keepLiveForPrinter(false);
    window.addEventListener('pagehide', leave);
    // A tab without a printer says nothing, or it would hide the printer another tab has.
    if (connected()) tellPrinter();
    void refresh();
    stopAll = () => {
      offs.forEach((off) => off());
      clearInterval(timer);
      window.removeEventListener('pagehide', leave);
    };
  }
  return () => {
    users -= 1;
    if (users > 0) return;
    stopAll?.();
    stopAll = null;
  };
}

export function setWebAuto(on: boolean) {
  try {
    localStorage.setItem(AUTO_KEY, on ? '1' : '0');
  } catch {
    // Private mode: it holds until the tab is closed.
  }
  set({ auto: on });
  if (connected()) tellPrinter();
  void refresh();
}

export async function printJob(job: PrintJob): Promise<void> {
  if (state.active) throw new Error('Another page is printing. Wait for it to finish.');
  const controller = syncController();
  set({ active: { id: job.id, step: 'getting' } });
  let taken = false;
  let failure: Error | null = null;
  let html = '';
  let photos = false;
  const pdf = await import('~/lib/pdf/render');
  try {
    const mine = await controller.setPrintJobStatus(job.id, 'received');
    taken = true;
    handled.set(job.id, mine.updatedAt);
    if (printJobPlan(mine).kind === 'pdf') {
      const file = await controller.printJobPdf(mine).catch((error: unknown) => {
        console.warn('Far print: the file did not download', error);
        throw new Error('The file did not arrive from Seznik Cloud. Send it again, or print it on the device that has it.');
      });
      html = await pdf.pdfToPrintHtml(file, job.title);
    } else ({ html, photos } = await (await import('./saved-pages')).savedPages(mine));
    await controller.setPrintJobStatus(job.id, 'printing');
    set({ active: { id: job.id, step: 'printing' } });
    await printHtmlToPrinter(html, { copies: mine.copies, unattended: true, ...(photos ? { dither: true } : {}) });
  } catch (error) {
    failure = error instanceof Error ? error : new Error('Could not print');
  }
  if (html) pdf.revokePrintHtml(html);
  if (taken) await report(job.id, failure);
  set({ active: null, jobs: state.jobs.filter((j) => j.id !== job.id) });
  void refresh();
  if (failure) throw failure;
}

/** The sender must hear how it ended, also when the internet blinks right then. */
async function report(id: string, failure: Error | null) {
  for (let turn = 0; turn < 4; turn += 1) {
    try {
      await syncController().setPrintJobStatus(id, failure ? 'failed' : 'done', failure?.message);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 2000 * (turn + 1)));
    }
  }
}

export async function dismissJob(job: PrintJob): Promise<void> {
  handled.set(job.id, job.updatedAt);
  set({ jobs: state.jobs.filter((j) => j.id !== job.id) });
  await syncController().setPrintJobStatus(job.id, 'cancelled').catch(() => undefined);
}

export { onAnyDevices };
