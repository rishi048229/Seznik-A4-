/**
 * Linear barcode encoders (Code 128, Code 39, EAN-13, UPC-A). Pure functions: they turn a value into
 * alternating bar / space widths in modules (the narrowest bar = 1), so any renderer (SVG, canvas,
 * Skia) can draw them at an exact size. Nothing here knows about pixels or mm.
 */

export type Symbology = 'code128' | 'code39' | 'ean13' | 'upca';

export const SYMBOLOGIES: { key: Symbology; label: string; hint: string }[] = [
  { key: 'code128', label: 'Code 128', hint: 'Any letters, numbers and symbols' },
  { key: 'code39', label: 'Code 39', hint: 'Capital letters, numbers, - . space $ / + %' },
  { key: 'ean13', label: 'EAN-13', hint: '12 or 13 digits (shop products)' },
  { key: 'upca', label: 'UPC-A', hint: '11 or 12 digits' },
];

export type Bars = {
  /** Alternating widths in modules, starting with a bar. */
  widths: number[];
  /** Total modules (sum of widths). */
  modules: number;
  /** What to print under the bars. */
  text: string;
};

export type BarsResult = { ok: true; bars: Bars } | { ok: false; error: string };

// ---- Code 128 -------------------------------------------------------------------------------
// Bar/space widths of the 106 symbols plus the 7-element stop pattern.
const C128 = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232',
];
const C128_STOP = '2331112';
const START_B = 104;
const START_C = 105;
const CODE_C = 99;
const CODE_B = 100;

/** Code 128 holds printable ASCII (space … ~). */
export function code128Issue(value: string) {
  if (!value) return 'Type something for the barcode to say.';
  for (const ch of value) {
    const c = ch.charCodeAt(0);
    if (c < 32 || c > 126) return `Code 128 can't hold "${ch}". Use English letters, numbers and symbols.`;
  }
  return null;
}

function digitRun(value: string, from: number) {
  let n = 0;
  while (from + n < value.length && value[from + n] >= '0' && value[from + n] <= '9') n += 1;
  return n;
}

export function encodeCode128(value: string): BarsResult {
  const issue = code128Issue(value);
  if (issue) return { ok: false, error: issue };
  const codes: number[] = [];
  let i = 0;
  // Start in set C when the value opens with 4+ digits (or is all digits, even length), else set B.
  const first = digitRun(value, 0);
  let set: 'B' | 'C' = first >= 4 || (first === value.length && first >= 2 && first % 2 === 0) ? 'C' : 'B';
  codes.push(set === 'C' ? START_C : START_B);
  while (i < value.length) {
    if (set === 'C') {
      const run = digitRun(value, i);
      if (run >= 2) {
        const pairs = Math.floor(run / 2);
        for (let k = 0; k < pairs; k += 1) codes.push(Number(value.slice(i + k * 2, i + k * 2 + 2)));
        i += pairs * 2;
        continue;
      }
      codes.push(CODE_B);
      set = 'B';
      continue;
    }
    const run = digitRun(value, i);
    // Switch to set C for a long run of digits (6+ in the middle, 4+ at the very end).
    if (run >= 6 || (run >= 4 && i + run === value.length)) {
      // An odd run starts with one digit in set B so the pairs line up.
      if (run % 2 === 1) {
        codes.push(value.charCodeAt(i) - 32);
        i += 1;
      }
      codes.push(CODE_C);
      set = 'C';
      continue;
    }
    codes.push(value.charCodeAt(i) - 32);
    i += 1;
  }
  let sum = codes[0];
  for (let k = 1; k < codes.length; k += 1) sum += codes[k] * k;
  codes.push(sum % 103);
  const widths: number[] = [];
  for (const code of codes) for (const ch of C128[code]) widths.push(Number(ch));
  for (const ch of C128_STOP) widths.push(Number(ch));
  return { ok: true, bars: { widths, modules: widths.reduce((a, b) => a + b, 0), text: value } };
}

// ---- Code 39 --------------------------------------------------------------------------------
// Nine elements per character (bar, space, bar, …), 'w' = wide. Wide is 2 modules (the minimum ratio).
const C39: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn',
  F: 'nnwnwwnnn', G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn',
  K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww', O: 'wnnnwnnwn',
  P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn',
  U: 'wwnnnnnnw', V: 'nwwnnnnnw', W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '*': 'nwnnwnwnn',
  $: 'nwnwnwnnn', '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn',
};

export function code39Clean(value: string) {
  return value.toUpperCase();
}

export function code39Issue(value: string) {
  if (!value) return 'Type something for the barcode to say.';
  for (const ch of code39Clean(value)) {
    if (ch === '*' || !C39[ch]) return `Code 39 can't hold "${ch}". Use capital letters, numbers and - . space $ / + %.`;
  }
  return null;
}

export function encodeCode39(value: string): BarsResult {
  const issue = code39Issue(value);
  if (issue) return { ok: false, error: issue };
  const clean = code39Clean(value);
  const widths: number[] = [];
  const chars = `*${clean}*`;
  for (let c = 0; c < chars.length; c += 1) {
    for (const ch of C39[chars[c]]) widths.push(ch === 'w' ? 2 : 1);
    if (c < chars.length - 1) widths.push(1); // narrow gap between characters
  }
  return { ok: true, bars: { widths, modules: widths.reduce((a, b) => a + b, 0), text: clean } };
}

// ---- EAN-13 / UPC-A -------------------------------------------------------------------------
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

export function checkDigit(digits: string) {
  // Weights 3,1,3,1… counted from the right of the payload (EAN-13 and UPC-A share the rule).
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    const d = digits.charCodeAt(digits.length - 1 - i) - 48;
    sum += i % 2 === 0 ? d * 3 : d;
  }
  return (10 - (sum % 10)) % 10;
}

function bitsToWidths(bits: string) {
  const widths: number[] = [];
  let run = 1;
  for (let i = 1; i < bits.length; i += 1) {
    if (bits[i] === bits[i - 1]) run += 1;
    else {
      widths.push(run);
      run = 1;
    }
  }
  widths.push(run);
  return widths; // every pattern here starts with a bar (a '1')
}

export function ean13Issue(value: string) {
  const v = value.replace(/\s/g, '');
  if (!/^\d+$/.test(v)) return 'EAN-13 holds digits only.';
  if (v.length !== 12 && v.length !== 13) return `EAN-13 needs 12 or 13 digits (you typed ${v.length}). The last digit is added for you.`;
  if (v.length === 13 && checkDigit(v.slice(0, 12)) !== Number(v[12])) return `The last digit should be ${checkDigit(v.slice(0, 12))} for this number.`;
  return null;
}

export function ean13Full(value: string) {
  const v = value.replace(/\s/g, '');
  return v.length === 12 ? v + checkDigit(v) : v;
}

export function encodeEan13(value: string): BarsResult {
  const issue = ean13Issue(value);
  if (issue) return { ok: false, error: issue };
  const full = ean13Full(value);
  const parity = PARITY[Number(full[0])];
  let bits = '101';
  for (let i = 0; i < 6; i += 1) bits += (parity[i] === 'L' ? L : G)[Number(full[1 + i])];
  bits += '01010';
  for (let i = 0; i < 6; i += 1) bits += R[Number(full[7 + i])];
  bits += '101';
  const widths = bitsToWidths(bits);
  return { ok: true, bars: { widths, modules: bits.length, text: `${full[0]} ${full.slice(1, 7)} ${full.slice(7)}` } };
}

export function upcaIssue(value: string) {
  const v = value.replace(/\s/g, '');
  if (!/^\d+$/.test(v)) return 'UPC-A holds digits only.';
  if (v.length !== 11 && v.length !== 12) return `UPC-A needs 11 or 12 digits (you typed ${v.length}). The last digit is added for you.`;
  if (v.length === 12 && checkDigit(v.slice(0, 11)) !== Number(v[11])) return `The last digit should be ${checkDigit(v.slice(0, 11))} for this number.`;
  return null;
}

export function encodeUpca(value: string): BarsResult {
  const issue = upcaIssue(value);
  if (issue) return { ok: false, error: issue };
  const v = value.replace(/\s/g, '');
  const full = v.length === 11 ? v + checkDigit(v) : v;
  let bits = '101';
  for (let i = 0; i < 6; i += 1) bits += L[Number(full[i])];
  bits += '01010';
  for (let i = 6; i < 12; i += 1) bits += R[Number(full[i])];
  bits += '101';
  return { ok: true, bars: { widths: bitsToWidths(bits), modules: bits.length, text: `${full[0]} ${full.slice(1, 6)} ${full.slice(6, 11)} ${full[11]}` } };
}

export function encodeBars(symbology: Symbology, value: string): BarsResult {
  if (symbology === 'code39') return encodeCode39(value);
  if (symbology === 'ean13') return encodeEan13(value);
  if (symbology === 'upca') return encodeUpca(value);
  return encodeCode128(value);
}

/** A friendly reason the value cannot be encoded, or null when it can. */
export function barcodeIssue(symbology: Symbology, value: string) {
  const result = encodeBars(symbology, value);
  return result.ok ? null : result.error;
}

/** What a barcode needs before the user has typed anything: a value that always encodes. */
export function sampleValue(symbology: Symbology) {
  if (symbology === 'ean13') return '590123412345';
  if (symbology === 'upca') return '03600029145';
  if (symbology === 'code39') return 'A4PRINT';
  return 'A4PRINT-001';
}
