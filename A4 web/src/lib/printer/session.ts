import { holdPrintFiles } from '~/lib/print-files';
import { useSyncExternalStore } from 'react';

import { DEFAULT_PAPER, HEADS, placeOptions, readPaperSetup, type PaperSetup, type PlaceOptions } from '@/lib/printer/paper';
import { loading } from '~/lib/dialog';
import { withMark } from '~/lib/page-mark';
import { createStore } from '~/lib/store';

// The rasteriser (pako) and the HTML renderer (modern-screenshot) are only needed while printing: they load on the
// first print, so the status, connect and settings code that every page shows stays small.
import type { Raster } from './encode';
import {
  ESC,
  isPageDone,
  MODELS,
  TSPL,
  canPrintIn,
  classifyReply,
  FAMILY_LABEL,
  PRINTER_FAMILIES,
  concat,
  familyFor,
  modelFor,
  pageAnswered,
  parseReport,
  statusAnswer,
  type ModelId,
  type PaperType,
  type PrinterFamily,
  type PrinterModel,
  type PrinterState,
  batteryAnswer,
} from './protocol';
import { placeOnPaper } from './place';
import type { ImageInput, PageSet } from './render';
import { PrinterError, connectBle, connectSerial, errorText, sleep, type Transport, type TransportKind, canReconnectBle, forgetBle } from './transport';
import { webBluetooth, webSerial } from './web-apis';

/* ---------- Support ---------- */

export type PrinterSupport = {
  /** Web Bluetooth (BLE GATT) is present. */
  ble: boolean;
  /** Web Serial (classic Bluetooth SPP on desktop Chrome/Edge, and USB) is present. */
  serial: boolean;
  /** Either of the above. */
  any: boolean;
  /** Both APIs need https or localhost. */
  secureContext: boolean;
  platform: 'android' | 'ios' | 'desktop';
};

export function printerSupport(): PrinterSupport {
  const ble = Boolean(webBluetooth());
  const serial = Boolean(webSerial());
  const secureContext = typeof window !== 'undefined' && window.isSecureContext;
  let platform: PrinterSupport['platform'] = 'desktop';
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) platform = 'ios';
    else if (/Android/.test(ua)) platform = 'android';
  }
  return { ble, serial, any: ble || serial, secureContext, platform };
}

/* ---------- Settings (kept in localStorage) ---------- */

export type PrinterSettings = {
  /** SDK density 0–15. The phone app uses 2 (draft), 7 (standard) and 12 (best). */
  density: number;
  /** Model to assume when the browser gives no Bluetooth name (Web Serial), or to override the name. */
  model: ModelId;
  /** A4 Lite or A4 HD: the last printer button pressed. Used when the browser gives no Bluetooth name (Web Serial). */
  family: PrinterFamily;
  /** The printer connected last, shown while none is connected. */
  last?: { name: string; label: string; family?: PrinterFamily };
  /** Label printers: the label paper. A4 printers: 'continuous' follows `paperSetup`, anything else is special paper. */
  paper: PaperType;
  /** A4 printers: roll or A4 sheets, the roll's page length, and the calibration. Read it with getPaperSetup. */
  paperSetup: PaperSetup;
  /** Paper fed once, after the last page, on continuous paper, in dots. */
  feedDots: number;
  /** 0–255; darker prints more as black. */
  threshold: number;
  dither: boolean;
};

const settingsStore = createStore<PrinterSettings>('seznik.printer.settings', {
  density: 7,
  model: 'A80',
  family: 'a4-lite',
  paper: 'continuous',
  paperSetup: DEFAULT_PAPER,
  feedDots: 160,
  threshold: 128,
  dither: false,
});

export const usePrinterSettings = () => settingsStore.use();
export const getPrinterSettings = () => settingsStore.get();
/** The saved paper setup, with anything missing or damaged replaced by the defaults (settings saved before it existed). */
export const getPaperSetup = () => readPaperSetup(settingsStore.get().paperSetup);
export const usePaperSetup = () => readPaperSetup(settingsStore.use().paperSetup);
export function setPaperSetup(patch: Partial<PaperSetup>) {
  setPrinterSettings({ paperSetup: readPaperSetup({ ...getPaperSetup(), ...patch }) });
}
export function setPrinterSettings(patch: Partial<PrinterSettings>) {
  settingsStore.set((previous) => ({ ...previous, ...patch }));
  // A model change applies to the open connection too.
  if (patch.model && link && link.transport.kind === 'serial') {
    link.model = MODELS[patch.model];
    update({ device: deviceOf(link) });
  }
  if (patch.family && link && link.transport.kind === 'serial') {
    link.family = patch.family;
    const device = deviceOf(link);
    settingsStore.set((previous) => ({ ...previous, last: { name: device.name, label: device.modelLabel, family: patch.family } }));
    update({ device });
  }
}

/* ---------- Session state ---------- */

export type PrinterStatus = 'unsupported' | 'idle' | 'connecting' | 'connected' | 'printing' | 'error';

export type PrinterDevice = {
  name: string;
  model: ModelId;
  /** A4 Lite or A4 HD, from the Bluetooth name (or the printer button pressed, on Web Serial). */
  family?: PrinterFamily;
  /** "A4 Lite", "A4 HD" or "Label printer". */
  modelLabel: string;
  transport: TransportKind;
};

export type PrintProgress = {
  /** 1-based. */
  page: number;
  pages: number;
  copy: number;
  copies: number;
  /** 'waiting': A4 sheets, the next one is not in yet. */
  phase: 'preparing' | 'waiting' | 'cooling' | 'sending' | 'printing';
  /** 0–1 across the whole job. */
  fraction: number;
};

export type PrinterSnapshot = {
  status: PrinterStatus;
  device?: PrinterDevice;
  error?: string;
  progress?: PrintProgress;
  /** Stop was pressed: the page that started is being finished. */
  cancelling?: boolean;
  /** Which try to connect this is, from 2: the first one needs no words. */
  tries?: { turn: number; of: number };
  /** Battery in percent, when the printer tells. */
  battery?: number;
  /** The battery has been asked at least once on this connection. */
  batteryAsked?: boolean;
  /** The printer itself says its battery is nearly empty. */
  batteryLow?: boolean;
  /** This print shows no print window (calibration has its own). */
  quiet?: boolean;
  /** A print of several pages that ended early: `next` of `total` comes next. */
  unfinished?: { next: number; total: number; why: 'part' | 'stopped' | 'fault'; message?: string };
  /** The print that just ended well: its pages, for a few seconds. */
  finished?: { pages: number };
};

const listeners = new Set<() => void>();
let snapshot: PrinterSnapshot | null = null;

function current(): PrinterSnapshot {
  if (!snapshot) snapshot = { status: printerSupport().any ? 'idle' : 'unsupported' };
  return snapshot;
}

function update(patch: Partial<PrinterSnapshot>) {
  snapshot = { ...current(), ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** `{ status, device?, error?, progress? }`, re-rendering when it changes. */
export function usePrinter(): PrinterSnapshot {
  return useSyncExternalStore(subscribe, current, current);
}

export const getPrinter = current;
/** Called on every change of the snapshot, outside React. Returns stop. */
export const onPrinterChange = subscribe;

/* ---------- Connection ---------- */

type Link = {
  transport: Transport;
  model: PrinterModel;
  family?: PrinterFamily;
  /** Whether the printer has sent anything yet. If it never does, replies are not reaching us. */
  heard: boolean;
  /** TSPL: when the next label may be sent. */
  tsplReadyAt: number;
  offs: (() => void)[];
  /** When the battery was asked last. */
  batteryAt: number;
  /** The battery is being asked right now: nothing else may talk to the printer until that is over. */
  reading?: Promise<number | undefined>;
};

/** A print that can go on after a fault, a stop, or the first pages of it. */
type Job = { html?: string; makePages: (active: Link) => Promise<PageSet>; options: PrintOptions; from: number; until?: number; release: () => void };
let unfinishedJob: Job | null = null;
let finishedTimer: ReturnType<typeof setTimeout> | undefined;

let link: Link | null = null;
let printing: AbortController | null = null;
let connecting = false;

function deviceOf(value: Link): PrinterDevice {
  return {
    name: value.transport.name ?? value.model.label,
    model: value.model.id,
    family: value.family,
    modelLabel: value.family ? FAMILY_LABEL[value.family] : value.model.label,
    transport: value.transport.kind,
  };
}

export type ConnectOptions = {
  /** Which model the printer is. Default: from its Bluetooth name, or the saved setting on Web Serial. */
  model?: ModelId;
  /** BLE: list every nearby device, not just names that look like Seznik printers. */
  anyDevice?: boolean;
  /** The printer button pressed: A4 Lite or A4 HD. BLE lists only that printer's names; Web Serial assumes it. */
  family?: PrinterFamily;
  /** BLE: open the printer picked last again, without the browser's list. */
  again?: boolean;
};

/** The printer picked last can be opened again without the browser's list. */
export const canConnectAgain = () => printerSupport().ble && canReconnectBle();

/**
 * Opens the browser's device chooser and connects. Must be called from a click or tap.
 * `kind` defaults to BLE where the browser has it, else Web Serial.
 */
export async function connectPrinter(kind?: TransportKind, options: ConnectOptions = {}): Promise<PrinterDevice> {
  const support = printerSupport();
  const chosen: TransportKind = kind ?? (support.ble ? 'ble' : 'serial');
  if (printing) throw new PrinterError('The printer is still printing.');
  // A second click before the page redraws: the first one's chooser is already open.
  if (connecting) throw new PrinterError('Already connecting.', 'cancelled');
  if (!(chosen === 'ble' ? support.ble : support.serial)) {
    const error = new PrinterError(
      chosen === 'ble' ? 'This browser has no Web Bluetooth.' : 'This browser has no Web Serial.',
      'unsupported'
    );
    update({ error: error.message });
    throw error;
  }

  connecting = true;
  try {
    return await openPrinter(chosen, options);
  } finally {
    connecting = false;
  }
}

/** Connects if no printer is connected yet, the way this device reaches it. Must be called from a click or tap. */
export async function ensureConnected(): Promise<void> {
  if (link) return;
  const support = printerSupport();
  if (canConnectAgain()) {
    try {
      return void (await connectPrinter('ble', { again: true, family: settingsStore.get().family }));
    } catch (error) {
      forgetBle();
      throw error;
    }
  }
  // Computers reach the printer as a paired Bluetooth serial port; Android Chrome only has Web Bluetooth.
  if (!(support.platform === 'desktop' && support.serial)) return void (await connectPrinter());
  // A serial port has no name, and the two printers need different page widths: ask which one it is.
  const { choose } = await import('~/lib/dialog');
  const used = settingsStore.get().last?.family;
  const family = await choose<PrinterFamily>({
    title: 'Which printer is it?',
    message: 'The page is made for the printer you choose. The name is on the printer.',
    options: [...PRINTER_FAMILIES]
      .sort((a, b) => Number(b === used) - Number(a === used))
      .map((value) => ({ value, label: FAMILY_LABEL[value], hint: value === used ? 'Used last' : undefined })),
  });
  if (!family) throw new PrinterError('No printer was chosen.', 'cancelled');
  await connectPrinter('serial', { family });
}

async function openPrinter(chosen: TransportKind, options: ConnectOptions): Promise<PrinterDevice> {
  await disconnectPrinter();
  update({ status: 'connecting', error: undefined, device: undefined, progress: undefined, tries: undefined, battery: undefined, batteryAsked: undefined, batteryLow: undefined });
  try {
    if (options.family) settingsStore.set((previous) => ({ ...previous, family: options.family as PrinterFamily, model: 'A80' }));
    const transport = chosen === 'ble' ? await connectBle({ anyDevice: options.anyDevice, family: options.family, again: options.again, onTry: (turn, of) => update({ tries: turn > 1 ? { turn, of } : undefined }) }) : await connectSerial();
    // Both Seznik A4 printers use the A80 command set; the name (or the button pressed) says which one it is.
    // "Show every device" can pick another model than the button says: a TEJ or label printer keeps its own command set.
    const known = modelFor(transport.name).id;
    const family =
      familyFor(transport.name) ??
      (transport.kind === 'serial' ? (options.family ?? settingsStore.get().family) : known === 'Y50' ? undefined : options.family);
    const model = MODELS[options.model ?? (transport.kind === 'serial' ? settingsStore.get().model : family ? 'A80' : known)];
    const next: Link = { transport, model, family, heard: false, tsplReadyAt: 0, offs: [], batteryAt: 0 };
    next.offs.push(
      transport.onData(() => {
        next.heard = true;
      }),
      transport.onDisconnect(() => {
        if (link !== next) return;
        // A print in progress hears this too and fails with the reason. Closing frees the port for the next connect.
        dropLink(next);
        update({ status: 'idle', device: undefined, progress: undefined, error: 'The printer disconnected.' });
      })
    );
    link = next;
    const device = deviceOf(next);
    settingsStore.set((previous) => ({ ...previous, family: family ?? previous.family, last: { name: device.name, label: device.modelLabel, family } }));
    update({ status: 'connected', device, error: undefined, tries: undefined });
    void readBattery(next);
    watchBattery(next);
    return device;
  } catch (error) {
    const cancelled = error instanceof PrinterError && error.code === 'cancelled';
    update({ status: cancelled ? 'idle' : 'error', tries: undefined, error: cancelled ? undefined : errorText(error, 'Could not connect.') });
    throw error instanceof PrinterError ? error : new PrinterError(errorText(error, 'Could not connect.'), 'connection');
  }
}

function dropLink(active: Link) {
  if (link === active) link = null;
  active.offs.forEach((off) => off());
  void active.transport.close().catch(() => undefined);
}

export async function disconnectPrinter(): Promise<void> {
  printing?.abort();
  const closing = link;
  link = null;
  if (closing) {
    closing.offs.forEach((off) => off());
    await closing.transport.close().catch(() => undefined);
  }
  const status = current().status;
  if (status !== 'unsupported') update({ status: printerSupport().any ? 'idle' : 'unsupported', device: undefined, progress: undefined });
}

/* ---------- Printing ---------- */

export type PrintOptions = {
  /** SDK density 0–15 (1–4 light, 5–9 normal, 10–15 dark). Default: the saved setting. */
  density?: number;
  /** 1–99. Copies are collated. Default 1. */
  copies?: number;
  /** Floyd–Steinberg dithering, for photos. Default: the saved setting. */
  dither?: boolean;
  /** 1–254. Default: the saved setting (128). */
  threshold?: number;
  /** Special paper for this job (labels, black mark, tattoo): printed as it is, without the paper setup. */
  paper?: PaperType;
  /** A4 printers: use this paper setup instead of the saved one. */
  paperSetup?: PaperSetup;
  /** Plans and posters that are joined together: never shrink a page to fit the paper. */
  keepScale?: boolean;
  /** Continuous paper: dots fed after the last page. */
  feedDots?: number;
  /** Label printers, images only: cut a long image into labels this long. */
  labelLengthMm?: number;
  onProgress?: (progress: PrintProgress) => void;
  signal?: AbortSignal;
  /** Nobody is there to answer (far print): no question about the battery. */
  unattended?: boolean;
  /** No print window: the caller shows its own. */
  quiet?: boolean;
};

/** The connected printer's model with its own print head: 203 dpi on the A4 Lite, 300 dpi on the A4 HD. */
function headModel({ model, family }: Link): PrinterModel {
  if (family !== 'a4-hd' || model.language === 'tspl') return model;
  return { ...model, dotsPerMm: HEADS['a4-hd'].dotsPerMm, pageWidthDots: HEADS['a4-hd'].widthDots };
}

function requireLink(): Link {
  if (!link) throw new PrinterError('Connect the printer first.', 'connection');
  if (printing) throw new PrinterError('The printer is still printing.');
  return link;
}

/** Renders the HTML on A4 (honouring its @page margins and page breaks) and prints every page. */
export async function printHtmlToPrinter(html: string, options: PrintOptions = {}): Promise<void> {
  requireLink();
  return startJob({ html, options, from: 1, release: holdPrintFiles(html), makePages: async (active) => (await import('./render')).htmlPages(withMark(html), headModel(active)) });
}

/** Prints an image or canvas scaled to the paper width (A4-high pages on the A80 and Y50). */
export async function printImageToPrinter(image: ImageInput, options: PrintOptions = {}): Promise<void> {
  requireLink();
  return startJob({ options, from: 1, release: () => undefined, makePages: async (active) => (await import('./render')).imagePages(image, headModel(active), { labelLengthMm: options.labelLengthMm }) });
}

function startJob(job: Job) {
  dropUnfinished();
  return runJob(requireLink(), job);
}

/** Prints the pages an unfinished print still has. Connects first if needed, so call it from a click or tap. */
export async function continuePrint(): Promise<void> {
  const job = unfinishedJob;
  if (!job) return;
  await ensureConnected();
  if (unfinishedJob !== job) return;
  return runJob(requireLink(), job);
}

/** Forgets the pages that were not printed. */
export function dropUnfinished() {
  unfinishedJob?.release();
  unfinishedJob = null;
  if (current().unfinished) update({ unfinished: undefined });
}

export function closeFinished() {
  clearTimeout(finishedTimer);
  if (current().finished) update({ finished: undefined });
}

/** The printer's own built-in self-test page. */
export async function printSelfTest(): Promise<void> {
  const active = requireLink();
  await active.reading;
  await active.transport.write(active.model.language === 'tspl' ? TSPL.selfTest : ESC.selfTest);
}

/** What paper a job prints on, and how its pages are placed (null: as rendered). */
function paperFor(model: PrinterModel, options: PrintOptions, saved: PaperType): { paper: PaperType; place: PlaceOptions | null; sheets: boolean } {
  if (model.language === 'tspl') return { paper: options.paper ?? saved, place: null, sheets: false };
  const special = options.paper ?? (options.paperSetup ? 'continuous' : saved);
  if (special !== 'continuous') return { paper: special, place: null, sheets: false };
  const setup = options.paperSetup ?? getPaperSetup();
  const place = { ...placeOptions(options.paper ? { ...setup, kind: 'roll' } : setup), keepScale: options.keepScale };
  // Black mark sheets are joined: no paper means the pack is empty, not that the next sheet is due.
  const paper = ({ roll: 'continuous', sheet: 'gap', mark: 'blackmark' } as const)[place.kind];
  return { paper, place, sheets: place.kind === 'sheet' };
}

type Payload = { raster: Raster; data: Uint8Array };

/** Below this the printer may switch off before a long print is out. */
export const LOW_BATTERY = 30;
/** Pages offered when the battery is low. */
const FEW_PAGES = 10;
/** A hot print head: how often to look, and when to give up. */
const COOL_POLL_MS = 5000;
const COOL_MAX_MS = 15 * 60_000;

/** Reads the battery, asking again before believing a low one. Printers that do not tell leave it empty. */
function readBattery(active: Link): Promise<number | undefined> {
  active.reading ??= askBattery(active).finally(() => {
    active.reading = undefined;
  });
  return active.reading;
}

/** Keeps the battery on screen true: asked again every minute while nothing prints and somebody is looking. */
const BATTERY_EVERY_MS = 60_000;
function watchBattery(active: Link) {
  const look = () => {
    if (link === active && !printing && !document.hidden && Date.now() - active.batteryAt >= BATTERY_EVERY_MS - 1000) void readBattery(active);
  };
  const timer = setInterval(look, BATTERY_EVERY_MS);
  document.addEventListener('visibilitychange', look);
  active.offs.push(() => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', look);
  });
}

async function askBattery(active: Link): Promise<number | undefined> {
  if (active.model.language === 'tspl') return undefined;
  const never = new AbortController().signal;
  try {
    let value: number | undefined;
    // Right after connecting a printer is often quiet for a few seconds.
    const tries = active.batteryAt || printing ? 1 : 4;
    for (let i = 0; i < tries && value === undefined && link === active; i++) {
      if (i) await sleep(900, never);
      if (i && printing) break;
      value = (await ask(active, ESC.battery, batteryAnswer, 1200, never, false)) ?? undefined;
    }
    if (value !== undefined && value < LOW_BATTERY && link === active) value = Math.max(value, (await ask(active, ESC.battery, batteryAnswer, 1200, never, false)) ?? value);
    if (link !== active) return undefined;
    active.batteryAt = Date.now();
    // One missed answer does not take away what it said a minute ago.
    update({ battery: value ?? current().battery, batteryAsked: true });
    return value;
  } catch {
    return undefined;
  }
}

/** Low battery: charge it, print a few pages now, or go on. Returns the last page to print, or null to stop. */
async function askLowBattery(battery: number, from: number, total: number): Promise<number | null> {
  const left = total - from + 1;
  const { choose } = await import('~/lib/dialog');
  const answer = await choose<'charge' | 'few' | 'all'>({
    title: `Printer battery is at ${battery}%`,
    message:
      left > FEW_PAGES
        ? `${left} pages need more battery than this. Plug the printer in first, or print fewer pages now.`
        : 'The printer may switch off before the page is out. Plug it in first if you can.',
    options: [
      { value: 'charge', label: 'I will charge it first' },
      ...(left > FEW_PAGES ? [{ value: 'few' as const, label: `Print ${FEW_PAGES} pages now`, hint: 'The rest can be printed after charging' }] : []),
      { value: 'all', label: left > 1 ? `Print all ${left} pages anyway` : 'Print anyway' },
    ],
  });
  if (answer === 'all') return total;
  return answer === 'few' ? from + FEW_PAGES - 1 : null;
}

/** Keeps the computer or phone awake while it prints. Returns stop. */
function stayAwake(): () => void {
  type Lock = { release(): Promise<void> };
  const wake = (navigator as Navigator & { wakeLock?: { request(kind: 'screen'): Promise<Lock> } }).wakeLock;
  if (!wake) return () => undefined;
  let lock: Lock | null = null;
  let over = false;
  const take = () => {
    // The browser takes it away whenever the tab is hidden.
    if (over || document.hidden) return;
    wake.request('screen').then(
      (value) => {
        if (over) void value.release().catch(() => undefined);
        else lock = value;
      },
      () => undefined
    );
  };
  take();
  document.addEventListener('visibilitychange', take);
  return () => {
    over = true;
    document.removeEventListener('visibilitychange', take);
    void lock?.release().catch(() => undefined);
  };
}

async function runJob(active: Link, work: Job) {
  const { options } = work;
  const controller = new AbortController();
  printing = controller;
  const outer = options.signal;
  const onOuterAbort = () => {
    controller.abort();
    update({ cancelling: true });
  };
  // Closing the tab mid-page leaves half a page out and the printer waiting for the rest.
  const onLeave = (event: BeforeUnloadEvent) => event.preventDefault();
  window.addEventListener('beforeunload', onLeave);
  if (outer?.aborted) controller.abort();
  outer?.addEventListener('abort', onOuterAbort, { once: true });
  const signal = controller.signal;
  const model = headModel(active);

  const saved = settingsStore.get();
  const { paper, place, sheets } = paperFor(model, options, saved.paper);
  const settings = {
    density: options.density ?? saved.density,
    dither: options.dither ?? saved.dither,
    threshold: options.threshold ?? saved.threshold,
    paper,
    place,
    feedDots: options.feedDots ?? (saved.feedDots === 80 ? 160 : saved.feedDots), // 80 was the old default: too short to tear off
  };
  const copies = Math.max(1, Math.min(99, Math.round(options.copies ?? 1)));
  let pages: PageSet | null = null;
  /** The page being worked on, counted over all copies, and all there are. */
  let job = 0;
  let total = 0;
  const awake = stayAwake();

  const report = (progress: PrintProgress) => {
    update({ progress });
    options.onProgress?.(progress);
  };

  closeFinished();
  update({ status: 'printing', error: undefined, progress: undefined, cancelling: false, unfinished: undefined, batteryLow: undefined, quiet: options.quiet });
  try {
    report({ page: 1, pages: 1, copy: 1, copies, phase: 'preparing', fraction: 0 });
    await active.reading;
    const battery = work.from === 1 && active.batteryAt && Date.now() - active.batteryAt < 60_000 ? current().battery : await readBattery(active);
    pages = await work.makePages(active);
    const encode = await import('./encode');
    const { escPageJob, labelHeightMm, tsplLabelJob } = encode;
    if (signal.aborted) throw new PrinterError('Printing was cancelled.', 'cancelled');
    if (pages.count < 1) throw new PrinterError('There is nothing to print.');
    total = pages.count * copies;
    const cache = new Map<number, Payload>();
    let until = total;
    job = work.from;
    if (battery !== undefined && battery < LOW_BATTERY && !options.unattended && !options.quiet) {
      // The question stands alone: the print window comes back with the answer.
      update({ quiet: true });
      const answer = await askLowBattery(battery, work.from, total);
      update({ quiet: false });
      if (answer === null || signal.aborted) throw new PrinterError('Printing was cancelled.', 'cancelled');
      until = Math.min(total, answer);
    }
    job = 0;

    for (let copy = 1; copy <= copies; copy++) {
      for (let page = 0; page < pages.count; page++) {
        job++;
        if (job < work.from) continue;
        if (job > until) break;
        const at = (phase: PrintProgress['phase'], within: number) =>
          report({ page: page + 1, pages: pages?.count ?? 1, copy, copies, phase, fraction: Math.min(1, (job - 1 + within) / total) });

        at('preparing', 0);
        let payload = cache.get(page);
        if (!payload) {
          payload = await preparePage(encode, pages, page, model, settings);
          // A long document is drawn again for each copy: all its pages at once would fill the memory.
          if (copies > 1 && pages.count <= 20) cache.set(page, payload);
        }
        // Stop works between pages only: the printer has been told how many bytes the page has, so a page cut short
        // would swallow the start of the next print.
        if (signal.aborted) throw new PrinterError('Printing was cancelled.', 'cancelled');

        if (model.language === 'tspl') {
          await sleep(Math.max(0, active.tsplReadyAt - Date.now()), signal);
          const bytes = tsplLabelJob(model, payload.raster, payload.data, { paper: settings.paper, density: settings.density });
          await sendPage(active, bytes, (sent) => at('sending', 0.1 + (0.85 * sent) / bytes.length));
          // TSPL printers send no "done"; space the labels out like the vendor demo.
          active.tsplReadyAt = Date.now() + Math.max(labelHeightMm(model, payload.raster) * 30, 8000);
          at('printing', 1);
          continue;
        }

        // A80 / Y50: status, then the page, then wait for the printer to say the page is out.
        let status = await askStatus(active, signal);
        let lineUp = false;
        // Loose sheets: "no paper" means the next one is not in yet. Asked twice, because the end of the last sheet can
        // still be reporting itself (FF 01).
        if (sheets && status === 'no-paper') status = await askStatus(active, signal);
        if (sheets && status === 'no-paper') {
          at('waiting', 0);
          status = await nextSheet(active, job > 1, signal, Boolean(options.quiet));
          lineUp = true;
        }
        // Many dark pages in a row heat the print head. It cools by itself: wait, and go on.
        if (status === 'overheated') {
          at('cooling', 0);
          const giveUp = Date.now() + COOL_MAX_MS;
          while (status === 'overheated' && Date.now() < giveUp) {
            await sleep(COOL_POLL_MS, signal);
            status = await askStatus(active, signal);
          }
        }
        if (status !== null && (status === 'low-battery') !== Boolean(current().batteryLow)) update({ batteryLow: status === 'low-battery' });
        if (status !== null && !canPrintIn(status)) throw new PrinterError(stateMessage(status));
        // A printer that has answered before is only busy (feeding, waking up, taking a sheet): send the page, its own
        // reports decide. A serial port that never carried a reply is off or another port, and the page would be lost.
        if (status === null && !active.heard && active.transport.kind === 'serial') {
          throw new PrinterError('The printer did not answer. Check that it is on and that you picked its port, then connect again.', 'timeout');
        }

        const last = job === until;
        const bytes = escPageJob(model, payload.raster, payload.data, {
          paper: settings.paper,
          density: heatFor(encode, payload.raster, settings.density, settings.place !== null),
          // Pages butt together at exactly A4 length; feed once, after the last page.
          feedDots: last ? Math.round((settings.feedDots * model.dotsPerMm) / 8) : 0,
          copyIndex: job,
          copies: total,
          lineUp,
        });
        const edged = settings.paper === 'gap' || settings.paper === 'blackmark';
        const started = Date.now();
        const rows = payload.raster.height;
        const done = listen<'done' | 'printed'>(
          active,
          (chunk, all) => {
            if (!pageAnswered(chunk, all, last)) return undefined;
            // Sheets and black mark: only "OK" says that the edge was found, and an answer sooner than the page can print
            // belongs to the page before.
            const atEdge = !edged || (isPageDone(all, 'gap') && Date.now() - started >= rows * 1.25);
            return atEdge ? 'done' : 'printed';
          },
          true,
          sheets
        );
        try {
          await sendPage(active, bytes, (sent) => at('sending', 0.05 + (0.75 * sent) / bytes.length));
        } catch (error) {
          done.stop();
          // "Out of paper" says more than "stopped taking data".
          throw done.problem() ?? error;
        }
        at('printing', 0.85);
        const waitMs = Math.max(payload.raster.height * 30, 10_000);
        // About as long as the page takes to print; a printer that does not say "page done" is asked after that.
        let printed = false;
        try {
          let finished = await done.wait(Math.max(payload.raster.height * 6, 6000) + (edged ? 3000 : 0));
          printed = finished === 'printed';
          if (printed && !done.sheetOut()) {
            // The picture is out, but the paper may still be moving to the edge.
            await sleep(Math.max(3000, started + rows * 3 - Date.now()), new AbortController().signal);
            finished = null;
          }
          if (finished === null && !done.sheetOut() && (await askPageOut(active, waitMs, sheets))) finished = 'done';
          // No reply at all on this link (e.g. BLE without notifications): carry on blind.
          // A loose sheet that has left the printer has no next edge to find and say "OK" for: it is printed.
          if (finished === null && !printed && active.heard && !done.sheetOut()) throw new PrinterError('The printer timed out while printing.', 'timeout');
        } catch (error) {
          if (error instanceof PrinterError && error.message === PAGE_ERROR) {
            const errorAfter = Date.now() - started;
            const marked = edged && (printed || errorAfter >= rows * 1.25);
            // The A4 HD says "ER" at the end of pages that printed well, on a plain roll too. Ask before calling it failed:
            // a page that was refused leaves the printer ready at once.
            if (!marked) {
              const seen = { busy: false };
              const out = await askPageOut(active, waitMs, sheets, seen);
              if ((seen.busy || errorAfter >= rows * 1.25) && out) {
                // On marked paper this early "ER" is about pulling back to the mark before the picture, not about its edge.
                at('printing', 1);
                continue;
              }
            }
          }
          // An error once the page has had time to print: it is out, but the paper has no mark or sheet end (a plain roll).
          const lost = edged && error instanceof PrinterError && error.message === PAGE_ERROR && (printed || Date.now() - started >= rows * 1.25);
          throw lost ? new PrinterError(edgeMessage(settings.paper === 'blackmark'), 'paper-edge') : error;
        }
        at('printing', 1);
      }
    }
    if (until < total) keepUnfinished(work, until + 1, total, 'part');
    else {
      if (unfinishedJob === work) unfinishedJob = null;
      work.release();
      if (!options.quiet) {
        update({ finished: { pages: total } });
        finishedTimer = setTimeout(closeFinished, 8000);
      }
    }
    update({ status: link === active ? 'connected' : 'idle', progress: undefined, error: undefined });
  } catch (error) {
    if (error instanceof PrinterError && error.code === 'paper-edge' && link === active) {
      // That page is out. Only the paper choice is wrong, so this is a question and not a failed print.
      if (job < total && !options.unattended) keepUnfinished(work, job + 1, total, 'fault', error.message);
      else {
        if (unfinishedJob === work) unfinishedJob = null;
        work.release();
      }
      update({ status: 'connected', progress: undefined, error: undefined });
      if (!options.unattended) void askPaperEdge(error.message, job, total);
      if (job >= total) return;
      throw error;
    }
    // Not signal.aborted: a print that broke after Stop was pressed still has to say so.
    const cancelled = error instanceof PrinterError && error.code === 'cancelled';
    const message = cancelled ? 'Printing was cancelled.' : errorText(error, 'Printing failed.');
    const connected = link === active;
    if (total > 1 && !options.unattended && !options.quiet && (!cancelled || job > 1)) keepUnfinished(work, Math.max(work.from, job), total, cancelled ? 'stopped' : 'fault', cancelled ? undefined : message);
    else {
      if (unfinishedJob === work) unfinishedJob = null;
      work.release();
    }
    update({
      // Still connected after, say, an empty roll: the next print must not ask to pick the printer again.
      status: connected ? 'connected' : 'idle',
      device: connected ? deviceOf(active) : undefined,
      progress: undefined,
      error: cancelled ? undefined : message,
    });
    throw error instanceof PrinterError ? error : new PrinterError(message, cancelled ? 'cancelled' : 'printer');
  } finally {
    awake();
    pages?.dispose();
    outer?.removeEventListener('abort', onOuterAbort);
    window.removeEventListener('beforeunload', onLeave);
    if (printing === controller) printing = null;
    update({ cancelling: false });
    // How much a long print took, for the next one.
    if (link === active && job > 1) void readBattery(active);
  }
}

const edgeMessage = (mark: boolean) => `The printer looked for ${mark ? 'a black mark' : 'the end of a sheet'} and found none.`;

/** The wrong paper is chosen, most likely: offers the plain roll, and goes on with the pages that are left. */
async function askPaperEdge(message: string, done: number, total: number) {
  const { confirm } = await import('~/lib/dialog');
  const roll = await confirm({
    title: done < total ? `${done} of ${total} pages printed` : 'Printed',
    message: `${message} If a plain roll is in the printer, choose Plain roll.`,
    confirmLabel: done < total ? `Plain roll, print the other ${total - done}` : 'Plain roll',
    cancelLabel: 'Keep this paper',
  });
  if (!roll) return;
  setPaperSetup({ kind: 'roll' });
  setPrinterSettings({ paper: 'continuous' });
  if (done < total) await continuePrint().catch(() => undefined);
}

function keepUnfinished(work: Job, next: number, total: number, why: 'part' | 'stopped' | 'fault', message?: string) {
  work.from = next;
  unfinishedJob = work;
  update({ unfinished: { next, total, why, message } });
}

/**
 * Not every printer says "page done". Asks whether it is ready until `ms` is over: ready twice in a row, or a loose sheet
 * that has left, means the page is out. Null when it never got there.
 */
async function askPageOut(active: Link, ms: number, sheets: boolean, seen?: { busy: boolean }): Promise<true | null> {
  const until = Date.now() + ms;
  const never = new AbortController().signal;
  let late = false;
  let ready = 0;
  let quiet = 0;
  const off = active.transport.onData((chunk) => {
    if (pageAnswered(chunk, chunk, false)) late = true;
  });
  try {
    while (Date.now() < until) {
      const state = await ask(active, ESC.status, statusAnswer, 1500, never, false);
      if (late || (sheets && state === 'no-paper')) return true;
      if (seen && (state === null || state === 'printing')) seen.busy = true;
      if (state === null || state === 'unknown') {
        // Nothing has ever come back on this link: carry on blind.
        if (++quiet >= 4 && !active.heard) return null;
      } else if (!canPrintIn(state)) throw new PrinterError(stateMessage(state));
      else if (state === 'printing') ready = 0;
      else if (++ready >= 2) return true;
      await sleep(1000, never);
      if (late) return true;
    }
    return null;
  } finally {
    off();
  }
}

async function askStatus(active: Link, signal: AbortSignal) {
  // A printer that is still feeding, waking up or taking a sheet is quiet for a few seconds: ask again.
  for (let i = 0; i < 4; i++) {
    const state = await ask(active, ESC.status, statusAnswer, 1500, signal, false);
    if (state !== null) return state;
  }
  return null;
}

/** Loose sheets: how long to wait for the next one, how often to look, and the time to let the printer take hold of it. */
const SHEET_WAIT_MS = 180_000;
const SHEET_POLL_MS = 1000;
const SHEET_SETTLE_MS = 1500;
/** Loose sheets: how long after the sheet's end passed the sensor to wait for "OK". */
const SHEET_OUT_MS = 8000;

/** Asks for a sheet and waits until it is in. Resolves with the printer's state then (which may be a fault). */
async function nextSheet(active: Link, another: boolean, signal: AbortSignal, quiet: boolean): Promise<PrinterState> {
  const until = Date.now() + SHEET_WAIT_MS;
  // The print window asks for the sheet itself; without one this does, on top of whatever page started the print.
  const note = !quiet ? { close() {} } : loading(another ? 'Put in the next sheet' : 'Put in a sheet', { delayMs: 0, onCancel: cancelPrint });
  try {
    while (Date.now() < until) {
      await sleep(SHEET_POLL_MS, signal);
      const status = await ask(active, ESC.status, statusAnswer, 1500, signal, false);
      if (status === null || status === 'no-paper') continue;
      note.close();
      if (canPrintIn(status)) await sleep(SHEET_SETTLE_MS, signal);
      return status;
    }
    throw new PrinterError('No sheet was put in. Put in a sheet, then print again.');
  } finally {
    note.close();
  }
}

/**
 * A4 printers: moves the paper to its next gap or black mark and up to the tear bar by printing a short blank page. Every
 * printed page ends that way; the same commands sent without a page did nothing for testers. True when the printer
 * confirmed it, false when it did not say.
 */
export async function findSheetEdge(): Promise<boolean> {
  const active = requireLink();
  if (active.model.language === 'tspl') throw new PrinterError('This is only for the A4 printers.');
  const controller = new AbortController();
  printing = controller;
  update({ status: 'printing', error: undefined, progress: undefined, cancelling: false });
  let problem: string | undefined;
  try {
    await active.reading;
    const mark = getPaperSetup().kind === 'mark';
    const { compressRaster, escPageJob } = await import('./encode');
    const state = await askStatus(active, controller.signal);
    if (state !== null && !canPrintIn(state)) throw new PrinterError(stateMessage(state));
    const rowBytes = Math.ceil(headModel(active).pageWidthDots / 8);
    const blank = { width: rowBytes * 8, height: 64, rowBytes, bits: new Uint8Array(rowBytes * 64) };
    const bytes = escPageJob(active.model, blank, compressRaster(active.model, blank), { paper: mark ? 'blackmark' : 'gap', density: null, feedDots: 0, copyIndex: 1, copies: 1, search: true });
    const done = listen(active, (chunk, all) => (isPageDone(all, 'gap') ? true : undefined), true, !mark);
    try {
      await sendPage(active, bytes, () => undefined);
    } catch (error) {
      done.stop();
      throw done.problem() ?? error;
    }
    // Nothing may be asked while the paper moves: a question stops it half way.
    const found = await done.wait(20_000, controller.signal);
    if (found === true || done.sheetOut()) return true;
    // Ready again, but it never said that it found the edge.
    await askPageOut(active, 20_000, !mark);
    return false;
  } catch (error) {
    if (!(error instanceof PrinterError && error.code === 'cancelled')) problem = errorText(error, 'The printer did not take the command.');
    throw error;
  } finally {
    if (printing === controller) printing = null;
    const connected = link === active;
    update({ status: connected ? 'connected' : 'idle', device: connected ? deviceOf(active) : undefined, error: problem, cancelling: false });
  }
}

/** Stops the print in progress once the page that has started is out. */
export function cancelPrint() {
  if (!printing || printing.signal.aborted) return;
  printing.abort();
  update({ cancelling: true });
}

/** Sends a whole page. If it breaks off, the printer is left waiting for the rest, so the link cannot be used again. */
async function sendPage(active: Link, bytes: Uint8Array, onSent: (sent: number) => void) {
  try {
    await active.transport.write(bytes, { onSent });
  } catch (error) {
    dropLink(active);
    throw error;
  }
}

async function preparePage(
  { toRaster, compressRaster }: typeof import('./encode'),
  pages: PageSet,
  index: number,
  model: PrinterModel,
  settings: { dither: boolean; threshold: number; place: PlaceOptions | null }
): Promise<Payload> {
  const page = await pages.render(index);
  const canvas = settings.place ? placeOnPaper(page, settings.place, model.dotsPerMm) : page;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new PrinterError('Canvas is not available.');
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  // Free the page canvas's memory straight away (large on the A80).
  canvas.width = 0;
  canvas.height = 0;
  const raster = toRaster(pixels, { dither: settings.dither, threshold: settings.threshold, clear: settings.place !== null });
  return { raster, data: compressRaster(model, raster) };
}

/* ---------- Replies ---------- */

const PAGE_ERROR = 'The printer reported an error.';

/** Heat for one page. Pages without a place on the paper (tattoo) keep the heat they were given. */
function heatFor(encode: typeof import('./encode'), raster: Raster, density: number | null, placed: boolean) {
  if (!placed || density === null) return density;
  return encode.safeDensity(raster, density);
}

function stateMessage(state: PrinterState) {
  switch (state) {
    case 'cover-open':
      return 'The paper cover is open.';
    case 'no-paper':
      return 'The printer is out of paper.';
    case 'overheated':
      return 'The print head is too hot. Let it cool, then try again.';
    default:
      return 'The printer is not ready.';
  }
}

/** Fails a wait on "ER" replies and, while a page prints, on paper / cover / heat reports. */
function replyProblem(chunk: Uint8Array, duringPage: boolean): PrinterError | null {
  if (classifyReply(chunk) === 'error') return new PrinterError(PAGE_ERROR);
  if (!duringPage) return null;
  const report = parseReport(chunk);
  if (report === 'no-paper' || report === 'cover-open' || report === 'overheated') return new PrinterError(stateMessage(report));
  return null;
}

/**
 * Starts collecting replies now (before the command is sent, so a fast answer is not missed).
 * `test` gets each chunk and everything so far; the first non-undefined result wins.
 * With `looseSheet`, "no paper" is the end of the sheet being printed passing the sensor, not a fault: the wait then
 * goes on for SHEET_OUT_MS.
 */
function listen<T>(active: Link, test: (chunk: Uint8Array, all: Uint8Array) => T | undefined, duringPage: boolean, looseSheet = false) {
  let all = new Uint8Array(0);
  let outcome: { value: T } | { error: PrinterError } | null = null;
  let wake: (() => void) | null = null;
  let outAt = 0;
  let sheetLeft: (() => void) | null = null;
  const off = active.transport.onData((chunk) => {
    if (outcome) return;
    all = concat([all, chunk]);
    if (looseSheet && parseReport(chunk) === 'no-paper') {
      if (!outAt) {
        outAt = Date.now();
        sheetLeft?.();
      }
      return;
    }
    const problem = replyProblem(chunk, duringPage);
    if (problem) outcome = { error: problem };
    else {
      const value = test(chunk, all);
      if (value !== undefined) outcome = { value };
    }
    if (outcome) wake?.();
  });
  const offGone = active.transport.onDisconnect(() => {
    if (!outcome) outcome = { error: new PrinterError('The printer disconnected.', 'connection') };
    wake?.();
  });
  const stop = () => {
    off();
    offGone();
  };
  return {
    stop,
    /** Loose sheet: its end has passed the paper sensor. */
    sheetOut: () => outAt > 0,
    /** The fault the printer reported so far, if any. */
    problem: () => (outcome && 'error' in outcome && outcome.error.code === 'printer' ? outcome.error : null),
    /** The result, or null if nothing matched within `ms`. */
    async wait(ms: number, signal?: AbortSignal): Promise<T | null> {
      try {
        if (!outcome) {
          await new Promise<void>((resolve, reject) => {
            let timer = setTimeout(finish, outAt ? SHEET_OUT_MS : ms);
            sheetLeft = () => {
              clearTimeout(timer);
              timer = setTimeout(finish, SHEET_OUT_MS);
            };
            function finish() {
              clearTimeout(timer);
              signal?.removeEventListener('abort', onAbort);
              resolve();
            }
            function onAbort() {
              clearTimeout(timer);
              reject(new PrinterError('Printing was cancelled.', 'cancelled'));
            }
            wake = finish;
            signal?.addEventListener('abort', onAbort, { once: true });
          });
        }
        const result = outcome as { value: T } | { error: PrinterError } | null;
        if (!result) return null;
        if ('error' in result) throw result.error;
        return result.value;
      } finally {
        stop();
      }
    },
  };
}

async function ask<T>(
  active: Link,
  command: Uint8Array,
  test: (chunk: Uint8Array, all: Uint8Array) => T | undefined,
  ms: number,
  signal: AbortSignal,
  duringPage: boolean
) {
  const reply = listen(active, test, duringPage);
  try {
    await active.transport.write(command, { signal });
  } catch (error) {
    reply.stop();
    throw error;
  }
  return reply.wait(ms, signal);
}
