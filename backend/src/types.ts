export const COLLECTIONS = ['documents', 'designs', 'settings', 'recents'] as const;
export type Collection = (typeof COLLECTIONS)[number];

export const BLOB_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/json'] as const;
export type BlobType = (typeof BLOB_TYPES)[number];

/** One synced item as it is stored (the body is kept as a JSON string, never parsed on the write path). */
export interface StoredItem {
  collection: Collection;
  id: string;
  rev: number;
  seq: number;
  updatedAt: number;
  deleted: boolean;
  deviceId: string;
  data?: string;
  /** Serialized size of `data` in bytes (0 for tombstones). */
  size: number;
  blobs: string[];
}

/** The item as the API returns it. */
export interface ApiItem {
  collection: Collection;
  id: string;
  rev: number;
  seq: number;
  updatedAt: number;
  deleted: boolean;
  deviceId: string;
  data?: unknown;
  blobs: string[];
}

export interface Meta {
  /** Last `seq` handed out to this user. Changes in lock-step with the item that took the value. */
  counter: number;
  itemCount: number;
  itemBytes: number;
  blobBytes: number;
  createdAt: number;
}

export interface BlobRecord {
  sha256: string;
  size: number;
  contentType: BlobType;
  createdAt: number;
}

export function toApiItem(s: StoredItem): ApiItem {
  const out: ApiItem = {
    collection: s.collection,
    id: s.id,
    rev: s.rev,
    seq: s.seq,
    updatedAt: s.updatedAt,
    deleted: s.deleted,
    deviceId: s.deviceId,
    blobs: s.blobs,
  };
  if (!s.deleted && s.data !== undefined) out.data = JSON.parse(s.data);
  return out;
}
