import { bytesToHex } from './base64';
import { ApiError } from './errors';
import type { CryptoPort } from './ports';
import { ID_PATTERN } from './types';

/**
 * Print from anywhere (backend/API.md "Print jobs"): a device sends a rendered A4 PDF, one of the user's phones
 * takes it, prints it on its Seznik printer and reports back. Shared by the phone and the website.
 *
 * A job can also come WITHOUT a PDF and point at a synced item instead (`source`), e.g. a bill an AI app asked
 * Seznik to print: the server cannot lay out pages, so the phone renders the item itself (see printJobPlan).
 */

export type PrintJobStatus = 'queued' | 'received' | 'printing' | 'done' | 'failed' | 'cancelled';
export const PRINT_JOB_STATUSES: PrintJobStatus[] = ['queued', 'received', 'printing', 'done', 'failed', 'cancelled'];

/**
 * A synced item the phone renders itself. Kept as the server sent it (kinds this app does not know are not an
 * error here: printJobPlan turns them into a clear "cannot print this" for the phone to report).
 */
export type PrintJobSource = { kind: string; collection: string | null; id: string | null };

export type PrintJob = {
  id: string;
  title: string;
  pageCount: number;
  copies: number;
  /** Blob key of the PDF: b/<sha256>. Null when the phone renders the pages from `source`. */
  pdf: string | null;
  /** 0 when there is no PDF. */
  pdfSize: number;
  /** Where the pages come from when there is no PDF. Null for an ordinary PDF job. */
  source: PrintJobSource | null;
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

const asObj = (v: unknown): Obj | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null);

/** Lenient on purpose: an unknown or odd source must not make the whole job list unreadable. */
function parseSource(value: unknown): PrintJobSource | null {
  if (value == null) return null;
  const o = asObj(value);
  if (!o) return { kind: 'invalid', collection: null, id: null };
  return {
    kind: typeof o.kind === 'string' && o.kind ? o.kind.slice(0, 40) : 'invalid',
    collection: typeof o.collection === 'string' ? o.collection : null,
    id: typeof o.id === 'string' ? o.id : null,
  };
}

export function parsePrintJob(value: unknown): PrintJob {
  const o = asObj(value) ?? bad('print job');
  const status = str(o, 'status') as PrintJobStatus;
  if (!PRINT_JOB_STATUSES.includes(status)) bad('status');
  const pdf = optStr(o, 'pdf');
  if (pdf !== null && !/^b\/[a-f0-9]{64}$/.test(pdf)) bad('pdf');
  return {
    id: str(o, 'id'),
    title: str(o, 'title'),
    pageCount: num(o, 'pageCount'),
    copies: num(o, 'copies'),
    pdf,
    pdfSize: typeof o.pdfSize === 'number' && Number.isFinite(o.pdfSize) ? o.pdfSize : pdf ? bad('pdfSize') : 0,
    source: parseSource(o.source),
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
  const jobs: PrintJob[] = [];
  for (const raw of o.jobs as unknown[]) {
    try {
      jobs.push(parsePrintJob(raw));
    } catch {
      // One unreadable job must not hide the others; it is skipped.
    }
  }
  return jobs;
}

/** What the receiving phone has to do for a job. */
export type PrintJobPlan =
  | { kind: 'pdf'; pdf: string }
  /** Render the synced bill (documents item `bill:<billId>`) on the phone, like printing it from the bill book. */
  | { kind: 'bill'; billId: string; itemId: string }
  /** Render the synced canvas design (designs item `<designId>`), e.g. a notice an AI app made, like printing it from the canvas. */
  | { kind: 'design'; designId: string }
  /** Cannot be printed here; `reason` is plain words for the person and the sender (reported as the failure). */
  | { kind: 'unsupported'; reason: string };

const BILL_ITEM = /^bill:(.+)$/;
export const UPDATE_APP_REASON = 'This kind of print job needs a newer A4 app. Update the app on your phone and send it again.';

/**
 * Decides how a job is printed. A PDF, when there is one, always wins (it is exactly what the sender saw).
 * Otherwise `{ kind: 'document', collection: 'documents', id: 'bill:<id>' }` (a bill) and
 * `{ kind: 'document', collection: 'designs', id: '<design id>' }` (a canvas design) are known.
 */
export function printJobPlan(job: Pick<PrintJob, 'pdf' | 'source'>): PrintJobPlan {
  if (job.pdf) return { kind: 'pdf', pdf: job.pdf };
  const source = job.source;
  if (!source) return { kind: 'unsupported', reason: 'This print job has nothing to print. Send it again.' };
  if (source.kind === 'document' && source.collection === 'designs') {
    const designId = source.id ?? '';
    return ID_PATTERN.test(designId) && !designId.includes(':') ? { kind: 'design', designId } : { kind: 'unsupported', reason: UPDATE_APP_REASON };
  }
  if (source.kind !== 'document' || source.collection !== 'documents') return { kind: 'unsupported', reason: UPDATE_APP_REASON };
  const id = source.id ?? '';
  const match = ID_PATTERN.test(id) ? BILL_ITEM.exec(id) : null;
  if (!match) return { kind: 'unsupported', reason: UPDATE_APP_REASON };
  return { kind: 'bill', billId: match[1], itemId: id };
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
/** The printer takes at most `max` copies in one go: 20 copies are printed as 9 + 9 + 2. */
export function copyBatches(copies: number, max: number): number[] {
  const out: number[] = [];
  for (let left = Math.max(1, Math.round(copies) || 1); left > 0; left -= max) out.push(Math.min(max, left));
  return out;
}

/**
 * Whether the phone's inbox shows a job. `handledAt` is the job's `updatedAt` when this phone finished with it (printed,
 * failed or dismissed): it comes back only when the sender pressed "Send again" after that.
 */
export function offerJob(job: Pick<PrintJob, 'status' | 'claimedBy' | 'updatedAt'>, me: string, handledAt: number | undefined): boolean {
  if (handledAt !== undefined) return job.status === 'queued' && job.updatedAt > handledAt;
  return job.status === 'queued' || job.claimedBy === me;
}

export function countPdfPages(bytes: Uint8Array): number {
  let text = '';
  // Page objects sit in the uncompressed object headers even when content streams are compressed.
  const step = 8192;
  for (let i = 0; i < bytes.length; i += step) text += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + step)));
  const n = (text.match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length;
  return Math.max(1, Math.min(200, n));
}
