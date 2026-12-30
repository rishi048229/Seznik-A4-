import { PDFDocument, PDFDict, PDFName, PDFNumber, PDFRef } from 'pdf-lib';

import { PdfToolError } from './pdf-tools';

/**
 * Passwords on PDFs, on the device:
 * - Protect: @pdfsmaller/pdf-encrypt-lite (MIT), the standard RC4 128-bit security handler every PDF reader
 *   understands. Pure JavaScript, so it runs on the phone too.
 * - Unlock (with the password): RC4 and AES-128 with our own pure-JavaScript decryption (pdf-aes.ts, phone
 *   and web); AES-256 with @pdfsmaller/pdf-decrypt (MIT) via Web Crypto (browsers only).
 */

export type EncryptionInfo = { encrypted: false } | { encrypted: true; algorithm: 'RC4' | 'AES-128' | 'AES-256' | 'unknown'; version: number; revision: number };

/** Whether (and how) a PDF is password-protected, without needing the password. */
export async function pdfEncryption(bytes: Uint8Array): Promise<EncryptionInfo> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false });
  } catch {
    throw new PdfToolError('This file could not be read. It may be damaged or not a PDF.', 'invalid');
  }
  const ref = doc.context.trailerInfo.Encrypt;
  if (!ref) return { encrypted: false };
  const dict = ref instanceof PDFRef ? doc.context.lookup(ref) : ref;
  if (!(dict instanceof PDFDict)) return { encrypted: true, algorithm: 'unknown', version: 0, revision: 0 };
  const n = (k: string) => {
    const v = dict.lookup(PDFName.of(k));
    return v instanceof PDFNumber ? v.asNumber() : 0;
  };
  const version = n('V');
  const revision = n('R');
  const algorithm = version === 5 ? 'AES-256' : version === 4 ? 'AES-128' : version >= 1 && version <= 2 ? 'RC4' : 'unknown';
  return { encrypted: true, algorithm, version, revision };
}

export type ProtectOptions = {
  /** Asked for when the PDF is opened. */
  password: string;
  /** Lets the holder change permissions; random when empty. */
  ownerPassword?: string;
  allowPrinting?: boolean;
  allowCopying?: boolean;
  allowModifying?: boolean;
};

function randomOwner() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let out = '';
  const random = new Uint32Array(24);
  if (typeof globalThis.crypto?.getRandomValues === 'function') globalThis.crypto.getRandomValues(random);
  else for (let i = 0; i < 24; i += 1) random[i] = Math.floor(Math.random() * 0xffffffff);
  for (const n of random) out += chars[n % chars.length];
  return out;
}

export async function protectPdf(bytes: Uint8Array, options: ProtectOptions): Promise<Uint8Array> {
  if (!options.password) throw new PdfToolError('Type a password.', 'empty');
  const { encryptPDF } = await import('@pdfsmaller/pdf-encrypt-lite');
  try {
    return await encryptPDF(bytes, options.password, {
      ownerPassword: options.ownerPassword || randomOwner(),
      allowPrinting: options.allowPrinting !== false,
      allowHighQualityPrint: options.allowPrinting !== false,
      allowCopying: options.allowCopying !== false,
      allowExtraction: true,
      allowModifying: options.allowModifying !== false,
      allowAnnotating: options.allowModifying !== false,
      allowFillingForms: true,
      allowAssembly: options.allowModifying !== false,
    });
  } catch (error) {
    const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
    if ((error as { code?: string }).code === 'ALREADY_ENCRYPTED' || /already/i.test(text)) throw new PdfToolError('This PDF already has a password. Unlock it first to set a new one.', 'encrypted');
    if (/encod/i.test(text)) throw new PdfToolError('Use English letters, numbers and symbols in the password.', 'range');
    throw new PdfToolError('Could not add the password to this PDF.', 'invalid');
  }
}

export class WrongPasswordError extends PdfToolError {
  constructor() {
    super('That password is not right. Check capital letters and try again.', 'encrypted');
  }
}

/**
 * Removes the password (you must know it). Throws WrongPasswordError, or PdfToolError('range') when this
 * device cannot read that kind of encryption (AES-256 without Web Crypto, public-key security).
 * RC4 and AES-128 (V1–V4): our own decryption (pdf-aes.ts), which keeps the text and handles object streams.
 * AES-256 (V5): @pdfsmaller/pdf-decrypt with Web Crypto.
 */
export async function unlockPdf(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  const info = await pdfEncryption(bytes);
  if (!info.encrypted) throw new PdfToolError('This PDF has no password. It opens and prints as it is.', 'empty');
  if (info.version >= 1 && info.version <= 4) {
    const { decryptStandardPdf, AesPasswordError } = await import('./pdf-aes');
    try {
      return await decryptStandardPdf(bytes, password);
    } catch (error) {
      if (error instanceof AesPasswordError) throw new WrongPasswordError();
      throw new PdfToolError(`This PDF uses ${info.algorithm === 'unknown' ? 'an unusual' : info.algorithm} encryption that cannot be removed here.`, 'range');
    }
  }
  const subtle = typeof globalThis.crypto !== 'undefined' && !!globalThis.crypto?.subtle;
  if (info.algorithm !== 'AES-256' || !subtle) {
    throw new PdfToolError(`This PDF uses ${info.algorithm === 'unknown' ? 'an unusual' : info.algorithm} encryption, which cannot be removed here.`, 'range');
  }
  const { decryptPDF } = await import('@pdfsmaller/pdf-decrypt');
  try {
    return await decryptPDF(bytes, password);
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    if (/incorrect password/i.test(text)) throw new WrongPasswordError();
    if (/unsupported/i.test(text)) throw new PdfToolError('This kind of PDF encryption cannot be removed here.', 'range');
    throw new PdfToolError('Could not remove the password from this PDF.', 'invalid');
  }
}
