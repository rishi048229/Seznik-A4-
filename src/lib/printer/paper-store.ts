import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { thermalPrinter } from 'thermal-printer';
import { DEFAULT_PAPER, HEADS, readPaperSetup, type PaperSetup } from './paper';

/**
 * The paper that is in the printer (roll or A4 sheets), its length and its calibration. One setup for the whole app,
 * because it describes the printer, not a document. It stays on this phone: another phone may use another printer.
 */
const KEY = 'a4.paper.setup.v1';

let current: PaperSetup = DEFAULT_PAPER;
let loading: Promise<PaperSetup> | null = null;
const listeners = new Set<() => void>();

function set(next: PaperSetup) {
  current = next;
  thermalPrinter.setHead(HEADS[next.headDpi].dotsPerMm);
  listeners.forEach((listener) => listener());
}

export function getPaperSetup() {
  return current;
}

/** Reads the saved setup once; later calls return the same one. */
export function loadPaperSetup(): Promise<PaperSetup> {
  loading ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (raw) set(readPaperSetup(JSON.parse(raw)));
      return current;
    })
    .catch(() => current);
  return loading;
}

export async function savePaperSetup(patch: Partial<PaperSetup>) {
  await loadPaperSetup();
  set(readPaperSetup({ ...current, ...patch }));
  await AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => undefined);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  void loadPaperSetup();
  return () => {
    listeners.delete(listener);
  };
}

export function usePaperSetup() {
  return useSyncExternalStore(subscribe, getPaperSetup, getPaperSetup);
}
