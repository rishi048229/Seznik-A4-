// The shared client sync engine (src/lib/sync/core, used by the phone app and the website) against a fake API:
// one cloud item that cannot be applied must not stop this device's sync or lose its unsent edits (API-07),
// and a version conflict keeps both edits (API-08), and the refresh token is saved first (API-09).
import { createHash, randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, test, vi } from 'vitest';

// Loaded at run time from the app's source (outside this TypeScript project, so typed loosely here).
const CORE = pathToFileURL(join(__dirname, '..', '..', '..', 'src', 'lib', 'sync', 'core')).href + '/';
let ApiError: any;
let NetworkError: any;
let SyncEngine: any;
let AuthSession: any;
beforeAll(async () => {
  ({ ApiError, NetworkError } = await import(/* @vite-ignore */ CORE + 'errors.ts'));
  ({ SyncEngine } = await import(/* @vite-ignore */ CORE + 'engine.ts'));
  ({ AuthSession } = await import(/* @vite-ignore */ CORE + 'session.ts'));
});

type Item = { collection: string; id: string; rev: number; seq: number; updatedAt: number; deleted: boolean; data?: unknown };
type PushItem = { collection: string; id: string; baseRev?: number; updatedAt: number; deleted?: boolean; data?: unknown };
type PushResult = { collection: string; id: string; status: 'ok' | 'conflict' | 'rejected'; rev?: number; serverItem?: Item };
type CollectionAdapter = Record<string, unknown>;

type Store = Map<string, unknown>;

function adapter(store: Store, opts: { failWrite?: (id: string) => boolean } = {}): CollectionAdapter {
  return {
    collection: 'documents',
    handles: () => true,
    list: async () => [...store.keys()],
    read: async (id: string) => (store.has(id) ? store.get(id) : null),
    write: async (id: string, data: unknown) => {
      if (opts.failWrite?.(id)) throw new Error('local store refused it');
      store.set(id, data);
    },
    remove: async (id: string) => {
      store.delete(id);
    },
    copyForConflict: (id: string, local: unknown) => ({ id: `${id}_copy`, data: { ...(local as object), title: 'copy' }, title: 'copy' }),
  };
}

function fakeApi(pages: Item[][], onPush: (items: PushItem[]) => PushResult[] = (items) => items.map((i) => ({ collection: i.collection, id: i.id, status: 'ok', rev: (i.baseRev ?? 0) + 1 }))) {
  const pushed: PushItem[][] = [];
  const all = pages.flat();
  const api = {
    pushed,
    pull: vi.fn(async (body: { cursor: string | null; limit?: number }) => {
      const after = body.cursor ? Number(body.cursor.slice(1)) : 0;
      const items = all.filter((i) => i.seq > after).slice(0, body.limit ?? 100);
      const last = items.length ? items[items.length - 1].seq : after;
      return { items, cursor: `s${last}`, hasMore: all.some((i) => i.seq > last) && items.length === (body.limit ?? 100) };
    }),
    push: vi.fn(async (body: { items: PushItem[] }) => {
      pushed.push(body.items);
      return onPush(body.items);
    }),
    downloadUrl: vi.fn(async (key: string) => {
      if (key.endsWith('0'.repeat(64))) throw new ApiError(404, 'not_found', 'No such file');
      return 'https://x/' + key;
    }),
    getBlob: vi.fn(async () => new Uint8Array()),
    uploadUrl: vi.fn(),
  };
  return api;
}

function makeEngine(api: ReturnType<typeof fakeApi>, store: Store, opts: { failWrite?: (id: string) => boolean; now?: () => number } = {}): any {
  const kv = new Map<string, string>();
  const engine = new SyncEngine({
    kv: { get: async (k: string) => kv.get(k) ?? null, set: async (k: string, v: string) => void kv.set(k, v), remove: async (k: string) => void kv.delete(k) },
    api: api as any,
    adapters: [adapter(store, opts)],
    blobPort: { read: async () => null, cached: async () => null, save: async (k: string) => 'file://' + k },
    crypto: { randomBytes: (n: number) => new Uint8Array(randomBytes(n)), sha256: async (b: Uint8Array) => new Uint8Array(createHash('sha256').update(b).digest()) },
    getMode: () => 'cloud',
    now: opts.now,
    random: () => 0.5,
  });
  return engine;
}

const item = (id: string, seq: number, data: unknown, rev = 1): Item => ({ collection: 'documents', id, rev, seq, updatedAt: 1000 + seq, deleted: false, data });
const MISSING = `b/${'0'.repeat(64)}`;

describe('one bad cloud item does not block sync (API-07)', () => {
  test('a missing blob is quarantined; the rest applies and local edits still go up', async () => {
    const store: Store = new Map([['mine', { title: 'local edit' }]]);
    const api = fakeApi([[item('a', 1, { title: 'A' }), item('bad', 2, { $blob: MISSING }), item('c', 3, { title: 'C' })]]);
    const engine = makeEngine(api, store);
    await engine.init();
    engine.markChanged('documents', 'mine');
    await engine.sync({ manual: true });
    expect(store.get('a')).toEqual({ title: 'A' });
    expect(store.get('c')).toEqual({ title: 'C' });
    expect(store.has('bad')).toBe(false);
    expect(engine.debugState().cursor).toBe('s3'); // moved past the bad item
    expect(api.pushed.flat().map((p: PushItem) => p.id)).toContain('mine'); // the local edit was sent
    expect(engine.getSnapshot().status).toBe('idle');
    expect(engine.quarantined().map((q: { key: string }) => q.key)).toEqual(['documents/bad']);
  });

  test('a local write that throws is quarantined and retried later by pulling just that change', async () => {
    let t = 1_000_000;
    let refuse = true;
    const store: Store = new Map();
    const api = fakeApi([[item('x', 1, { title: 'X' }), item('y', 2, { title: 'Y' })]]);
    const engine = makeEngine(api, store, { failWrite: (id) => refuse && id === 'x', now: () => t });
    await engine.init();
    await engine.sync({ manual: true });
    expect(store.has('x')).toBe(false);
    expect(store.get('y')).toEqual({ title: 'Y' });
    refuse = false;
    t += 2 * 60_000; // past the first backoff
    await engine.sync({ manual: true });
    expect(store.get('x')).toEqual({ title: 'X' });
    expect(engine.quarantined()).toEqual([]);
    expect(api.pull).toHaveBeenCalledWith({ cursor: 's0', limit: 1 });
  });

  test('a network error is not the item\'s fault: the run stops and nothing is quarantined', async () => {
    const store: Store = new Map();
    const api = fakeApi([[item('a', 1, { $blob: `b/${'1'.repeat(64)}` })]]);
    api.downloadUrl.mockRejectedValueOnce(new NetworkError());
    const engine = makeEngine(api, store);
    await engine.init();
    await engine.sync({ manual: true });
    expect(engine.debugState().cursor).toBeNull();
    expect(engine.quarantined()).toEqual([]);
    expect(engine.getSnapshot().status).toBe('waiting');
  });

  test('a server error on pull still lets this device push its edits', async () => {
    const store: Store = new Map([['mine', { title: 'edit' }]]);
    const api = fakeApi([[]]);
    api.pull.mockRejectedValueOnce(new ApiError(500, 'server', 'Something went wrong'));
    const engine = makeEngine(api, store);
    await engine.init();
    engine.markChanged('documents', 'mine');
    await engine.sync({ manual: true });
    expect(api.pushed.flat().map((p: PushItem) => p.id)).toEqual(['mine']);
    expect(engine.getSnapshot().status).toBe('error'); // the pull problem is still reported
  });
});

describe('conflicts keep both edits (API-08)', () => {
  test('the edit sends the version it was made on; a conflict saves a copy and takes the server version', async () => {
    const store: Store = new Map();
    const server = item('bill', 2, { title: 'server edit' }, 2);
    const api = fakeApi([[item('bill', 1, { title: 'v1' }, 1)]], (items) =>
      items.map((i) => (i.id === 'bill' ? { collection: 'documents', id: 'bill', status: 'conflict', rev: 2, serverItem: server } : { collection: 'documents', id: i.id, status: 'ok', rev: 1 })),
    );
    const engine = makeEngine(api, store);
    await engine.init();
    await engine.sync({ manual: true });
    store.set('bill', { title: 'phone edit' });
    engine.markChanged('documents', 'bill');
    await engine.sync({ manual: true });
    expect(api.pushed[0][0]).toMatchObject({ id: 'bill', baseRev: 1 });
    expect(store.get('bill')).toEqual({ title: 'server edit' });
    expect(store.get('bill_copy')).toEqual({ title: 'copy' });
  });
});

describe('refresh token is saved before anything else (API-09)', () => {
  test('setTokens writes the refresh token first', async () => {
    const order: string[] = [];
    const secure = { get: async () => null, set: async (k: string) => void order.push(k), remove: async () => {} };
    const session = new AuthSession(secure, { refresh: vi.fn(), logout: vi.fn() } as any);
    await session.setTokens({ accessToken: 'a', refreshToken: 'r', expiresInSec: 900, user: { sub: 'u', plan: 'plus' } } as any);
    expect(order[0]).toBe('a4.sync.auth.refresh');
  });
});
