import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadConfig } from '../config';
import { hasUnstorableText } from '../util';
import { Harness, doc } from './helpers';

let h: Harness;
beforeAll(async () => { h = await Harness.create(); });
afterAll(async () => { await h.close(); });

describe('text Postgres cannot store', () => {
  test('detects NUL and lone surrogates, leaves ordinary text alone', () => {
    expect(hasUnstorableText(JSON.stringify({ a: 'x\u0000y' }))).toBe(true);
    expect(hasUnstorableText(JSON.stringify({ a: 'bad \ud800 half' }))).toBe(true);
    expect(hasUnstorableText(JSON.stringify({ a: 'bad \udc00 half' }))).toBe(true);
    expect(hasUnstorableText(JSON.stringify({ a: 'emoji 😀 and हिन्दी' }))).toBe(false);
    expect(hasUnstorableText(JSON.stringify({ a: 'the text \\u0000 written out' }))).toBe(false);
  });

  test('such an item is rejected on its own; the rest of the batch goes through', async () => {
    const s = await h.plusUser('nul@example.com');
    const t = Date.now();
    const r = await h.req('POST', '/v1/sync/push', { deviceId: 'p', items: [doc('good', t), doc('nul', t, { note: 'a\u0000b' }), doc('half', t, { note: '\ud800' }), doc('emoji', t, { note: '😀 हिन्दी' })] }, s.accessToken);
    expect(r.status).toBe(200);
    expect(r.json.results.map((x: any) => x.status)).toEqual(['ok', 'rejected', 'rejected', 'ok']);
    expect(r.json.results[1].reason).toBe('data contains characters that cannot be stored');
  });

  test('NUL anywhere else is a clean 400, never a 500', async () => {
    const bad = await h.req('POST', '/v1/auth/signup', { email: 'a@example.com', password: 'long enough password', name: 'Bad\u0000Name' });
    expect(bad.status).toBe(400);
  });
});

describe('cross-user access by id', () => {
  test('one user cannot revoke or list another user’s devices', async () => {
    const a = await h.signup('idor-a@example.com', undefined, 'dev_shared');
    const b = await h.signup('idor-b@example.com', undefined, 'dev_shared');
    expect((await h.req('DELETE', '/v1/auth/devices/dev_shared', undefined, a.accessToken)).status).toBe(204);
    // B's device and B's session survive A's revoke of the same device id
    expect((await h.req('GET', '/v1/auth/devices', undefined, b.accessToken)).json.devices).toHaveLength(1);
    expect((await h.req('POST', '/v1/auth/refresh', { refreshToken: b.refreshToken, deviceId: 'dev_shared' })).status).toBe(200);
  });

  test('a stream ticket belongs to the user who asked for it', async () => {
    const a = await h.plusUser('ticket-a@example.com', 'p');
    const t = await h.req('POST', '/v1/stream-ticket', { deviceId: 'p' }, a.accessToken);
    const row = await h.kit.deps.db.tx((q) => q.query('select user_id from stream_tickets'), { privileged: true });
    expect(row.rows.map((r: any) => r.user_id)).toContain(a.user.id);
    expect(t.json.ticket).toHaveLength(43);
    // only the hash is stored
    const raw = await h.kit.deps.db.tx((q) => q.query('select ticket_hash from stream_tickets'), { privileged: true });
    expect(raw.rows.some((r: any) => Buffer.from(r.ticket_hash).toString('base64url') === t.json.ticket)).toBe(false);
  });

  test('refresh tokens, codes and ticket are stored hashed, never in plain text', async () => {
    const s = await h.signup('hashed@example.com');
    const code = await h.lastCode('hashed@example.com');
    const rt = await h.kit.deps.db.tx((q) => q.query('select token_hash from refresh_tokens where user_id = $1', [s.user.id]), { privileged: true });
    expect(rt.rows.some((r: any) => Buffer.from(r.token_hash).toString('base64url') === s.refreshToken)).toBe(false);
    const o = await h.kit.deps.db.query('select code_hash from otp_challenges');
    expect(o.rows.some((r: any) => Buffer.from(r.code_hash).toString() === code)).toBe(false);
    const u = await h.kit.deps.db.tx((q) => q.query('select password_hash from users where id = $1', [s.user.id]), { privileged: true });
    expect(u.rows[0].password_hash).toMatch(/^\$argon2id\$/);
  });
});

describe('proxy trust', () => {
  test('TRUST_PROXY is a number of hops; "true" means one; default none', () => {
    expect(loadConfig({ NODE_ENV: 'test' }).trustProxy).toBe(0);
    expect(loadConfig({ NODE_ENV: 'test', TRUST_PROXY: 'true' }).trustProxy).toBe(1);
    expect(loadConfig({ NODE_ENV: 'test', TRUST_PROXY: '2' }).trustProxy).toBe(2);
  });
  test('with one trusted hop a client cannot dodge a limit by forging the first X-Forwarded-For entry', async () => {
    const x = await Harness.create();
    let status = 0;
    for (let i = 0; i < 12; i++) {
      const r = await x.app.inject({ method: 'POST', url: '/v1/auth/signup', headers: { 'content-type': 'application/json', 'x-forwarded-for': `9.9.9.${i}, 10.20.30.40` }, payload: JSON.stringify({ email: `s${i}@example.com`, password: 'a long enough pass' }) });
      status = r.statusCode;
    }
    expect(status).toBe(429); // all twelve came from 10.20.30.40; the signup limit is 10 per hour
    await x.close();
  });
});

describe('migrations', () => {
  test('are recorded once and re-running changes nothing', async () => {
    const { migrate, migrationsDir } = await import('../db');
    const owner = await Harness.create({ rls: false }); // migrations run as the database owner, not as seznik_app
    expect(await migrate(owner.kit.handle.migrateTarget, migrationsDir())).toEqual([]);
    const v = await owner.kit.deps.db.query('select version from schema_migrations order by version');
    expect(v.rows.map((r: any) => r.version)).toEqual(['001_init.sql', '002_server.sql', '003_print_jobs.sql', '004_plus_200mb.sql', '005_mcp.sql', '006_assistant.sql', '007_tools_usage.sql', '008_audit_fixes.sql', '009_audit2.sql', '010_audit3.sql', '011_far_print.sql', '012_free_five.sql', '013_billing.sql', '014_professional.sql', '015_signup_phone.sql']);
    await owner.close();
  });
});
