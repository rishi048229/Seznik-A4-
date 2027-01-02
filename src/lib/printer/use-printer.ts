import { useCallback, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { addConnectionListener, thermalPrinter, type PrinterInfo } from 'thermal-printer';

import { startSystemPrint } from './system-print';

export type PrinterStatus = {
  connected: boolean;
  name: string | null;
  address: string | null;
  /** SDK printer family ('A4 Lite', 'TEJ', 'Label printer') when the native module reports it. */
  model: string | null;
  info: PrinterInfo | null;
};

const NOBODY: PrinterStatus = { connected: false, name: null, address: null, model: null, info: null };

/** One reading for the whole app, so every screen shows the same battery. */
let status: PrinterStatus = NOBODY;
let started = false;
let asking: Promise<PrinterInfo | null> | null = null;
const listeners = new Set<() => void>();

function set(next: PrinterStatus) {
  status = next;
  listeners.forEach((listener) => listener());
}

/** Takes over what the printer module says about the connection. */
function syncConnection() {
  const current = thermalPrinter.getConnectedPrinter();
  if (!current) {
    if (status.connected) set(NOBODY);
    return;
  }
  const same = status.connected && status.address === current.address;
  if (same && status.name === current.name && status.model === (current.model ?? null)) return;
  set({ connected: true, name: current.name, address: current.address, model: current.model ?? null, info: same ? status.info : null });
}

/**
 * Asks the printer for its battery, firmware and so on. Only one question at a time: answers to several at once got mixed
 * up. Readings it does not answer (it is silent while it prints) keep their last value.
 */
export function refreshPrinterInfo(): Promise<PrinterInfo | null> {
  if (asking) return asking;
  syncConnection();
  if (!status.connected) return Promise.resolve(null);
  const address = status.address;
  asking = thermalPrinter
    .getPrinterInfo()
    .then((fresh) => {
      if (status.connected && status.address === address) set({ ...status, info: { ...status.info, ...fresh } });
      return status.info;
    })
    .catch(() => status.info)
    .finally(() => {
      asking = null;
    });
  return asking;
}

const REFRESH_MS = 60_000;

function start() {
  if (started) return;
  started = true;
  startSystemPrint();
  addConnectionListener((change) => {
    if (!change.connected) return set(NOBODY);
    syncConnection();
    void (asking ?? Promise.resolve()).then(refreshPrinterInfo);
  });
  setInterval(() => {
    if (listeners.size > 0 && AppState.currentState === 'active' && status.connected) void refreshPrinterInfo();
  }, REFRESH_MS);
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  syncConnection();
  return () => {
    listeners.delete(listener);
  };
}

/** Live printer connection state, plus battery/firmware once connected. Read again whenever its screen opens. */
export function usePrinterStatus(): PrinterStatus {
  const now = useSyncExternalStore(subscribe, () => status);
  useFocusEffect(
    useCallback(() => {
      void refreshPrinterInfo();
    }, [])
  );
  return now;
}

/** "82%" from the printer's battery reading, when the SDK reports one we can read. */
export function batteryLabel(info: PrinterInfo | null) {
  const raw = info?.battery?.trim();
  if (!raw) return null;
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) return null;
  if (value > 0 && value <= 100 && !raw.toLowerCase().includes('v')) return `${Math.round(value)}%`;
  // Some firmware reports volts (e.g. 7.6 for a 2-cell pack).
  return `${value.toFixed(1)} V`;
}
