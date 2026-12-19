import type { ApiClient } from './api';
import { utf8Bytes, utf8Decode } from './base64';
import { BlobSync, ImageTooLargeError } from './blobs';
import { ApiError, AuthError, friendlyApiError, friendlyReason, NetworkError, OfflineModeError } from './errors';
import { embedLocalId, extractLocalId, fromCloudId, toCloudId } from './ids';
import type { BlobPort, Clock, CryptoPort, KeyValue } from './ports';
import {
  type Collection,
  type ConflictInfo,
  MAX_ITEM_BYTES,
  MAX_PUSH_BYTES,
  MAX_PUSH_ITEMS,
  type Item,
  type PushItem,
  type PushResult,
  type SyncFailure,
  type SyncMode,
  type SyncSnapshot,
  type SyncStatus,
} from './types';

/**
 * A place the engine reads and writes local records. `write` and `remove` apply a record that came
 * from the cloud: they must NOT call notifyLocalChange (the engine also guards against echoes).
 */
export interface CollectionAdapter {
  collection: Collection;
  handles(id: string): boolean;
  list(): Promise<string[]>;
  /** null when the record does not exist here. */
  read(id: string): Promise<unknown | null>;
  write(id: string, data: unknown): Promise<void>;
  remove(id: string): Promise<void>;
  /** The record's own timestamp, for the first upload. */
  updatedAt?(id: string, data: unknown): number | undefined;
  /** documents/designs: a copy of the local version to keep when the cloud version wins. */
  copyForConflict?(id: string, local: unknown): { id: string; data: unknown; title?: string } | null;
  title?(data: unknown): string | undefined;
}

type Meta = {
  /** Server revision we last saw. */
  rev: number;
  /** Local edit time (ms). */
  updatedAt: number;
  dirty: boolean;
  deleted: boolean;
  /** Why the cloud refused it; not retried until it is edited again. */
  rejected?: string;
  title?: string;
};

type State = {
  v: 1;
  deviceId: string;
  cursor: string | null;
  meta: Record<string, Meta>;
  blobKeys: Record<string, string>;
  /** Cloud id -> local id, for ids too long to be encoded reversibly. */
  ids: Record<string, string>;
  lastSyncAt: number | null;
  lastError: string | null;
  failures: number;
  nextRetryAt: number | null;
  /** Highest change number seen from the server (reported to it as "how far I have read"). */
  lastSeq: number;
};

export type EngineDeps = {
  kv: KeyValue;
  api: ApiClient;
  adapters: CollectionAdapter[];
  blobPort: BlobPort;
  crypto: CryptoPort;
  getMode: () => SyncMode;
  now?: Clock;
  random?: () => number;
  /** Called with copies made because the cloud version won. */
  onConflicts?: (conflicts: ConflictInfo[]) => void;
};

const STATE_KEY = 'a4.sync.state.v1';
const MAX_BLOB_KEYS = 600;
const MAX_ROUNDS = 3;
const PLAN_RETRY_MS = 60 * 60_000;
const READ_ONLY_RETRY_MS = 30 * 60_000;

const keyOf = (collection: Collection, id: string) => `${collection}/${id}`;
const splitKey = (key: string): { collection: Collection; id: string } => {
  const slash = key.indexOf('/');
  return { collection: key.slice(0, slash) as Collection, id: key.slice(slash + 1) };
};

export class SyncEngine {
  private state: State;
  private loaded = false;
  private queued: { collection: Collection; id: string; deleted: boolean }[] = [];
  private readonly applying = new Set<string>();
  private running: Promise<void> | null = null;
  private again = false;
  private saveChain: Promise<void> = Promise.resolve();
  private status: SyncStatus = 'off';
  private snapshot: SyncSnapshot;
  private readonly listeners = new Set<() => void>();
  private readonly blobs: BlobSync;
  private readonly now: Clock;
  private readonly random: () => number;
  private newConflicts: ConflictInfo[] = [];
  private retryAfterBlobReset = false;
  /** Free plan: the cloud refuses sync entirely (not an error; nothing is lost). */
  private planBlocked = false;
  /** Lapsed plan: reading works, sending is refused until it is renewed. */
  private readOnly = false;

  constructor(private readonly deps: EngineDeps) {
    this.now = deps.now ?? Date.now;
    this.random = deps.random ?? Math.random;
    this.state = this.freshState();
    this.blobs = new BlobSync(deps.api, deps.blobPort, deps.crypto, {
      get: (uri) => this.state.blobKeys[uri],
      set: (uri, key) => {
        const keys = this.state.blobKeys;
        keys[uri] = key;
        const names = Object.keys(keys);
        if (names.length > MAX_BLOB_KEYS) for (const old of names.slice(0, names.length - MAX_BLOB_KEYS)) delete keys[old];
      },
    });
    this.snapshot = this.compute();
  }

  // ---- lifecycle ------------------------------------------------------------------------

  async init(): Promise<void> {
    try {
      const raw = await this.deps.kv.get(STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<State>;
        if (parsed && parsed.v === 1 && typeof parsed.deviceId === 'string' && parsed.meta && typeof parsed.meta === 'object') {
          this.state = { ...this.freshState(), ...parsed, deviceId: parsed.deviceId } as State;
        }
      }
    } catch {
      this.state = this.freshState();
    }
    this.loaded = true;
    for (const q of this.queued) this.mark(q.collection, q.id, q.deleted);
    this.queued = [];
    await this.save();
    this.refresh();
  }

  deviceId(): string {
    return this.state.deviceId;
  }

  /** Highest change number read from the cloud so far (for the device list). */
  lastSeq(): number {
    return this.state.lastSeq;
  }

  /** The account is now on a paid plan (or we are about to find out): allow syncing again right away. */
  clearPlanBlock(): void {
    this.planBlocked = false;
    this.readOnly = false;
    if (this.status === 'plan-required') this.status = 'idle';
    this.state.nextRetryAt = null;
    this.refresh();
  }

  /**
   * The server already told us the account is on the free plan (sign-in response or /v1/me): show the plan card
   * now instead of after the first refused sync, and do not try to sync until the next periodic plan check.
   */
  markPlanRequired(): void {
    if (this.planBlocked) return;
    this.planBlocked = true;
    this.status = 'plan-required';
    this.state.lastError = null;
    this.state.nextRetryAt = this.now() + PLAN_RETRY_MS;
    this.refresh();
  }

  planBlock(): 'none' | 'required' | 'read-only' {
    return this.planBlocked ? 'required' : this.readOnly ? 'read-only' : 'none';
  }

  getSnapshot(): SyncSnapshot {
    return this.snapshot;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Forget the sync position (after signing out) so the next sign-in starts clean. Local data stays. */
  async reset(): Promise<void> {
    this.state = { ...this.freshState(), deviceId: this.state.deviceId };
    this.status = 'off';
    this.planBlocked = false;
    this.readOnly = false;
    await this.save();
    this.refresh();
  }

  // ---- local changes --------------------------------------------------------------------

  /** A record was saved on this device. Ignored (cheaply) unless signed in to the cloud. */
  markChanged(collection: Collection, id: string): void {
    if (this.deps.getMode() !== 'cloud') return;
    if (!this.loaded) {
      this.queued.push({ collection, id, deleted: false });
      return;
    }
    this.mark(collection, id, false);
    this.persistSoon();
  }

  markDeleted(collection: Collection, id: string): void {
    if (this.deps.getMode() !== 'cloud') return;
    if (!this.loaded) {
      this.queued.push({ collection, id, deleted: true });
      return;
    }
    this.mark(collection, id, true);
    this.persistSoon();
  }

  /** How many records exist on this device (for "upload what is already here?"). */
  async countLocal(): Promise<number> {
    let total = 0;
    for (const adapter of this.deps.adapters) total += (await adapter.list()).length;
    return total;
  }

  /** Marks everything on this device as changed, so the next sync uploads it. */
  async enqueueAll(): Promise<number> {
    if (this.deps.getMode() === 'offline') return 0; // Offline keeps no journal at all.
    let count = 0;
    for (const adapter of this.deps.adapters) {
      for (const id of await adapter.list()) {
        const k = keyOf(adapter.collection, id);
        const existing = this.state.meta[k];
        if (existing && !existing.dirty && existing.rev > 0) continue;
        let when: number | undefined;
        try {
          when = adapter.updatedAt?.(id, await adapter.read(id));
        } catch {
          when = undefined;
        }
        this.state.meta[k] = { rev: existing?.rev ?? 0, updatedAt: when ?? this.now(), dirty: true, deleted: false };
        count += 1;
      }
    }
    await this.save();
    this.refresh();
    return count;
  }

  // ---- sync -----------------------------------------------------------------------------

  /** Whether an automatic (non-manual) run is allowed yet, after failures. */
  canAutoSync(): boolean {
    if (this.deps.getMode() !== 'cloud') return false;
    // A lapsed plan only waits to be renewed: reading (and noticing other devices) must keep working meanwhile.
    if (this.readOnly && this.state.failures === 0) return true;
    return this.state.nextRetryAt === null || this.now() >= this.state.nextRetryAt;
  }

  /** Pull then push. One run at a time; changes made during a run trigger another round. */
  sync(opts: { manual?: boolean } = {}): Promise<void> {
    if (this.deps.getMode() !== 'cloud') {
      this.status = 'off';
      this.refresh();
      return Promise.resolve();
    }
    if (!opts.manual && !this.canAutoSync()) return Promise.resolve();
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = this.run().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async run(): Promise<void> {
    this.status = 'syncing';
    this.refresh();
    try {
      for (let round = 0; round < MAX_ROUNDS; round += 1) {
        this.again = false;
        this.retryAfterBlobReset = false;
        await this.pullAll();
        this.planBlocked = false;
        try {
          await this.pushAll();
          this.readOnly = false;
        } catch (error) {
          // A lapsed plan still lets us read: keep what we pulled and wait for it to be renewed.
          if (!(error instanceof ApiError && error.code === 'plan_required')) throw error;
          this.readOnly = true;
          break;
        }
        if (!this.again && !this.retryAfterBlobReset && !this.hasDirty()) break;
      }
      this.state.lastSyncAt = this.now();
      this.state.lastError = null;
      this.state.failures = 0;
      this.state.nextRetryAt = this.readOnly ? this.now() + READ_ONLY_RETRY_MS : null;
      this.status = 'idle';
    } catch (error) {
      this.fail(error);
    }
    await this.save();
    this.refresh();
    if (this.newConflicts.length) {
      const list = this.newConflicts;
      this.newConflicts = [];
      this.deps.onConflicts?.(list);
    }
  }

  private fail(error: unknown) {
    if (error instanceof OfflineModeError) {
      this.status = 'off';
      return;
    }
    if (error instanceof AuthError || (error instanceof ApiError && error.code === 'unauthorized')) {
      this.status = 'signed-out';
      this.state.lastError = 'Please sign in again to keep syncing.';
      return;
    }
    if (error instanceof ApiError && error.code === 'plan_required') {
      // The free plan has no cloud sync. This is a fact about the account, not a failure: say so and stop trying.
      this.planBlocked = true;
      this.status = 'plan-required';
      this.state.lastError = null;
      this.state.nextRetryAt = this.now() + PLAN_RETRY_MS;
      return;
    }
    if (error instanceof ApiError && error.code === 'rate_limited') {
      // Slow down as the server asked (default: a minute). Nothing is lost.
      this.status = 'waiting';
      this.state.lastError = null;
      const wait = Math.min(15 * 60_000, Math.max(5_000, (error.retryAfterSec ?? 60) * 1000));
      this.state.nextRetryAt = this.now() + wait;
      return;
    }
    this.state.failures += 1;
    const delay = Math.min(15 * 60_000, 10_000 * 2 ** (this.state.failures - 1)) * (0.75 + this.random() * 0.5);
    if (error instanceof NetworkError) {
      this.status = 'waiting';
      this.state.lastError = null;
      this.state.nextRetryAt = this.now() + delay;
      return;
    }
    this.status = 'error';
    if (error instanceof ApiError && error.code === 'quota') {
      this.state.lastError = friendlyApiError(error);
      this.state.nextRetryAt = this.now() + 10 * 60_000;
      return;
    }
    this.state.lastError = error instanceof ApiError ? friendlyApiError(error) : 'Sync stopped because of an unexpected problem.';
    this.state.nextRetryAt = this.now() + delay;
  }

  // ---- pull -----------------------------------------------------------------------------

  private async pullAll(): Promise<void> {
    try {
      await this.pullPages(false);
    } catch (error) {
      if (!(error instanceof ApiError && error.code === 'resync_required')) throw error;
      // The cloud forgot deletes older than our cursor: start over and treat what it no longer lists as deleted.
      this.state.cursor = null;
      await this.save();
      await this.pullPages(true);
    }
  }

  private async pullPages(reconcile: boolean): Promise<void> {
    const seen = new Set<string>();
    for (;;) {
      const before = this.state.cursor;
      const page = await this.deps.api.pull({ cursor: before, limit: 100, deviceId: this.state.deviceId });
      for (const item of page.items) {
        const key = await this.applyRemote(item, false);
        if (key) seen.add(key);
        if (item.seq > this.state.lastSeq) this.state.lastSeq = item.seq;
      }
      this.state.cursor = page.cursor;
      await this.save();
      if (!page.hasMore || page.cursor === before) break;
    }
    if (reconcile) await this.dropMissing(seen);
  }

  /** After a full re-pull: records we think are synced but the cloud no longer has were deleted elsewhere. */
  private async dropMissing(seen: Set<string>): Promise<void> {
    for (const [key, meta] of Object.entries(this.state.meta)) {
      if (meta.dirty || meta.deleted || meta.rev === 0 || seen.has(key)) continue;
      const { collection, id } = splitKey(key);
      const adapter = this.adapterFor(collection, id);
      if (adapter) {
        this.applying.add(key);
        try {
          await adapter.remove(id);
        } finally {
          this.applying.delete(key);
        }
      }
      delete this.state.meta[key];
    }
    await this.save();
  }

  private adapterFor(collection: Collection, id: string): CollectionAdapter | undefined {
    return this.deps.adapters.find((a) => a.collection === collection && a.handles(id));
  }

  private async applyRemote(item: Item, force: boolean): Promise<string | null> {
    let local = fromCloudId(item.id);
    let data: unknown = item.data;
    if (!item.deleted) {
      if (isBlobWrapper(data)) data = JSON.parse(utf8Decode(await this.blobs.downloadBytes(data.$blob)));
      const extracted = extractLocalId(data);
      data = extracted.data;
      local ??= extracted.local;
    }
    local ??= this.state.ids[item.id] ?? null;
    if (local === null) return null; // a hashed id this device has never seen: nothing to delete or apply
    if (item.id.startsWith('h_')) this.state.ids[item.id] = local;
    const adapter = this.adapterFor(item.collection, local);
    if (!adapter) return null;
    const k = keyOf(item.collection, local);
    const meta = this.state.meta[k];
    if (!force && meta) {
      if (meta.dirty) return k; // an unsent local edit wins until the push decides
      if (meta.rev >= item.rev) return k; // already have it (our own write coming back)
    }
    this.applying.add(k);
    try {
      if (item.deleted) {
        await adapter.remove(local);
      } else {
        data = await this.blobs.fromRemote(data);
        await adapter.write(local, data);
      }
    } finally {
      this.applying.delete(k);
    }
    this.state.meta[k] = { rev: item.rev, updatedAt: item.updatedAt, dirty: false, deleted: item.deleted };
    return k;
  }

  // ---- push -----------------------------------------------------------------------------

  private hasDirty(): boolean {
    return Object.values(this.state.meta).some((m) => m.dirty && !m.rejected);
  }

  private async pushAll(): Promise<void> {
    const keys = Object.entries(this.state.meta)
      .filter(([, m]) => m.dirty && !m.rejected)
      .sort((a, b) => a[1].updatedAt - b[1].updatedAt)
      .map(([k]) => k);
    let index = 0;
    while (index < keys.length) {
      const chunk: { key: string; snap: number; push: PushItem }[] = [];
      let bytes = 0;
      while (index < keys.length && chunk.length < MAX_PUSH_ITEMS) {
        const key = keys[index];
        const built = await this.build(key);
        index += 1;
        if (!built) continue;
        const size = JSON.stringify(built.push).length;
        if (chunk.length > 0 && bytes + size > MAX_PUSH_BYTES) {
          index -= 1;
          break;
        }
        bytes += size;
        chunk.push(built);
      }
      if (!chunk.length) continue;
      await this.pushChunk(chunk);
      await this.save();
    }
  }

  /** Sends a batch. If the cloud refuses the whole batch as malformed, finds the bad item(s) and sends the rest. */
  private async pushChunk(chunk: { key: string; snap: number; push: PushItem }[]): Promise<void> {
    try {
      const results = await this.deps.api.push({ deviceId: this.state.deviceId, items: chunk.map((c) => c.push) });
      for (let i = 0; i < results.length; i += 1) await this.afterPush(chunk[i], results[i]);
    } catch (error) {
      if (!(error instanceof ApiError) || (error.code !== 'bad_request' && error.code !== 'too_large')) throw error;
      if (chunk.length > 1) {
        const mid = Math.ceil(chunk.length / 2);
        await this.pushChunk(chunk.slice(0, mid));
        await this.pushChunk(chunk.slice(mid));
        return;
      }
      const meta = this.state.meta[chunk[0].key];
      if (meta) {
        meta.rejected = friendlyReason(error.code === 'too_large' ? 'too large' : 'invalid');
        if (meta.updatedAt === chunk[0].snap) meta.dirty = false;
      }
    }
  }

  private async build(key: string): Promise<{ key: string; snap: number; push: PushItem } | null> {
    const meta = this.state.meta[key];
    if (!meta) return null;
    const { collection, id } = splitKey(key);
    const adapter = this.adapterFor(collection, id);
    if (!adapter) {
      meta.dirty = false; // nothing here knows this kind of record
      return null;
    }
    const snap = meta.updatedAt;
    const wire = await toCloudId(id, this.deps.crypto);
    if (wire.embed) this.state.ids[wire.id] = id;
    // A clock set far ahead would be refused by the cloud: never send a time from the future.
    const base: PushItem = { collection, id: wire.id, baseRev: meta.rev > 0 ? meta.rev : undefined, updatedAt: Math.min(meta.updatedAt, this.now()) };
    let data: unknown = null;
    if (!meta.deleted) {
      try {
        data = await adapter.read(id);
      } catch {
        meta.rejected = 'Could not be read on this phone';
        meta.dirty = false;
        return null;
      }
    }
    if (data !== null) {
      try {
        meta.title = adapter.title?.(data);
      } catch {
        meta.title = undefined;
      }
    }
    if (meta.deleted || data === null) {
      meta.deleted = true;
      return { key, snap, push: { ...base, deleted: true } };
    }
    try {
      const out = await this.blobs.toRemote(data);
      let body: unknown = out.data;
      if (wire.embed) body = embedLocalId(body, id);
      const blobs = new Set(out.blobs);
      if (utf8Bytes(JSON.stringify(body)).length > MAX_ITEM_BYTES) {
        const big = await this.blobs.upload(utf8Bytes(JSON.stringify(body)), 'application/json');
        blobs.add(big);
        body = { $blob: big };
      }
      return { key, snap, push: { ...base, data: body, blobs: blobs.size ? [...blobs] : undefined } };
    } catch (error) {
      if (error instanceof ImageTooLargeError) {
        meta.rejected = friendlyReason('larger than 8 MB');
        meta.dirty = false;
        return null;
      }
      if (error instanceof ApiError && (error.code === 'quota' || error.code === 'too_large')) {
        meta.rejected = friendlyApiError(error);
        meta.dirty = false;
        return null;
      }
      throw error;
    }
  }

  private async afterPush(entry: { key: string; snap: number; push: PushItem }, result: PushResult): Promise<void> {
    const meta = this.state.meta[entry.key];
    if (!meta) return;
    const unchanged = meta.updatedAt === entry.snap;
    if (result.status === 'ok') {
      if (result.rev !== undefined) meta.rev = result.rev;
      meta.rejected = undefined;
      if (unchanged) meta.dirty = false;
      return;
    }
    if (result.status === 'rejected') {
      const reason = result.reason ?? 'The cloud did not accept this item';
      if (/server busy|retry/i.test(reason)) return; // another write raced this one: just try again
      if (/unknown blob/i.test(reason)) {
        // The cloud has no record of a photo we thought was uploaded (e.g. the account was reset).
        this.state.blobKeys = {};
        this.retryAfterBlobReset = true;
        return;
      }
      meta.rejected = friendlyReason(reason);
      if (unchanged) meta.dirty = false;
      return;
    }
    await this.resolveConflict(entry.key, meta, result.serverItem);
  }

  /**
   * The cloud has a newer version. It wins. For documents and designs the local version is kept as
   * a copy so nothing a person typed is lost; settings simply take the cloud value.
   */
  private async resolveConflict(key: string, meta: Meta, server: Item | undefined): Promise<void> {
    const { collection, id } = splitKey(key);
    const adapter = this.adapterFor(collection, id);
    if (!server || !adapter) {
      meta.rejected = 'Could not be merged';
      meta.dirty = false;
      return;
    }
    const info: ConflictInfo = { collection, id };
    if ((collection === 'documents' || collection === 'designs') && !meta.deleted && adapter.copyForConflict) {
      const local = await adapter.read(id);
      const copy = local === null ? null : adapter.copyForConflict(id, local);
      if (copy) {
        const ck = keyOf(collection, copy.id);
        this.applying.add(ck);
        try {
          await adapter.write(copy.id, copy.data);
        } finally {
          this.applying.delete(ck);
        }
        this.state.meta[ck] = { rev: 0, updatedAt: this.now(), dirty: true, deleted: false };
        info.copyId = copy.id;
        info.title = copy.title;
      }
    }
    meta.dirty = false;
    await this.applyRemote(server, true);
    this.newConflicts.push(info);
  }

  // ---- bookkeeping ----------------------------------------------------------------------

  private mark(collection: Collection, id: string, deleted: boolean) {
    const k = keyOf(collection, id);
    if (this.applying.has(k)) return; // our own write of a cloud record
    const existing = this.state.meta[k];
    this.state.meta[k] = { rev: existing?.rev ?? 0, updatedAt: this.now(), dirty: true, deleted };
    this.refresh();
  }

  private freshState(): State {
    return {
      v: 1,
      deviceId: `d_${Array.from(this.deps.crypto.randomBytes(6), (b) => b.toString(16).padStart(2, '0')).join('')}`,
      cursor: null,
      meta: {},
      blobKeys: {},
      ids: {},
      lastSyncAt: null,
      lastError: null,
      failures: 0,
      nextRetryAt: null,
      lastSeq: 0,
    };
  }

  private compute(): SyncSnapshot {
    const metas = Object.values(this.state.meta);
    const mode = this.deps.getMode();
    return {
      status: mode === 'offline' ? 'off' : this.status === 'off' ? 'idle' : this.status,
      readOnly: mode !== 'offline' && this.readOnly,
      lastSyncAt: this.state.lastSyncAt,
      pending: metas.filter((m) => m.dirty && !m.rejected).length,
      rejected: metas.filter((m) => m.rejected).length,
      error: this.state.lastError,
      nextRetryAt: this.state.nextRetryAt,
    };
  }

  /** Records the cloud would not take, with a plain reason. They are tried again once edited. */
  failures(): SyncFailure[] {
    return Object.entries(this.state.meta)
      .filter(([, m]) => m.rejected)
      .map(([key, m]) => ({ ...splitKey(key), title: m.title, reason: m.rejected as string }));
  }

  /** Recompute the snapshot and tell listeners if it changed. */
  refresh() {
    const next = this.compute();
    const prev = this.snapshot;
    if (
      next.status !== prev.status ||
      next.lastSyncAt !== prev.lastSyncAt ||
      next.pending !== prev.pending ||
      next.rejected !== prev.rejected ||
      next.error !== prev.error ||
      next.nextRetryAt !== prev.nextRetryAt ||
      next.readOnly !== prev.readOnly
    ) {
      this.snapshot = next;
      for (const listener of this.listeners) listener();
    }
  }

  private saveSoon: Promise<void> | null = null;
  private persistSoon() {
    if (this.saveSoon) return;
    this.saveSoon = Promise.resolve().then(async () => {
      this.saveSoon = null;
      await this.save();
    });
  }

  private save(): Promise<void> {
    this.saveChain = this.saveChain
      .catch(() => undefined)
      .then(() => this.deps.kv.set(STATE_KEY, JSON.stringify(this.state)))
      .catch(() => undefined);
    return this.saveChain;
  }

  /** For tests. */
  debugState(): State {
    return this.state;
  }
}

function isBlobWrapper(data: unknown): data is { $blob: string } {
  return !!data && typeof data === 'object' && typeof (data as { $blob?: unknown }).$blob === 'string' && Object.keys(data).length === 1;
}
