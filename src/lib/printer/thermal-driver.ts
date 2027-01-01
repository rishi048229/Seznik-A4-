import { Platform } from 'react-native';

import { saveJob } from '@/lib/storage/jobs';
import { nativePrintOptions, type PrintSettings } from '@/lib/printer/settings';
import type { PrintJob, PrinterDriver } from '@/lib/printer/types';
import { isPaperEdgeMissing, isThermalPrinterAvailable, thermalPrinter, unavailableMessage } from 'thermal-printer';

/** The Jobs list is a convenience: failing to write it must not hide the result of the print, or ask for a second one. */
async function remember(job: PrintJob) {
  await saveJob(job).catch(() => undefined);
}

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
      await remember({ ...record, status: 'needs_printer' });
      throw new Error('The Bluetooth printer works with the Android app.');
    }
    if (!isThermalPrinterAvailable()) {
      await remember({ ...record, status: 'needs_printer' });
      throw new Error(unavailableMessage());
    }
    if (!thermalPrinter.isConnected()) {
      await remember({ ...record, status: 'needs_printer' });
      throw new Error('Connect your printer first. Open Connect and tap it.');
    }
    if (!isPrintableFile(job.uriOrHtml)) {
      await remember({ ...record, status: 'needs_printer' });
      throw new Error('This page is still loading. Wait for the preview, then print.');
    }
    try {
      await thermalPrinter.printFile(job.uriOrHtml, nativePrintOptions(settings));
    } catch (error) {
      // No mark found: the page itself is out.
      await remember({ ...record, status: isPaperEdgeMissing(error) ? 'sent' : 'needs_printer' });
      throw error;
    }
    await remember({ ...record, status: 'sent' });
  }
}

export function isPrintableFile(value: string) {
  return value.startsWith('file:') || value.startsWith('content:') || value.startsWith('/');
}

export const printer: PrinterDriver = new ThermalPrinterDriver();
