import { EventEmitter, requireOptionalNativeModule, type EventSubscription } from 'expo-modules-core';

export type PrinterDevice = {
  /** Name shown in the phone's Bluetooth settings (the alias, if it was renamed). */
  name: string;
  /** The printer's own Bluetooth name, which the SDK checks. */
  btName: string;
  address: string;
  type: 'classic' | 'ble' | 'dual' | 'unknown';
  /** Paired in the phone's Bluetooth settings. */
  paired: boolean;
  likelyPrinter: boolean;
  /** Printer family the SDK will use, picked from the Bluetooth name. */
  model?: PrinterModel;
};

/** Printer families PrintSDK 70.1 drives: A4 Lite / A80, TEJ / Y50, TSPL label printers. */
export type PrinterModel = 'A4 Lite' | 'TEJ' | 'Label printer';

export type ConnectedPrinter = {
  name: string | null;
  address: string;
  model?: PrinterModel;
};

export type ConnectionChange = {
  connected: boolean;
  name: string | null;
  address: string | null;
  model?: PrinterModel | null;
};

/** Readings as the printer reports them (text from the SDK); any may be missing. */
export type PrinterInfo = {
  battery?: string;
  version?: string;
  density?: string;
  paper?: string;
  serial?: string;
  autoOff?: string;
};

export type PrintProgress = {
  page: number;
  total: number;
  done: boolean;
  error: string | null;
  /** A4 sheets: waiting for the next sheet to be put in. */
  waiting?: boolean;
};

/** Mirrors PrintOptionsRecord in ThermalPrinterModule.kt. */
export type NativePrintOptions = {
  copies: number;
  pageRange: string;
  mirrored: boolean;
  landscape: boolean;
  /** SDK density 0–15; negative keeps the printer's setting. */
  density: number;
  /** 0 gap/labels, 1 continuous roll, 2 black mark, 3 tattoo paper. */
  paperType: number;
  dither: boolean;
  threshold: number;
  feedDots: number;
  /** Previews only: lay the page out as printFile does, never longer than A4. */
  fitPage?: boolean;
  /** Sheet or black mark paper: every page stays on its own sheet. */
  sheets?: boolean;
  sheetMm?: number;
  /** Page length on a roll: 'a4', 'fit' (ends after the last line) or 'custom' (rollMm). */
  rollLength?: string;
  rollMm?: number;
  /** Paper calibration (src/lib/printer/paper.ts). */
  topMm?: number;
  leftMm?: number;
  lengthPct?: number;
};

export type DocumentInfo = {
  kind: 'pdf' | 'image';
  pageCount: number;
  width: number;
  height: number;
  /** Real page size for PDFs; null for images. */
  widthMm: number | null;
  heightMm: number | null;
};

export type PreviewImage = {
  uri: string;
  width: number;
  height: number;
  pageCount: number;
  page: number;
};

/** Mirrors PlanRecord in ThermalPrinterModule.kt. */
export type PlanSpec = {
  page: number;
  mode: 'tile' | 'fit';
  /** Real width of the drawing in mm (0 = PDF's own size, or A1 for photos). */
  sourceWidthMm: number;
  overlapMm: number;
  /** 100 for 1:100; 0 when unknown. */
  scale: number;
  title: string;
  rotate: boolean;
  north: boolean;
};

export type PlanLayout = {
  cols: number;
  rows: number;
  sheets: number;
  planWidthMm: number;
  planHeightMm: number;
  fitRatio: number;
};

/** Whether the printer is in Android's own Print menu. 'unsupported': the phone has no such menu, or the app is too old. */
export type PrintServiceState = 'on' | 'off' | 'unknown' | 'unsupported';

type NativeThermalPrinter = {
  isConnected(): boolean;
  takeLastCrash(): string | null;
  getConnectedPrinter(): ConnectedPrinter | null;
  getPairedPrinters(): Promise<PrinterDevice[]>;
  scan(): Promise<void>;
  stopScan(): Promise<void>;
  connect(address: string): Promise<string>;
  disconnect(): Promise<void>;
  getPrinterInfo(): Promise<PrinterInfo>;
  setAutoOff(minutes: number): Promise<void>;
  printTestPage(): Promise<string>;
  /** Missing in builds before this was added. */
  cancelPrint?(): boolean;
  /** Missing in builds before the printer was in Android's Print menu; so are the next two. */
  saveSystemPrintOptions?(json: string): void;
  getPrintServiceState?(): PrintServiceState;
  openPrintSettings?(): boolean;
  /** Missing in builds before this was added. */
  learnSheets?(blackMark: boolean): Promise<string | null>;
  /** Missing in builds before this was added. */
  getDocumentInfo(uri: string, page: number): Promise<DocumentInfo>;
  renderPreview(uri: string, page: number, options: NativePrintOptions): Promise<PreviewImage>;
  printFile(uri: string, options: NativePrintOptions): Promise<void>;
  getPlanLayout(uri: string, plan: PlanSpec): Promise<PlanLayout>;
  renderPlanSheet(uri: string, plan: PlanSpec, sheet: number, options: NativePrintOptions): Promise<PreviewImage>;
  printPlan(uri: string, plan: PlanSpec, options: NativePrintOptions): Promise<void>;
};

type PrinterEvents = {
  onDevice: (device: PrinterDevice) => void;
  onConnectionChange: (change: ConnectionChange) => void;
  onPrintProgress: (progress: PrintProgress) => void;
};

const native = requireOptionalNativeModule<NativeThermalPrinter>('ThermalPrinter');
const emitter = native
  ? new EventEmitter<PrinterEvents>(native as unknown as EventEmitter<PrinterEvents>)
  : null;

export function isThermalPrinterAvailable() {
  return native != null;
}

/** Fires for each printer found by {@link thermalPrinter.scan}. */
export function addPrinterDeviceListener(listener: (device: PrinterDevice) => void): EventSubscription {
  if (!emitter) return { remove() {} };
  return emitter.addListener('onDevice', listener);
}

/** Fires when the printer connects, is disconnected, or switches off. */
export function addConnectionListener(listener: (change: ConnectionChange) => void): EventSubscription {
  if (!emitter) return { remove() {} };
  return emitter.addListener('onConnectionChange', listener);
}

/** Fires as each page of a print job starts, and once when the job ends. */
export function addPrintProgressListener(listener: (progress: PrintProgress) => void): EventSubscription {
  if (!emitter) return { remove() {} };
  return emitter.addListener('onPrintProgress', listener);
}

function requireNative() {
  if (!native) {
    throw new Error(unavailableMessage());
  }
  return native;
}

export const thermalPrinter = {
  isAvailable: isThermalPrinterAvailable,
  isConnected() {
    return native?.isConnected() ?? false;
  },
  /** The previous crash's report, once (null if none). */
  takeLastCrash(): string | null {
    try {
      return native?.takeLastCrash?.() ?? null;
    } catch {
      return null;
    }
  },
  getConnectedPrinter(): ConnectedPrinter | null {
    return native?.getConnectedPrinter() ?? null;
  },
  /** Devices paired in the phone's Bluetooth settings, likely printers first. */
  async getPairedPrinters() {
    return requireNative().getPairedPrinters();
  },
  /** Searches for nearby printers for about 12 seconds. Results arrive through addPrinterDeviceListener. */
  async scan() {
    return requireNative().scan();
  },
  stopScan() {
    return native?.stopScan() ?? Promise.resolve();
  },
  /** Connects to exactly this printer. Resolves with its display name. */
  async connect(address: string) {
    return requireNative().connect(address);
  },
  disconnect() {
    return native?.disconnect() ?? Promise.resolve();
  },
  async getPrinterInfo() {
    return requireNative().getPrinterInfo();
  },
  async setAutoOff(minutes: number) {
    return requireNative().setAutoOff(minutes);
  },
  async printTestPage() {
    return requireNative().printTestPage();
  },
  /** Stops the running job after the page that is printing. False when nothing was printing (or an old build). */
  cancelPrint() {
    return native?.cancelPrint?.() ?? false;
  },
  /** Moves the paper to its next gap or black mark. "found" when the printer confirmed it, "unsure" when it said nothing. */
  async learnSheets(blackMark = false) {
    const module = requireNative();
    if (!module.learnSheets) throw new Error('Update the app to use this.');
    return module.learnSheets(blackMark);
  },
  /** The print settings for pages from other apps, which print while this app is closed: { document, photo } as JSON. False in an old build. */
  saveSystemPrintOptions(json: string) {
    if (!native?.saveSystemPrintOptions) return false;
    native.saveSystemPrintOptions(json);
    return true;
  },
  getPrintServiceState(): PrintServiceState {
    try {
      return native?.getPrintServiceState?.() ?? 'unsupported';
    } catch {
      return 'unknown';
    }
  },
  /** Opens the phone's print settings. False when it could not. */
  openPrintSettings() {
    try {
      return native?.openPrintSettings?.() ?? false;
    } catch {
      return false;
    }
  },
  async getDocumentInfo(uri: string, page = 0) {
    return requireNative().getDocumentInfo(uri, page);
  },
  /** One page as it will print (black dots on white), saved as a PNG. */
  async renderPreview(uri: string, page: number, options: NativePrintOptions) {
    return requireNative().renderPreview(uri, page, options);
  },
  async printFile(uri: string, options: NativePrintOptions) {
    return requireNative().printFile(uri, options);
  },
  async getPlanLayout(uri: string, plan: PlanSpec) {
    return requireNative().getPlanLayout(uri, plan);
  },
  async renderPlanSheet(uri: string, plan: PlanSpec, sheet: number, options: NativePrintOptions) {
    return requireNative().renderPlanSheet(uri, plan, sheet, options);
  },
  async printPlan(uri: string, plan: PlanSpec, options: NativePrintOptions) {
    return requireNative().printPlan(uri, plan, options);
  },
};

/** Whether a print was ended by {@link thermalPrinter.cancelPrint}: not a fault to report. */
export function isPrintStopped(error: unknown) {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'ERR_PRINT_STOPPED';
}

/** The page is out, but the printer found no black mark or sheet end: most likely a plain roll is in it. */
export function isPaperEdgeMissing(error: unknown) {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'ERR_PAPER_EDGE';
}

export function unavailableMessage() {
  return 'Expo Go cannot load the A80 Bluetooth SDK. Run npx expo run:android once, then open that build instead of Expo Go.';
}

export * from './vision';
export * from './share';
export * from './sign-in';
