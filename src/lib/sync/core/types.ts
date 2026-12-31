/**
 * Types shared by the phone and the website for cloud sync. Mirrors backend/API.md.
 * This folder is pure TypeScript: no react-native, no DOM, no Node imports.
 */

import type { Plan } from '../../plan';

export const COLLECTIONS = ['documents', 'designs', 'settings', 'recents'] as const;
export type Collection = (typeof COLLECTIONS)[number];

export function isCollection(value: unknown): value is Collection {
  return typeof value === 'string' && (COLLECTIONS as readonly string[]).includes(value);
}

/**
 * offline    – "This phone only". No network at all.
 * connecting – the person chose Cloud and is signing in. Only the sign-in service may be reached.
 * cloud      – signed in; data syncs in the background.
 */
export type SyncMode = 'offline' | 'connecting' | 'cloud';

export const ID_PATTERN = /^[A-Za-z0-9_:.-]{1,64}$/;
export const BLOB_KEY_PATTERN = /^b\/[0-9a-f]{64}$/;
/** A string `cloud-file:b/<sha>` in a record names a stored file: counted as used, never downloaded by the sync itself. */
export const CLOUD_FILE_PREFIX = 'cloud-file:';
export const MAX_ITEM_BYTES = 256 * 1024;
export const MAX_BLOB_BYTES = 8 * 1024 * 1024;
export const MAX_PUSH_ITEMS = 50;
/** Keep one push request comfortably under the 1 MB API limit. */
export const MAX_PUSH_BYTES = 900 * 1024;

export type Item = {
  collection: Collection;
  id: string;
  rev: number;
  seq: number;
  updatedAt: number;
  deleted: boolean;
  deviceId?: string;
  data?: unknown;
  blobs?: string[];
};

export type PushItem = {
  collection: Collection;
  id: string;
  baseRev?: number;
  updatedAt: number;
  deleted?: boolean;
  data?: unknown;
  blobs?: string[];
};

export type PushResult = {
  collection: Collection;
  id: string;
  status: 'ok' | 'conflict' | 'rejected';
  rev?: number;
  seq?: number;
  serverItem?: Item;
  reason?: string;
};

export type PullResponse = { items: Item[]; cursor: string; hasMore: boolean };

export type { Plan };
export type PlanStatus = 'free' | 'active' | 'lapsed';

export type MeResponse = {
  userId: string;
  email?: string;
  phone?: string;
  createdAt?: number;
  /** false: the account signs in with SMS or Google only. Undefined on servers that do not say. */
  hasPassword?: boolean;
  plan: Plan;
  planStatus: PlanStatus;
  usage: { items: number; bytes: number; quotaBytes: number };
  /** Pages sent to a printer on another device this month. Only on plans that have it. */
  farPrints?: { used: number; limit: number; resetsAt: number };
};

/** Shows the account's owner is asking: its password, or the code from `sendConfirmCode`. */
export type OwnerProof = { password: string } | { code: string };

export type UploadUrlResponse = { key: string; exists: boolean; url?: string; headers?: Record<string, string> };

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'waiting' | 'error' | 'signed-out' | 'plan-required';

export type SyncSnapshot = {
  status: SyncStatus;
  /** Epoch ms of the last fully successful sync. */
  lastSyncAt: number | null;
  /** Items changed here that have not reached the cloud yet. */
  pending: number;
  /** Items the cloud refused (too big, quota). They are retried when edited. */
  rejected: number;
  error: string | null;
  nextRetryAt: number | null;
  /** The plan lapsed: pulling works, sending changes is refused until it is renewed. */
  readOnly: boolean;
};

export type ConflictInfo = { collection: Collection; id: string; title?: string; copyId?: string };

/** A person who is signed in (as the server last said). Never trusted for access decisions. */
export type AuthUser = { sub: string; email?: string; phone?: string; plan: Plan; name?: string };

/** What every sign-in and refresh returns (backend/API.md). */
export type AuthSessionTokens = { accessToken: string; refreshToken: string; expiresInSec: number; user: AuthUser };

export type DeviceInfo = { deviceId: string; platform: string; name?: string; createdAt?: number; lastSeenAt?: number;
  /** Connected to Seznik right now. Undefined: the server does not say. */
  online?: boolean;
  /** The printer it has connected, for far print. */
  printer?: DevicePrinter | null;
  /** Jobs sent to it print without asking. */
  auto?: boolean;
};
export type DevicePrinter = { name: string; state: 'ready' | 'printing' };
export type AccountActivity = { action: string; userAgent: string | null; at: number };

/** What the server says it can do (GET /v1/auth/config). */
export type AuthCapabilities = { email: boolean; google: boolean; phone: boolean };

/** A local record the cloud refused or that could not be read. Not retried until it is edited. */
export type SyncFailure = { collection: Collection; id: string; title?: string; reason: string };

export type BillingPeriod = 'month' | 'year';
export interface BillingInfo {
  plan: string;
  /** When the plan ends. Null: no end date, or no paid plan. */
  until: number | null;
  /** The website's autopay. `late`: the last payment failed and is tried again. `stopped`: it ends at `until`. Null: none. */
  autopay?: { period: BillingPeriod; amount: number; status: 'on' | 'late' | 'stopped' } | null;
  /** Amounts in paise; `gst` is part of `amount`. */
  payments: { id: string; period: BillingPeriod; amount: number; gst: number; paidAt: number; until: number }[];
}
export interface BillingOrder { subscriptionId: string; keyId: string; amount: number; currency: string; period: BillingPeriod }
