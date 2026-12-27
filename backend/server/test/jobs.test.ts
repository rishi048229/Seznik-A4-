import { createHash } from 'node:crypto';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { runJobs } from '../worker';
import { Harness, doc } from './helpers';

let h: Harness;
beforeAll(async () => { h = await Harness.create(); });
afterAll(async () => { await h.close(); });
const priv = (fn: (q: any) => Promise<any>): Promise<any> => h.kit.deps.db.tx(fn, { privileged: true });

test('expired tokens, codes, tickets and counters are removed', async () => {
  const s = await h.signup('exp@example.com');
  await priv((q) => q.query(`update refresh_tokens set expires_at = now() - interval '10 days' where user_id = $1`, [s.user.id]));
  await priv((q) => q.query(`insert into rate_limits (key, window_start, count) values ('old', now() - interval '3 days', 5)`));
  await priv((q) => q.query(`update otp_challenges set expires_at = now() - interval '3 days'`));
  const r = await runJobs(h.ctx);
  expect(r.expired).toBeGreaterThan(2);
  expect((await priv((q) => q.query('select count(*)::int n from refresh_tokens where user_id = $1', [s.user.id]))).rows[0].n).toBe(0);
  expect((await priv((q) => q.query(`select count(*)::int n from rate_limits where key = 'old'`))).rows[0].n).toBe(0);
});

test('old tombstones go, unless a recent device has not read past them; the floor rises and slow clients resync', async () => {
  const s = await h.plusUser('tomb@example.com', 'phoneA');
  const t = Date.now();
  await h.req('POST', '/v1/sync/push', { deviceId: 'phoneA', items: [doc('a', t), doc('b', t)] }, s.accessToken);
  await h.req('POST', '/v1/sync/push', { deviceId: 'phoneA', items: [{ collection: 'documents', id: 'a', updatedAt: t + 1, baseRev: 1, deleted: true }] }, s.accessToken);
  await priv((q) => q.query(`update items set server_updated_at = now() - interval '40 days' where user_id = $1`, [s.user.id]));
  // phoneA is active and has not pulled yet (last_pulled_seq 0): the tombstone stays
  expect((await runJobs(h.ctx)).tombstones).toBe(0);
  await h.req('POST', '/v1/sync/pull', { cursor: null, deviceId: 'phoneA' }, s.accessToken);
  expect((await runJobs(h.ctx)).tombstones).toBe(1);
  const left = (await h.req('POST', '/v1/sync/pull', { cursor: null }, s.accessToken)).json.items;
  expect(left.map((i: any) => i.id)).toEqual(['b']);
  const floor = await priv((q) => q.query('select purge_floor from user_sync where user_id = $1', [s.user.id]));
  expect(Number(floor.rows[0].purge_floor)).toBe(3);
  expect((await h.req('POST', '/v1/sync/pull', { cursor: 's1' }, s.accessToken)).json.error.code).toBe('resync_required');
  expect((await h.req('POST', '/v1/sync/pull', { cursor: 's3' }, s.accessToken)).status).toBe(200);
});

test('unreferenced and unfinished blobs are collected after a day; referenced ones stay', async () => {
  const s = await h.plusUser('gc@example.com');
  const mk = async (text: string) => {
    const bytes = Buffer.from(text);
    const sha = createHash('sha256').update(bytes).digest('hex');
    await h.req('POST', '/v1/blobs/upload-url', { sha256: sha, size: bytes.length, contentType: 'image/png' }, s.accessToken);
    return { bytes, sha, key: `${s.user.id}/b/${sha}` };
  };
  const used = await mk('used photo');
  const orphan = await mk('orphan photo');
  const never = await mk('never uploaded');
  h.kit.store.put(used.key, used.bytes);
  h.kit.store.put(orphan.key, orphan.bytes);
  await h.req('POST', '/v1/blobs/confirm', { key: 'b/' + orphan.sha }, s.accessToken);
  await h.req('POST', '/v1/sync/push', { deviceId: 'p', items: [{ ...doc('x', Date.now()), blobs: ['b/' + used.sha] }] }, s.accessToken);
  const bytesBefore = (await h.req('GET', '/v1/me', undefined, s.accessToken)).json.usage.bytes;
  expect((await runJobs(h.ctx)).blobs).toBe(0); // all brand new: inside the grace period
  await priv((q) => q.query(`update blobs set created_at = now() - interval '2 days' where user_id = $1`, [s.user.id]));
  expect((await runJobs(h.ctx)).blobs).toBe(2);
  expect(h.kit.store.objects.has(used.key)).toBe(true);
  expect(h.kit.store.objects.has(orphan.key)).toBe(false);
  const rows = await priv((q) => q.query('select sha256 from blobs where user_id = $1', [s.user.id]));
  expect(rows.rows.map((r: any) => r.sha256)).toEqual([used.sha]);
  const bytesAfter = (await h.req('GET', '/v1/me', undefined, s.accessToken)).json.usage.bytes;
  expect(bytesAfter).toBe(bytesBefore - orphan.bytes.length);
  void never;
});

test('running the jobs twice does nothing the second time', async () => {
  await runJobs(h.ctx);
  const again = await runJobs(h.ctx);
  expect(again).toMatchObject({ tombstones: 0, blobs: 0, accounts: 0, skipped: [] });
});

test('the grace period before an account is purged is configurable', async () => {
  const g = await Harness.create({ env: { ACCOUNT_DELETE_GRACE_HOURS: '24' } });
  const s = await g.signup('grace@example.com');
  await g.req('DELETE', '/v1/me', { password: 'correct horse battery' }, s.accessToken);
  expect((await runJobs(g.ctx)).accounts).toBe(0);
  await g.kit.deps.db.tx((q) => q.query(`update users set deleted_at = now() - interval '2 days'`), { privileged: true });
  g.kit.clock.advance(0);
  g.kit.clock.t = Date.now();
  expect((await runJobs(g.ctx)).accounts).toBe(1);
  await g.close();
});
