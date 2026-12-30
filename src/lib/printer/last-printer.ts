import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { addConnectionListener, thermalPrinter } from 'thermal-printer';

import { printerFamily, type PrinterFamily } from './models';

/** The printer connected last on this phone, so Home shows that one while nothing is connected. */
export type LastPrinter = { name: string | null; family: PrinterFamily | null };

const KEY = 'a4.printer.last.v1';
let last: LastPrinter | null = null;
let started = false;
const listeners = new Set<() => void>();

function show(next: LastPrinter) {
  last = next;
  listeners.forEach((listener) => listener());
}

function note() {
  const now = thermalPrinter.getConnectedPrinter();
  if (!now) return;
  const next = { name: now.name ?? null, family: printerFamily(now.model, now.name) };
  if (last?.name === next.name && last?.family === next.family) return;
  show(next);
  AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
}

function start() {
  if (started) return;
  started = true;
  addConnectionListener((change) => {
    if (change.connected) note();
  });
  note();
  AsyncStorage.getItem(KEY)
    .then((raw) => {
      const saved = raw && !last ? (JSON.parse(raw) as Partial<LastPrinter> | null) : null;
      if (!saved) return;
      const family = saved.family === 'a4-lite' || saved.family === 'a4-hd' || saved.family === 'label' ? saved.family : null;
      show({ name: typeof saved.name === 'string' ? saved.name : null, family });
    })
    .catch(() => undefined);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => void listeners.delete(listener);
}

export const useLastPrinter = () => useSyncExternalStore(subscribe, () => last, () => last);
