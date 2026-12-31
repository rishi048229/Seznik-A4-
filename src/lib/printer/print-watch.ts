import { useSyncExternalStore } from 'react';

import { addPrintProgressListener, thermalPrinter } from 'thermal-printer';

/**
 * What the printer is doing now, for the print window (components/printing-window.tsx) and for going on after a stop.
 * The native module counts only the pages it was given; `before` and `all` put them back into the whole print.
 */
export type PrintWatch = { page: number; total: number; waiting: boolean; cooling: boolean; battery: number | null };

/** Below this the printer may switch off before a long print is out. */
export const LOW_BATTERY = 30;
/** Pages offered when the battery is low. */
export const FEW_PAGES = 10;
/** A hot print head cools by itself: how long to wait before each new try, and how often. */
const COOL_MS = 60_000;
export const COOL_TRIES = 10;

let now: PrintWatch | null = null;
let before = 0;
let all = 0;
let battery: number | null = null;
let at = 0;
let endCooling: ((goOn: boolean) => void) | null = null;
let clearing: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: PrintWatch | null) {
  clearTimeout(clearing);
  now = next;
  listeners.forEach((listener) => listener());
}

/** Listens once for the whole app. */
let started = false;
function start() {
  if (started) return;
  started = true;
  addPrintProgressListener((progress) => {
    if (progress.done) {
      // A moment later: a print that only waits for the head to cool goes on in the same window.
      clearTimeout(clearing);
      clearing = setTimeout(() => {
        if (!endCooling) set(null);
      }, 400);
      return;
    }
    at = progress.page;
    set({ page: before + progress.page, total: Math.max(all, before + progress.total), waiting: progress.waiting === true, cooling: false, battery });
  });
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const usePrintWatch = () => useSyncExternalStore(subscribe, () => now, () => now);

/** Called before a print: how many of its pages are out already, how many it has, and the battery in percent. */
export function beginWatch(done: number, total: number, percent: number | null) {
  start();
  before = done;
  all = total;
  battery = percent;
  at = 0;
}
export function endWatch() {
  before = 0;
  all = 0;
  battery = null;
}
/** The page the last print was at, counted from 1 among the pages it was given. */
export const lastPageTried = () => Math.max(1, at);

/** Waits for the print head to cool. False when the person pressed Stop. */
export function coolDown(): Promise<boolean> {
  set({ page: before + lastPageTried(), total: Math.max(all, before + lastPageTried()), waiting: false, cooling: true, battery });
  return new Promise((resolve) => {
    const timer = setTimeout(() => endCooling?.(true), COOL_MS);
    endCooling = (goOn) => {
      clearTimeout(timer);
      endCooling = null;
      if (!goOn) set(null);
      resolve(goOn);
    };
  });
}

/** Stops after the page that has started. False when there is nothing to stop. */
export function stopPrint(): boolean {
  if (endCooling) {
    endCooling(false);
    return true;
  }
  return thermalPrinter.cancelPrint();
}

/** "82%" as 82; null when the printer does not say, or says volts. */
export function batteryPercent(label: string | null): number | null {
  return label?.endsWith('%') ? Number.parseInt(label, 10) : null;
}
