/**
 * Direct printing to Seznik thermal printers (A4 Lite / A80, TEJ / Y50, TSPL label printers)
 * from the browser, speaking the same bytes as the vendor PrintSDK the phone app uses.
 * See PROTOCOL.md next to this file for the wire format and what is verified versus inferred.
 *
 * Transports (feature-detected; both need https or localhost and a user gesture to connect):
 *  - 'serial': Web Serial. Chrome/Edge 117+ on Windows, macOS, Linux and ChromeOS list printers
 *    already paired in the OS's Bluetooth settings (classic Bluetooth SPP, which is what the
 *    phone app uses), plus USB serial ports. The browser gives no device name, so the model
 *    comes from settings (`setPrinterSettings({ model })`, default 'A80').
 *  - 'ble': Web Bluetooth. Chrome/Edge on Android, Windows, macOS and ChromeOS. Only works if the
 *    printer exposes one of the SDK's BLE GATT layouts; the model comes from the device name.
 *  Safari (macOS and every iPhone/iPad browser) and Firefox have neither.
 *
 * API
 *  printerSupport(): { ble, serial, any, secureContext, platform: 'android' | 'ios' | 'desktop' }
 *
 *  usePrinter(): {
 *    status: 'unsupported' | 'idle' | 'connecting' | 'connected' | 'printing' | 'error',
 *    device?: { name, model: 'A80' | 'Y50' | 'TSPL', modelLabel, transport: 'ble' | 'serial' },
 *    error?: string,
 *    progress?: { page, pages, copy, copies, phase: 'preparing' | 'sending' | 'printing', fraction },
 *  }                                   React hook; getPrinter() reads the same snapshot outside React.
 *
 *  connectPrinter(kind?: 'ble' | 'serial', options?: { model?, anyDevice? }): Promise<device>
 *      Opens the browser's chooser; call from a click. Default kind: 'ble' if present, else 'serial'.
 *      Rejects with PrinterError (code 'cancelled' when the chooser is dismissed).
 *  disconnectPrinter(): Promise<void>
 *
 *  printHtmlToPrinter(html, options?): Promise<void>
 *      Lays the HTML out on A4 with its own @page margins and page breaks (like the phone app's
 *      HTML → PDF path), draws each page across the model's print width and prints it.
 *  printImageToPrinter(canvasOrImage, options?): Promise<void>
 *      HTMLCanvasElement | HTMLImageElement | ImageBitmap | ImageData | OffscreenCanvas, scaled to
 *      the paper width; A4-high pages on the A80/Y50, one label (or labelLengthMm labels) on TSPL.
 *    options: {
 *      density?: 0–15 (default: saved setting, 7),  copies?: 1–99 (collated, default 1),
 *      dither?: boolean (Floyd–Steinberg, default: saved setting), threshold?: 1–254 (default 128),
 *      paper?: 'continuous' | 'gap' | 'blackmark' | 'tattoo',  feedDots?: number,
 *      labelLengthMm?: number,  onProgress?: (progress) => void,  signal?: AbortSignal,
 *    }
 *  printTestPage(): Promise<void>     A border, text sizes and a grey ramp, through the HTML path.
 *  printSelfTest(): Promise<void>     The printer's own built-in self-test.
 *  cancelPrint(): void                Stops sending; bytes already sent still print.
 *
 *  usePrinterSettings() / getPrinterSettings() / setPrinterSettings(patch)
 *      Persisted: { density, model, paper, feedDots, threshold, dither }.
 *
 * Lower level: ./protocol (command bytes, models, reply parsing), ./encode (raster + compression),
 * ./render (HTML/image → page canvases), ./transport (BLE and serial byte pipes).
 */
import { MODELS } from './protocol';
import { getPrinter, getPrinterSettings, printHtmlToPrinter, type PrintOptions } from './session';
import { PrinterError } from './transport';
import { testPageHtml } from './test-page';

export {
  cancelPrint,
  connectPrinter,
  disconnectPrinter,
  getPrinter,
  getPrinterSettings,
  printHtmlToPrinter,
  printImageToPrinter,
  printSelfTest,
  printerSupport,
  setPrinterSettings,
  usePrinter,
  usePrinterSettings,
} from './session';
export type {
  ConnectOptions,
  PrintOptions,
  PrintProgress,
  PrinterDevice,
  PrinterSettings,
  PrinterSnapshot,
  PrinterStatus,
  PrinterSupport,
} from './session';
export { MODELS, modelFor } from './protocol';
export type { ModelId, PaperType, PrinterModel } from './protocol';
export type { ImageInput } from './render';
export { PrinterError } from './transport';
export type { TransportKind } from './transport';
export { testPageHtml } from './test-page';

/** Prints the test page (border, text sizes, grey ramp) on the connected printer. */
export async function printTestPage(options: PrintOptions = {}): Promise<void> {
  const device = getPrinter().device;
  if (!device) throw new PrinterError('Connect the printer first.', 'connection');
  const density = options.density ?? getPrinterSettings().density;
  return printHtmlToPrinter(testPageHtml(MODELS[device.model], device.name, density), { ...options, density });
}
