import { bytesToHex } from './base64';
import { ApiError } from './errors';
import type { CryptoPort } from './ports';

/**
 * Print from anywhere (backend/API.md "Print jobs"): a device sends a rendered A4 PDF, one of the user's phones
 * takes it, prints it on its Seznik printer and reports back. Shared by the phone and the website.
 */

export type PrintJobStatus = 'queued' | 'received' | 'printing' | 'done' | 'failed' | 'cancelled';
export const PRINT_JOB_STATUSES: PrintJobStatus[] = ['queued', 'received', 'printing', 'done', 'failed', 'cancelled'];

export type PrintJob = {
  id: string;
  title: string;
  pageCount: number;
  copies: number;
  /** Blob key of the PDF: b/<sha256>. */
  pdf: string;
  pdfSize: number;
  status: PrintJobStatus;
  error: string | null;
  sourceDevice: string;
  sourceName: string | null;
  targetDevice: string | null;
  claimedBy: string | null;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
};

/** A hint that print jobs may have changed: a socket message (with id), the socket coming up, or a poll. */
export type PrintJobHint = { id?: string; status?: PrintJobStatus; deviceId?: string };

export const MAX_PRINT_PDF_BYTES = 16 * 1024 * 1024;

export function isOpenJob(job: Pick<PrintJob, 'status'>): boolean {
  return job.status === 'queued' || job.status === 'received' || job.status === 'printing';
}

/** Words for the sender's status toast. */
export function printJobStatusText(job: Pick<PrintJob, 'status' | 'error'>): string {
  switch (job.status) {
    case 'queued':
      return 'Waiting for your phone. Open the A4 app on a phone connected to a printer.';
    case 'received':
      return 'Your phone has the job';
    case 'printing':
      return 'Printing on your phone…';
    case 'done':
      return 'Printed';
    case 'failed':
      return job.error ? `Could not print: ${job.error}` : 'Could not print';
    case 'cancelled':
      return 'Dismissed on the phone';
  }
}

type Obj = Record<string, unknown>;
const bad = (what: string): never => {
  throw new ApiError(502, 'invalid_response', `Unexpected reply from the server (${what})`);
};
const str = (o: Obj, k: string) => (typeof o[k] === 'string' ? (o[k] as string) : bad(k));
const num = (o: Obj, k: string) => (typeof o[k] === 'number' && Number.isFinite(o[k]) ? (o[k] as number) : bad(k));
const optStr = (o: Obj, k: string) => (o[k] == null ? null : typeof o[k] === 'string' ? (o[k] as string) : bad(k));

export function parsePrintJob(value: unknown): PrintJob {
  const o = value && typeof value === 'object' && !Array.isArray(value) ? (value as Obj) : bad('print job');
  const status = str(o, 'status') as PrintJobStatus;
  if (!PRINT_JOB_STATUSES.includes(status)) bad('status');
  const pdf = str(o, 'pdf');
  if (!/^b\/[a-f0-9]{64}$/.test(pdf)) bad('pdf');
  return {
    id: str(o, 'id'),
    title: str(o, 'title'),
    pageCount: num(o, 'pageCount'),
    copies: num(o, 'copies'),
    pdf,
    pdfSize: num(o, 'pdfSize'),
    status,
    error: optStr(o, 'error'),
    sourceDevice: str(o, 'sourceDevice'),
    sourceName: optStr(o, 'sourceName'),
    targetDevice: optStr(o, 'targetDevice'),
    claimedBy: optStr(o, 'claimedBy'),
    createdAt: num(o, 'createdAt'),
    updatedAt: num(o, 'updatedAt'),
    expiresAt: num(o, 'expiresAt'),
  };
}

export function parsePrintJobs(value: unknown): PrintJob[] {
  const o = value && typeof value === 'object' ? (value as Obj) : bad('print jobs');
  if (!Array.isArray(o.jobs)) bad('jobs');
  return (o.jobs as unknown[]).map(parsePrintJob);
}

/** A random v4 UUID: the client id that makes "send" safe to retry. */
export function uuidV4(crypto: Pick<CryptoPort, 'randomBytes'>): string {
  const b = crypto.randomBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = bytesToHex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Counts pages in a PDF by its page objects (good enough for the job card; the printer renders the real thing). */
export function countPdfPages(bytes: Uint8Array): number {
  let text = '';
  // Page objects sit in the uncompressed object headers even when content streams are compressed.
  const step = 8192;
  for (let i = 0; i < bytes.length; i += step) text += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + step)));
  const n = (text.match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length;
  return Math.max(1, Math.min(200, n));
}
