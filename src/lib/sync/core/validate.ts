import { asPlan } from '../../plan';
import { ApiError } from './errors';
import {
  BLOB_KEY_PATTERN,
  ID_PATTERN,
  isCollection,
  type AuthCapabilities,
  type AccountActivity, AuthSessionTokens,
  type AuthUser,
  type DeviceInfo,
  type Item,
  type MeResponse,
  type PlanStatus,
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
  const far = obj(o.farPrints);
  if (typeof o.userId !== 'string') bad('userId');
  const plan = asPlan(o.plan);
  const planStatus: PlanStatus = o.planStatus === 'active' || o.planStatus === 'lapsed' ? o.planStatus : plan === 'free' ? 'free' : 'active';
  return {
    plan,
    planStatus,
    userId: o.userId,
    email: typeof o.email === 'string' ? o.email : undefined,
    phone: typeof o.phone === 'string' ? o.phone : undefined,
    createdAt: Number.isFinite(Number(o.createdAt)) ? Number(o.createdAt) : undefined,
    hasPassword: typeof o.hasPassword === 'boolean' ? o.hasPassword : undefined,
    usage: {
      items: Number(usage.items) || 0,
      bytes: Number(usage.bytes) || 0,
      quotaBytes: Number(usage.quotaBytes) || 0,
    },
    ...(far && Number(far.limit) > 0 ? { farPrints: { used: Number(far.used) || 0, limit: Number(far.limit), resetsAt: Number(far.resetsAt) || 0 } } : {}),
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

function parseUser(value: unknown): AuthUser {
  const u = obj(value) ?? bad('user');
  if (typeof u.id !== 'string' || !u.id) bad('user id');
  return {
    sub: u.id,
    email: typeof u.email === 'string' ? u.email : undefined,
    phone: typeof u.phone === 'string' ? u.phone : undefined,
    plan: asPlan(u.plan),
    name: typeof u.displayName === 'string' ? u.displayName : undefined,
  };
}

export function parseAuthSession(value: unknown): AuthSessionTokens {
  const o = obj(value) ?? bad('session');
  if (typeof o.accessToken !== 'string' || !o.accessToken) bad('accessToken');
  if (typeof o.refreshToken !== 'string' || !o.refreshToken) bad('refreshToken');
  const expiresInSec = Number(o.expiresIn);
  return { accessToken: o.accessToken, refreshToken: o.refreshToken, expiresInSec: Number.isFinite(expiresInSec) && expiresInSec > 0 ? expiresInSec : 900, user: parseUser(o.user) };
}

function printerOf(value: unknown): DeviceInfo['printer'] {
  const p = obj(value);
  return p && typeof p.name === 'string' ? { name: p.name, state: p.state === 'printing' ? 'printing' : 'ready' } : null;
}

export function parseActivity(value: unknown): AccountActivity[] {
  const o = obj(value);
  if (!o || !Array.isArray(o.activity)) return bad('activity');
  return o.activity.map(obj).filter((a) => a && typeof a.action === 'string' && typeof a.at === 'number').map((a) => ({ action: a!.action as string, at: a!.at as number, userAgent: typeof a!.userAgent === 'string' ? a!.userAgent : null }));
}

export function parseDevices(value: unknown): DeviceInfo[] {
  const o = obj(value) ?? bad('devices');
  if (!Array.isArray(o.devices)) bad('devices list');
  const out: DeviceInfo[] = [];
  for (const raw of o.devices) {
    const d = obj(raw);
    if (!d || typeof d.deviceId !== 'string') continue;
    out.push({
      deviceId: d.deviceId,
      platform: typeof d.platform === 'string' ? d.platform : 'web',
      name: typeof d.name === 'string' ? d.name : undefined,
      createdAt: d.createdAt ? Date.parse(String(d.createdAt)) || Number(d.createdAt) || undefined : undefined,
      lastSeenAt: d.lastSeenAt ? Date.parse(String(d.lastSeenAt)) || Number(d.lastSeenAt) || undefined : undefined,
      online: typeof d.online === 'boolean' ? d.online : undefined,
      printer: printerOf(d.printer),
      auto: d.auto === true,
    });
  }
  return out;
}

export function parseCapabilities(value: unknown): AuthCapabilities {
  const o = obj(value) ?? bad('config');
  return { email: o.email !== false, google: o.google === true, phone: o.phone === true };
}

export function parseTicket(value: unknown): string {
  const o = obj(value) ?? bad('ticket');
  if (typeof o.ticket !== 'string' || !o.ticket) bad('ticket');
  return o.ticket;
}
