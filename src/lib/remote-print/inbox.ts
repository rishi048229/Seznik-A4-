import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { AppState } from 'react-native';
import { useSyncExternalStore } from 'react';

import { billPdf } from '@/lib/bills/print';
import { getBill, loadBusiness } from '@/lib/bills/store';
import { printer } from '@/lib/printer';
import { loadPrintSettings } from '@/lib/printer/settings';
import { ApiError, copyBatches, offerJob, printJobPlan, type PrintJob as RemoteJob, type PrintJobHint, type PrintJobStatus } from '@/lib/sync/core';
import { syncController } from '@/lib/sync/manager';
import * as Print from 'expo-print';
import { addConnectionListener, thermalPrinter } from 'thermal-printer';

import { designToHtml } from '@/lib/canvas/export';
import { DEFAULT_EXPORT, imageUris } from '@/lib/canvas/html';
import { loadDoc } from '@/lib/canvas/store';

/**
 * Print from anywhere, phone side. While the app is open and Cloud is on, jobs sent from the website or another
 * phone show up here; the person taps Print (or turns on auto-print), and the result goes back to the sender.
 *
 * Most jobs carry a PDF. A job can instead point at a synced bill or canvas design (an AI app asked Seznik to print
 * it, and the server cannot lay out pages): this phone pulls the latest data, renders the bill exactly like printing
 * it from the bill book (or the design like printing it from the canvas), and then prints it the same way. Tapping
 * Print (or auto-print being on) is the approval.
 */

export type InboxState = {
  /** Cloud on, signed in, plan includes it. Everything is hidden otherwise. */
  available: boolean;
  /** Jobs waiting for this phone, oldest first. */
  jobs: RemoteJob[];
  /** The job being printed right now, if any. */
  active: { id: string; step: 'downloading' | 'preparing' | 'printing' } | null;
  autoPrint: boolean;
};

const AUTO_KEY = 'a4.remotePrint.auto.v1';
/** How long a bill job waits for Cloud sync to bring the latest data before using what is on the phone. */
const SYNC_WAIT_MS = 12_000;
/** The printer SDK prints at most 9 copies in one go (nativePrintOptions). */
const MAX_COPIES = 9;

let state: InboxState = { available: false, jobs: [], active: null, autoPrint: false };
const listeners = new Set<() => void>();
/** Jobs printed, dismissed or failed here, with their `updatedAt` then: offered again only if sent again since. */
const handled = new Map<string, number>();
/** Results the server has not heard yet (the phone was offline when printing ended): sent with the next refresh. */
const unreported = new Map<string, { status: PrintJobStatus; error?: string }>();
/** Auto-print could not take these jobs: not tried again before this time, or it would ask the server in a tight loop. */
const autoRetryAt = new Map<string, number>();
const AUTO_RETRY_MS = 60_000;
let started = false;
let refreshing: Promise<void> | null = null;
let again = false;

function set(patch: Partial<InboxState>) {
  state = { ...state, ...patch };
  for (const l of [...listeners]) l();
}

export function useRemotePrintInbox(): InboxState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

/** The account's other devices see which printer is connected here, and can send pages to it. */
function tellPrinter() {
  const connected = thermalPrinter.getConnectedPrinter();
  void syncController().reportPrinter(connected ? { name: connected.name || 'Printer', state: state.active ? 'printing' : 'ready' } : null, state.autoPrint);
}

/** Starts listening. Called once from the root layout; safe to call again. */
export function startRemotePrintInbox() {
  if (started) return;
  started = true;
  const controller = syncController();
  AsyncStorage.getItem(AUTO_KEY)
    .then((v) => {
      set({ autoPrint: v === '1' });
      tellPrinter();
    })
    .catch(() => undefined);
  addConnectionListener(() => {
    tellPrinter();
    // Waiting jobs print by themselves the moment the printer is back.
    void refresh();
  });
  controller.onPrintJob((hint: PrintJobHint) => {
    // A job finished elsewhere (another phone took it, or the sender cancelled it): drop it from the list now.
    if (hint.id && hint.status && hint.status !== 'queued') set({ jobs: state.jobs.filter((j) => j.id !== hint.id || j.claimedBy === controller.deviceId()) });
    void refresh();
  });
  controller.subscribe(() => {
    const available = controller.canPrintRemotely();
    if (available !== state.available) {
      set({ available, jobs: available ? state.jobs : [] });
      if (available) {
        tellPrinter();
        void refresh();
      }
    }
  });
  AppState.addEventListener('change', (s) => {
    if (s === 'active') void refresh();
  });
  set({ available: controller.canPrintRemotely() });
  void refresh();
}

/** Asks the server for jobs waiting for this phone. Overlapping calls collapse into one more round. */
export function refresh(): Promise<void> {
  if (refreshing) {
    again = true;
    return refreshing;
  }
  refreshing = (async () => {
    do {
      again = false;
      const controller = syncController();
      if (!controller.canPrintRemotely() || AppState.currentState !== 'active') {
        if (state.jobs.length) set({ jobs: [] });
        continue;
      }
      try {
        await flushReports();
        const jobs = await controller.incomingPrintJobs();
        const waiting = jobs.filter((j) => offerJob(j, controller.deviceId(), handled.get(j.id))).sort((a, b) => a.createdAt - b.createdAt);
        set({ jobs: waiting });
      } catch {
        // Offline or the server is busy: the next nudge or poll tries again.
      }
    } while (again);
    refreshing = null;
    maybeAutoPrint();
  })();
  return refreshing;
}

/** Tells the sender how it ended; kept for the next refresh when there is no network now. */
async function report(id: string, status: PrintJobStatus, error?: string): Promise<void> {
  unreported.set(id, { status, error });
  await flushReports();
}

async function flushReports(): Promise<void> {
  for (const [id, result] of [...unreported]) {
    try {
      await syncController().setPrintJobStatus(id, result.status, result.error);
      unreported.delete(id);
    } catch (error) {
      // A refusal (the job expired or was cancelled) is final; anything else is tried again.
      if (error instanceof ApiError && [400, 403, 404, 409].includes(error.status)) unreported.delete(id);
    }
  }
}

export async function setAutoPrint(on: boolean) {
  set({ autoPrint: on });
  tellPrinter();
  await AsyncStorage.setItem(AUTO_KEY, on ? '1' : '0').catch(() => undefined);
  if (on) maybeAutoPrint();
}

function maybeAutoPrint() {
  if (!state.autoPrint || state.active || !thermalPrinter.isConnected()) return;
  const next = state.jobs.find((j) => j.status === 'queued' && Date.now() >= (autoRetryAt.get(j.id) ?? 0));
  if (next) void printRemoteJob(next).catch(() => undefined);
}

function folder() {
  const dir = new Directory(Paths.cache, 'remote-print');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/**
 * Takes the job, gets its pages (downloads the PDF, or renders the synced bill it points at) and prints them with
 * this phone's document settings and the sender's copies. Reports received / printing / done / failed back.
 * Throws a plain-language Error when it could not print.
 */
export async function printRemoteJob(job: RemoteJob): Promise<void> {
  const controller = syncController();
  const plan = printJobPlan(job);
  if (state.active) throw new Error('Another job is printing. Wait for it to finish.');
  // A job this app cannot print is still taken and reported as failed (with the reason), printer or not.
  if (plan.kind !== 'unsupported' && !thermalPrinter.isConnected()) throw new Error('Connect your printer first. Open Connect and tap it.');
  set({ active: { id: job.id, step: plan.kind === 'pdf' ? 'downloading' : 'preparing' } });
  tellPrinter();
  let claimed = false;
  let seenAt = job.updatedAt;
  try {
    const taken = await controller.setPrintJobStatus(job.id, 'received');
    claimed = true;
    seenAt = taken.updatedAt;
    autoRetryAt.delete(job.id);
    if (plan.kind === 'unsupported') throw new Error(plan.reason);
    const pages = plan.kind === 'bill' ? await renderBill(plan.billId) : plan.kind === 'design' ? await renderDesign(plan.designId) : await downloadPdf(job.id, taken);
    await controller.setPrintJobStatus(job.id, 'printing');
    set({ active: { id: job.id, step: 'printing' } });
    const saved = await loadPrintSettings('document', plan.kind === 'bill' || (plan.kind === 'design' && !pages.photos) ? { content: 'text' } : undefined);
    // loadPrintSettings always starts copies at 1; the sender's copies apply here.
    for (const copies of copyBatches(taken.copies, MAX_COPIES)) {
      const settings = { ...saved, copies, pageRange: 'all' };
      await printer.print(
        {
          id: `remote-${job.id}`,
          title: job.title,
          kind: plan.kind === 'bill' ? 'invoice' : 'document',
          uriOrHtml: pages.uri,
          copies: settings.copies,
          orientation: settings.orientation,
          pageRange: 'all',
          mirrored: settings.mirrored,
          createdAt: Date.now(),
          status: 'queued',
        },
        settings,
      );
    }
    handled.set(job.id, seenAt);
    await report(job.id, 'done');
    pages.cleanup();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not print';
    if (claimed) {
      handled.set(job.id, seenAt);
      await report(job.id, 'failed', message);
    } else {
      autoRetryAt.set(job.id, Date.now() + AUTO_RETRY_MS);
    }
    throw error instanceof Error ? error : new Error(message);
  } finally {
    set({ active: null, jobs: state.jobs.filter((j) => j.id !== job.id) });
    tellPrinter();
    void refresh();
  }
}

type Pages = { uri: string; cleanup: () => void; photos?: boolean };

/** The sender's PDF, saved to the cache for the printer. */
async function downloadPdf(id: string, job: RemoteJob): Promise<Pages> {
  const bytes = await syncController().printJobPdf(job);
  const file = new File(folder(), `${id}.pdf`);
  if (!file.exists) file.create();
  await file.write(bytes);
  return {
    uri: file.uri,
    cleanup: () => {
      try {
        file.delete();
      } catch {
        // The cache is cleaned by the system anyway.
      }
    },
  };
}

/**
 * The synced bill as an A4 PDF, made exactly like the bill book's own PDF. Pulls first so a bill just made or
 * changed elsewhere (by the website, or an AI app through Seznik) is here and up to date; if the pull is slow,
 * what is on the phone is used after SYNC_WAIT_MS.
 */
async function renderBill(billId: string): Promise<Pages> {
  await pullLatest();
  const bill = await getBill(billId);
  if (!bill) throw new Error("This bill isn't on this phone yet");
  const profile = await loadBusiness();
  let uri: string;
  try {
    uri = await billPdf(bill, profile);
  } catch (error) {
    throw new Error(`Could not lay out this bill${error instanceof Error && error.message ? ` (${error.message.slice(0, 80)})` : ''}`);
  }
  // The bill book keeps its PDFs in the cache for sharing; nothing to clean up.
  return { uri, cleanup: () => undefined };
}

/**
 * The synced canvas design (e.g. a notice an AI app made) as an A4 PDF, from the same print HTML the canvas uses.
 * Pulls first, like renderBill.
 */
async function renderDesign(designId: string): Promise<Pages> {
  await pullLatest();
  const doc = await loadDoc(designId);
  if (!doc) throw new Error("This document isn't on this phone yet. Check that Cloud sync is on, then send it again.");
  let uri: string;
  try {
    const html = await designToHtml(doc, DEFAULT_EXPORT);
    uri = (await Print.printToFileAsync({ html, width: 595, height: 842 })).uri;
  } catch (error) {
    throw new Error(`Could not lay out this document${error instanceof Error && error.message ? ` (${error.message.slice(0, 80)})` : ''}`);
  }
  return {
    uri,
    photos: imageUris(doc).length > 0,
    cleanup: () => {
      try {
        new File(uri).delete();
      } catch {
        // The cache is cleaned by the system anyway.
      }
    },
  };
}

/** A Cloud sync round (pull then push), given at most SYNC_WAIT_MS. Never throws. */
async function pullLatest(): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, SYNC_WAIT_MS);
  });
  try {
    await Promise.race([syncController().syncNow({ manual: true }).catch(() => undefined), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Not printing this one: the sender sees "Dismissed on the phone". */
export async function dismissRemoteJob(job: RemoteJob): Promise<void> {
  handled.set(job.id, job.updatedAt);
  set({ jobs: state.jobs.filter((j) => j.id !== job.id) });
  const controller = syncController();
  try {
    if (job.status === 'queued') await controller.setPrintJobStatus(job.id, 'cancelled');
    else if (job.claimedBy === controller.deviceId()) await controller.setPrintJobStatus(job.id, 'cancelled');
  } catch {
    // Already taken or expired: nothing to undo.
  }
}
