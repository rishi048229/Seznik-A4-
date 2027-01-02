/**
 * Seznik printer wire protocol, as the vendor PrintSDK 70.1 speaks it. Pure data and byte
 * builders, no browser APIs. Every constant here was read out of the SDK; see PROTOCOL.md for
 * where each one comes from and what is verified versus inferred.
 */

export type ModelId = 'A80' | 'Y50' | 'TSPL';

export type PrinterModel = {
  id: ModelId;
  /** Shown to people. */
  label: string;
  /** The SDK's DeviceItem.modelKey, which picks the command set. */
  key: string;
  paperWidthMm: number;
  dotsPerMm: number;
  /** Widest image the printer takes, in dots. */
  pageWidthDots: number;
  /** Command language. */
  language: 'esc' | 'tspl';
};

export const MODELS: Record<ModelId, PrinterModel> = {
  // The A4 printers' command set, with the A4 Lite's head: (216 - 8) mm × 8 dots/mm. The A4 HD's 12 dots/mm are put in by headModel (session.ts).
  A80: { id: 'A80', label: 'A4 Lite', key: 'G0Z211', paperWidthMm: 216, dotsPerMm: 8, pageWidthDots: 1664, language: 'esc' },
  // TEJ / Y50. (216 - 8) mm × 8 dots/mm. The phone app uses the same rule; not checked on a printer.
  Y50: { id: 'Y50', label: 'TEJ', key: 'Z212', paperWidthMm: 216, dotsPerMm: 8, pageWidthDots: 1664, language: 'esc' },
  // TSPL label printers: 100 mm labels at 8 dots/mm.
  TSPL: { id: 'TSPL', label: 'Label printer', key: 'TP3Z431', paperWidthMm: 100, dotsPerMm: 8, pageWidthDots: 800, language: 'tspl' },
};

/** The printer's BLE identity is often its classic name plus " LE" / "_LE". */
export function baseName(name: string) {
  return name.trim().replace(/[\s_-]LE$/, '');
}

/** Same rule as A80Printer.modelFor in the phone app (and the vendor demo's YXSDK.newInstance). */
export function modelFor(btName: string | null | undefined): PrinterModel {
  const name = baseName(btName ?? '').toUpperCase();
  // TEJ / Y50 only. The A4 HD is an A80 ("A80H…"): sent the Y50's image format it would print noise.
  if (name.startsWith('SEZNIK-TEJ') || name.startsWith('Y50') || name.includes('TEJ')) return MODELS.Y50;
  if (
    name.startsWith('SEZNIK_A4LITE') ||
    name.startsWith('A80') ||
    name.startsWith('C80') ||
    name.includes('A4LITE') ||
    name.includes('SEZNIK') ||
    name.includes('A4')
  ) {
    return MODELS.A80;
  }
  return MODELS.TSPL;
}

/* ---------- Seznik printer families (from the Bluetooth name) ---------- */

/**
 * The two Seznik A4 printers, told apart by Bluetooth name (same rule as the phone app's seznikFamily):
 *   A4 Lite: "seznik_A4lite_" in any capitalisation or "C80" (C80_BA49), then a number.
 *   A4 HD:   "A80…" (A80, A80H…).
 * Both print with the A80 command set.
 */
export type PrinterFamily = 'a4-lite' | 'a4-hd';

export const PRINTER_FAMILIES: readonly PrinterFamily[] = ['a4-lite', 'a4-hd'];

export const FAMILY_LABEL: Record<PrinterFamily, string> = { 'a4-lite': 'A4 Lite', 'a4-hd': 'A4 HD' };

/** How each family's Bluetooth names look, for hints. */
export const FAMILY_NAME_HINT: Record<PrinterFamily, string> = { 'a4-lite': 'Seznik_A4lite_… / C80…', 'a4-hd': 'A80… / A80H…' };

export function familyFor(btName: string | null | undefined): PrinterFamily | null {
  const name = baseName(btName ?? '');
  if (/^(seznik_a4lite_|c80)/i.test(name)) return 'a4-lite';
  if (/^a80/i.test(name)) return 'a4-hd';
  return null;
}

/**
 * Prefixes for the browser's Bluetooth chooser. Its namePrefix match is case-sensitive, so the common spellings of
 * "seznik_A4lite_" are all listed.
 */
export const FAMILY_BLE_PREFIXES: Record<PrinterFamily, string[]> = {
  'a4-lite': ['C80', 'c80', 'Seznik_A4lite_', 'Seznik_A4Lite_', 'Seznik_A4LITE_', 'Seznik_a4lite_', 'seznik_A4lite_', 'seznik_A4Lite_', 'seznik_A4LITE_', 'seznik_a4lite_', 'SEZNIK_a4lite_', 'SEZNIK_A4LITE_', 'SEZNIK_A4Lite_', 'SEZNIK_A4lite_'],
  'a4-hd': ['A80', 'a80'],
};

/** Bluetooth names the SDK's licence accepts (an on-device check of the name, nothing the printer verifies). */
export const LICENSED_NAMES = ['Y50', 'Seznik_Ved_', 'Y468', 'SEZNIK-TEJ', 'A80', 'Seznik_A4Lite'] as const;

/* ---------- Transports ---------- */

/** Classic Bluetooth Serial Port Profile. */
export const SPP_UUID = '00001101-0000-1000-8000-00805f9b34fb';

export type GattProfile = { service: string; write: string; notify: string; extraNotify?: string };

const u16 = (short: string) => `0000${short}-0000-1000-8000-00805f9b34fb`;

/**
 * The GATT layouts the SDK tries, in its order (a "P80" name tries the ISSC one first).
 * The SDK writes without response to `write` and enables notifications on `notify` and `extraNotify`.
 */
export const GATT_PROFILES: readonly GattProfile[] = [
  { service: u16('ff00'), write: u16('ff02'), notify: u16('ff01'), extraNotify: u16('ff03') },
  {
    service: '49535343-fe7d-4ae5-8fa9-9fafd205e455',
    write: '49535343-1e4d-4bd9-ba61-23c647249616',
    notify: '49535343-8841-43f4-a8d4-ecbe34729bb3',
  },
  { service: u16('aaa0'), write: u16('aaa1'), notify: u16('aaa1') },
];

export function gattProfilesFor(name: string): GattProfile[] {
  const [ff00, issc, aaa0] = GATT_PROFILES;
  return name.includes('P80') ? [issc, ff00, aaa0] : [ff00, issc, aaa0];
}

/** SDK: MTU 185 requested, 182-byte writes (90 for P11/P12/P15/P50 names, 100 for AI2_), 10 ms apart. */
export function bleChunkSizeFor(name: string) {
  if (/P12|P15s|P15_|P50_|P50S_|P11/.test(name)) return 90;
  if (name.startsWith('AI2_')) return 100;
  return 182;
}
export const BLE_GAP_MS = 10;
/** SDK: classic SPP writes go out in 6144-byte packets, 10 ms apart. */
export const SPP_PACKET = 6144;
export const SPP_GAP_MS = 10;

/* ---------- Commands ---------- */

/** PrinterConstantPool.PaperType. */
export type PaperType = 'gap' | 'continuous' | 'blackmark' | 'tattoo';
const PAPER_INDEX: Record<PaperType, number> = { gap: 0, continuous: 1, blackmark: 2, tattoo: 3 };

const bytes = (...values: number[]) => Uint8Array.from(values);
const ascii = (text: string) => new TextEncoder().encode(text);

export const ESC = {
  enable: bytes(0x10, 0xff, 0xf1, 0x03),
  disable: bytes(0x10, 0xff, 0xf1, 0x45),
  status: bytes(0x10, 0xff, 0x40),
  selfTest: bytes(0x10, 0xff, 0xf4),
  /** Pull the paper back to the gap or mark before printing. */
  backoff: bytes(0x1f, 0x11, 0x51),
  /** Push the paper out to the tear position after the last copy. */
  forward: bytes(0x1f, 0x11, 0x50),
  /** Find the next gap or black mark. */
  fixedPoint: bytes(0x1d, 0x0c),
  battery: bytes(0x10, 0xff, 0x50, 0xf1),
  version: bytes(0x10, 0xff, 0x20, 0xf1),
  serial: bytes(0x10, 0xff, 0x20, 0xf2),
  name: bytes(0x10, 0xff, 0x20, 0xf0),
  density: bytes(0x10, 0xff, 0x11),
  shutTime: bytes(0x10, 0xff, 0x13),
  /** The A4 HD takes 0 to 3 and answers "ER" to more (heatStep in encode.ts). */
  setDensity: (level: number) => bytes(0x10, 0xff, 0x10, 0x00, clamp(level, 0, 15)),
  setPaperType: (paper: PaperType) => bytes(0x1f, 0x80, 0x01, [0x20, 0x10, 0x30, 0x40][PAPER_INDEX[paper]]),
  /** A80 only: the roll width in mm. The image shifts if it is wrong. */
  setPaperWidth: (mm: number) => bytes(0x1f, 0x90, 0x01, mm & 0xff),
  /**
   * Feed n dots (ESC J). The SDK sends a single ESC J with n truncated to a byte; this splits
   * longer feeds so 320 dots really feeds 320.
   */
  feed(dots: number) {
    const out: number[] = [];
    let left = Math.max(0, Math.round(dots));
    if (left === 0) return bytes(0x1b, 0x4a, 0x00);
    while (left > 0) {
      const step = Math.min(255, left);
      out.push(0x1b, 0x4a, step);
      left -= step;
    }
    return Uint8Array.from(out);
  },
  setShutTime: (minutes: number) => bytes(0x10, 0xff, 0x12, (minutes >> 8) & 0xff, minutes & 0xff),
};

/** Java's Float.toString for the speeds the SDK uses ("3.0", "2.5"). */
function javaFloat(value: number) {
  return Number.isInteger(value) ? value.toFixed(1) : String(value);
}

export const TSPL = {
  size: (widthMm: number, heightMm: number) => ascii(`SIZE ${widthMm} mm,${heightMm} mm\r\n`),
  paper(paper: PaperType) {
    const text = paper === 'gap' ? 'GAP 3.0 mm,0.0 mm' : paper === 'blackmark' ? 'BLINE 3.0 mm,0.0 mm' : 'GAP 0 mm,0 mm';
    return ascii(`${text}\r\n`);
  },
  density: (level: number) => ascii(`DENSITY ${clamp(level, 0, 15)}\r\n`),
  speed: (speed: number) => ascii(`SPEED ${javaFloat(speed)}\r\n`),
  cls: ascii('CLS\r\n'),
  print: (copies: number) => ascii(`\r\nPRINT 1,${copies}\r\n`),
  gapOn: ascii('SET GAP ON\r\n'),
  selfTest: ascii('SELFTEST\r\n'),
  /** Mode 3 is the vendor's compressed bitmap. */
  bitmapHeader: (rowBytes: number, height: number, length: number) => ascii(`BITMAP 0,0,${rowBytes},${height},3,${length},`),
};

/** Image header for the A80/Y50 command set (SDK header type 2): row bytes, rows, data length, big-endian. */
export function escImageHeader(rowBytes: number, height: number, length: number) {
  return bytes(
    0x1f,
    0x10,
    (rowBytes >> 8) & 0xff,
    rowBytes & 0xff,
    (height >> 8) & 0xff,
    height & 0xff,
    (length >>> 24) & 0xff,
    (length >>> 16) & 0xff,
    (length >>> 8) & 0xff,
    length & 0xff
  );
}

/* ---------- Image data transforms (libPrinterNative.so) ---------- */

function table(hex: string) {
  const out = new Uint8Array(256);
  for (let i = 0; i < 256; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

/** Compress_codeLihu (A80, NativeCodeType 11): this byte substitution, then zlib with a 1 KB window. */
export const LIHU_TABLE = table(
  'c24add8097f70f885b5737ec4b866d063afa1829bf281e7312db60b2516416da7dfdad3d62fb6f70151390f6a3cba29eee4c6159c869a50a8f9610c4d623f28c' +
    'bdb650e3e57e76ca79b5010c31d198d2421caae4675ce109c5337c0855c9e8ac1a3224681dd9d8546335a874ab0ecf2627ccbb176b87468bc648b4ea5a2045e7' +
    '03b3a9c3ce8d0d7507fc9d773f8591382a8ee0c0feed39044eebf3a7a68a2fb0f1ae2e2cd4369c9b6a82526c5f22a1e99fef1b817a4941b9ffb7c172f540d714' +
    '93ba00833b5878d0345d472d71f4846ec74d4fe6a4f93cbe66651f19f802dfde9256f0435344d37f5eaf7b990b9530b1e2a03e9acdbc2b05dcd51125892194b8'
);

/** Code941_code (TSPL, NativeCodeType 31): this byte substitution, then standard zlib. */
export const CODE941_TABLE = table(
  'dd5bf2bd0e26428df6f7bbd76cea048b11102b8cba8a646e7ec055ec714190be2a25c4cdb92105e49ae3201235a64fa353ed3f65672c857a46aebfc7d17fef32' +
    '9b1d06b4dc5438a7d5a0cc7dbc9c872ee6d4f930451adbfe9863ff016fb8e8e28670da591633c634f173e5800cfd175c611cb76978b695a574d037f8f34b183d' +
    '6bfbadb28f36604e97a9150f130793841ee1e08eee76cf8858b528404daaaba849afb32fd9772d479f899d9ee98239a1d2de83a2439975725d24140a4c031f3a' +
    '19c3fcc122ce663bcadfc8d34a23c596793cb0cb5148e70bfaa462564400b1c992915f29276a50d65eac0df51b31943ef468027cf0eb08097b52d881c26d575a'
);

/** How each model packs image data before the zlib step. */
export type ImageCodec = { table: Uint8Array | null; windowBits: number };
export const CODECS: Record<ModelId, ImageCodec> = {
  A80: { table: LIHU_TABLE, windowBits: 10 },
  // Compress_codeESC (NativeCodeType 12): zlib with a 1 KB window, no substitution.
  Y50: { table: null, windowBits: 10 },
  TSPL: { table: CODE941_TABLE, windowBits: 15 },
};

/* ---------- Replies ---------- */

/** The SDK's classifier for bytes the printer sends (〇Ooo.O8〇oO8〇88). */
export function classifyReply(data: Uint8Array): 'system' | 'error' | 'other' {
  const n = data.length;
  if (n === 0) return 'system';
  if (n === 2) {
    if (data[0] === 0x45 && data[1] === 0x52) return 'error';
    if (data[0] === 0xff) return 'system';
    return 'other';
  }
  if (n === 9) return data[0] === 0xfa && data[1] === 0x01 ? 'system' : 'other';
  if (n === 4) return data[0] === 0x45 && data[1] === 0x52 && data[2] === 0x0d && data[3] === 0x0a ? 'error' : 'other';
  if (n === 5) return data[0] === 0x1b && data[1] === 0x1f && data[2] === 0xfe ? 'system' : 'other';
  if (n > 2 && data[0] === 0x1b && data[1] === 0x1e && data[2] === 0x01) return 'system';
  if (n > 3 && data[0] === 0x1a && data[1] === 0x02 && data[n - 2] === 0x41 && data[n - 1] === 0xa1) return 'system';
  return 'other';
}

export type PrinterState = 'ready' | 'printing' | 'cover-open' | 'no-paper' | 'low-battery' | 'overheated' | 'unknown';

/** Reply to ESC.status (Printer.data2Str "STATUS"). Ready, printing and low battery may print. */
export function parseStatus(data: Uint8Array): PrinterState {
  if (data.length === 0 || data.length > 2) return 'unknown';
  const b = data[0];
  if (b === 0) return 'ready';
  if (b & 0x02) return 'cover-open';
  if (b & 0x04) return 'no-paper';
  if (b & 0x08) return 'low-battery';
  if (b & 0x10) return 'overheated';
  if (b & 0x01) return 'printing';
  return 'unknown';
}

export const canPrintIn = (state: PrinterState) => state === 'ready' || state === 'printing' || state === 'low-battery';

/** Unprompted "FF xx" reports. Meaning from the vendor demo's comments, not from SDK code. */
export function parseReport(data: Uint8Array): PrinterState | null {
  if (data.length !== 2 || data[0] !== 0xff) return null;
  return ({ 1: 'no-paper', 2: 'cover-open', 3: 'overheated', 4: 'low-battery' } as Record<number, PrinterState>)[data[1]] ?? 'unknown';
}

/**
 * The SDK's test for "this reply ends the page" (〇O.read for PRINT_IMG tasks + A80Printer.copyDone):
 * continuous paper answers 0xAA (or xx xx AA); gap, black-mark and tattoo paper answer "OK".
 */
export function isPageDone(data: Uint8Array, paper: PaperType) {
  if (paper === 'continuous') return data[0] === 0xaa || (data.length === 3 && data[2] === 0xaa);
  for (let i = 0; i + 1 < data.length; i++) if (data[i] === 0x4f && data[i + 1] === 0x4b) return true;
  return false;
}

/**
 * Whether the printer has answered for a page, by the same rule as the phone app: any "done" answer counts, whatever
 * the paper. On the last page any other answer does too, except a late reply to the status question (one small byte).
 */
export function pageAnswered(chunk: Uint8Array, all: Uint8Array, last: boolean) {
  for (const data of [chunk, all]) if (isPageDone(data, 'continuous') || isPageDone(data, 'gap')) return true;
  if (chunk.length === 2 && chunk[0] === 0xfe) return true;
  return last && classifyReply(chunk) === 'other' && !(chunk.length === 1 && chunk[0] < 0x20);
}

/** The answer to ESC.battery as a percentage: its last byte (as in the phone app). Undefined for anything else. */
export function batteryAnswer(data: Uint8Array): number | undefined {
  if (data.length === 0 || data.length > 4 || parseReport(data) || classifyReply(data) === 'error' || isPageDone(data, 'gap')) return undefined;
  const value = data[data.length - 1];
  return value >= 1 && value <= 100 ? value : undefined;
}

/** The answer to ESC.status, or undefined for bytes left over from an earlier page (0xAA, "OK"). */
export function statusAnswer(data: Uint8Array): PrinterState | undefined {
  const report = parseReport(data);
  if (report && report !== 'unknown') return report;
  if (data.length === 0 || data.length > 2 || [0xaa, 0xfe, 0x4f, 0x4b].includes(data[0])) return undefined;
  return parseStatus(data);
}

export function concat(parts: readonly Uint8Array[]) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(value)));
}
