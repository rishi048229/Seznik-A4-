import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { AppState } from 'react-native';
import { useSyncExternalStore } from 'react';

import { printer } from '@/lib/printer';
import { loadPrintSettings } from '@/lib/printer/settings';
import type { PrintJob as RemoteJob, PrintJobHint } from '@/lib/sync/core';
import { syncController } from '@/lib/sync/manager';
import { thermalPrinter } from 'thermal-printer';

/**
 * Print from anywhere, phone side. While the app is open and Cloud is on, jobs sent from the website or another
 * phone show up here; the person taps Print (or turns on auto-print), and the result goes back to the sender.
 */

export type InboxState = {
  /** Cloud on, signed in, plan includes it. Everything is hidden otherwise. */
  available: boolean;
  /** Jobs waiting for this phone, oldest first. */
  jobs: RemoteJob[];
  /** The job being printed right now, if any. */
  active: { id: string; step: 'downloading' | 'printing' } | null;
  autoPrint: boolean;
};

const AUTO_KEY = 'a4.remotePrint.auto.v1';

let state: InboxState = { available: false, jobs: [], active: null, autoPrint: false };
const listeners = new Set<() => void>();
/** Jobs the person dismissed or that failed here: never offered again in this session. */
const handled = new Set<string>();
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

/** Starts listening. Called once from the root layout; safe to call again. */
export function startRemotePrintInbox() {
  if (started) return;
  started = true;
  const controller = syncController();
  AsyncStorage.getItem(AUTO_KEY)
    .then((v) => set({ autoPrint: v === '1' }))
    .catch(() => undefined);
  controller.onPrintJob((hint: PrintJobHint) => {
    // A job finished elsewhere (another phone took it, or the sender cancelled it): drop it from the list now.
    if (hint.id && hint.status && hint.status !== 'queued') set({ jobs: state.jobs.filter((j) => j.id !== hint.id || j.claimedBy === controller.deviceId()) });
    void refresh();
  });
  controller.subscribe(() => {
    const available = controller.canPrintRemotely();
    if (available !== state.available) {
      set({ available, jobs: available ? state.jobs : [] });
      if (available) void refresh();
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
        const jobs = await controller.incomingPrintJobs();
        const waiting = jobs.filter((j) => !handled.has(j.id) && (j.status === 'queued' || j.claimedBy === controller.deviceId())).sort((a, b) => a.createdAt - b.createdAt);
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

export async function setAutoPrint(on: boolean) {
  set({ autoPrint: on });
  await AsyncStorage.setItem(AUTO_KEY, on ? '1' : '0').catch(() => undefined);
  if (on) maybeAutoPrint();
}

function maybeAutoPrint() {
  if (!state.autoPrint || state.active || !thermalPrinter.isConnected()) return;
  const next = state.jobs.find((j) => j.status === 'queued');
  if (next) void printRemoteJob(next).catch(() => undefined);
}

function folder() {
  const dir = new Directory(Paths.cache, 'remote-print');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/**
 * Takes the job, downloads its PDF and prints it with this phone's document settings (copies from the sender).
 * Reports printing / done / failed back. Throws a plain-language Error when it could not print.
 */
export async function printRemoteJob(job: RemoteJob): Promise<void> {
  const controller = syncController();
  if (state.active) throw new Error('Another job is printing. Wait for it to finish.');
  if (!thermalPrinter.isConnected()) throw new Error('Connect your printer first. Open Connect and tap it.');
  set({ active: { id: job.id, step: 'downloading' } });
  let claimed = false;
  try {
    const taken = await controller.setPrintJobStatus(job.id, 'received');
    claimed = true;
    const bytes = await controller.printJobPdf(taken);
    const file = new File(folder(), `${job.id}.pdf`);
    if (!file.exists) file.create();
    await file.write(bytes);
    await controller.setPrintJobStatus(job.id, 'printing');
    set({ active: { id: job.id, step: 'printing' } });
    const settings = await loadPrintSettings('document', { copies: Math.max(1, Math.min(20, taken.copies)) });
    await printer.print(
      {
        id: `remote-${job.id}`,
        title: job.title,
        kind: 'document',
        uriOrHtml: file.uri,
        copies: settings.copies,
        orientation: settings.orientation,
        pageRange: 'all',
        mirrored: settings.mirrored,
        createdAt: Date.now(),
        status: 'queued',
      },
      { ...settings, pageRange: 'all' },
    );
    await controller.setPrintJobStatus(job.id, 'done').catch(() => undefined);
    handled.add(job.id);
    try {
      file.delete();
    } catch {
      // The cache is cleaned by the system anyway.
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not print';
    if (claimed) {
      handled.add(job.id);
      await controller.setPrintJobStatus(job.id, 'failed', message).catch(() => undefined);
    }
    throw error instanceof Error ? error : new Error(message);
  } finally {
    set({ active: null, jobs: state.jobs.filter((j) => j.id !== job.id) });
    void refresh();
  }
}

/** Not printing this one: the sender sees "Dismissed on the phone". */
export async function dismissRemoteJob(job: RemoteJob): Promise<void> {
  handled.add(job.id);
  set({ jobs: state.jobs.filter((j) => j.id !== job.id) });
  const controller = syncController();
  try {
    if (job.status === 'queued') await controller.setPrintJobStatus(job.id, 'cancelled');
    else if (job.claimedBy === controller.deviceId()) await controller.setPrintJobStatus(job.id, 'cancelled');
  } catch {
    // Already taken or expired: nothing to undo.
  }
}
