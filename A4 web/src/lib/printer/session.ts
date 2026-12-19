import { useSyncExternalStore } from 'react';

import { createStore } from '~/lib/store';

import { compressRaster, escPageJob, labelHeightMm, toRaster, tsplLabelJob, type Raster } from './encode';
import {
  ESC,
  MODELS,
  TSPL,
  canPrintIn,
  classifyReply,
  concat,
  isPageDone,
  modelFor,
  parseReport,
  parseStatus,
  type ModelId,
  type PaperType,
  type PrinterModel,
  type PrinterState,
} from './protocol';
import { htmlPages, imagePages, type ImageInput, type PageSet } from './render';
import { PrinterError, connectBle, connectSerial, errorText, sleep, type Transport, type TransportKind } from './transport';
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
  paper: PaperType;
  /** Paper fed after each page on continuous paper, in dots. */
  feedDots: number;
  /** 0–255; darker prints more as black. */
  threshold: number;
  dither: boolean;
};

const settingsStore = createStore<PrinterSettings>('seznik.printer.settings', {
  density: 7,
  model: 'A80',
  paper: 'continuous',
  feedDots: 80,
  threshold: 128,
  dither: false,
});

export const usePrinterSettings = () => settingsStore.use();
export const getPrinterSettings = () => settingsStore.get();
export function setPrinterSettings(patch: Partial<PrinterSettings>) {
  settingsStore.set((previous) => ({ ...previous, ...patch }));
  // A model change applies to the open connection too.
  if (patch.model && link && link.transport.kind === 'serial') {
    link.model = MODELS[patch.model];
    update({ device: deviceOf(link) });
  }
}

/* ---------- Session state ---------- */

export type PrinterStatus = 'unsupported' | 'idle' | 'connecting' | 'connected' | 'printing' | 'error';

export type PrinterDevice = {
  name: string;
  model: ModelId;
  /** "A4 Lite", "A4 HD" (TEJ / Y50) or "Label printer". */
  modelLabel: string;
  transport: TransportKind;
};

export type PrintProgress = {
  /** 1-based. */
  page: number;
  pages: number;
  copy: number;
  copies: number;
  phase: 'preparing' | 'sending' | 'printing';
  /** 0–1 across the whole job. */
  fraction: number;
};

export type PrinterSnapshot = {
  status: PrinterStatus;
  device?: PrinterDevice;
  error?: string;
  progress?: PrintProgress;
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

/* ---------- Connection ---------- */

type Link = {
  transport: Transport;
  model: PrinterModel;
  /** Whether the printer has sent anything yet. If it never does, replies are not reaching us. */
  heard: boolean;
  /** TSPL: when the next label may be sent. */
  tsplReadyAt: number;
  offs: (() => void)[];
};

let link: Link | null = null;
let printing: AbortController | null = null;

function deviceOf(value: Link): PrinterDevice {
  return {
    name: value.transport.name ?? value.model.label,
    model: value.model.id,
    modelLabel: value.model.label,
    transport: value.transport.kind,
  };
}

export type ConnectOptions = {
  /** Which model the printer is. Default: from its Bluetooth name, or the saved setting on Web Serial. */
  model?: ModelId;
  /** BLE: list every nearby device, not just names that look like Seznik printers. */
  anyDevice?: boolean;
};

/**
 * Opens the browser's device chooser and connects. Must be called from a click or tap.
 * `kind` defaults to BLE where the browser has it, else Web Serial.
 */
export async function connectPrinter(kind?: TransportKind, options: ConnectOptions = {}): Promise<PrinterDevice> {
  const support = printerSupport();
  const chosen: TransportKind = kind ?? (support.ble ? 'ble' : 'serial');
  if (printing) throw new PrinterError('The printer is still printing.');
  if (!(chosen === 'ble' ? support.ble : support.serial)) {
    const error = new PrinterError(
      chosen === 'ble' ? 'This browser has no Web Bluetooth.' : 'This browser has no Web Serial.',
      'unsupported'
    );
    update({ error: error.message });
    throw error;
  }

  await disconnectPrinter();
  update({ status: 'connecting', error: undefined, device: undefined, progress: undefined });
  try {
    const transport = chosen === 'ble' ? await connectBle({ anyDevice: options.anyDevice }) : await connectSerial();
    const model = MODELS[options.model ?? (transport.kind === 'serial' ? settingsStore.get().model : modelFor(transport.name).id)];
    const next: Link = { transport, model, heard: false, tsplReadyAt: 0, offs: [] };
    next.offs.push(
      transport.onData(() => {
        next.heard = true;
      }),
      transport.onDisconnect(() => {
        if (link !== next) return;
        printing?.abort();
        link = null;
        next.offs.forEach((off) => off());
        update({ status: 'idle', device: undefined, progress: undefined, error: 'The printer disconnected.' });
      })
    );
    link = next;
    const device = deviceOf(next);
    update({ status: 'connected', device, error: undefined });
    return device;
  } catch (error) {
    const cancelled = error instanceof PrinterError && error.code === 'cancelled';
    update({ status: cancelled ? 'idle' : 'error', error: cancelled ? undefined : errorText(error, 'Could not connect.') });
    throw error instanceof PrinterError ? error : new PrinterError(errorText(error, 'Could not connect.'), 'connection');
  }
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
  /** SDK density 0–15 (A80: 0–4 light, 5–9 normal, 10–15 dark). Default: the saved setting. */
  density?: number;
  /** 1–99. Copies are collated. Default 1. */
  copies?: number;
  /** Floyd–Steinberg dithering, for photos. Default: the saved setting. */
  dither?: boolean;
  /** 1–254. Default: the saved setting (128). */
  threshold?: number;
  paper?: PaperType;
  /** Continuous paper: dots fed after each page. */
  feedDots?: number;
  /** Label printers, images only: cut a long image into labels this long. */
  labelLengthMm?: number;
  onProgress?: (progress: PrintProgress) => void;
  signal?: AbortSignal;
};

function requireLink(): Link {
  if (!link) throw new PrinterError('Connect the printer first.', 'connection');
  if (printing) throw new PrinterError('The printer is still printing.');
  return link;
}

/** Renders the HTML on A4 (honouring its @page margins and page breaks) and prints every page. */
export async function printHtmlToPrinter(html: string, options: PrintOptions = {}): Promise<void> {
  const active = requireLink();
  return runJob(active, options, () => htmlPages(html, active.model));
}

/** Prints an image or canvas scaled to the paper width (A4-high pages on the A80 and Y50). */
export async function printImageToPrinter(image: ImageInput, options: PrintOptions = {}): Promise<void> {
  const active = requireLink();
  return runJob(active, options, () => imagePages(image, active.model, { labelLengthMm: options.labelLengthMm }));
}

/** The printer's own built-in self-test page. */
export async function printSelfTest(): Promise<void> {
  const active = requireLink();
  await active.transport.write(active.model.language === 'tspl' ? TSPL.selfTest : ESC.selfTest);
}

type Payload = { raster: Raster; data: Uint8Array };

async function runJob(active: Link, options: PrintOptions, makePages: () => Promise<PageSet>) {
  const controller = new AbortController();
  printing = controller;
  const outer = options.signal;
  const onOuterAbort = () => controller.abort();
  if (outer?.aborted) controller.abort();
  outer?.addEventListener('abort', onOuterAbort, { once: true });
  const signal = controller.signal;

  const saved = settingsStore.get();
  const settings = {
    density: options.density ?? saved.density,
    dither: options.dither ?? saved.dither,
    threshold: options.threshold ?? saved.threshold,
    paper: options.paper ?? saved.paper,
    feedDots: options.feedDots ?? saved.feedDots,
  };
  const copies = Math.max(1, Math.min(99, Math.round(options.copies ?? 1)));
  let pages: PageSet | null = null;

  const report = (progress: PrintProgress) => {
    update({ progress });
    options.onProgress?.(progress);
  };

  update({ status: 'printing', error: undefined, progress: undefined });
  try {
    report({ page: 1, pages: 1, copy: 1, copies, phase: 'preparing', fraction: 0 });
    pages = await makePages();
    if (signal.aborted) throw new PrinterError('Printing was cancelled.', 'cancelled');
    const total = pages.count * copies;
    const cache = new Map<number, Payload>();
    let job = 0;

    for (let copy = 1; copy <= copies; copy++) {
      for (let page = 0; page < pages.count; page++) {
        job++;
        const at = (phase: PrintProgress['phase'], within: number) =>
          report({ page: page + 1, pages: pages?.count ?? 1, copy, copies, phase, fraction: Math.min(1, (job - 1 + within) / total) });

        at('preparing', 0);
        let payload = cache.get(page);
        if (!payload) {
          payload = await preparePage(pages, page, active.model, settings);
          if (copies > 1) cache.set(page, payload);
        }
        if (signal.aborted) throw new PrinterError('Printing was cancelled.', 'cancelled');

        if (active.model.language === 'tspl') {
          await sleep(Math.max(0, active.tsplReadyAt - Date.now()), signal);
          const bytes = tsplLabelJob(active.model, payload.raster, payload.data, { paper: settings.paper, density: settings.density });
          await active.transport.write(bytes, { signal, onSent: (sent) => at('sending', 0.1 + (0.85 * sent) / bytes.length) });
          // TSPL printers send no "done"; space the labels out like the vendor demo.
          active.tsplReadyAt = Date.now() + Math.max(labelHeightMm(active.model, payload.raster) * 30, 8000);
          at('printing', 1);
          continue;
        }

        // A80 / Y50: status, then the page, then wait for the printer to say the page is out.
        const status = await ask(active, ESC.status, (chunk) => (chunk.length <= 2 ? parseStatus(chunk) : undefined), 1500, signal, false);
        if (status !== null && !canPrintIn(status)) throw new PrinterError(stateMessage(status));
        if (status === null && active.heard) throw new PrinterError('The printer did not answer.', 'timeout');

        const last = job === total;
        const bytes = escPageJob(active.model, payload.raster, payload.data, {
          paper: settings.paper,
          density: settings.density,
          // Pages butt together at exactly A4 length; feed once, after the last page.
          feedDots: last ? settings.feedDots : 0,
          copyIndex: job,
          copies: total,
        });
        const done = listen(
          active,
          (chunk, all) =>
            isPageDone(chunk, settings.paper) || isPageDone(all, settings.paper) || (last && classifyReply(chunk) === 'other') ? true : undefined,
          true
        );
        try {
          await active.transport.write(bytes, { signal, onSent: (sent) => at('sending', 0.05 + (0.75 * sent) / bytes.length) });
        } catch (error) {
          done.stop();
          throw error;
        }
        at('printing', 0.85);
        const finished = await done.wait(Math.max(payload.raster.height * 30, 10_000), signal);
        // No reply at all on this link (e.g. BLE without notifications): carry on blind.
        if (finished === null && active.heard) throw new PrinterError('The printer timed out while printing.', 'timeout');
        at('printing', 1);
      }
    }
    update({ status: link === active ? 'connected' : 'idle', progress: undefined, error: undefined });
  } catch (error) {
    const cancelled = signal.aborted || (error instanceof PrinterError && error.code === 'cancelled');
    const message = cancelled ? 'Printing was cancelled.' : errorText(error, 'Printing failed.');
    const connected = link === active;
    update({
      status: cancelled ? (connected ? 'connected' : 'idle') : 'error',
      progress: undefined,
      error: cancelled ? undefined : message,
    });
    throw error instanceof PrinterError ? error : new PrinterError(message, cancelled ? 'cancelled' : 'printer');
  } finally {
    pages?.dispose();
    outer?.removeEventListener('abort', onOuterAbort);
    if (printing === controller) printing = null;
  }
}

/** Stops the print in progress. Bytes already sent still print. */
export function cancelPrint() {
  printing?.abort();
}

async function preparePage(
  pages: PageSet,
  index: number,
  model: PrinterModel,
  settings: { dither: boolean; threshold: number }
): Promise<Payload> {
  const canvas = await pages.render(index);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new PrinterError('Canvas is not available.');
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  // Free the page canvas's memory straight away (large on the A80).
  canvas.width = 0;
  canvas.height = 0;
  const raster = toRaster(pixels, { dither: settings.dither, threshold: settings.threshold });
  return { raster, data: compressRaster(model, raster) };
}

/* ---------- Replies ---------- */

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
  if (classifyReply(chunk) === 'error') return new PrinterError('The printer reported an error.');
  if (!duringPage) return null;
  const report = parseReport(chunk);
  if (report === 'no-paper' || report === 'cover-open' || report === 'overheated') return new PrinterError(stateMessage(report));
  return null;
}

/**
 * Starts collecting replies now (before the command is sent, so a fast answer is not missed).
 * `test` gets each chunk and everything so far; the first non-undefined result wins.
 */
function listen<T>(active: Link, test: (chunk: Uint8Array, all: Uint8Array) => T | undefined, duringPage: boolean) {
  let all = new Uint8Array(0);
  let outcome: { value: T } | { error: PrinterError } | null = null;
  let wake: (() => void) | null = null;
  const off = active.transport.onData((chunk) => {
    if (outcome) return;
    all = concat([all, chunk]);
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
    /** The result, or null if nothing matched within `ms`. */
    async wait(ms: number, signal: AbortSignal): Promise<T | null> {
      try {
        if (!outcome) {
          await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(finish, ms);
            function finish() {
              clearTimeout(timer);
              signal.removeEventListener('abort', onAbort);
              resolve();
            }
            function onAbort() {
              clearTimeout(timer);
              reject(new PrinterError('Printing was cancelled.', 'cancelled'));
            }
            wake = finish;
            signal.addEventListener('abort', onAbort, { once: true });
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
