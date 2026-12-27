// The shared client sync code (src/lib/sync/core) in the situations that lost data before the second audit:
// switching accounts during a sync, edits made during a download, one bad photo, and huge picture references.
import { createHash, randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, test, vi } from 'vitest';

const CORE = pathToFileURL(join(__dirname, '..', '..', '..', 'src', 'lib', 'sync', 'core')).href + '/';
let core: any = {};
beforeAll(async () => {
  for (const f of ['errors', 'engine', 'session', 'api', 'print-jobs']) core = { ...core, ...(await import(/* @vite-ignore */ `${CORE}${f}.ts`)) };
});

const cryptoPort = { randomBytes: (n: number) => new Uint8Array(randomBytes(n)), sha256: async (b: Uint8Array) => new Uint8Array(createHash('sha256').update(b).digest()) };
const gate = () => {
  let open!: () => void;
  const wait = new Promise<void>((r) => (open = r));
  return { wait, open };
};
const item = (id: string, seq: number, data: unknown, rev = 1) => ({ collection: 'documents', id, rev, seq, updatedAt: 1000 + seq, deleted: false, data });
const KEY = `b/${'1'.repeat(64)}`;

function setup(over: Record<string, unknown> = {}, opts: { copy?: boolean; blobPort?: Record<string, unknown> } = {}) {
  const store = new Map<string, any>();
  const kv = new Map<string, string>();
  const pushed: any[] = [];
  const api: any = {
    pull: vi.fn(async (b: any) => ({ items: [], cursor: b.cursor ?? 's0', hasMore: false })),
    push: vi.fn(async (b: any) => {
      pushed.push(...b.items);
      return b.items.map((i: any) => ({ collection: i.collection, id: i.id, status: 'ok', rev: (i.baseRev ?? 0) + 1 }));
    }),
    downloadUrl: vi.fn(async (k: string) => 'https://x/' + k),
    getBlob: vi.fn(async () => new Uint8Array([1])),
    uploadUrl: vi.fn(async (b: any) => ({ key: `b/${b.sha256}`, exists: true })),
    putBlob: vi.fn(),
    ...over,
  };
  const make = () =>
    new core.SyncEngine({
      kv: { get: async (k: string) => kv.get(k) ?? null, set: async (k: string, v: string) => void kv.set(k, v), remove: async (k: string) => void kv.delete(k) },
      api,
      adapters: [
        {
          collection: 'documents',
          handles: () => true,
          list: async () => [...store.keys()],
          read: async (id: string) => store.get(id) ?? null,
          write: async (id: string, d: unknown) => void store.set(id, d),
          remove: async (id: string) => void store.delete(id),
          ...(opts.copy === false ? {} : { copyForConflict: (id: string, d: any) => ({ id: `${id}_copy`, data: d, title: 'copy' }) }),
        },
      ],
      blobPort: { read: async () => null, cached: async () => null, save: async (k: string) => 'file://' + k, ...opts.blobPort },
      crypto: cryptoPort,
      getMode: () => 'cloud',
      random: () => 0.5,
    });
  return { store, kv, pushed, api, engine: make(), make };
}

describe('accounts', () => {
  test('signing out during a sync: the old run writes nothing into the next account', async () => {
    const g = gate();
    const t = setup({
      pull: vi.fn(async () => {
        await g.wait;
        return { items: [item('old', 7, { title: 'account A' })], cursor: 's7', hasMore: false };
      }),
    });
    await t.engine.init();
    const run = t.engine.sync({ manual: true });
    await t.engine.reset();
    g.open();
    await run;
    expect(t.engine.debugState()).toMatchObject({ cursor: null, meta: {}, lastSyncAt: null });
    expect(t.store.size).toBe(0);
    // and a new run is not blocked by the old one
    t.api.pull = vi.fn(async () => ({ items: [item('new', 1, { title: 'account B' })], cursor: 's1', hasMore: false }));
    await t.engine.sync({ manual: true });
    expect(t.store.has('new')).toBe(true);
  });

  test('another account starts from the beginning; the same account keeps its place', async () => {
    const t = setup({ pull: vi.fn(async () => ({ items: [item('a', 5, { title: 'x' })], cursor: 's5', hasMore: false })) });
    await t.engine.init();
    await t.engine.useAccount('user-a');
    await t.engine.sync({ manual: true });
    await t.engine.useAccount('user-a');
    expect(t.engine.debugState().cursor).toBe('s5');
    const again = t.make(); // the app restarts: the account is remembered
    await again.init();
    await again.useAccount('user-b');
    expect(again.debugState()).toMatchObject({ cursor: null, meta: {}, account: 'user-b' });
    expect(t.store.has('a')).toBe(true); // local data stays
  });

  const memory = () => {
    const m = new Map<string, string>();
    return { m, get: async (k: string) => m.get(k) ?? null, set: async (k: string, v: string) => void m.set(k, v), remove: async (k: string) => void m.delete(k) };
  };
  const tokens = (n: string) => ({ accessToken: 'acc-' + n, refreshToken: 'ref-' + n, expiresInSec: 900, user: { sub: n, plan: 'plus' } });

  test('a refresh that answers after signing out does not sign the account back in', async () => {
    const g = gate();
    const secure = memory();
    const s = new core.AuthSession(secure, { refresh: async () => (await g.wait, tokens('a2')), logout: async () => {} });
    await s.setTokens(tokens('a'));
    const pending = s.accessToken(true).catch((e: Error) => e);
    await new Promise((r) => setTimeout(r, 5));
    await s.signOut();
    g.open();
    expect(await pending).toBeInstanceOf(core.AuthError);
    expect(s.isSignedIn()).toBe(false);
    expect(secure.m.size).toBe(0);
  });

  test('a refused refresh of the old session does not sign the new account out', async () => {
    const g = gate();
    const s = new core.AuthSession(memory(), {
      refresh: async () => {
        await g.wait;
        throw new core.AuthError('expired', 'no');
      },
      logout: async () => {},
    });
    await s.setTokens(tokens('a'));
    const pending = s.accessToken(true).catch((e: Error) => e);
    await new Promise((r) => setTimeout(r, 5));
    await s.setTokens(tokens('b'));
    g.open();
    await pending;
    expect(s.user()?.sub).toBe('b');
    expect(await s.accessToken()).toBe('acc-b');
  });
});

describe('edits are never lost', () => {
  test('an edit made while the cloud version downloads its photo is kept and sent', async () => {
    const g = gate();
    const t = setup({
      pull: vi.fn(async (b: any) => (b.cursor ? { items: [], cursor: 's3', hasMore: false } : { items: [item('d', 3, { photo: `sync-blob:${KEY}` }, 2)], cursor: 's3', hasMore: false })),
      getBlob: vi.fn(async () => (await g.wait, new Uint8Array([1]))),
    });
    t.store.set('d', { title: 'before' });
    await t.engine.init();
    const run = t.engine.sync({ manual: true });
    await vi.waitFor(() => expect(t.api.getBlob).toHaveBeenCalled());
    t.store.set('d', { title: 'typed during the download' });
    t.engine.markChanged('documents', 'd');
    g.open();
    await run;
    expect(t.store.get('d')).toEqual({ title: 'typed during the download' });
    expect(t.pushed.map((p) => p.data)).toContainEqual({ title: 'typed during the download' });
  });

  test('a conflict on a record that cannot have a copy keeps the newer local edit', async () => {
    let first = true;
    const pushed: any[] = [];
    const t = setup(
      {
        push: vi.fn(async (b: any) => {
          pushed.push(...b.items);
          const conflict = first;
          first = false;
          return b.items.map((i: any) => (conflict ? { ...i, status: 'conflict', rev: 4, serverItem: item('resume', 9, { name: 'cloud' }, 4) } : { ...i, status: 'ok', rev: 5 }));
        }),
      },
      { copy: false },
    );
    await t.engine.init();
    t.store.set('resume', { name: 'phone' });
    t.engine.markChanged('documents', 'resume');
    await t.engine.sync({ manual: true });
    expect(t.store.get('resume')).toEqual({ name: 'phone' });
    expect(pushed).toHaveLength(2);
    expect(pushed[1]).toMatchObject({ baseRev: 4, data: { name: 'phone' } });
    expect(t.engine.getSnapshot()).toMatchObject({ status: 'idle', pending: 0 });
  });

  test('a photo the cloud refuses only stops its own record', async () => {
    const t = setup(
      {
        uploadUrl: vi.fn(async () => {
          throw new core.ApiError(400, 'bad_request', 'contentType: invalid');
        }),
      },
      { blobPort: { read: async () => ({ bytes: new Uint8Array([9]), contentType: 'image/bmp' }) } },
    );
    await t.engine.init();
    t.store.set('bad', { photo: 'file://x.bmp' });
    t.engine.markChanged('documents', 'bad');
    t.store.set('good', { title: 'fine' });
    t.engine.markChanged('documents', 'good');
    await t.engine.sync({ manual: true });
    expect(t.pushed.map((p) => p.id)).toEqual(['good']);
    expect(t.engine.failures()).toHaveLength(1);
    expect(t.engine.getSnapshot().status).toBe('idle');
  });

  test('a full re-pull that was cut short starts over and still notices deletes', async () => {
    let call = 0;
    const t = setup({
      pull: vi.fn(async (b: any) => {
        call += 1;
        if (call === 1) return { items: [item('gone', 1, { t: 1 }), item('kept', 2, { t: 2 })], cursor: 's2', hasMore: false };
        if (call === 2) throw new core.ApiError(410, 'resync_required', 'resync');
        if (call === 3) return { items: [item('kept', 2, { t: 2 })], cursor: 's2', hasMore: true };
        if (call === 4) throw new core.NetworkError();
        return b.cursor ? { items: [], cursor: 's9', hasMore: false } : { items: [item('kept', 2, { t: 2 })], cursor: 's9', hasMore: false };
      }),
    });
    await t.engine.init();
    await t.engine.sync({ manual: true });
    expect(t.store.has('gone')).toBe(true);
    await t.engine.sync({ manual: true }); // cut short
    const again = t.make();
    await again.init();
    await again.sync({ manual: true });
    expect([...t.store.keys()]).toEqual(['kept']);
    expect(again.debugState().resync).toBeUndefined();
  });
});

test('a picture kept as a data: URL does not bloat the saved sync state', async () => {
  const t = setup({}, { blobPort: { read: async () => ({ bytes: new Uint8Array([9]), contentType: 'image/png' }) } });
  await t.engine.init();
  t.store.set('d', { photo: 'data:image/png;base64,' + 'A'.repeat(200_000) });
  t.engine.markChanged('documents', 'd');
  await t.engine.sync({ manual: true });
  expect(t.pushed[0].blobs).toHaveLength(1);
  expect((t.kv.get('a4.sync.state.v1') as string).length).toBeLessThan(5_000);
  t.engine.markChanged('documents', 'd');
  await t.engine.sync({ manual: true });
  expect(t.api.uploadUrl).toHaveBeenCalledTimes(1); // still cached
});

describe('timeouts', () => {
  test('a large upload gets longer than a small request; an answer whose body never comes ends as a network error', async () => {
    const never = new Promise<never>(() => {});
    const client = (fetch: any) => new core.ApiClient({ baseUrl: 'https://x', fetch, getToken: async () => 't', maxAttempts: 1, timeoutMs: 30 });
    const slow = async () => (await new Promise((r) => setTimeout(r, 120)), { ok: true, status: 200, headers: { get: () => null } });
    await expect(client(slow).putBlob('https://x/u', {}, new Uint8Array(10_000))).resolves.toBeUndefined();
    await expect(client(slow).putBlob('https://x/u', {}, new Uint8Array(1))).rejects.toBeInstanceOf(core.NetworkError);
    await expect(client(async () => ({ ok: true, status: 200, headers: { get: () => null }, json: () => never })).me()).rejects.toBeInstanceOf(core.NetworkError);
  });
});

describe('print inbox rules', () => {
  test('20 copies are printed as 9 + 9 + 2', () => {
    expect(core.copyBatches(20, 9)).toEqual([9, 9, 2]);
    expect(core.copyBatches(1, 9)).toEqual([1]);
    expect(core.copyBatches(NaN, 9)).toEqual([1]);
  });

  test('a failed job comes back when the sender presses Send again, and not before', () => {
    const job = { status: 'queued', claimedBy: null, updatedAt: 100 };
    expect(core.offerJob(job, 'me', undefined)).toBe(true);
    expect(core.offerJob(job, 'me', 100)).toBe(false);
    expect(core.offerJob({ ...job, status: 'failed', claimedBy: 'me', updatedAt: 150 }, 'me', 100)).toBe(false);
    expect(core.offerJob({ ...job, updatedAt: 200 }, 'me', 100)).toBe(true);
    expect(core.offerJob({ status: 'printing', claimedBy: 'me', updatedAt: 1 }, 'me', undefined)).toBe(true); // the app was closed halfway
  });
});
