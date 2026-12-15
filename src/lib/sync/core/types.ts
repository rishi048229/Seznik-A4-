/**
 * Types shared by the phone and the website for cloud sync. Mirrors backend/API.md.
 * This folder is pure TypeScript: no react-native, no DOM, no Node imports.
 */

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

export type MeResponse = {
  userId: string;
  email?: string;
  phone?: string;
  createdAt?: number;
  usage: { items: number; bytes: number; quotaBytes: number };
};

export type UploadUrlResponse = { key: string; exists: boolean; url?: string; headers?: Record<string, string> };

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'waiting' | 'error' | 'signed-out';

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
};

export type ConflictInfo = { collection: Collection; id: string; title?: string; copyId?: string };

/** A person who is signed in. Read from the ID token; never trusted for access decisions. */
export type AuthUser = { sub: string; email?: string; phone?: string; provider?: string };

/** A local record the cloud refused or that could not be read. Not retried until it is edited. */
export type SyncFailure = { collection: Collection; id: string; title?: string; reason: string };
