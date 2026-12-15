import { Platform } from 'react-native';

import { saveJob } from '@/lib/storage/jobs';
import { nativePrintOptions, type PrintSettings } from '@/lib/printer/settings';
import type { PrintJob, PrinterDriver } from '@/lib/printer/types';
import { isThermalPrinterAvailable, thermalPrinter, unavailableMessage } from 'thermal-printer';

class ThermalPrinterDriver implements PrinterDriver {
  isConnected() {
    return Platform.OS === 'android' && thermalPrinter.isConnected();
  }

  async connect() {
    throw new Error('Open Connect and tap your printer.');
  }

  async print(job: PrintJob, settings: PrintSettings) {
    const record: PrintJob = {
      ...job,
      copies: settings.copies,
      orientation: settings.orientation,
      pageRange: settings.pageRange,
      mirrored: settings.mirrored,
    };
    if (Platform.OS !== 'android') {
      await saveJob({ ...record, status: 'needs_printer' });
      throw new Error('The Bluetooth printer works with the Android app.');
    }
    if (!isThermalPrinterAvailable()) {
      await saveJob({ ...record, status: 'needs_printer' });
      throw new Error(unavailableMessage());
    }
    if (!thermalPrinter.isConnected()) {
      await saveJob({ ...record, status: 'needs_printer' });
      throw new Error('Connect your printer first. Open Connect and tap it.');
    }
    if (!isPrintableFile(job.uriOrHtml)) {
      await saveJob({ ...record, status: 'needs_printer' });
      throw new Error('This page is still loading. Wait for the preview, then print.');
    }
    try {
      await thermalPrinter.printFile(job.uriOrHtml, nativePrintOptions(settings));
      await saveJob({ ...record, status: 'sent' });
    } catch (error) {
      await saveJob({ ...record, status: 'needs_printer' });
      throw error;
    }
  }
}

export function isPrintableFile(value: string) {
  return value.startsWith('file:') || value.startsWith('content:') || value.startsWith('/');
}

export const printer: PrinterDriver = new ThermalPrinterDriver();
