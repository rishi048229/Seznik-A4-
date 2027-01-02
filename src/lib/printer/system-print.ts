import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { thermalPrinter, type PrintServiceState } from 'thermal-printer';

import { subscribePaperSetup } from './paper-store';
import { loadPrintSettings, nativePrintOptions, setSettingsSavedListener } from './settings';

/**
 * Printing from other apps through Android's own Print menu (A4PrintService.kt). It works while this app is closed, so
 * the native side keeps its own copy of the saved paper and darkness settings.
 */
let sent: string | null = null;
let started = false;

async function copySettings() {
  const document = nativePrintOptions(await loadPrintSettings('document'));
  const photo = nativePrintOptions(await loadPrintSettings('photo'));
  const json = JSON.stringify({ document, photo });
  // Old builds have no print service, so nothing to keep.
  if (json !== sent && thermalPrinter.saveSystemPrintOptions(json)) sent = json;
}

const copy = () => void copySettings().catch(() => undefined);

/** Called once, when the app first looks at the printer. */
export function startSystemPrint() {
  if (started || !thermalPrinter.isAvailable()) return;
  started = true;
  copy();
  setSettingsSavedListener(copy);
  subscribePaperSetup(copy);
  // Settings that came from another device are written without a word: take them along when the app is left.
  AppState.addEventListener('change', (state) => {
    if (state === 'background') copy();
  });
}

let state: PrintServiceState | null = null;

function readState(): PrintServiceState {
  state ??= thermalPrinter.getPrintServiceState();
  return state;
}

function subscribeState(listener: () => void) {
  const refresh = () => {
    state = thermalPrinter.getPrintServiceState();
    listener();
  };
  refresh();
  // It is switched in the phone's settings: read again on the way back.
  const subscription = AppState.addEventListener('change', (next) => {
    if (next === 'active') refresh();
  });
  return () => subscription.remove();
}

/** Whether the printer is in the phone's Print menu. */
export function usePrintServiceState(): PrintServiceState {
  return useSyncExternalStore(subscribeState, readState, readState);
}
