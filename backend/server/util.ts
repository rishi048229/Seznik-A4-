import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const sha256 = (v: string | Buffer): Buffer => createHash('sha256').update(v).digest();
export const sha256hex = (v: string | Buffer): string => createHash('sha256').update(v).digest('hex');
export const hmac = (key: string, v: string): Buffer => createHmac('sha256', key).update(v).digest();
export const b64url = (b: Buffer): string => b.toString('base64url');
export const randomToken = (bytes = 32): string => randomBytes(bytes).toString('base64url');

export function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

export const byteLength = (v: unknown): number => Buffer.byteLength(JSON.stringify(v) ?? 'null', 'utf8');

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

/** E.164 or null. A bare Indian mobile number (10 digits starting 6-9, optional 0 / 91 prefix) becomes +91. */
export function normalizePhone(raw: string): string | null {
  let s = raw.trim().replace(/[\s\-().]/g, '');
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (s.startsWith('+')) return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
  if (/^0?[6-9]\d{9}$/.test(s)) return '+91' + s.replace(/^0/, '');
  if (/^91[6-9]\d{9}$/.test(s)) return '+' + s;
  return null;
}

export const clamp = (v: unknown, n = 120): string | undefined => {
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined;
};

/** Stable uuid from a name (dev users only). */
export function uuidFromName(name: string): string {
  const h = sha256hex('seznik-dev:' + name);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/**
 * True if serialized JSON holds something Postgres jsonb cannot store: \u0000 or an unpaired surrogate.
 * (JSON.stringify only writes \uD800-\uDFFF as an escape when the surrogate is unpaired.) An escaped backslash
 * followed by "u0000" is ordinary text, so the match must start after an even number of backslashes.
 */
export function hasUnstorableText(json: string): boolean {
  return /(?<!\\)(?:\\\\)*\\u(?:0000|d[89a-f][0-9a-f]{2})/i.test(json);
}

export const BASE_ID = /^[A-Za-z0-9_:.-]{1,64}$/;
export const DEVICE_ID = /^[A-Za-z0-9_-]{1,64}$/;
export const SHA256_HEX = /^[a-f0-9]{64}$/;
export const BLOB_KEY = /^b\/[a-f0-9]{64}$/;
export const CURSOR = /^s\d{1,15}$/;
