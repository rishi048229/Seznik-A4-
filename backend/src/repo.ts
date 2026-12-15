import type { BlobRecord, Collection, Meta, StoredItem } from './types';

export interface WriteItemArgs {
  item: StoredItem;
  /** The user's counter must equal this for the write to happen; the item's seq is `expectedCounter + 1`. */
  expectedCounter: number;
  /** Revision the stored item must currently have, or null when the item must not exist yet. */
  expectedRev: number | null;
  itemCountDelta: number;
  bytesDelta: number;
}

export interface QueryResult {
  items: StoredItem[];
  /** Last seq the query has looked at (use it as the next cursor), when it can tell. */
  cursorSeq: number | null;
  hasMore: boolean;
}

/**
 * Everything the service needs from the database. Two implementations: DynamoDB (production) and
 * in memory (tests and the local dev server). Every method is scoped to one user id.
 */
export interface Repo {
  getMeta(user: string): Promise<Meta | null>;
  /** Creates the user's meta row on first use and returns it. */
  ensureMeta(user: string, now: number): Promise<Meta>;
  getItem(user: string, collection: Collection, id: string): Promise<StoredItem | null>;
  /**
   * Atomically: bump the counter (only if it still equals `expectedCounter`), store the item (only if
   * its revision is still `expectedRev`) and update the usage totals. Returns false when either
   * condition no longer holds, so the caller can re-read and retry.
   */
  writeItem(user: string, args: WriteItemArgs): Promise<boolean>;
  /** Items with seq > afterSeq in seq order, strongly consistent. */
  queryBySeq(user: string, afterSeq: number, limit: number, collections?: Collection[]): Promise<QueryResult>;
  getBlob(user: string, sha256: string): Promise<BlobRecord | null>;
  /** Stores the record and adds its size to the usage total. Returns false if it already existed. */
  putBlobIfAbsent(user: string, record: BlobRecord): Promise<boolean>;
  /** Fixed-window counter; returns how many hits the window has now. */
  bumpRate(user: string, bucket: string, window: number, now: number): Promise<number>;
  /** Removes every row of the user (items, meta, blob records, counters). */
  deleteUser(user: string): Promise<void>;
}

export interface PresignedPut {
  url: string;
  headers: Record<string, string>;
}

/** The S3 side. Keys given here are full object keys (`<user>/b/<sha256>`). */
export interface BlobStore {
  exists(objectKey: string): Promise<boolean>;
  presignPut(objectKey: string, size: number, contentType: string, sha256: string): Promise<PresignedPut>;
  presignGet(objectKey: string): Promise<string>;
  deletePrefix(prefix: string): Promise<void>;
}

export interface Profile {
  email?: string;
  phone?: string;
}
