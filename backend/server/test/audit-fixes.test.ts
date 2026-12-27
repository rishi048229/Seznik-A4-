// Tests for the 2026-12-23 production-audit fixes (API-02 ... API-19). One harness per area so limits and
// budgets of one test cannot leak into another.
import { createHash, randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { clientIp, ipKey, normalizeIp } from '../clientip';
import { loadConfig } from '../config';
import { classifyRedirect, impersonationProblem } from '../mcp/known-apps';
import { runJobs } from '../worker';
import { normalizeIndianMobile } from '../util';
import { Harness, doc, type Session } from './helpers';

const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const fakeReq = (headers: Record<string, string>, ip = '10.0.0.9') => ({ headers, ip }) as any;

// ---------------------------------------------------------------------------------------------
// API-13: client IP behind Cloudflare + DigitalOcean
// ---------------------------------------------------------------------------------------------
describe('client IP (API-13)', () => {
  test('the platform header wins, right-most valid entry, only behind a trusted proxy', () => {
    expect(clientIp(fakeReq({ 'do-connecting-ip': '203.0.113.7' }), 'do-connecting-ip', 1)).toBe('203.0.113.7');
    // a client-sent copy with the platform's value appended: the platform's (right-most) one counts
    expect(clientIp(fakeReq({ 'do-connecting-ip': '1.1.1.1, 203.0.113.7' }), 'do-connecting-ip', 1)).toBe('203.0.113.7');
    // garbage falls back to the socket / X-Forwarded-For address
    expect(clientIp(fakeReq({ 'do-connecting-ip': 'not-an-ip' }), 'do-connecting-ip', 1)).toBe('10.0.0.9');
    // not behind a proxy: the header is ignored (anyone could send it)
    expect(clientIp(fakeReq({ 'do-connecting-ip': '203.0.113.7' }), 'do-connecting-ip', 0)).toBe('10.0.0.9');
    expect(clientIp(fakeReq({ 'do-connecting-ip': '203.0.113.7' }), undefined, 1)).toBe('10.0.0.9');
  });

  test('normalises v4-mapped v6, brackets and ports; IPv6 counts per /64', () => {
    expect(normalizeIp('::ffff:198.51.100.4')).toBe('198.51.100.4');
    expect(normalizeIp('[2001:db8::1]:443')).toBe('2001:db8::1');
    expect(normalizeIp('198.51.100.4:1234')).toBe('198.51.100.4');
    expect(normalizeIp('x')).toBeNull();
    expect(ipKey('2001:db8:aa:bb:1:2:3:4')).toBe('2001:db8:aa:bb::/64');
    expect(ipKey('2001:db8:aa:bb::9')).toBe(ipKey('2001:db8:aa:bb:ffff::1'));
    expect(ipKey('2001:db8::1')).toBe('2001:db8:0:0::/64');
    expect(ipKey('203.0.113.7')).toBe('203.0.113.7');
  });

  test('production behind a proxy reads do-connecting-ip by default; CLIENT_IP_HEADER overrides or turns it off', () => {
    expect(loadConfig({ NODE_ENV: 'test', TRUST_PROXY: '1' }).clientIpHeader).toBeUndefined();
    expect(loadConfig({ NODE_ENV: 'test', TRUST_PROXY: '1', CLIENT_IP_HEADER: 'CF-Connecting-IP' }).clientIpHeader).toBe('cf-connecting-ip');
    expect(loadConfig({ NODE_ENV: 'test', CLIENT_IP_HEADER: 'none' }).clientIpHeader).toBeUndefined();
    expect(() => loadConfig({ NODE_ENV: 'test', CLIENT_IP_HEADER: 'bad header!' })).toThrow(/CLIENT_IP_HEADER/);
  });

  test('every per-IP limit counts the real client, not the shared edge address', async () => {
    const x = await Harness.create({ env: { CLIENT_IP_HEADER: 'do-connecting-ip' } });
    try {
      const signup = (i: number, ip: string) =>
        x.app.inject({ method: 'POST', url: '/v1/auth/signup', headers: { 'content-type': 'application/json', 'x-forwarded-for': '100.64.0.1', 'do-connecting-ip': ip }, payload: JSON.stringify({ email: `ip${i}@example.com`, password: 'a long enough pass' }) });
      // 12 sign-ups through the same edge address from 12 different people: nobody is limited
      for (let i = 0; i < 12; i++) expect((await signup(i, `198.51.100.${i}`)).statusCode).toBe(202);
      // one person: the 11th in an hour is refused (limit 10)
      let last = 0;
      for (let i = 0; i < 11; i++) last = (await signup(100 + i, '203.0.113.50')).statusCode;
      expect(last).toBe(429);
    } finally {
      await x.close();
    }
  });
});

// ---------------------------------------------------------------------------------------------
// API-04: SMS pumping
// ---------------------------------------------------------------------------------------------
describe('phone codes: India only, cooldown, caps, global budget (API-04)', () => {
  let s: Harness;
  beforeAll(async () => {
    s = await Harness.create({ env: { SMS_DAILY_BUDGET: '5', SMS_HOURLY_BUDGET: '100', SMS_PER_NUMBER_DAILY: '3', SMS_COOLDOWN_SECONDS: '60' } });
  });
  afterAll(async () => {
    await s.close();
  });
  const start = (phone: string, ip: string) => {
    s.ip = ip;
    return s.req('POST', '/v1/auth/phone/start', { phone });
  };

  test('only Indian mobile numbers', async () => {
    expect(normalizeIndianMobile('98765 43210')).toBe('+919876543210');
    expect(normalizeIndianMobile('+91 6123456789')).toBe('+916123456789');
    expect(normalizeIndianMobile('+91 5123456789')).toBeNull(); // not a mobile prefix
    expect(normalizeIndianMobile('+14155550123')).toBeNull();
    const r = await start('+14155550123', '10.9.0.1');
    expect(r.status).toBe(400);
    expect(r.json.error.message).toMatch(/Indian mobile numbers/);
    expect((await start('+447700900123', '10.9.0.1')).status).toBe(400);
    expect(s.kit.sms.outbox).toHaveLength(0);
  });

  test('one code per number per cooldown, then a per-number daily cap', async () => {
    expect((await start('9000000001', '10.9.1.1')).status).toBe(202);
    const again = await start('9000000001', '10.9.1.2');
    expect(again.status).toBe(429);
    expect(Number(again.headers['retry-after'])).toBeGreaterThan(0);
    s.kit.clock.advance(61_000);
    expect((await start('9000000001', '10.9.1.3')).status).toBe(202);
    s.kit.clock.advance(61_000);
    expect((await start('9000000001', '10.9.1.4')).status).toBe(202);
    s.kit.clock.advance(61_000);
    expect((await start('9000000001', '10.9.1.5')).status).toBe(429); // 3 a day
  });

  test('global daily budget: warning at 80 %, then fails closed with the "use email" answer', async () => {
    // 3 codes were sent above; the budget is 5 a day
    expect((await start('9000000002', '10.9.2.1')).status).toBe(202); // 4 = 80 % of 5
    expect(s.ctx.alerts.map((a) => a.kind)).toContain('sms_daily_budget_80_percent');
    expect((await start('9000000003', '10.9.2.2')).status).toBe(202); // 5
    const over = await start('9000000004', '10.9.2.3');
    expect(over.status).toBe(503);
    expect(over.json.error.code).toBe('sms_not_configured');
    expect(s.ctx.alerts.map((a) => a.kind)).toContain('sms_daily_budget_exhausted');
    await s.ctx.idle();
    expect(s.kit.sms.outbox.map((m) => m.to)).not.toContain('+919000000004');
    // alerts never carry the number
    expect(JSON.stringify(s.ctx.alerts)).not.toMatch(/9000000/);
  });

  test('the budget is in a logged table (survives a restart of the database compute)', async () => {
    const r = await s.kit.deps.db.query(`select count(*)::int as n from durable_counters where key like 'sms:global:d:%'`);
    expect(r.rows[0].n).toBe(1);
  });
});

// ---------------------------------------------------------------------------------------------
// API-03 / API-28: revoke AI access on account recovery; personal keys expire and rotate
// ---------------------------------------------------------------------------------------------
describe('AI connections and sockets end with the session (API-03)', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await Harness.create();
  });
  afterAll(async () => {
    await h.close();
  });
  const mcpCall = (token: string) =>
    h.req('POST', '/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' }, token, { accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' });
  const newKey = async (s: Session, body: Record<string, unknown> = {}) => {
    const r = await h.req('POST', '/v1/mcp/keys', { name: 'Cursor', scopes: ['documents.read'], ...body }, s.accessToken);
    expect(r.status).toBe(201);
    return r.json as { id: string; key: string; expiresAt: number };
  };

  test('sign out everywhere revokes keys and closes live sockets', async () => {
    const s = await h.plusUser('rev-all@example.com');
    const { key } = await newKey(s);
    expect((await mcpCall(key)).status).not.toBe(401);
    const closed = vi.spyOn(h.ctx.streams, 'closeUser');
    expect((await h.req('POST', '/v1/auth/logout-all', undefined, s.accessToken)).status).toBe(204);
    expect(closed).toHaveBeenCalledWith(s.user.id);
    expect((await mcpCall(key)).status).toBe(401);
    closed.mockRestore();
  });

  test('a password reset revokes keys and OAuth tokens', async () => {
    const s = await h.plusUser('rev-reset@example.com');
    const { key } = await newKey(s);
    await h.kit.deps.db.tx(
      (q) =>
        q.query(
          `insert into oauth_tokens (token_hash, user_id, connection_id, kind, scopes, expires_at)
           select $2, user_id, id, 'access', scopes, now() + interval '1 hour' from mcp_connections where user_id = $1`,
          [s.user.id, createHash('sha256').update('sza_x').digest()],
        ),
      { privileged: true },
    );
    await h.req('POST', '/v1/auth/forgot-password', { email: 'rev-reset@example.com' });
    const code = await h.lastCode('rev-reset@example.com');
    expect((await h.req('POST', '/v1/auth/reset-password', { email: 'rev-reset@example.com', code, newPassword: 'a brand new password 1' })).status).toBe(204);
    expect((await mcpCall(key)).status).toBe(401);
    const live = await h.kit.deps.db.tx((q) => q.query('select count(*)::int as n from oauth_tokens where user_id = $1 and revoked_at is null', [s.user.id]), { privileged: true });
    expect(live.rows[0].n).toBe(0);
  });

  test('a password change revokes AI access unless the person keeps it', async () => {
    const s = await h.plusUser('rev-change@example.com');
    const a = await newKey(s);
    const c1 = await h.req('POST', '/v1/auth/change-password', { currentPassword: 'correct horse battery', newPassword: 'another good password 2', deviceId: 'd1', keepAiConnections: true }, s.accessToken);
    expect(c1.status).toBe(200);
    expect((await mcpCall(a.key)).status).not.toBe(401);
    const c2 = await h.req('POST', '/v1/auth/change-password', { currentPassword: 'another good password 2', newPassword: 'third good password 3', deviceId: 'd1' }, c1.json.accessToken);
    expect(c2.status).toBe(200);
    expect((await mcpCall(a.key)).status).toBe(401);
  });

  test('personal keys expire, and rotating one replaces the secret', async () => {
    const s = await h.plusUser('rev-key@example.com');
    const k = await newKey(s, { expiresInDays: 1 });
    expect(k.expiresAt).toBe(h.kit.clock.now() + 24 * 3600 * 1000);
    const rot = await h.req('POST', `/v1/mcp/keys/${k.id}/rotate`, { expiresInDays: 30 }, s.accessToken);
    expect(rot.status).toBe(200);
    expect(rot.json.key).not.toBe(k.key);
    expect((await mcpCall(k.key)).status).toBe(401);
    expect((await mcpCall(rot.json.key)).status).not.toBe(401);
    const list = await h.req('GET', '/v1/mcp/connections', undefined, s.accessToken);
    expect(list.json.connections[0].expiresAt).toBe(rot.json.expiresAt);
    h.kit.clock.advance(31 * 24 * 3600 * 1000);
    const old = await mcpCall(rot.json.key);
    expect(old.status).toBe(401);
    expect(old.json.error.message).toMatch(/expired/);
    // default expiry: one year
    const s2 = await h.plusUser('rev-key2@example.com');
    const d = await newKey(s2);
    expect(d.expiresAt).toBe(h.kit.clock.now() + 365 * 24 * 3600 * 1000);
  });
});

// ---------------------------------------------------------------------------------------------
// API-09: a lost refresh response does not sign the user out
// ---------------------------------------------------------------------------------------------
describe('refresh grace for a lost response (API-09)', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await Harness.create();
  });
  afterAll(async () => {
    await h.close();
  });
  const refresh = (token: string, deviceId: string) => h.req('POST', '/v1/auth/refresh', { refreshToken: token, deviceId });

  test('the same device may send the just-rotated token once more within a minute', async () => {
    const s = await h.signup('grace@example.com', undefined, 'dev_g');
    const first = await refresh(s.refreshToken, 'dev_g'); // the answer to this one is "lost"
    expect(first.status).toBe(200);
    h.kit.clock.advance(20_000);
    const retry = await refresh(s.refreshToken, 'dev_g');
    expect(retry.status).toBe(200);
    expect(retry.json.refreshToken).not.toBe(first.json.refreshToken);
    // the new chain keeps working
    const next = await refresh(retry.json.refreshToken, 'dev_g');
    expect(next.status).toBe(200);
    // only once: the old token a third time is reuse, and the whole chain dies
    expect((await refresh(s.refreshToken, 'dev_g')).status).toBe(401);
    expect((await refresh(next.json.refreshToken, 'dev_g')).status).toBe(401);
  });

  test('reuse detection still works: the "lost" token showing up later kills the chain', async () => {
    const s = await h.signup('grace2@example.com', undefined, 'dev_h');
    const first = await refresh(s.refreshToken, 'dev_h');
    const retry = await refresh(s.refreshToken, 'dev_h'); // e.g. a thief with the old token, within the minute
    expect(retry.status).toBe(200);
    // the real client then uses the token it did receive: that one was spent by the retry, so it is reuse
    expect((await refresh(first.json.refreshToken, 'dev_h')).status).toBe(401);
    expect((await refresh(retry.json.refreshToken, 'dev_h')).status).toBe(401); // whole family revoked
  });

  test('after the grace minute, or from another device, an old token is theft', async () => {
    const s = await h.signup('grace3@example.com', undefined, 'dev_i');
    const first = await refresh(s.refreshToken, 'dev_i');
    expect(first.status).toBe(200);
    h.kit.clock.advance(61_000);
    expect((await refresh(s.refreshToken, 'dev_i')).status).toBe(401);
    expect((await refresh(first.json.refreshToken, 'dev_i')).status).toBe(401);
    const t = await h.signup('grace4@example.com', undefined, 'dev_j');
    await refresh(t.refreshToken, 'dev_j');
    expect((await refresh(t.refreshToken, 'other_device')).status).toBe(401);
  });
});

// ---------------------------------------------------------------------------------------------
// API-05 / API-06 / API-11: storage quota is race-proof; big PDFs confirm
// ---------------------------------------------------------------------------------------------
describe('storage quota (API-05)', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await Harness.create();
  });
  afterAll(async () => {
    await h.close();
  });
  const upload = (s: Session, bytes: Buffer, contentType = 'image/png') => h.req('POST', '/v1/blobs/upload-url', { sha256: sha(bytes), size: bytes.length, contentType }, s.accessToken);

  test('uploads still in flight count as used, so parallel requests cannot pass on the same number', async () => {
    const s = await h.plusUser('race@example.com');
    await h.kit.deps.db.query(`update users set storage_quota_bytes = 1000 where email = 'race@example.com'`);
    const files = [randomBytes(400), randomBytes(400), randomBytes(400)];
    const rs = await Promise.all(files.map((f) => upload(s, f)));
    expect(rs.map((r) => r.status).sort()).toEqual([200, 200, 413]);
  });

  test('the confirm step checks the quota again under the lock', async () => {
    const s = await h.plusUser('race2@example.com');
    await h.kit.deps.db.query(`update users set storage_quota_bytes = 1000 where email = 'race2@example.com'`);
    const a = randomBytes(600);
    const b = randomBytes(600);
    expect((await upload(s, a)).status).toBe(200);
    // a's reservation ends after an hour (its upload URL died long ago), so b is handed out too
    await h.kit.deps.db.tx((q) => q.query(`update blobs set created_at = $2 where user_id = $1`, [s.user.id, new Date(h.kit.clock.now() - 61 * 60_000)]), { privileged: true });
    expect((await upload(s, b)).status).toBe(200);
    for (const f of [a, b]) h.kit.store.put(`${s.user.id}/b/${sha(f)}`, f);
    expect((await h.req('POST', '/v1/blobs/confirm', { key: `b/${sha(a)}` }, s.accessToken)).status).toBe(200);
    const over = await h.req('POST', '/v1/blobs/confirm', { key: `b/${sha(b)}` }, s.accessToken);
    expect(over.status).toBe(413);
    expect(over.json.error.code).toBe('quota');
    expect(h.kit.store.objects.has(`${s.user.id}/b/${sha(b)}`)).toBe(false);
    const used = await h.kit.deps.db.tx((q) => q.query('select blobs_bytes from user_sync where user_id = $1', [s.user.id]), { userId: s.user.id });
    expect(Number(used.rows[0].blobs_bytes)).toBe(600);
  });

  test('a push confirms only blobs not confirmed yet, a few at a time', async () => {
    const s = await h.plusUser('nplus1@example.com');
    const files = Array.from({ length: 6 }, () => randomBytes(64));
    for (const f of files) {
      expect((await upload(s, f)).status).toBe(200);
      h.kit.store.put(`${s.user.id}/b/${sha(f)}`, f);
    }
    const stat = vi.spyOn(h.kit.store, 'stat');
    const blobs = files.map((f) => `b/${sha(f)}`);
    const r1 = await h.req('POST', '/v1/sync/push', { deviceId: 'd', items: [{ ...doc('withphotos', Date.now()), blobs }] }, s.accessToken);
    expect(r1.json.results[0].status).toBe('ok');
    expect(stat).toHaveBeenCalledTimes(6);
    const r2 = await h.req('POST', '/v1/sync/push', { deviceId: 'd', items: [{ ...doc('withphotos2', Date.now()), blobs }] }, s.accessToken);
    expect(r2.json.results[0].status).toBe('ok');
    expect(stat).toHaveBeenCalledTimes(6); // already confirmed: no storage calls at all
    stat.mockRestore();
  });
});

describe('Spaces store: PDFs between 9 and 16 MB confirm (API-06)', () => {
  test('stat hashes the whole announced size and answers a wrong size from HEAD alone', async () => {
    const { mockClient } = await import('aws-sdk-client-mock');
    const { S3Client, HeadObjectCommand, GetObjectCommand } = await import('@aws-sdk/client-s3');
    const { createSpacesStore } = await import('../adapters/objectstore');
    const big = Buffer.alloc(12 * 1024 * 1024, 7);
    const s3 = mockClient(S3Client);
    s3.on(HeadObjectCommand).resolves({ ContentLength: big.length });
    s3.on(GetObjectCommand).callsFake(() => ({
      Body: (async function* () {
        for (let i = 0; i < big.length; i += 1024 * 1024) yield big.subarray(i, i + 1024 * 1024);
      })(),
    }));
    try {
      const store = await createSpacesStore({ endpoint: 'https://sgp1.digitaloceanspaces.com', region: 'sgp1', bucket: 'b', key: 'k', secret: 's' });
      expect(await store.stat('u/b/x', big.length)).toEqual({ size: big.length, sha256: sha(big) });
      const gets = s3.commandCalls(GetObjectCommand).length;
      expect((await store.stat('u/b/x', 1000))?.sha256).toBe('');
      expect(s3.commandCalls(GetObjectCommand).length).toBe(gets); // no download for a wrong size
    } finally {
      s3.restore();
    }
  });
});

// ---------------------------------------------------------------------------------------------
// API-08: version-based conflict detection
// ---------------------------------------------------------------------------------------------
describe('conflicts by revision, not by clock (API-08)', () => {
  let h: Harness;
  let s: Session;
  beforeAll(async () => {
    h = await Harness.create();
    s = await h.plusUser('conflict@example.com');
  });
  afterAll(async () => {
    await h.close();
  });
  const push = (deviceId: string, item: Record<string, unknown>) => h.req('POST', '/v1/sync/push', { deviceId, items: [item] }, s.accessToken);

  test('a stale edit with a newer clock is a conflict, and the server keeps the newer edit', async () => {
    const t = 1_700_000_000_000;
    expect((await push('phone', { ...doc('bill1', t), baseRev: undefined })).json.results[0]).toMatchObject({ status: 'ok', rev: 1 });
    // the website edits at 10:05 on top of rev 1
    expect((await push('web', { ...doc('bill1', t + 5 * 60_000, { total: 200 }), baseRev: 1 })).json.results[0]).toMatchObject({ status: 'ok', rev: 2 });
    // the phone edited rev 1 offline at 10:10 (later clock) and comes online
    const r = (await push('phone', { ...doc('bill1', t + 10 * 60_000, { total: 999 }), baseRev: 1 })).json.results[0];
    expect(r.status).toBe('conflict');
    expect(r.serverItem.data.total).toBe(200);
    // a device with a fast clock cannot win either
    expect((await push('phone', { ...doc('bill1', t + 20 * 3600_000, { total: 1 }), baseRev: 1 })).json.results[0].status).toBe('conflict');
    // a stale delete does not wipe the newer edit
    expect((await push('phone', { collection: 'documents', id: 'bill1', updatedAt: t + 11 * 60_000, deleted: true, baseRev: 1 })).json.results[0].status).toBe('conflict');
    // on top of the latest version it is fine
    expect((await push('phone', { ...doc('bill1', t + 12 * 60_000, { total: 300 }), baseRev: 2 })).json.results[0]).toMatchObject({ status: 'ok', rev: 3 });
  });

  test('a device building on its own last write is not a conflict (lost push response, then another edit)', async () => {
    const t = 1_700_100_000_000;
    await push('phone', doc('bill2', t));
    expect((await push('phone', { ...doc('bill2', t + 1000, { total: 5 }), baseRev: 1 })).json.results[0].rev).toBe(2); // answer lost
    expect((await push('phone', { ...doc('bill2', t + 2000, { total: 6 }), baseRev: 1 })).json.results[0]).toMatchObject({ status: 'ok', rev: 3 });
  });

  test('clients that send no base version behave as before (newer clock wins)', async () => {
    const t = 1_700_200_000_000;
    await push('a', doc('bill3', t));
    await push('b', { ...doc('bill3', t + 1000), baseRev: 1 });
    expect((await push('a', doc('bill3', t + 5000, { total: 7 }))).json.results[0].status).toBe('ok');
    expect((await push('a', doc('bill3', t - 5000, { total: 8 }))).json.results[0].status).toBe('conflict');
  });

  test('settings keep last-writer-wins', async () => {
    const t = 1_700_300_000_000;
    const setting = (v: number, at: number, baseRev?: number) => ({ collection: 'settings', id: 'theme', updatedAt: at, data: { v }, ...(baseRev ? { baseRev } : {}) });
    await push('a', setting(1, t));
    await push('b', setting(2, t + 1000, 1));
    expect((await push('a', setting(3, t + 2000, 1))).json.results[0].status).toBe('ok');
  });
});

// ---------------------------------------------------------------------------------------------
// API-02: AI-connector consent
// ---------------------------------------------------------------------------------------------
describe('AI app consent (API-02)', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await Harness.create();
  });
  afterAll(async () => {
    await h.close();
  });
  const register = (name: string, redirect: string, extra: Record<string, unknown> = {}) => h.req('POST', '/oauth/register', { client_name: name, redirect_uris: [redirect], ...extra });
  const pkce = () => {
    const v = randomBytes(32).toString('base64url');
    return createHash('sha256').update(v).digest('base64url');
  };
  async function request(clientId: string, redirect: string) {
    const qs = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: redirect, code_challenge: pkce(), code_challenge_method: 'S256', state: 's' });
    const a = await h.app.inject({ method: 'GET', url: `/oauth/authorize?${qs}` });
    expect(a.statusCode).toBe(302);
    return new URL(a.headers.location as string).searchParams.get('request')!;
  }

  test('classifies return addresses by where the code goes', () => {
    expect(classifyRedirect('https://claude.ai/api/mcp/auth_callback')).toEqual({ kind: 'verified', host: 'claude.ai', app: 'Claude' });
    expect(classifyRedirect('https://chatgpt.com/connector_platform_oauth_redirect').app).toBe('ChatGPT');
    expect(classifyRedirect('http://localhost:6274/cb').kind).toBe('local');
    expect(classifyRedirect('cursor://anysphere.cursor-mcp/oauth/callback')).toMatchObject({ kind: 'app', app: 'Cursor' });
    expect(classifyRedirect('https://claude.ai.evil.example/cb').kind).toBe('unverified');
    expect(classifyRedirect('https://evilclaude.ai/cb').kind).toBe('unverified');
  });

  test('a client named like a known app (or Seznik) cannot return to another site', async () => {
    expect(impersonationProblem('Claude', null, ['https://evil.example/cb'])).toMatch(/Claude/);
    expect(impersonationProblem('My helper', 'https://claude.ai', ['https://evil.example/cb'])).toMatch(/Claude/);
    expect(impersonationProblem('Claude Code', null, ['http://localhost:5000/cb'])).toBeNull();
    expect(impersonationProblem('Seznik Official', null, ['https://evil.example/cb'])).toMatch(/Seznik/);
    const bad = await register('Claude', 'https://evil.example/cb', { client_uri: 'https://claude.ai' });
    expect(bad.status).toBe(400);
    expect(bad.json.error).toBe('invalid_client_metadata');
    expect((await register('C l a u d e', 'https://evil.example/cb')).status).toBe(400);
    expect((await register('Claude', 'https://claude.ai/api/mcp/auth_callback')).status).toBe(201);
  });

  test('the consent API names the real return host; unverified sites need an explicit confirmation', async () => {
    const s = await h.plusUser('consent@example.com');
    const reg = await register('Nice Helper', 'https://helper.example/cb');
    expect(reg.status).toBe(201);
    const id = await request(reg.json.client_id, 'https://helper.example/cb');
    const info = await h.req('GET', `/v1/oauth/requests/${id}`, undefined, s.accessToken);
    expect(info.json.client).toMatchObject({ name: 'Nice Helper', redirectHost: 'helper.example', redirectKind: 'unverified', selfRegistered: true });
    const no = await h.req('POST', `/v1/oauth/requests/${id}/approve`, { scopes: ['documents.read'] }, s.accessToken);
    expect(no.status).toBe(403);
    expect(no.json.error.code).toBe('unverified_app');
    const yes = await h.req('POST', `/v1/oauth/requests/${id}/approve`, { scopes: ['documents.read'], confirmUnverified: true }, s.accessToken);
    expect(yes.status).toBe(200);
    expect(yes.json.redirect).toMatch(/^https:\/\/helper\.example\/cb\?code=/);

    const claude = await register('Claude', 'https://claude.ai/api/mcp/auth_callback');
    const cid = await request(claude.json.client_id, 'https://claude.ai/api/mcp/auth_callback');
    const ci = await h.req('GET', `/v1/oauth/requests/${cid}`, undefined, s.accessToken);
    expect(ci.json.client).toMatchObject({ redirectHost: 'claude.ai', redirectKind: 'verified', knownApp: 'Claude' });
    expect((await h.req('POST', `/v1/oauth/requests/${cid}/approve`, { scopes: ['documents.read'] }, s.accessToken)).status).toBe(200);
  });

  test('errors for an unverified site are shown here, not redirected (no open redirect from the API domain)', async () => {
    const reg = await register('Phish', 'https://phish.example/');
    const a = await h.app.inject({ method: 'GET', url: `/oauth/authorize?client_id=${reg.json.client_id}&redirect_uri=${encodeURIComponent('https://phish.example/')}&response_type=token` });
    expect(a.statusCode).toBe(400);
    expect(a.headers.location).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------------------------
// API-12: readiness does not keep the database awake
// ---------------------------------------------------------------------------------------------
describe('readiness probe (API-12)', () => {
  test('pings the database once, then answers from memory while busy or idle', async () => {
    const h = await Harness.create();
    try {
      const ping = vi.spyOn(h.kit.deps.db, 'ping');
      const ready = () => h.app.inject({ method: 'GET', url: '/readyz' });
      expect((await ready()).statusCode).toBe(200);
      expect(ping).toHaveBeenCalledTimes(1);
      h.kit.clock.advance(15_000);
      await ready();
      expect(ping).toHaveBeenCalledTimes(1); // within 60 s of a good check
      h.kit.clock.advance(10 * 60_000);
      await ready();
      expect(ping).toHaveBeenCalledTimes(1); // idle for 10 minutes: let the database sleep
      await h.req('GET', '/v1/auth/config'); // real traffic
      h.kit.clock.advance(61_000);
      await h.req('GET', '/v1/auth/config');
      h.kit.clock.advance(61_000);
      await ready();
      expect(ping).toHaveBeenCalledTimes(2); // busy, and the last good answer is over 60 s old: check the database
    } finally {
      await h.close();
    }
  });
});

// ---------------------------------------------------------------------------------------------
// API-19: account deletion completeness
// ---------------------------------------------------------------------------------------------
describe('account deletion and retention (API-19)', () => {
  test('failed file deletes are recorded and retried; the account prefix is swept; audit IPs go', async () => {
    const h = await Harness.create();
    try {
      const s = await h.plusUser('purge@example.com');
      const f = randomBytes(32);
      expect((await h.req('POST', '/v1/blobs/upload-url', { sha256: sha(f), size: f.length, contentType: 'image/png' }, s.accessToken)).status).toBe(200);
      const key = `${s.user.id}/b/${sha(f)}`;
      h.kit.store.put(key, f);
      h.kit.store.put(`${s.user.id}/b/orphan`, Buffer.from('x')); // not in the blobs table
      h.kit.store.failDeletes.add(key);
      expect((await h.req('DELETE', '/v1/me', { password: 'correct horse battery' }, s.accessToken)).status).toBe(204);
      const ips = await h.kit.deps.db.tx((q) => q.query('select count(*)::int as n from audit_log where user_id = $1 and ip is not null', [s.user.id]), { privileged: true });
      expect(ips.rows[0].n).toBeGreaterThan(0);

      await runJobs(h.ctx);
      expect(h.kit.store.objects.has(`${s.user.id}/b/orphan`)).toBe(false);
      expect(h.kit.store.objects.has(key)).toBe(true); // the delete failed...
      const pending = await h.kit.deps.db.tx((q) => q.query('select key from blob_deletions order by key'), { privileged: true });
      expect(pending.rows.map((r: any) => r.key)).toContain(key); // ...and is remembered
      const left = await h.kit.deps.db.tx((q) => q.query(`select count(*)::int as n from audit_log where ip is not null and action <> 'account_purged'`), { privileged: true });
      expect(left.rows[0].n).toBe(0);

      h.kit.store.failDeletes.clear();
      h.kit.store.put(`${s.user.id}/b/late`, Buffer.from('late upload')); // a PUT that finished after the purge
      h.kit.clock.advance(8 * 24 * 3600 * 1000);
      // blob_deletions.next_at is a database time: move it back instead of waiting
      await h.kit.deps.db.tx((q) => q.query(`update blob_deletions set next_at = now() - interval '1 minute'`), { privileged: true });
      const rep = await runJobs(h.ctx);
      expect(rep.fileRetries).toBeGreaterThanOrEqual(2);
      expect([...h.kit.store.objects.keys()].filter((k) => k.startsWith(s.user.id))).toEqual([]);
      const rest = await h.kit.deps.db.tx((q) => q.query('select count(*)::int as n from blob_deletions'), { privileged: true });
      expect(rest.rows[0].n).toBe(0);
    } finally {
      await h.close();
    }
  });

  test('security records older than 90 days are deleted', async () => {
    const h = await Harness.create();
    try {
      await h.kit.deps.db.tx(
        (q) => q.query(`insert into audit_log (action, ip, created_at) values ('login', '203.0.113.1', $1), ('login', '203.0.113.2', $2)`, [new Date(h.kit.clock.now() - 91 * 86400_000), new Date(h.kit.clock.now() - 89 * 86400_000)]),
        { privileged: true },
      );
      await runJobs(h.ctx);
      const r = await h.kit.deps.db.tx((q) => q.query(`select host(ip) as ip from audit_log where action = 'login'`), { privileged: true });
      expect(r.rows.map((x: any) => x.ip)).toEqual(['203.0.113.2']);
    } finally {
      await h.close();
    }
  });
});
