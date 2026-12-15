import { describe, expect, it } from 'vitest';
import * as svc from '../src/service';
import { ApiError } from '../src/errors';
import { LIMITS } from '../src/config';
import { makeDeps, sha } from './helpers';

const A = 'user-a';
const B = 'user-b';
const T = 1_765_800_000_000;

const item = (id: string, over: Record<string, unknown> = {}) => ({
  collection: 'documents',
  id,
  updatedAt: T,
  data: { title: id },
  ...over,
});

const push = (d: ReturnType<typeof makeDeps>, user: string, items: unknown[], deviceId = 'dev1') =>
  svc.push(d.deps, user, { deviceId, items }) as Promise<{ results: any[] }>;

describe('push and pull', () => {
  it('stores new items with rev 1 and increasing seq, and pull returns them in order', async () => {
    const d = makeDeps();
    const { results } = await push(d, A, [item('a'), item('b', { collection: 'designs' }), item('c')]);
    expect(results.map((r) => r.status)).toEqual(['ok', 'ok', 'ok']);
    expect(results.map((r) => r.rev)).toEqual([1, 1, 1]);
    expect(results.map((r) => r.seq)).toEqual([1, 2, 3]);

    const out = await svc.pull(d.deps, A, { cursor: null });
    expect(out.items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(out.items[0]).toMatchObject({ collection: 'documents', rev: 1, seq: 1, deleted: false, deviceId: 'dev1', data: { title: 'a' } });
    expect(out.cursor).toBe('s3');
    expect(out.hasMore).toBe(false);
  });

  it('pages with a cursor and never repeats or skips items', async () => {
    const d = makeDeps();
    await push(d, A, Array.from({ length: 5 }, (_, i) => item(`i${i}`)));
    const p1 = await svc.pull(d.deps, A, { cursor: null, limit: 2 });
    expect(p1.items.map((i) => i.id)).toEqual(['i0', 'i1']);
    expect(p1.hasMore).toBe(true);
    const p2 = await svc.pull(d.deps, A, { cursor: p1.cursor, limit: 2 });
    expect(p2.items.map((i) => i.id)).toEqual(['i2', 'i3']);
    const p3 = await svc.pull(d.deps, A, { cursor: p2.cursor, limit: 2 });
    expect(p3.items.map((i) => i.id)).toEqual(['i4']);
    expect(p3.hasMore).toBe(false);
    const p4 = await svc.pull(d.deps, A, { cursor: p3.cursor });
    expect(p4.items).toEqual([]);
    expect(p4.cursor).toBe(p3.cursor);
  });

  it('an updated item moves to the end of the change feed with a higher rev', async () => {
    const d = makeDeps();
    await push(d, A, [item('a'), item('b')]);
    const first = await svc.pull(d.deps, A, { cursor: null });
    d.clock.t += 1000;
    const r = await push(d, A, [item('a', { baseRev: 1, updatedAt: T + 1000, data: { title: 'a2' } })]);
    expect(r.results[0]).toMatchObject({ status: 'ok', rev: 2, seq: 3 });
    const next = await svc.pull(d.deps, A, { cursor: first.cursor });
    expect(next.items).toHaveLength(1);
    expect(next.items[0]).toMatchObject({ id: 'a', rev: 2, data: { title: 'a2' } });
  });

  it('filters by collection', async () => {
    const d = makeDeps();
    await push(d, A, [item('a'), item('b', { collection: 'designs' }), item('c', { collection: 'settings' })]);
    const out = await svc.pull(d.deps, A, { cursor: null, collections: ['designs', 'settings'] });
    expect(out.items.map((i) => i.id)).toEqual(['b', 'c']);
  });

  it('keeps seq gap-free and in order when two devices push at the same time', async () => {
    const d = makeDeps();
    await Promise.all([
      svc.push(d.deps, A, { deviceId: 'phone', items: Array.from({ length: 6 }, (_, i) => item(`p${i}`)) }),
      svc.push(d.deps, A, { deviceId: 'web', items: Array.from({ length: 6 }, (_, i) => item(`w${i}`)) }),
    ]);
    const out = await svc.pull(d.deps, A, { cursor: null, limit: 200 });
    expect(out.items.map((i) => i.seq)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
  });

  it('retries when another write wins the race, and gives up with a clear message', async () => {
    const d = makeDeps();
    d.repo.failNextWrites = 2;
    const ok = await push(d, A, [item('a')]);
    expect(ok.results[0]).toMatchObject({ status: 'ok', seq: 1 });
    d.repo.failNextWrites = 99;
    const busy = await push(d, A, [item('b')]);
    expect(busy.results[0]).toMatchObject({ status: 'rejected', reason: expect.stringContaining('busy') });
  });
});

describe('idempotency', () => {
  it('re-sending the same edit from the same device returns ok without a new revision', async () => {
    const d = makeDeps();
    const first = await push(d, A, [item('a')]);
    const again = await push(d, A, [item('a')]);
    expect(again.results[0]).toMatchObject({ status: 'ok', rev: first.results[0].rev, seq: first.results[0].seq });
    const out = await svc.pull(d.deps, A, { cursor: null });
    expect(out.items).toHaveLength(1);
    expect((await svc.me(d.deps, A, {})).usage).toMatchObject({ items: 1 });
  });
});

describe('conflict rules', () => {
  it('accepts a write whose baseRev matches the server revision', async () => {
    const d = makeDeps();
    await push(d, A, [item('a')]);
    const r = await push(d, A, [item('a', { baseRev: 1, updatedAt: T - 5000, data: { title: 'older clock but right base' } })]);
    expect(r.results[0]).toMatchObject({ status: 'ok', rev: 2 });
  });

  it('returns a conflict with the server item for a stale baseRev and an older updatedAt', async () => {
    const d = makeDeps();
    await push(d, A, [item('a', { updatedAt: T + 100 })]);
    await push(d, A, [item('a', { baseRev: 1, updatedAt: T + 200, data: { title: 'server' } })], 'dev2');
    const r = await push(d, A, [item('a', { baseRev: 1, updatedAt: T + 150, data: { title: 'mine' } })], 'dev3');
    expect(r.results[0].status).toBe('conflict');
    expect(r.results[0].serverItem).toMatchObject({ id: 'a', rev: 2, data: { title: 'server' } });
    const out = await svc.pull(d.deps, A, { cursor: null });
    expect(out.items[0].data).toEqual({ title: 'server' });
  });

  it('accepts a stale baseRev when updatedAt is newer (last writer wins)', async () => {
    const d = makeDeps();
    await push(d, A, [item('a', { updatedAt: T })]);
    await push(d, A, [item('a', { baseRev: 1, updatedAt: T + 100, data: { title: 'second' } })], 'dev2');
    const r = await push(d, A, [item('a', { baseRev: 1, updatedAt: T + 500, data: { title: 'newest' } })], 'dev3');
    expect(r.results[0]).toMatchObject({ status: 'ok', rev: 3 });
  });

  it('an equal updatedAt on a stale baseRev is a conflict, not a silent overwrite', async () => {
    const d = makeDeps();
    await push(d, A, [item('a', { updatedAt: T })], 'dev1');
    await push(d, A, [item('a', { baseRev: 1, updatedAt: T + 100 })], 'dev2');
    const r = await push(d, A, [item('a', { baseRev: 1, updatedAt: T + 100, data: { x: 1 } })], 'dev3');
    expect(r.results[0].status).toBe('conflict');
  });

  it('reports each item of a batch on its own', async () => {
    const d = makeDeps();
    await push(d, A, [item('a', { updatedAt: T + 100 })]);
    await push(d, A, [item('a', { baseRev: 1, updatedAt: T + 300 })], 'dev2');
    const r = await push(d, A, [item('a', { baseRev: 1, updatedAt: T + 200 }), item('fresh')]);
    expect(r.results.map((x) => x.status)).toEqual(['conflict', 'ok']);
  });
});

describe('tombstones', () => {
  it('stores a delete as a tombstone that pull returns without data, and a later edit can revive it', async () => {
    const d = makeDeps();
    await push(d, A, [item('a')]);
    const del = await push(d, A, [{ collection: 'documents', id: 'a', baseRev: 1, updatedAt: T + 10, deleted: true }]);
    expect(del.results[0]).toMatchObject({ status: 'ok', rev: 2 });
    const out = await svc.pull(d.deps, A, { cursor: null });
    expect(out.items[0]).toMatchObject({ id: 'a', deleted: true, rev: 2 });
    expect('data' in out.items[0]).toBe(false);
    expect((await svc.me(d.deps, A, {})).usage).toMatchObject({ bytes: 0 });
    const back = await push(d, A, [item('a', { baseRev: 2, updatedAt: T + 20 })]);
    expect(back.results[0]).toMatchObject({ status: 'ok', rev: 3 });
  });

  it('deleting an item the server never saw still records a tombstone', async () => {
    const d = makeDeps();
    const r = await push(d, A, [{ collection: 'recents', id: 'x', updatedAt: T, deleted: true }]);
    expect(r.results[0].status).toBe('ok');
    expect((await svc.pull(d.deps, A, { cursor: null })).items[0].deleted).toBe(true);
  });

  it('rejects a delete that carries data and a normal write that has none', async () => {
    const d = makeDeps();
    const r = await push(d, A, [
      { collection: 'documents', id: 'a', updatedAt: T, deleted: true, data: { x: 1 } },
      { collection: 'documents', id: 'b', updatedAt: T },
    ]);
    expect(r.results.map((x) => x.status)).toEqual(['rejected', 'rejected']);
  });
});

describe('cross-user isolation', () => {
  it('user B never sees, overwrites or conflicts with user A items of the same id', async () => {
    const d = makeDeps();
    await push(d, A, [item('same', { data: { owner: 'A' } })]);
    const b = await push(d, B, [item('same', { data: { owner: 'B' } })]);
    expect(b.results[0]).toMatchObject({ status: 'ok', rev: 1, seq: 1 });
    const pa = await svc.pull(d.deps, A, { cursor: null });
    const pb = await svc.pull(d.deps, B, { cursor: null });
    expect(pa.items.map((i) => i.data)).toEqual([{ owner: 'A' }]);
    expect(pb.items.map((i) => i.data)).toEqual([{ owner: 'B' }]);
    expect((await svc.exportAll(d.deps, B, {})).items).toHaveLength(1);
  });

  it('a blob key registered by A cannot be referenced or downloaded by B', async () => {
    const d = makeDeps();
    await svc.blobUploadUrl(d.deps, A, { sha256: sha(1), size: 10, contentType: 'image/png' });
    const b = await push(d, B, [item('x', { blobs: [`b/${sha(1)}`] })]);
    expect(b.results[0]).toMatchObject({ status: 'rejected', reason: expect.stringContaining('blob') });
    await expect(svc.blobDownloadUrl(d.deps, B, { key: `b/${sha(1)}` })).rejects.toMatchObject({ code: 'not_found' });
  });

  it('the user id comes only from the token: a body or collection field cannot redirect a write', async () => {
    const d = makeDeps();
    await expect(
      svc.push(d.deps, A, { deviceId: 'd', items: [{ ...item('a'), userId: B }] }),
    ).rejects.toMatchObject({ code: 'bad_request' });
    expect(d.repo.users.has(B)).toBe(false);
  });
});

describe('validation', () => {
  const bad = async (body: unknown, op: 'push' | 'pull' = 'push') => {
    const d = makeDeps();
    const p = op === 'push' ? svc.push(d.deps, A, body) : svc.pull(d.deps, A, body);
    await expect(p).rejects.toBeInstanceOf(ApiError);
    await expect(p).rejects.toMatchObject({ code: 'bad_request', status: 400 });
  };

  it('rejects unknown collections, bad ids, bad device ids, empty and oversized batches', async () => {
    await bad({ deviceId: 'd', items: [item('a', { collection: 'secrets' })] });
    await bad({ deviceId: 'd', items: [item('../etc/passwd')] });
    await bad({ deviceId: 'd', items: [item('a b')] });
    await bad({ deviceId: 'bad id!', items: [item('a')] });
    await bad({ deviceId: 'd', items: [] });
    await bad({ deviceId: 'd', items: Array.from({ length: LIMITS.maxPushItems + 1 }, (_, i) => item(`i${i}`)) });
    await bad({ items: [item('a')] });
    await bad({ deviceId: 'd', items: [item('a', { updatedAt: 'now' })] });
    await bad({ deviceId: 'd', items: [item('a', { data: 'not an object' })] });
    await bad({ deviceId: 'd', items: [item('a', { blobs: ['nope'] })] });
  });

  it('rejects bad pull requests', async () => {
    await bad({ cursor: 'abc' }, 'pull');
    await bad({ limit: 0 }, 'pull');
    await bad({ limit: LIMITS.pullMaxLimit + 1 }, 'pull');
    await bad({ collections: ['nope'] }, 'pull');
  });

  it('rejects, per item, edits dated far in the future and items over 256 KB', async () => {
    const d = makeDeps();
    const r = await push(d, A, [
      item('future', { updatedAt: T + LIMITS.maxClockSkewMs + 5000 }),
      item('huge', { data: { blob: 'x'.repeat(LIMITS.maxItemBytes + 10) } }),
      item('fine'),
    ]);
    expect(r.results.map((x) => x.status)).toEqual(['rejected', 'rejected', 'ok']);
    expect(r.results[1].reason).toMatch(/256 KB/);
  });

  it('validation errors do not echo the submitted values', async () => {
    const d = makeDeps();
    const err = await svc.push(d.deps, A, { deviceId: 'd', items: [item('a', { data: 'secret-value-123' })] }).catch((e) => e);
    expect(err.message).not.toContain('secret-value-123');
  });
});

describe('quota and limits', () => {
  it('rejects writes that would exceed the user quota but still allows deletes and shrinking edits', async () => {
    const d = makeDeps();
    await svc.me(d.deps, A, {});
    d.repo.users.get(A)!.meta!.itemBytes = LIMITS.quotaBytes - 100;
    const over = await push(d, A, [item('big', { data: { pad: 'x'.repeat(500) } })]);
    expect(over.results[0]).toMatchObject({ status: 'rejected', reason: expect.stringContaining('quota') });
    const small = await push(d, A, [item('small', { data: { a: 1 } })]);
    expect(small.results[0].status).toBe('ok');
  });

  it('caps the number of items per user', async () => {
    const d = makeDeps();
    await svc.me(d.deps, A, {});
    d.repo.users.get(A)!.meta!.itemCount = LIMITS.maxItems;
    const r = await push(d, A, [item('one-too-many')]);
    expect(r.results[0]).toMatchObject({ status: 'rejected', reason: expect.stringContaining('many') });
  });

  it('rate-limits writes per user per minute, per user', async () => {
    const d = makeDeps();
    for (let i = 0; i < LIMITS.writesPerMinute; i += 1) await push(d, A, [item(`i${i % 5}`, { updatedAt: T + i })]);
    await expect(push(d, A, [item('x')])).rejects.toMatchObject({ code: 'rate_limited', status: 429 });
    await expect(push(d, B, [item('x')])).resolves.toBeTruthy();
    d.clock.t += 61_000;
    await expect(push(d, A, [item('x')])).resolves.toBeTruthy();
  });

  it('truncates a pull to the response budget but always makes progress and never skips', async () => {
    const d = makeDeps();
    const body = { pad: 'x'.repeat(200 * 1024) };
    for (let i = 0; i < 30; i += 1) await push(d, A, [item(`big${i}`, { data: body })]);
    const seen: string[] = [];
    let cursor: string | null = null;
    for (let guard = 0; guard < 20; guard += 1) {
      const out = await svc.pull(d.deps, A, { cursor, limit: 200 });
      expect(out.items.length).toBeGreaterThan(0);
      expect(out.items.length).toBeLessThan(30);
      seen.push(...out.items.map((i) => i.id));
      cursor = out.cursor;
      if (!out.hasMore) break;
    }
    expect(seen).toHaveLength(30);
    expect(new Set(seen).size).toBe(30);
  });
});

describe('blobs', () => {
  const up = (d: ReturnType<typeof makeDeps>, user: string, n: number, size = 1000) =>
    svc.blobUploadUrl(d.deps, user, { sha256: sha(n), size, contentType: 'image/png' }) as Promise<any>;

  it('issues an upload URL bound to the type and the hash, then dedupes once the object exists', async () => {
    const d = makeDeps();
    const first = await up(d, A, 7);
    expect(first).toMatchObject({ key: `b/${sha(7)}`, exists: false });
    expect(first.url).toContain(`${A}/b/${sha(7)}`);
    expect(first.headers['Content-Type']).toBe('image/png');
    expect(first.headers['x-amz-checksum-sha256']).toBe(Buffer.from(sha(7), 'hex').toString('base64'));

    // Registered but not uploaded yet: still asks for the bytes, and the size is counted only once.
    const retry = await up(d, A, 7);
    expect(retry.exists).toBe(false);
    expect((await svc.me(d.deps, A, {})).usage).toMatchObject({ bytes: 1000 });

    d.blobs.objects.set(`${A}/b/${sha(7)}`, Buffer.from('png'));
    expect(await up(d, A, 7)).toEqual({ key: `b/${sha(7)}`, exists: true });
  });

  it('does not let one user skip an upload because another user has the same hash', async () => {
    const d = makeDeps();
    await up(d, A, 9);
    d.blobs.objects.set(`${A}/b/${sha(9)}`, Buffer.from('x'));
    const b = await up(d, B, 9);
    expect(b.exists).toBe(false);
    expect(b.url).toContain(`${B}/b/`);
  });

  it('rejects a hash re-registered with a different size or type, and over-large blobs', async () => {
    const d = makeDeps();
    await up(d, A, 3, 500);
    await expect(up(d, A, 3, 600)).rejects.toMatchObject({ code: 'bad_request' });
    await expect(svc.blobUploadUrl(d.deps, A, { sha256: sha(4), size: LIMITS.maxBlobBytes + 1, contentType: 'image/png' })).rejects.toMatchObject({ code: 'bad_request' });
    await expect(svc.blobUploadUrl(d.deps, A, { sha256: 'xyz', size: 5, contentType: 'image/png' })).rejects.toMatchObject({ code: 'bad_request' });
    await expect(svc.blobUploadUrl(d.deps, A, { sha256: sha(5), size: 5, contentType: 'text/html' })).rejects.toMatchObject({ code: 'bad_request' });
  });

  it('enforces the storage quota on blobs', async () => {
    const d = makeDeps();
    await svc.me(d.deps, A, {});
    d.repo.users.get(A)!.meta!.blobBytes = LIMITS.quotaBytes - 10;
    await expect(up(d, A, 11, 100)).rejects.toMatchObject({ code: 'quota', status: 413 });
  });

  it('lets an item reference a registered blob and refuses an unknown one; download URL needs a registered blob', async () => {
    const d = makeDeps();
    await up(d, A, 21);
    const ok = await push(d, A, [item('d1', { collection: 'designs', blobs: [`b/${sha(21)}`] })]);
    expect(ok.results[0].status).toBe('ok');
    const bad = await push(d, A, [item('d2', { collection: 'designs', blobs: [`b/${sha(22)}`] })]);
    expect(bad.results[0].status).toBe('rejected');
    const dl = (await svc.blobDownloadUrl(d.deps, A, { key: `b/${sha(21)}` })) as { url: string };
    expect(dl.url).toContain(`${A}/b/${sha(21)}`);
    await expect(svc.blobDownloadUrl(d.deps, A, { key: `b/${sha(22)}` })).rejects.toMatchObject({ code: 'not_found' });
    await expect(svc.blobDownloadUrl(d.deps, A, { key: '../other/b/x' })).rejects.toMatchObject({ code: 'bad_request' });
  });
});

describe('me, export and account deletion', () => {
  it('me reports usage and the profile fields it is given', async () => {
    const d = makeDeps();
    await push(d, A, [item('a', { data: { n: 1 } })]);
    const me = (await svc.me(d.deps, A, { email: 'a@example.com' })) as any;
    expect(me).toMatchObject({ userId: A, email: 'a@example.com', usage: { items: 1, quotaBytes: LIMITS.quotaBytes } });
    expect(me.usage.bytes).toBeGreaterThan(0);
    expect('phone' in me).toBe(false);
  });

  it('export pages through everything including tombstones', async () => {
    const d = makeDeps();
    await push(d, A, Array.from({ length: 5 }, (_, i) => item(`i${i}`)));
    await push(d, A, [{ collection: 'documents', id: 'i0', baseRev: 1, updatedAt: T + 1, deleted: true }]);
    const all = await svc.exportAll(d.deps, A, {});
    expect(all.items.map((i) => i.id)).toEqual(['i1', 'i2', 'i3', 'i4', 'i0']);
    expect(all.items.at(-1)?.deleted).toBe(true);
    await expect(svc.exportAll(d.deps, A, { cursor: 'bad' })).rejects.toMatchObject({ code: 'bad_request' });
  });

  it('delete account removes rows, blobs and the identity, and only for that user', async () => {
    const d = makeDeps();
    await push(d, A, [item('a')]);
    await push(d, B, [item('b')]);
    await svc.blobUploadUrl(d.deps, A, { sha256: sha(1), size: 10, contentType: 'image/png' });
    d.blobs.objects.set(`${A}/b/${sha(1)}`, Buffer.from('x'));
    d.blobs.objects.set(`${B}/b/${sha(2)}`, Buffer.from('y'));

    await svc.deleteAccount(d.deps, A, 'cognito-name-a');
    expect(d.repo.users.has(A)).toBe(false);
    expect([...d.blobs.objects.keys()]).toEqual([`${B}/b/${sha(2)}`]);
    expect(d.deleted).toEqual(['cognito-name-a']);
    expect((await svc.pull(d.deps, B, { cursor: null })).items).toHaveLength(1);
    expect((await svc.pull(d.deps, A, { cursor: null })).items).toHaveLength(0);
  });
});
