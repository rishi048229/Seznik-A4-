import { ApiError } from './errors';
import {
  BLOB_KEY_PATTERN,
  ID_PATTERN,
  isCollection,
  type Item,
  type MeResponse,
  type PullResponse,
  type PushResult,
  type UploadUrlResponse,
} from './types';

/** Responses are checked before anything is stored: a wrong shape is an error, never data. */

type Obj = Record<string, unknown>;

function obj(value: unknown): Obj | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Obj) : null;
}

function bad(what: string): never {
  throw new ApiError(502, 'invalid_response', `Unexpected reply from the server (${what})`);
}

export function parseItem(value: unknown): Item {
  const o = obj(value) ?? bad('item');
  if (!isCollection(o.collection)) bad('collection');
  if (typeof o.id !== 'string' || !ID_PATTERN.test(o.id)) bad('id');
  const rev = Number(o.rev);
  const seq = Number(o.seq);
  const updatedAt = Number(o.updatedAt);
  if (!Number.isFinite(rev) || !Number.isFinite(seq) || !Number.isFinite(updatedAt)) bad('numbers');
  const deleted = o.deleted === true;
  const blobs = Array.isArray(o.blobs) ? o.blobs.filter((b): b is string => typeof b === 'string' && BLOB_KEY_PATTERN.test(b)) : undefined;
  return {
    collection: o.collection,
    id: o.id,
    rev,
    seq,
    updatedAt,
    deleted,
    deviceId: typeof o.deviceId === 'string' ? o.deviceId : undefined,
    data: deleted ? undefined : o.data,
    blobs,
  };
}

export function parsePull(value: unknown): PullResponse {
  const o = obj(value) ?? bad('pull');
  if (!Array.isArray(o.items)) bad('items');
  if (typeof o.cursor !== 'string') bad('cursor');
  const items: Item[] = [];
  for (const raw of o.items) {
    try {
      items.push(parseItem(raw));
    } catch {
      // One unreadable item must not block the others; it is skipped.
    }
  }
  return { items, cursor: o.cursor, hasMore: o.hasMore === true };
}

export function parsePush(value: unknown, expected: number): PushResult[] {
  const o = obj(value) ?? bad('push');
  if (!Array.isArray(o.results) || o.results.length !== expected) bad('results');
  return o.results.map((raw) => {
    const r = obj(raw) ?? bad('result');
    if (!isCollection(r.collection) || typeof r.id !== 'string') bad('result key');
    const status = r.status;
    if (status !== 'ok' && status !== 'conflict' && status !== 'rejected') bad('status');
    let serverItem: Item | undefined;
    if (r.serverItem !== undefined) {
      try {
        serverItem = parseItem(r.serverItem);
      } catch {
        serverItem = undefined;
      }
    }
    return {
      collection: r.collection,
      id: r.id,
      status,
      rev: Number.isFinite(Number(r.rev)) ? Number(r.rev) : undefined,
      seq: Number.isFinite(Number(r.seq)) ? Number(r.seq) : undefined,
      serverItem,
      reason: typeof r.reason === 'string' ? r.reason : undefined,
    };
  });
}

export function parseMe(value: unknown): MeResponse {
  const o = obj(value) ?? bad('me');
  const usage = obj(o.usage) ?? {};
  if (typeof o.userId !== 'string') bad('userId');
  return {
    userId: o.userId,
    email: typeof o.email === 'string' ? o.email : undefined,
    phone: typeof o.phone === 'string' ? o.phone : undefined,
    createdAt: Number.isFinite(Number(o.createdAt)) ? Number(o.createdAt) : undefined,
    usage: {
      items: Number(usage.items) || 0,
      bytes: Number(usage.bytes) || 0,
      quotaBytes: Number(usage.quotaBytes) || 0,
    },
  };
}

export function parseUpload(value: unknown): UploadUrlResponse {
  const o = obj(value) ?? bad('upload');
  if (typeof o.key !== 'string' || !BLOB_KEY_PATTERN.test(o.key)) bad('key');
  const exists = o.exists === true;
  if (!exists && typeof o.url !== 'string') bad('url');
  const headers: Record<string, string> = {};
  const h = obj(o.headers);
  if (h) for (const [k, v] of Object.entries(h)) if (typeof v === 'string') headers[k] = v;
  return { key: o.key, exists, url: typeof o.url === 'string' ? o.url : undefined, headers };
}

export function parseDownload(value: unknown): string {
  const o = obj(value) ?? bad('download');
  if (typeof o.url !== 'string' || !/^https:\/\//i.test(o.url)) bad('url');
  return o.url;
}

export function parseExport(value: unknown): PullResponse {
  // Same shape as a pull page. (The first draft of the API returned only `items`.)
  const o = obj(value) ?? bad('export');
  if (!Array.isArray(o.items)) bad('items');
  const items: Item[] = [];
  for (const raw of o.items) {
    try {
      items.push(parseItem(raw));
    } catch {
      // skip
    }
  }
  return { items, cursor: typeof o.cursor === 'string' ? o.cursor : '', hasMore: o.hasMore === true };
}
