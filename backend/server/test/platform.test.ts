import { describe, expect, test } from 'vitest';
import { loadConfig } from '../config';
import { Harness } from './helpers';

describe('config', () => {
  const prod = {
    NODE_ENV: 'production',
    DATABASE_URL: 'postgres://u:p@host/db',
    JWT_KEYS: 'k1:' + 'a'.repeat(40),
    SPACES_ENDPOINT: 'https://blr1.digitaloceanspaces.com',
    SPACES_BUCKET: 'b',
    SPACES_KEY: 'k',
    SPACES_SECRET: 's',
    CORS_ORIGINS: 'https://a4.example.com',
    RESEND_API_KEY: 're_x',
    PUBLIC_API_URL: 'https://api.example.com',
    EMAIL_FROM: 'Seznik A4 <no-reply@seznik.test>',
  };
  test('a complete production config loads', () => {
    const c = loadConfig(prod);
    expect(c.nodeEnv).toBe('production');
    expect(c.jwtKeys[0].kid).toBe('k1');
    expect(c.corsOrigins).toEqual(['https://a4.example.com']);
    expect(c.databaseUrlDirect).toBe(prod.DATABASE_URL);
  });
  test('production refuses to boot with missing or weak settings, naming each one', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/DATABASE_URL[\s\S]*JWT_KEYS|JWT_KEYS[\s\S]*DATABASE_URL/);
    expect(() => loadConfig({ ...prod, JWT_KEYS: 'k1:short' })).toThrow(/at least 32/);
    expect(() => loadConfig({ ...prod, CORS_ORIGINS: '' })).toThrow(/CORS_ORIGINS/);
    // Email: SMTP can replace Resend, but one of them is required, and SMTP needs a user + password.
    expect(loadConfig({ ...prod, RESEND_API_KEY: '', SMTP_HOST: 'smtp.gmail.com', SMTP_USER: 'a@b.in', SMTP_PASS: 'x' }).smtp).toMatchObject({ port: 465, secure: true });
    expect(() => loadConfig({ ...prod, RESEND_API_KEY: '' })).toThrow(/SMTP_HOST/);
    expect(() => loadConfig({ ...prod, RESEND_API_KEY: '', SMTP_HOST: 'smtp.gmail.com' })).toThrow(/SMTP_USER and SMTP_PASS/);
    expect(() => loadConfig({ ...prod, DEV_AUTH: '1' })).toThrow(/DEV_AUTH/);
    expect(() => loadConfig({ ...prod, ARGON2_MEMORY_KIB: '8' })).toThrow(/ARGON2/);
    expect(() => loadConfig({ ...prod, CORS_ORIGINS: 'https://a4.example.com/' })).toThrow(/no trailing slash/);
    expect(() => loadConfig({ ...prod, PUBLIC_API_URL: 'http://api.example.com' })).toThrow(/PUBLIC_API_URL/);
    expect(() => loadConfig({ ...prod, EMAIL_FROM: 'A4 <x@example.com>' })).toThrow(/EMAIL_FROM/);
    expect(() => loadConfig({ ...prod, RESEND_API_KEY: 'CHANGE_ME' })).toThrow(/CHANGE_ME/);
    expect(() => loadConfig({ ...prod, DATABASE_URL: 'postgres://neondb_owner:p@h/db' })).toThrow(/seznik_app/);
    expect(() => loadConfig({ ...prod, SMS_PROVIDER: 'msg91' })).toThrow(/MSG91_AUTH_KEY/);
    expect(loadConfig(prod).newDeviceAlerts).toBe(true);
  });
  test('the error never prints secret values', () => {
    try { loadConfig({ ...prod, JWT_KEYS: 'k1:topsecretvalue', SPACES_SECRET: '' }); } catch (e: any) { expect(e.message).not.toContain('topsecretvalue'); }
  });
  test('key rotation: the first key signs, the old one still verifies', async () => {
    const a = await Harness.create({ env: { JWT_KEYS: 'new:' + 'n'.repeat(40) + ',old:' + 'o'.repeat(40) } });
    const s = await a.signup('rot@example.com');
    expect(JSON.parse(Buffer.from(s.accessToken.split('.')[0], 'base64url').toString()).kid).toBe('new');
    const { TokenService } = await import('../tokens');
    const oldOnly = new TokenService([{ kid: 'old', secret: 'o'.repeat(40) }], a.kit.clock, 900);
    const tok = await oldOnly.sign(s.user.id, 0, 'free', 'j1');
    expect((await a.req('GET', '/v1/me', undefined, tok)).status).toBe(200);
    await a.close();
  });
});

describe('dev shortcut', () => {
  test('Bearer dev-<name> works only with NODE_ENV=development and DEV_AUTH=1', async () => {
    const d = await Harness.create({ env: { NODE_ENV: 'development', DEV_AUTH: '1' } });
    const me = await d.req('GET', '/v1/me', undefined, 'dev-alice');
    expect(me.status).toBe(200);
    expect(me.json).toMatchObject({ email: 'alice@dev.local', plan: 'plus', usage: { quotaBytes: 209715200 } });
    const p = await d.req('POST', '/v1/sync/push', { deviceId: 'ph', items: [{ collection: 'documents', id: 'a', updatedAt: Date.now(), data: { t: 1 } }] }, 'dev-alice');
    expect(p.json.results[0].status).toBe('ok');
    expect((await d.req('POST', '/v1/sync/pull', { cursor: null }, 'dev-bob')).json.items).toEqual([]);
    expect((await d.req('GET', '/v1/me', undefined, 'dev-bad name!')).status).toBe(401);
    await d.close();
    const prodLike = await Harness.create({ env: { NODE_ENV: 'test' } });
    expect((await prodLike.req('GET', '/v1/me', undefined, 'dev-alice')).status).toBe(401);
    await prodLike.close();
    expect(() => loadConfig({ NODE_ENV: 'test', DEV_AUTH: '1' })).toThrow(/DEV_AUTH/);
  });
});

describe('http hygiene', () => {
  test('security headers, request id, uniform error shape, CORS allowlist', async () => {
    const h = await Harness.create();
    const r = await h.req('GET', '/v1/me');
    expect(r.status).toBe(401);
    expect(r.json).toEqual({ error: { code: 'unauthorized', message: expect.any(String) } });
    expect(r.headers['x-content-type-options']).toBe('nosniff');
    expect(r.headers['cache-control']).toBe('no-store');
    expect(r.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    expect((await h.req('GET', '/nope')).json.error.code).toBe('not_found');
    const bad = await h.app.inject({ method: 'POST', url: '/v1/sync/pull', headers: { 'content-type': 'application/json', authorization: 'Bearer x' }, payload: '{not json' });
    expect(bad.statusCode).toBe(400);
    expect(JSON.parse(bad.body).error.code).toBe('bad_request');
    const ok = await h.app.inject({ method: 'OPTIONS', url: '/v1/me', headers: { origin: 'https://web.test', 'access-control-request-method': 'GET' } });
    expect(ok.headers['access-control-allow-origin']).toBe('https://web.test');
    const evil = await h.app.inject({ method: 'GET', url: '/healthz', headers: { origin: 'https://evil.test' } });
    expect(evil.headers['access-control-allow-origin']).toBeUndefined();
    expect((await h.req('GET', '/healthz')).json).toEqual({ ok: true });
    expect((await h.req('GET', '/readyz')).json).toEqual({ ready: true });
    await h.close();
  });

  test('logs carry no tokens, bodies, emails, phones or codes', async () => {
    const lines: string[] = [];
    const h = await Harness.create({ logStream: { write: (s: string) => void lines.push(s) } });
    const s = await h.plusUser('private.person@example.com', 'dev_priv');
    await h.req('POST', '/v1/sync/push', { deviceId: 'p', items: [{ collection: 'documents', id: 'a', updatedAt: Date.now(), data: { secretNote: 'do-not-log-this' } }] }, s.accessToken);
    await h.req('POST', '/v1/auth/login', { identifier: 'private.person@example.com', password: 'wrong password here', deviceId: 'd', platform: 'web' });
    await h.req('POST', '/v1/auth/phone/start', { phone: '+919876543210' });
    await h.req('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken, deviceId: 'dev_priv' });
    await h.req('POST', '/v1/sync/pull', { cursor: 'bogus' }, s.accessToken);
    const code = await h.lastCode('private.person@example.com').catch(() => '');
    const all = lines.join('\n');
    expect(all.length).toBeGreaterThan(100); // it did log requests
    for (const secret of [s.accessToken, s.refreshToken, 'private.person', 'do-not-log-this', 'wrong password here', '9876543210', 'Bearer']) expect(all).not.toContain(secret);
    if (code) expect(all).not.toContain(code);
    await h.close();
  });

  test('a database error answers 500 without leaking details', async () => {
    const h = await Harness.create();
    const s = await h.plusUser('boom@example.com');
    await h.kit.deps.db.tx((q) => q.query('alter table user_sync rename to user_sync_x'), { privileged: false }).catch(() => {});
    const orig = h.kit.deps.db.tx;
    (h.kit.deps.db as any).tx = async () => { throw Object.assign(new Error('relation "secret_table" does not exist for user boom@example.com'), { code: '42P01' }); };
    const r = await h.req('POST', '/v1/sync/pull', { cursor: null }, s.accessToken);
    (h.kit.deps.db as any).tx = orig;
    expect(r.status).toBe(500);
    expect(JSON.stringify(r.json)).not.toContain('secret_table');
    await h.close();
  });
});
