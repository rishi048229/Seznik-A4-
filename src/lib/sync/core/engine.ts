import type { ApiClient } from './api';
import { utf8Bytes, utf8Decode } from './base64';
import { BlobSync, ImageTooLargeError, MAX_CACHE_KEY } from './blobs';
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

/** A cloud change this device could not apply (missing photo, unreadable body, a write that threw). */
type Quarantined = {
  /** The change's seq: retried by pulling just that one change again. */
  seq: number;
  reason: string;
  attempts: number;
  nextAt: number;
};

/** Raise this when an adapter for a new kind of record is added. 2: folders of Cloud files. */
const RECORD_KINDS = 2;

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
  /**
   * Cloud changes that failed to apply here, by cloud key (collection/cloud id). The pull moves past them so one
   * bad item cannot stop this device's sync (and its unsent edits) forever; they are retried with backoff.
   */
  quarantine: Record<string, Quarantined>;
  /** RECORD_KINDS when this was saved: records of a kind this device did not know then were passed over. */
  kinds?: number;
  /** The account this position belongs to (absent in states saved before 2026-12). */
  account?: string;
  /** The account that was signed in here before signing out: its data may still be on this device. */
  lastAccount?: string;
  /** The data on this device came from more than one account: it is only uploaded when the person says so. */
  mixed?: boolean;
  /** The account had no cloud (free plan) until now: once it has, everything already here is uploaded. */
  localOnly?: boolean;
  /** A full re-pull is under way: if the app closes halfway, it starts over so deletes elsewhere are still noticed. */
  resync?: boolean;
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
const MAX_QUARANTINE = 200;
const QUARANTINE_ATTEMPTS = 8;
const READ_ONLY_RETRY_MS = 30 * 60_000;

/** Thrown inside a run whose account was signed out (or replaced) meanwhile. */
class RunCancelled extends Error {}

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
  /** Bumped by reset(): a run started before it belongs to the previous account and must not touch the new state. */
  private epoch = 0;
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
          if (!this.state.quarantine || typeof this.state.quarantine !== 'object') this.state.quarantine = {};
          // Earlier versions used whole data: URLs as cache keys, which made the saved state too big to save.
          for (const name of Object.keys(this.state.blobKeys ?? {})) if (name.length > MAX_CACHE_KEY) delete this.state.blobKeys[name];
          // The app learned a new kind of record: read everything once more to get the ones passed over.
          if (parsed.kinds !== RECORD_KINDS && this.state.cursor) this.state.resync = true;
          this.state.kinds = RECORD_KINDS;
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
    this.state.localOnly = true;
    this.persistSoon();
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
    this.epoch += 1;
    this.running = null;
    this.again = false;
    this.newConflicts = [];
    this.state = { ...this.freshState(), deviceId: this.state.deviceId, lastAccount: this.state.account ?? this.state.lastAccount, ...(this.state.mixed ? { mixed: true } : {}) };
    this.status = 'off';
    this.planBlocked = false;
    this.readOnly = false;
    await this.save();
    this.refresh();
  }

  /**
   * Says whose sync position this is. If it is known to belong to another account, it is forgotten first (local data
   * stays). A position saved before accounts were recorded is kept: it nearly always is the same person.
   */
  async useAccount(account: string): Promise<void> {
    if (this.state.account === account) return;
    if (this.isOtherAccount(account)) this.state.mixed = true;
    if (this.state.account !== undefined) await this.reset();
    this.state.account = account;
    await this.save();
  }

  /** Whether the data on this device was last used with a different account than this one. */
  isOtherAccount(account: string): boolean {
    const last = this.state.account ?? this.state.lastAccount;
    return last !== undefined && last !== account;
  }

  /** Some of the data on this device was made with a different account (and nobody has claimed it yet). */
  hasOtherData(): boolean {
    return this.state.mixed === true;
  }

  /** The person said everything on this device is theirs. */
  claimAll(): void {
    delete this.state.mixed;
    this.persistSoon();
  }

  /** The previous account's data was removed from this device. */
  async forgetLastAccount(): Promise<void> {
    delete this.state.lastAccount;
    delete this.state.mixed;
    await this.save();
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

  /** Documents and designs here that the account does not hold (never uploaded, or edited since). */
  async countUnsent(): Promise<number> {
    let total = 0;
    for (const adapter of this.deps.adapters) {
      if (adapter.collection !== 'documents' && adapter.collection !== 'designs') continue;
      for (const id of await adapter.list()) {
        const meta = this.state.meta[keyOf(adapter.collection, id)];
        if (!meta || meta.dirty || meta.rev <= 0) total += 1;
      }
    }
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
    const mine: Promise<void> = this.run(this.epoch).finally(() => {
      if (this.running === mine) this.running = null;
    });
    this.running = mine;
    return mine;
  }

  /** Call after every wait inside a run, before touching the state or the local records. */
  private assertRun(epoch: number) {
    if (epoch !== this.epoch) throw new RunCancelled();
  }

  private async run(epoch: number): Promise<void> {
    this.status = 'syncing';
    this.refresh();
    try {
      for (let round = 0; round < MAX_ROUNDS; round += 1) {
        this.again = false;
        this.retryAfterBlobReset = false;
        // A pull that fails for a reason other than sign-in, plan, limits or the network (a server error, a bad
        // page) must not keep this device's own edits from being sent: push anyway, then report the pull error.
        let pullError: unknown = null;
        try {
          // First sync after the free plan: queue what is already here before pulling, so an older cloud copy
          // is compared with it instead of replacing it. Another account's data stays out until it is claimed.
          if (this.state.localOnly && !this.state.mixed) {
            await this.enqueueAll();
            this.assertRun(epoch);
          }
          await this.pullAll(epoch);
          delete this.state.localOnly;
          await this.retryQuarantined(epoch);
        } catch (error) {
          this.assertRun(epoch);
          if (isBlocking(error)) throw error;
          pullError = error;
        }
        if (!pullError) this.planBlocked = false;
        try {
          await this.pushAll(epoch);
          this.readOnly = false;
        } catch (error) {
          this.assertRun(epoch);
          // A lapsed plan still lets us read: keep what we pulled and wait for it to be renewed.
          if (!(error instanceof ApiError && error.code === 'plan_required')) throw error;
          this.readOnly = true;
          if (pullError) throw pullError;
          break;
        }
        if (pullError) throw pullError;
        if (!this.again && !this.retryAfterBlobReset && !this.hasDirty()) break;
      }
      this.assertRun(epoch);
      this.state.lastSyncAt = this.now();
      this.state.lastError = null;
      this.state.failures = 0;
      this.state.nextRetryAt = this.readOnly ? this.now() + READ_ONLY_RETRY_MS : null;
      this.status = 'idle';
    } catch (error) {
      if (epoch !== this.epoch) return; // that account is gone from here; its errors too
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
      this.state.localOnly = true;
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

  private async pullAll(epoch: number): Promise<void> {
    if (this.state.resync) this.state.cursor = null;
    try {
      await this.pullPages(this.state.resync === true, epoch);
    } catch (error) {
      this.assertRun(epoch);
      if (!(error instanceof ApiError && error.code === 'resync_required')) throw error;
      // The cloud forgot deletes older than our cursor: start over and treat what it no longer lists as deleted.
      this.state.cursor = null;
      this.state.resync = true;
      await this.save();
      await this.pullPages(true, epoch);
    }
  }

  private async pullPages(reconcile: boolean, epoch: number): Promise<void> {
    const seen = new Set<string>();
    for (;;) {
      const before = this.state.cursor;
      const page = await this.deps.api.pull({ cursor: before, limit: 100, deviceId: this.state.deviceId });
      this.assertRun(epoch);
      for (const item of page.items) {
        const key = await this.applySafely(item, epoch);
        this.assertRun(epoch);
        if (key) seen.add(key);
        if (item.seq > this.state.lastSeq) this.state.lastSeq = item.seq;
      }
      this.state.cursor = page.cursor;
      await this.save();
      this.assertRun(epoch);
      if (!page.hasMore || page.cursor === before) break;
    }
    if (reconcile) {
      await this.dropMissing(seen, epoch);
      this.state.resync = undefined;
      await this.save();
    }
  }

  /**
   * Applies one cloud change. If it cannot be applied here for a reason that retrying the whole sync would not fix
   * (its photo is gone from the cloud, its body is unreadable, the local store refused it), it is set aside in the
   * quarantine and the pull moves on. Local data is untouched, so nothing typed on this device is lost. Network,
   * sign-in, plan and rate-limit errors still stop the run as before (the whole sync is retried).
   */
  private async applySafely(item: Item, epoch: number): Promise<string | null> {
    const qk = keyOf(item.collection, item.id);
    try {
      const key = await this.applyRemote(item, false, epoch);
      delete this.state.quarantine[qk];
      return key;
    } catch (error) {
      this.assertRun(epoch);
      if (isBlocking(error) || isTransient(error)) throw error;
      this.quarantine(qk, item.seq, error);
      // Still "seen" for a full resync: the item exists in the cloud, so it must not be treated as deleted.
      const local = fromCloudId(item.id) ?? this.state.ids[item.id];
      return local ? keyOf(item.collection, local) : null;
    }
  }

  private quarantine(qk: string, seq: number, error: unknown) {
    const prev = this.state.quarantine[qk];
    const attempts = prev && prev.seq === seq ? prev.attempts + 1 : 1;
    const reason = (error instanceof Error ? `${error.name}: ${error.message}` : String(error)).slice(0, 160);
    if (attempts > QUARANTINE_ATTEMPTS) {
      // Give up on this version; a newer change to the item arrives through the normal pull.
      delete this.state.quarantine[qk];
      console.warn(`[sync] gave up applying ${qk} (seq ${seq}) after ${QUARANTINE_ATTEMPTS} tries: ${reason}`);
      return;
    }
    console.warn(`[sync] could not apply ${qk} (seq ${seq}), will retry: ${reason}`);
    const wait = Math.min(24 * 60 * 60_000, 60_000 * 4 ** (attempts - 1));
    this.state.quarantine[qk] = { seq, reason, attempts, nextAt: this.now() + wait };
    const keys = Object.keys(this.state.quarantine);
    if (keys.length > MAX_QUARANTINE) {
      const oldest = keys.sort((a, b) => this.state.quarantine[a].seq - this.state.quarantine[b].seq).slice(0, keys.length - MAX_QUARANTINE);
      for (const k of oldest) delete this.state.quarantine[k];
    }
  }

  /** Retries quarantined changes that are due, by pulling exactly that one change again. */
  private async retryQuarantined(epoch: number): Promise<void> {
    const due = Object.entries(this.state.quarantine).filter(([, q]) => q.nextAt <= this.now());
    for (const [qk, q] of due) {
      let page;
      try {
        page = await this.deps.api.pull({ cursor: `s${Math.max(0, q.seq - 1)}`, limit: 1 });
        this.assertRun(epoch);
      } catch (error) {
        this.assertRun(epoch);
        if (error instanceof ApiError && error.code === 'resync_required') {
          delete this.state.quarantine[qk]; // that history is gone; a resync brings the current version
          continue;
        }
        throw error;
      }
      const item = page.items[0];
      if (!item || item.seq !== q.seq || keyOf(item.collection, item.id) !== qk) {
        delete this.state.quarantine[qk]; // changed since: the newer version came (or comes) through the normal pull
        continue;
      }
      await this.applySafely(item, epoch);
      this.assertRun(epoch);
    }
    if (due.length) await this.save();
  }

  /** Cloud changes waiting to be applied on this device (for a "some items could not be downloaded" note). */
  quarantined(): { key: string; reason: string; attempts: number }[] {
    return Object.entries(this.state.quarantine).map(([key, q]) => ({ key, reason: q.reason, attempts: q.attempts }));
  }

  /** After a full re-pull: records we think are synced but the cloud no longer has were deleted elsewhere. */
  private async dropMissing(seen: Set<string>, epoch: number): Promise<void> {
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
      this.assertRun(epoch);
      if (!this.state.meta[key]?.dirty) delete this.state.meta[key]; // edited while it was being removed: send it again
    }
    await this.save();
  }

  private adapterFor(collection: Collection, id: string): CollectionAdapter | undefined {
    return this.deps.adapters.find((a) => a.collection === collection && a.handles(id));
  }

  private async applyRemote(item: Item, force: boolean, epoch: number): Promise<string | null> {
    // Downloads first: they can take a while, and an edit made here meanwhile must be noticed below.
    let local = fromCloudId(item.id);
    let data: unknown = item.data;
    if (!item.deleted) {
      if (isBlobWrapper(data)) data = JSON.parse(utf8Decode(await this.blobs.downloadBytes(data.$blob)));
      this.assertRun(epoch);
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
    // An unsent local edit wins until the push decides; an equal version is our own write coming back.
    const skip = () => {
      const meta = this.state.meta[k];
      return meta !== undefined && (meta.dirty || (!force && meta.rev >= item.rev));
    };
    if (skip()) return k;
    if (!item.deleted) {
      data = await this.blobs.fromRemote(data);
      this.assertRun(epoch);
      if (skip()) return k; // edited while its photos were downloading
    }
    this.applying.add(k);
    try {
      if (item.deleted) {
        await adapter.remove(local);
      } else {
        await adapter.write(local, data);
      }
    } finally {
      this.applying.delete(k);
    }
    this.assertRun(epoch);
    this.state.meta[k] = { rev: item.rev, updatedAt: item.updatedAt, dirty: false, deleted: item.deleted };
    return k;
  }

  // ---- push -----------------------------------------------------------------------------

  private hasDirty(): boolean {
    return Object.values(this.state.meta).some((m) => m.dirty && !m.rejected);
  }

  private async pushAll(epoch: number): Promise<void> {
    const keys = Object.entries(this.state.meta)
      .filter(([, m]) => m.dirty && !m.rejected)
      .sort((a, b) => a[1].updatedAt - b[1].updatedAt)
      .map(([k]) => k);
    let index = 0;
    let itemError: unknown = null;
    while (index < keys.length) {
      const chunk: { key: string; snap: number; push: PushItem }[] = [];
      let bytes = 0;
      while (index < keys.length && chunk.length < MAX_PUSH_ITEMS) {
        const key = keys[index];
        let built: { key: string; snap: number; push: PushItem } | null = null;
        try {
          built = await this.build(key, epoch);
        } catch (error) {
          this.assertRun(epoch);
          if (isBlocking(error) || isTransient(error)) throw error;
          itemError ??= error; // one record that cannot be prepared must not hold back the others
        }
        this.assertRun(epoch);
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
      await this.pushChunk(chunk, epoch);
      await this.save();
      this.assertRun(epoch);
    }
    if (itemError) throw itemError;
  }

  /** Sends a batch. If the cloud refuses the whole batch as malformed, finds the bad item(s) and sends the rest. */
  private async pushChunk(chunk: { key: string; snap: number; push: PushItem }[], epoch: number): Promise<void> {
    try {
      const results = await this.deps.api.push({ deviceId: this.state.deviceId, items: chunk.map((c) => c.push) });
      this.assertRun(epoch);
      for (let i = 0; i < results.length; i += 1) {
        await this.afterPush(chunk[i], results[i], epoch);
        this.assertRun(epoch);
      }
    } catch (error) {
      this.assertRun(epoch);
      if (!(error instanceof ApiError) || (error.code !== 'bad_request' && error.code !== 'too_large')) throw error;
      if (chunk.length > 1) {
        const mid = Math.ceil(chunk.length / 2);
        await this.pushChunk(chunk.slice(0, mid), epoch);
        await this.pushChunk(chunk.slice(mid), epoch);
        return;
      }
      const meta = this.state.meta[chunk[0].key];
      if (meta) {
        meta.rejected = friendlyReason(error.code === 'too_large' ? 'too large' : 'invalid');
        if (meta.updatedAt === chunk[0].snap) meta.dirty = false;
      }
    }
  }

  private async build(key: string, epoch: number): Promise<{ key: string; snap: number; push: PushItem } | null> {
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
    this.assertRun(epoch);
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
    this.assertRun(epoch);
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
      if (error instanceof ApiError && (error.code === 'quota' || error.code === 'too_large' || (error.code === 'bad_request' && error.status === 400))) {
        meta.rejected = friendlyApiError(error);
        meta.dirty = false;
        return null;
      }
      throw error;
    }
  }

  private async afterPush(entry: { key: string; snap: number; push: PushItem }, result: PushResult, epoch: number): Promise<void> {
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
    await this.resolveConflict(entry.key, meta, result.serverItem, epoch);
  }

  /**
   * The cloud has a newer version. It wins. For documents and designs the local version is kept as
   * a copy so nothing a person typed is lost; settings simply take the cloud value. Records that cannot have a copy
   * (there is one resume, one biodata) keep the newer edit: the local one is sent again on top of the cloud version.
   */
  private async resolveConflict(key: string, meta: Meta, server: Item | undefined, epoch: number): Promise<void> {
    const { collection, id } = splitKey(key);
    const adapter = this.adapterFor(collection, id);
    if (!server || !adapter) {
      meta.rejected = 'Could not be merged';
      meta.dirty = false;
      return;
    }
    const info: ConflictInfo = { collection, id };
    if ((collection === 'documents' || collection === 'designs') && !meta.deleted) {
      const local = await adapter.read(id);
      this.assertRun(epoch);
      const copy = local === null ? null : (adapter.copyForConflict?.(id, local) ?? null);
      if (!copy && local !== null && meta.updatedAt > server.updatedAt) {
        meta.rev = server.rev; // still dirty: the next round sends it, now based on this version
        return;
      }
      if (copy) {
        const ck = keyOf(collection, copy.id);
        this.applying.add(ck);
        try {
          await adapter.write(copy.id, copy.data);
        } finally {
          this.applying.delete(ck);
        }
        this.assertRun(epoch);
        this.state.meta[ck] = { rev: 0, updatedAt: this.now(), dirty: true, deleted: false };
        info.copyId = copy.id;
        info.title = copy.title;
      }
    }
    meta.dirty = false;
    try {
      await this.applyRemote(server, true, epoch);
    } catch (error) {
      this.assertRun(epoch);
      // The cloud version cannot be applied here right now (a photo is missing, or the network dropped). The local
      // edit is safe in the copy above (or still in place). Retry the cloud version later, from the quarantine,
      // instead of pushing again (which would only make another copy).
      this.quarantine(keyOf(server.collection, server.id), server.seq, error);
      if (isBlocking(error) || isTransient(error)) throw error;
    }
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
      quarantine: {},
      kinds: RECORD_KINDS,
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

/** Errors that stop a whole run (nothing per item about them): signed out, offline mode, plan, slow down. */
function isBlocking(error: unknown): boolean {
  if (error instanceof AuthError || error instanceof OfflineModeError) return true;
  return error instanceof ApiError && (error.code === 'unauthorized' || error.code === 'plan_required' || error.code === 'rate_limited' || error.code === 'resync_required');
}

/** Errors that say nothing about the item itself: retry the whole run later instead of quarantining it. */
function isTransient(error: unknown): boolean {
  return error instanceof NetworkError || (error instanceof ApiError && (error.status >= 500 || error.code === 'server'));
}

function isBlobWrapper(data: unknown): data is { $blob: string } {
  return !!data && typeof data === 'object' && typeof (data as { $blob?: unknown }).$blob === 'string' && Object.keys(data).length === 1;
}
