import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { runJobs } from '../worker';
import { Harness, doc, type Session } from './helpers';

let h: Harness;
beforeAll(async () => { h = await Harness.create(); });
afterAll(async () => { await h.close(); });

const push = (s: Session, items: unknown[], deviceId = 'ph1') => h.req('POST', '/v1/sync/push', { deviceId, items }, s.accessToken);
const pull = (s: Session, body: Record<string, unknown> = { cursor: null }) => h.req('POST', '/v1/sync/pull', body, s.accessToken);
const T = () => h.kit.clock.now();

describe('plan gate', () => {
  test('free: /me works, sync is 402 plan_required', async () => {
    const s = await h.signup('free@example.com');
    const me = await h.req('GET', '/v1/me', undefined, s.accessToken);
    expect(me.status).toBe(200);
    expect(me.json).toMatchObject({ plan: 'free', planStatus: 'free', usage: { items: 0 } });
    for (const r of [await push(s, [doc('a', T())]), await pull(s), await h.req('POST', '/v1/blobs/upload-url', { sha256: 'a'.repeat(64), size: 1, contentType: 'image/png' }, s.accessToken)]) {
      expect(r.status).toBe(402);
      expect(r.json.error.code).toBe('plan_required');
    }
    expect((await h.req('GET', '/v1/export', undefined, s.accessToken)).status).toBe(200);
  });

  test('plus: allowed. A lapsed plan is read-only and export still works', async () => {
    const s = await h.plusUser('lapse@example.com');
    expect((await push(s, [doc('a', T())])).status).toBe(200);
    await h.setPlan('lapse@example.com', 'plus', new Date(T() - 1000)); // expired a second ago
    const me = await h.req('GET', '/v1/me', undefined, s.accessToken);
    expect(me.json).toMatchObject({ plan: 'free', planStatus: 'lapsed' });
    expect((await pull(s)).json.items).toHaveLength(1);
    expect((await h.req('GET', '/v1/export', undefined, s.accessToken)).json.items).toHaveLength(1);
    const w = await push(s, [doc('b', T())]);
    expect(w.status).toBe(402);
    expect(w.json.error.code).toBe('plan_required');
  });
});

describe('push and the API.md conflict rules', () => {
  test('new item, edit with baseRev, stale conflicts whatever the clock, no-base newer wins, retry is idempotent', async () => {
    const s = await h.plusUser('rules@example.com');
    const t = T();
    expect((await push(s, [doc('d1', t)])).json.results[0]).toMatchObject({ status: 'ok', rev: 1, seq: 1 });
    expect((await push(s, [{ ...doc('d1', t + 10), baseRev: 1 }])).json.results[0]).toMatchObject({ status: 'ok', rev: 2, seq: 2 });
    // another device still on rev 1 with an older clock: conflict, and it gets the server copy
    const c = (await push(s, [{ ...doc('d1', t + 5, { total: 7 }), baseRev: 1 }], 'web1')).json.results[0];
    expect(c.status).toBe('conflict');
    expect(c.rev).toBe(2);
    expect(c.serverItem).toMatchObject({ id: 'd1', rev: 2, updatedAt: t + 10, deviceId: 'ph1', deleted: false });
    expect(c.serverItem.data.total).toBe(100);
    // stale rev but newer clock: still a conflict (revisions decide, not device clocks; API-08)
    expect((await push(s, [{ ...doc('d1', t + 50, { total: 9 }), baseRev: 1 }], 'web1')).json.results[0]).toMatchObject({ status: 'conflict', rev: 2 });
    // a client that names no base version (older apps): last writer wins as before
    expect((await push(s, [doc('d1', t + 50, { total: 9 })], 'web1')).json.results[0]).toMatchObject({ status: 'ok', rev: 3 });
    // retry of the same write: same answer, no new revision
    const again = (await push(s, [doc('d1', t + 50, { total: 9 })], 'web1')).json.results[0];
    expect(again).toMatchObject({ status: 'ok', rev: 3 });
    expect((await pull(s)).json.items.find((i: any) => i.id === 'd1').rev).toBe(3);
  });

  test('delete leaves a tombstone without data', async () => {
    const s = await h.plusUser('tomb@example.com');
    const t = T();
    await push(s, [doc('d1', t)]);
    expect((await push(s, [{ collection: 'documents', id: 'd1', updatedAt: t + 1, baseRev: 1, deleted: true }])).json.results[0].status).toBe('ok');
    const item = (await pull(s)).json.items[0];
    expect(item).toMatchObject({ id: 'd1', deleted: true, rev: 2 });
    expect(item.data).toBeUndefined();
    expect((await h.req('GET', '/v1/me', undefined, s.accessToken)).json.usage.items).toBe(0);
  });

  test('per-item rejections come back in order and do not stop the rest', async () => {
    const s = await h.plusUser('rej@example.com');
    const t = T();
    const r = await push(s, [
      doc('ok1', t),
      { collection: 'documents', id: 'nodata', updatedAt: t },
      { collection: 'documents', id: 'delwithdata', updatedAt: t, deleted: true, data: { a: 1 } },
      { ...doc('future', t + 25 * 3600_000) },
      { collection: 'designs', id: 'big', updatedAt: t, data: { blob: 'x'.repeat(300 * 1024) } },
      { ...doc('unk', t), blobs: ['b/' + 'f'.repeat(64)] },
      doc('ok2', t),
    ]);
    expect(r.status).toBe(200);
    const res = r.json.results;
    expect(res.map((x: any) => x.status)).toEqual(['ok', 'rejected', 'rejected', 'rejected', 'rejected', 'rejected', 'ok']);
    expect(res.map((x: any) => x.id)).toEqual(['ok1', 'nodata', 'delwithdata', 'future', 'big', 'unk', 'ok2']);
    expect(res[1].reason).toBe('data is required unless deleted');
    expect(res[2].reason).toBe('a deleted item carries no data');
    expect(res[3].reason).toBe('updatedAt is too far in the future');
    expect(res[4].reason).toBe('item is larger than 256 KB; store the body as a blob');
    expect(res[5].reason).toBe('unknown blob; upload it first');
    expect(res[0].seq).toBe(1);
    expect(res[6].seq).toBe(2);
  });

  test('whole-request problems are 400/413', async () => {
    const s = await h.plusUser('bad@example.com');
    const t = T();
    expect((await push(s, Array.from({ length: 51 }, (_, i) => doc('i' + i, t)))).status).toBe(400);
    expect((await push(s, [])).status).toBe(400);
    expect((await push(s, [{ ...doc('x', t), extra: 1 }])).status).toBe(400);
    expect((await push(s, [{ ...doc('bad id!', t) }])).status).toBe(400);
    expect((await push(s, [{ ...doc('x', t), collection: 'users' }])).status).toBe(400);
    expect((await h.req('POST', '/v1/sync/push', { deviceId: 'bad device!', items: [doc('x', t)] }, s.accessToken)).status).toBe(400);
    const huge = await push(s, [{ collection: 'documents', id: 'h', updatedAt: t, data: { x: 'y'.repeat(1_100_000) } }]);
    expect(huge.status).toBe(413);
    expect(huge.json.error.code).toBe('too_large');
  });

  test('storage quota rejects the item that does not fit', async () => {
    const s = await h.plusUser('quota@example.com');
    await h.kit.deps.db.query(`update users set storage_quota_bytes = 2000 where email = 'quota@example.com'`);
    const t = T();
    const r = await push(s, [doc('small', t), { collection: 'documents', id: 'big', updatedAt: t, data: { x: 'y'.repeat(3000) } }]);
    expect(r.json.results[0].status).toBe('ok');
    expect(r.json.results[1]).toMatchObject({ status: 'rejected', reason: 'storage quota exceeded' });
  });

  test('derives a searchable summary on the server, ignoring a client-sent one', async () => {
    const s = await h.plusUser('meta@example.com');
    await push(s, [{ collection: 'documents', id: 'inv1', updatedAt: T(), data: { kind: 'bill', title: 'Invoice 7', number: 'INV-7', date: '2026-12-01', customer: { name: 'Asha' }, total: 1180, meta: { evil: true } } }]);
    const row = (await h.kit.deps.db.query(`select meta from items where id = 'inv1'`)).rows;
    // RLS hides it from the unscoped connection: read it with the privileged path
    expect(row).toHaveLength(0);
    const m = await h.kit.deps.db.tx((q) => q.query(`select meta from items where id = 'inv1'`), { privileged: true });
    expect(m.rows[0].meta).toEqual({ kind: 'bill', title: 'Invoice 7', number: 'INV-7', date: '2026-12-01', party: 'Asha', total: 1180 });
  });

  test('write rate limit: 120 per minute per user', async () => {
    const s = await h.plusUser('rl@example.com');
    let last: any;
    for (let i = 0; i < 121; i++) last = await push(s, [doc('x', T() + i)]);
    expect(last.status).toBe(429);
    expect(last.json.error.code).toBe('rate_limited');
    expect(Number(last.headers['retry-after'])).toBeGreaterThan(0);
    expect(last.headers['ratelimit-remaining']).toBe('0');
  });
});

describe('pull', () => {
  test('keyset paging by seq, collection filter, always returns a cursor', async () => {
    const s = await h.plusUser('page@example.com');
    const t = T();
    await push(s, [doc('a', t), doc('b', t), doc('c', t), { collection: 'designs', id: 'd1', updatedAt: t, data: { title: 'D' } }, doc('e', t)]);
    const p1 = (await pull(s, { cursor: null, limit: 2 })).json;
    expect(p1.items.map((i: any) => i.id)).toEqual(['a', 'b']);
    expect(p1).toMatchObject({ hasMore: true, cursor: 's2' });
    const p2 = (await pull(s, { cursor: p1.cursor, limit: 2 })).json;
    expect(p2.items.map((i: any) => i.id)).toEqual(['c', 'd1']);
    const p3 = (await pull(s, { cursor: p2.cursor, limit: 2 })).json;
    expect(p3).toMatchObject({ hasMore: false, cursor: 's5' });
    const empty = (await pull(s, { cursor: 's5' })).json;
    expect(empty).toMatchObject({ items: [], hasMore: false, cursor: 's5' });
    const dr = await pull(s, { cursor: null, collections: ['designs'] });
    if (dr.status !== 200) console.log('PULL FILTER', dr.status, JSON.stringify(dr.json));
    const designs = dr.json;
    expect(designs.items.map((i: any) => i.id)).toEqual(['d1']);
    expect((await pull(s, { cursor: 'bogus' })).status).toBe(400);
    expect((await pull(s, { cursor: null, limit: 201 })).status).toBe(400);
  });

  test('a page is cut near 4 MB and hasMore stays true', async () => {
    const s = await h.plusUser('bigpage@example.com');
    await h.kit.deps.db.query(`update users set storage_quota_bytes = 100000000 where email = 'bigpage@example.com'`);
    const blob = 'z'.repeat(250 * 1024);
    for (let n = 0; n < 8; n++) await push(s, Array.from({ length: 3 }, (_, i) => ({ collection: 'designs', id: `d${n}_${i}`, updatedAt: T(), data: { b: blob } })));
    const p = (await pull(s, { cursor: null, limit: 200 })).json;
    expect(p.items.length).toBeLessThan(24);
    expect(p.items.length).toBeGreaterThan(10);
    expect(p.hasMore).toBe(true);
    let n = p.items.length;
    let cur = p.cursor;
    for (let i = 0; i < 10; i++) {
      const r = (await pull(s, { cursor: cur, limit: 200 })).json;
      n += r.items.length;
      cur = r.cursor;
      if (!r.hasMore) break;
    }
    expect(n).toBe(24);
  });

  test('a cursor older than the purge floor needs a full resync', async () => {
    const s = await h.plusUser('floor@example.com');
    await push(s, [doc('a', T()), doc('b', T())]);
    await h.kit.deps.db.tx((q) => q.query(`update user_sync set purge_floor = 5 where user_id = $1`, [s.user.id]), { privileged: true });
    const r = await pull(s, { cursor: 's1' });
    expect(r.status).toBe(409);
    expect(r.json.error.code).toBe('resync_required');
    expect((await pull(s, { cursor: null })).status).toBe(200);
    expect((await pull(s, { cursor: 's5' })).status).toBe(200);
  });

  test('pulling with a deviceId records how far that device has read', async () => {
    const s = await h.plusUser('devseq@example.com', 'phoneA');
    await push(s, [doc('a', T())]);
    await pull(s, { cursor: null, deviceId: 'phoneA' });
    const d = await h.kit.deps.db.tx((q) => q.query(`select last_pulled_seq from devices where device_id = 'phoneA' and user_id = $1`, [s.user.id]), { privileged: true });
    expect(Number(d.rows[0].last_pulled_seq)).toBe(1);
  });
});

describe('blobs', () => {
  const bytes = Buffer.from('fake-png-bytes-' + 'x'.repeat(100));
  const sha = createHash('sha256').update(bytes).digest('hex');
  const req = (s: Session, over: Record<string, unknown> = {}) =>
    h.req('POST', '/v1/blobs/upload-url', { sha256: sha, size: bytes.length, contentType: 'image/png', ...over }, s.accessToken);

  test('upload-url, upload, reference from an item (confirmed on first use), dedupe, download', async () => {
    const s = await h.plusUser('blob@example.com');
    const u = await req(s);
    expect(u.status).toBe(200);
    expect(u.json).toMatchObject({ key: 'b/' + sha, exists: false });
    expect(u.json.url).toContain(`/${s.user.id}/b/${sha}`);
    expect(u.json.headers['Content-Type']).toBe('image/png');
    // referencing it before the bytes arrive is rejected
    const early = await push(s, [{ ...doc('with-photo', T()), blobs: ['b/' + sha] }]);
    expect(early.json.results[0]).toMatchObject({ status: 'rejected', reason: 'unknown blob; upload it first' });
    h.kit.store.put(`${s.user.id}/b/${sha}`, bytes, 'image/png');
    const ok = await push(s, [{ ...doc('with-photo', T()), blobs: ['b/' + sha] }]);
    expect(ok.json.results[0].status).toBe('ok');
    expect((await pull(s)).json.items[0].blobs).toEqual(['b/' + sha]);
    // same hash again: nothing to upload
    expect((await req(s)).json).toEqual({ key: 'b/' + sha, exists: true });
    expect((await h.req('GET', '/v1/me', undefined, s.accessToken)).json.usage.bytes).toBeGreaterThan(bytes.length);
    expect((await req(s, { size: bytes.length + 1 })).status).toBe(400); // same hash, different size
    const dl = await h.req('POST', '/v1/blobs/download-url', { key: 'b/' + sha }, s.accessToken);
    expect(dl.status).toBe(200);
    expect(dl.json.url).toContain(sha);
  });

  test('an upload whose bytes do not match the announced hash is refused and removed', async () => {
    const s = await h.plusUser('blobbad@example.com');
    await req(s);
    h.kit.store.put(`${s.user.id}/b/${sha}`, Buffer.from('something else entirely'), 'image/png');
    const r = await push(s, [{ ...doc('x', T()), blobs: ['b/' + sha] }]);
    expect(r.json.results[0].status).toBe('rejected');
    expect(h.kit.store.objects.has(`${s.user.id}/b/${sha}`)).toBe(false);
    const c = await h.req('POST', '/v1/blobs/confirm', { key: 'b/' + sha }, s.accessToken);
    expect(c.status).toBe(409);
  });

  test('size and type limits, quota', async () => {
    const s = await h.plusUser('blobq@example.com');
    expect((await req(s, { size: 9 * 1024 * 1024 })).status).toBe(400);
    expect((await req(s, { contentType: 'text/html' })).status).toBe(400);
    expect((await req(s, { sha256: 'xyz' })).status).toBe(400);
    await h.kit.deps.db.query(`update users set storage_quota_bytes = 50 where email = 'blobq@example.com'`);
    const q = await req(s);
    expect(q.status).toBe(413);
    expect(q.json.error.code).toBe('quota');
  });

  test('an item stored as a blob body ($blob) keeps its reference', async () => {
    const s = await h.plusUser('blobbody@example.com');
    const body = Buffer.from(JSON.stringify({ pages: [1, 2, 3] }));
    const bsha = createHash('sha256').update(body).digest('hex');
    await h.req('POST', '/v1/blobs/upload-url', { sha256: bsha, size: body.length, contentType: 'application/json' }, s.accessToken);
    h.kit.store.put(`${s.user.id}/b/${bsha}`, body, 'application/json');
    const r = await push(s, [{ collection: 'designs', id: 'big1', updatedAt: T(), data: { $blob: 'b/' + bsha } }]);
    expect(r.json.results[0].status).toBe('ok');
    const item = (await pull(s)).json.items[0];
    expect(item.blobs).toEqual(['b/' + bsha]);
    expect(item.data).toEqual({ $blob: 'b/' + bsha });
  });
});

describe('isolation between users', () => {
  test('nobody sees, overwrites or downloads another user’s data (API and row level security)', async () => {
    const a = await h.plusUser('iso-a@example.com');
    const b = await h.plusUser('iso-b@example.com');
    const bytes = Buffer.from('private photo');
    const sha = createHash('sha256').update(bytes).digest('hex');
    await h.req('POST', '/v1/blobs/upload-url', { sha256: sha, size: bytes.length, contentType: 'image/png' }, a.accessToken);
    h.kit.store.put(`${a.user.id}/b/${sha}`, bytes, 'image/png');
    await push(a, [{ ...doc('secret', T()), blobs: ['b/' + sha] }]);

    expect((await pull(b)).json.items).toEqual([]);
    // same id from B is B's own item, not an update of A's
    const bw = await push(b, [doc('secret', T(), { total: 1 })]);
    expect(bw.json.results[0]).toMatchObject({ status: 'ok', rev: 1 });
    expect((await pull(a)).json.items[0].data.total).toBe(100);
    // B cannot download or reference A's blob
    expect((await h.req('POST', '/v1/blobs/download-url', { key: 'b/' + sha }, b.accessToken)).status).toBe(404);
    expect((await push(b, [{ ...doc('steal', T()), blobs: ['b/' + sha] }])).json.results[0].status).toBe('rejected');
    expect((await h.req('GET', '/v1/export', undefined, b.accessToken)).json.items.every((i: any) => i.id !== 'steal')).toBe(true);

    // row level security on its own: the same connection, different session variable
    const as = (userId?: string) => h.kit.deps.db.tx((q) => q.query('select user_id from items'), userId ? { userId } : {});
    expect((await as(a.user.id)).rows.every((r: any) => r.user_id === a.user.id)).toBe(true);
    expect((await as(b.user.id)).rows.every((r: any) => r.user_id === b.user.id)).toBe(true);
    expect((await as()).rows).toHaveLength(0); // no context = no rows
    // and a statement that forgets its WHERE cannot write across users either
    await expect(h.kit.deps.db.tx((q) => q.query(`insert into items (user_id, collection, id, seq, client_updated_at, device_id) values ($1, 'documents', 'x', 99, 1, 'd')`, [a.user.id]), { userId: b.user.id })).rejects.toThrow();
    const upd = await h.kit.deps.db.tx((q) => q.query(`update items set rev = 99`), { userId: b.user.id });
    expect(upd.rowCount).toBe(1); // only B's one row
    expect((await pull(a)).json.items[0].rev).toBe(1);
  });
});

describe('export', () => {
  test('pages through everything including tombstones', async () => {
    const s = await h.plusUser('export@example.com');
    for (let n = 0; n < 3; n++) await push(s, Array.from({ length: 50 }, (_, i) => doc(`i${n}_${i}`, T())));
    await push(s, [{ collection: 'documents', id: 'i0_0', updatedAt: T() + 5, baseRev: 1, deleted: true }]);
    const e1 = (await h.req('GET', '/v1/export', undefined, s.accessToken)).json;
    expect(e1.items).toHaveLength(100);
    expect(e1.hasMore).toBe(true);
    const e2 = (await h.req('GET', `/v1/export?cursor=${e1.cursor}`, undefined, s.accessToken)).json;
    expect(e2.items).toHaveLength(50);
    expect(e2.hasMore).toBe(false);
    expect(e2.items.some((i: any) => i.deleted)).toBe(true);
    expect((await h.req('GET', '/v1/export?cursor=nope', undefined, s.accessToken)).status).toBe(400);
  });
});

describe('delete account', () => {
  test('signs everything out at once; the worker then removes rows and files', async () => {
    const s = await h.plusUser('bye@example.com');
    const bytes = Buffer.from('bye bye');
    const sha = createHash('sha256').update(bytes).digest('hex');
    await h.req('POST', '/v1/blobs/upload-url', { sha256: sha, size: bytes.length, contentType: 'image/png' }, s.accessToken);
    h.kit.store.put(`${s.user.id}/b/${sha}`, bytes, 'image/png');
    await push(s, [{ ...doc('mine', T()), blobs: ['b/' + sha] }]);
    expect((await h.req('DELETE', '/v1/me', { password: 'correct horse battery' }, s.accessToken)).status).toBe(204);
    expect((await h.req('GET', '/v1/me', undefined, s.accessToken)).status).toBe(401);
    expect((await h.req('POST', '/v1/auth/login', { identifier: 'bye@example.com', password: 'correct horse battery', deviceId: 'd', platform: 'web' })).status).toBe(401);
    expect(h.kit.store.objects.has(`${s.user.id}/b/${sha}`)).toBe(true);
    const rep = await runJobs(h.ctx);
    expect(rep.accounts).toBe(1);
    expect(h.kit.store.objects.has(`${s.user.id}/b/${sha}`)).toBe(false);
    const left = await h.kit.deps.db.tx((q) => q.query('select (select count(*) from users where id = $1) u, (select count(*) from items where user_id = $1) i, (select count(*) from blobs where user_id = $1) b', [s.user.id]), { privileged: true });
    expect(left.rows[0]).toMatchObject({ u: expect.anything() });
    expect([Number(left.rows[0].u), Number(left.rows[0].i), Number(left.rows[0].b)]).toEqual([0, 0, 0]);
    // the same email can sign up again
    expect((await h.signup('bye@example.com')).user.id).not.toBe(s.user.id);
  });
});
