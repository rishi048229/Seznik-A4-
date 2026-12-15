import type { BlobRecord, Collection, Meta, StoredItem } from './types';
import type { BlobStore, PresignedPut, QueryResult, Repo, WriteItemArgs } from './repo';

interface UserRows {
  meta: Meta | null;
  items: Map<string, StoredItem>;
  blobs: Map<string, BlobRecord>;
  rates: Map<string, number>;
}

/** In-memory Repo with the same atomicity rules as the DynamoDB one. Used by tests and dev-server. */
export class MemoryRepo implements Repo {
  readonly users = new Map<string, UserRows>();
  /** Test hook: make the next N writeItem calls fail their condition, as if another device won the race. */
  failNextWrites = 0;

  private rows(user: string): UserRows {
    let r = this.users.get(user);
    if (!r) {
      r = { meta: null, items: new Map(), blobs: new Map(), rates: new Map() };
      this.users.set(user, r);
    }
    return r;
  }

  async getMeta(user: string): Promise<Meta | null> {
    const m = this.users.get(user)?.meta;
    return m ? { ...m } : null;
  }

  async ensureMeta(user: string, now: number): Promise<Meta> {
    const r = this.rows(user);
    if (!r.meta) r.meta = { counter: 0, itemCount: 0, itemBytes: 0, blobBytes: 0, createdAt: now };
    return { ...r.meta };
  }

  async getItem(user: string, collection: Collection, id: string): Promise<StoredItem | null> {
    const it = this.users.get(user)?.items.get(`${collection}#${id}`);
    return it ? { ...it, blobs: [...it.blobs] } : null;
  }

  async writeItem(user: string, a: WriteItemArgs): Promise<boolean> {
    const r = this.rows(user);
    if (!r.meta) return false;
    if (this.failNextWrites > 0) {
      this.failNextWrites -= 1;
      return false;
    }
    if (r.meta.counter !== a.expectedCounter) return false;
    const key = `${a.item.collection}#${a.item.id}`;
    const existing = r.items.get(key);
    if (a.expectedRev === null ? existing !== undefined : existing?.rev !== a.expectedRev) return false;
    r.items.set(key, { ...a.item, blobs: [...a.item.blobs] });
    r.meta.counter = a.item.seq;
    r.meta.itemCount += a.itemCountDelta;
    r.meta.itemBytes += a.bytesDelta;
    return true;
  }

  async queryBySeq(user: string, afterSeq: number, limit: number, collections?: Collection[]): Promise<QueryResult> {
    const all = [...(this.users.get(user)?.items.values() ?? [])]
      .filter((i) => i.seq > afterSeq && (!collections || collections.includes(i.collection)))
      .sort((x, y) => x.seq - y.seq);
    const items = all.slice(0, limit).map((i) => ({ ...i, blobs: [...i.blobs] }));
    const last = items.length ? items[items.length - 1].seq : null;
    return { items, cursorSeq: last, hasMore: all.length > limit };
  }

  async getBlob(user: string, sha256: string): Promise<BlobRecord | null> {
    const b = this.users.get(user)?.blobs.get(sha256);
    return b ? { ...b } : null;
  }

  async putBlobIfAbsent(user: string, record: BlobRecord): Promise<boolean> {
    const r = this.rows(user);
    if (!r.meta || r.blobs.has(record.sha256)) return false;
    r.blobs.set(record.sha256, { ...record });
    r.meta.blobBytes += record.size;
    return true;
  }

  async bumpRate(user: string, bucket: string, window: number): Promise<number> {
    const r = this.rows(user);
    const key = `${bucket}#${window}`;
    const n = (r.rates.get(key) ?? 0) + 1;
    r.rates.set(key, n);
    return n;
  }

  async deleteUser(user: string): Promise<void> {
    this.users.delete(user);
  }
}

/** In-memory BlobStore: "presigned" URLs are plain paths the dev server serves itself. */
export class MemoryBlobStore implements BlobStore {
  readonly objects = new Map<string, Buffer>();
  constructor(private readonly base = 'http://localhost/dev-blob') {}

  async exists(objectKey: string): Promise<boolean> {
    return this.objects.has(objectKey);
  }

  async presignPut(objectKey: string, size: number, contentType: string, sha256: string): Promise<PresignedPut> {
    return {
      url: `${this.base}/${objectKey}`,
      headers: { 'Content-Type': contentType, 'x-amz-checksum-sha256': Buffer.from(sha256, 'hex').toString('base64') },
    };
  }

  async presignGet(objectKey: string): Promise<string> {
    return `${this.base}/${objectKey}`;
  }

  async deletePrefix(prefix: string): Promise<void> {
    for (const k of [...this.objects.keys()]) if (k.startsWith(prefix)) this.objects.delete(k);
  }
}
