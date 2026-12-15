import { saveJob } from '@/lib/storage/jobs';
import type { PrintJob, PrinterDriver } from '@/lib/printer/types';

/** Replace this stub with the vendor printer SDK. Keep the PrinterDriver shape. */
class StubPrinter implements PrinterDriver {
  isConnected() {
    return false;
  }

  async connect() {
    throw new Error('Printer SDK is not installed yet.');
  }

  async print(job: PrintJob, _settings?: unknown) {
    await saveJob({ ...job, status: 'needs_printer' });
  }
}

export const printer: PrinterDriver = new StubPrinter();
