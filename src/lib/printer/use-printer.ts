import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { addConnectionListener, thermalPrinter, type PrinterInfo } from 'thermal-printer';

export type PrinterStatus = {
  connected: boolean;
  name: string | null;
  address: string | null;
  /** SDK printer family ('A4 Lite', 'TEJ', 'Label printer') when the native module reports it. */
  model: string | null;
  info: PrinterInfo | null;
};

/** Live printer connection state, plus battery/firmware once connected. */
export function usePrinterStatus(): PrinterStatus {
  const [status, setStatus] = useState<PrinterStatus>(() => {
    const current = thermalPrinter.getConnectedPrinter();
    return { connected: Boolean(current), name: current?.name ?? null, address: current?.address ?? null, model: current?.model ?? null, info: null };
  });

  const refreshInfo = useCallback(() => {
    if (!thermalPrinter.isConnected()) return;
    thermalPrinter
      .getPrinterInfo()
      .then((info) => setStatus((current) => ({ ...current, info })))
      .catch(() => undefined);
  }, []);

  useFocusEffect(
    useCallback(() => {
      const current = thermalPrinter.getConnectedPrinter();
      setStatus((previous) => ({
        connected: Boolean(current),
        name: current?.name ?? null,
        address: current?.address ?? null,
        model: current?.model ?? null,
        info: current ? previous.info : null,
      }));
      if (current) refreshInfo();
    }, [refreshInfo])
  );

  useEffect(() => {
    const subscription = addConnectionListener((change) => {
      setStatus({
        connected: change.connected,
        name: change.name,
        address: change.address,
        model: change.connected ? (thermalPrinter.getConnectedPrinter()?.model ?? null) : null,
        info: null,
      });
      if (change.connected) refreshInfo();
    });
    return () => subscription.remove();
  }, [refreshInfo]);

  return status;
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
