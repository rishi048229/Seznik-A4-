/**
 * What a file really is (by its first bytes, not its name), and plain words for the errors the converter
 * libraries throw. Shared by the website and the phone app: pure functions, no DOM.
 */

export type SniffedKind = 'pdf' | 'zip' | 'ole' | 'png' | 'jpeg' | 'gif' | 'webp' | 'bmp' | 'rtf' | 'text' | 'empty' | 'binary';

const LABEL: Record<SniffedKind, string> = {
  pdf: 'a PDF',
  zip: 'a ZIP-based file (Word, Excel, PowerPoint or similar)',
  ole: 'an old Office 97–2003 file (.doc, .xls or .ppt)',
  png: 'a PNG picture',
  jpeg: 'a JPG photo',
  gif: 'a GIF picture',
  webp: 'a WebP picture',
  bmp: 'a BMP picture',
  rtf: 'an RTF document',
  text: 'a text file',
  empty: 'empty',
  binary: 'an unknown or damaged file',
};

const startsWith = (bytes: Uint8Array, sig: number[], at = 0) => bytes.length >= at + sig.length && sig.every((b, i) => bytes[at + i] === b);

/** Share of characters that are control or "replacement" characters in the first 64 KB decoded as UTF-8. */
export function garbageRatio(bytes: Uint8Array): number {
  const sample = bytes.subarray(0, 65536);
  if (!sample.length) return 0;
  const text = new TextDecoder('utf-8', { fatal: false }).decode(sample);
  let bad = 0;
  let total = 0;
  for (const ch of text) {
    total += 1;
    const c = ch.codePointAt(0)!;
    if (c === 0xfffd || (c < 32 && c !== 9 && c !== 10 && c !== 13 && c !== 12)) bad += 1;
  }
  return total ? bad / total : 0;
}

export function sniffKind(bytes: Uint8Array): SniffedKind {
  if (!bytes.length) return 'empty';
  // %PDF may come after a little junk (some mailers add a header); readers accept it within 1 KB.
  const head = bytes.subarray(0, 1024);
  for (let i = 0; i + 4 < head.length; i += 1) if (head[i] === 0x25 && head[i + 1] === 0x50 && head[i + 2] === 0x44 && head[i + 3] === 0x46) return 'pdf';
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]) || startsWith(bytes, [0x50, 0x4b, 0x05, 0x06])) return 'zip';
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return 'ole';
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47])) return 'png';
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'jpeg';
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38])) return 'gif';
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return 'webp';
  if (startsWith(bytes, [0x42, 0x4d])) return garbageRatio(bytes) > 0.05 ? 'bmp' : 'text';
  if (startsWith(bytes, [0x7b, 0x5c, 0x72, 0x74, 0x66])) return 'rtf';
  // UTF-16 text (Excel's "Unicode text" export) starts with a byte-order mark.
  if (startsWith(bytes, [0xff, 0xfe]) || startsWith(bytes, [0xfe, 0xff])) return 'text';
  return garbageRatio(bytes) > 0.05 ? 'binary' : 'text';
}

/** "It looks like a PDF." for an error message. */
export function kindLabel(kind: SniffedKind) {
  return LABEL[kind];
}

export class WrongFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WrongFileError';
  }
}

/**
 * Throws WrongFileError with plain words when `bytes` is not one of `allowed`. `what` names the expected
 * type ("a Word (.docx) file").
 */
export function expectKind(bytes: Uint8Array, allowed: SniffedKind[], what: string, name = 'This file'): SniffedKind {
  const kind = sniffKind(bytes);
  if (allowed.includes(kind)) return kind;
  if (kind === 'empty') throw new WrongFileError(`${name} is empty (0 bytes). Download it again and pick the new copy.`);
  if (kind === 'ole' && allowed.includes('zip')) throw new WrongFileError(`${name} is an old Office 97–2003 file. Open it in Office or Google Docs and save it in the new format (.docx, .xlsx or .pptx), then pick it again.`);
  const hint = kind === 'pdf' ? ' To work with a PDF, use the PDF tools instead.' : kind === 'png' || kind === 'jpeg' || kind === 'gif' || kind === 'webp' ? ' For photos, use Images to PDF.' : '';
  throw new WrongFileError(`${name} isn’t ${what}: it looks like ${kindLabel(kind)}.${hint}`);
}

/**
 * Plain words for an error from a converter library (JSZip, mammoth, SheetJS, pdf.js, pdf-lib): what went
 * wrong, never stack text or URLs. Messages that are already ours pass through.
 */
export function friendlyError(error: unknown, fallback: string, what = 'this file'): string {
  const name = error instanceof Error ? error.name : '';
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const text = `${name} ${raw}`;
  if (name === 'PdfToolError' || name === 'WrongFileError' || name === 'WrongPasswordError') return raw || fallback;
  if (/PasswordException|No password given|EncryptedPDFError|is encrypted|encrypted PDF/i.test(text)) return `${cap(what)} is password-protected. Use Unlock PDF first (you need the password), then try again.`;
  if (/central directory|is this a zip|corrupted zip|zip file|end of data reached|invalid signature/i.test(text)) return `${cap(what)} could not be opened. It is damaged, or a different kind of file with the wrong name.`;
  if (/InvalidPDFException|Invalid PDF|No PDF header|bad XRef|XRef|Failed to parse PDF|MissingPDFException|UnexpectedResponseException|trailer/i.test(text)) return `${cap(what)} is damaged or incomplete and could not be read. Try Repair PDF, or download it again.`;
  if (/out of memory|allocation failed|array buffer allocation|invalid typed array length|invalid array length|maximum call stack|RangeError/i.test(text)) return `${cap(what)} is too big to handle in this browser. Try a smaller file, or split it into parts first.`;
  if (/QuotaExceeded/i.test(text)) return 'This browser has run out of storage space. Free some space and try again.';
  if (/Failed to fetch|NetworkError|Load failed|network/i.test(text)) return 'The connection dropped. Check the internet and try again.';
  if (/AbortError|aborted/i.test(text)) return 'Stopped.';
  if (!raw || raw.length > 220 || /https?:\/\/|\bat\s+\S+\s*\(|\n\s+at\s|\.js:\d+|undefined|null|TypeError|ReferenceError|SyntaxError|is not a function|Cannot read/i.test(raw)) return fallback;
  return raw;
}

function cap(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
