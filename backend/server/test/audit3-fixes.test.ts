// Regression tests for the third audit pass (2026-12): owner confirmation, AI connector tokens, plan lapse, limits.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadConfig } from '../config';
import { MAX_DEVICE_ROWS } from '../gate';
import { AI_JOBS_PER_DAY, AI_SHEETS_PER_DAY, createSourceJob } from '../routes/print-jobs';
import { SESSION_MAX_MS } from '../routes/auth';
import { Harness, type Session } from './helpers';

let h: Harness;
beforeAll(async () => {
  h = await Harness.create();
});
afterAll(async () => {
  await h.close();
});
const PW = 'correct horse battery';
const priv = (fn: (q: any) => Promise<any>): Promise<any> => h.kit.deps.db.tx(fn, { privileged: true });

async function phoneUser(phone: string): Promise<Session> {
  h.ip = `10.9.0.${Math.floor(Math.random() * 250) + 1}`;
  expect((await h.req('POST', '/v1/auth/phone/start', { phone })).status).toBe(202);
  const r = await h.req('POST', '/v1/auth/phone/verify', { phone, code: await h.lastCode(phone), deviceId: 'ph_' + phone.slice(-6), platform: 'android' });
  expect(r.status).toBe(200);
  return r.json;
}

describe('deleting an account needs the owner', () => {
  test('an access token alone, a wrong password and a wrong code are refused; the password works', async () => {
    const s = await h.signup('a3-del@example.com');
    const del = (b?: unknown) => h.req('DELETE', '/v1/me', b, s.accessToken);
    expect((await del()).json.error.code).toBe('confirm_required');
    expect((await del({ password: 'not the password' })).json.error.code).toBe('wrong_password');
    expect((await del({ code: '000000' })).status).toBe(400);
    expect((await h.req('GET', '/v1/me', undefined, s.accessToken)).json.hasPassword).toBe(true);
    expect((await del({ password: PW })).status).toBe(204);
    expect((await h.req('GET', '/v1/me', undefined, s.accessToken)).status).toBe(401);
  });

  test('a code goes to the account email, works once, and a sign-in code cannot stand in for it', async () => {
    const s = await h.signup('a3-code@example.com');
    const r = await h.req('POST', '/v1/auth/confirm/start', undefined, s.accessToken);
    expect(r.status).toBe(202);
    expect(r.json).toEqual({ status: 'sent', channel: 'email', to: 'a•••@example.com' });
    const code = await h.lastCode('a3-code@example.com');
    await h.req('POST', '/v1/auth/forgot-password', { email: 'a3-code@example.com' });
    const reset = await h.lastCode('a3-code@example.com');
    if (reset !== code) expect((await h.req('DELETE', '/v1/me', { code: reset }, s.accessToken)).status).toBe(400);
    expect((await h.req('DELETE', '/v1/me', { code }, s.accessToken)).status).toBe(204);
  });

  test('guessing is limited', async () => {
    const s = await h.signup('a3-guess@example.com');
    for (let i = 0; i < 10; i++) expect((await h.req('DELETE', '/v1/me', { password: `guess ${i}` }, s.accessToken)).status).toBe(403);
    expect((await h.req('DELETE', '/v1/me', { password: PW }, s.accessToken)).status).toBe(429);
  });
});

test('a phone-only account needs an SMS code to set its first password, then the password works', async () => {
  const phone = '+919812345601';
  const s = await phoneUser(phone);
  expect((await h.req('GET', '/v1/me', undefined, s.accessToken)).json.hasPassword).toBe(false);
  const body = { newPassword: 'first password 1', deviceId: 'ph_345601', platform: 'android' };
  expect((await h.req('POST', '/v1/auth/change-password', body, s.accessToken)).json.error.code).toBe('confirm_required');
  h.kit.clock.advance(61_000); // SMS cooldown
  expect((await h.req('POST', '/v1/auth/confirm/start', undefined, s.accessToken)).json).toMatchObject({ channel: 'sms', to: '•••• 5601' });
  const r = await h.req('POST', '/v1/auth/change-password', { ...body, code: await h.lastCode(phone) }, s.accessToken);
  expect(r.status).toBe(200);
  expect((await h.req('POST', '/v1/auth/login', { identifier: phone, password: 'first password 1', deviceId: 'ph_other1', platform: 'web' })).status).toBe(200);
});

test('a stranger guessing passwords locks out only their own address', async () => {
  await h.signup('a3-lock@example.com');
  const login = (password: string) => h.req('POST', '/v1/auth/login', { identifier: 'a3-lock@example.com', password, deviceId: 'dev_lock1', platform: 'web' });
  h.ip = '10.200.0.1';
  for (let i = 0; i < 10; i++) expect((await login('wrong wrong')).status).toBe(401);
  expect((await login(PW)).status).toBe(429);
  h.ip = '10.200.0.2';
  expect((await login(PW)).status).toBe(200);
});

test('a sign-in ends after a year however often it is refreshed', async () => {
  const s = await h.signup('a3-year@example.com', undefined, 'dev_year1');
  const refresh = (t: string) => h.req('POST', '/v1/auth/refresh', { refreshToken: t, deviceId: 'dev_year1' });
  const a = await refresh(s.refreshToken);
  expect(a.status).toBe(200);
  await priv((q) => q.query('update refresh_tokens set family_started_at = $2 where user_id = $1', [s.user.id, new Date(h.kit.clock.now() - SESSION_MAX_MS + 60_000)]));
  const b = await refresh(a.json.refreshToken);
  expect(b.status).toBe(200);
  h.kit.clock.advance(120_000); // the start date moved along with the rotation
  expect((await refresh(b.json.refreshToken)).status).toBe(401);
});

test('device rows are capped', async () => {
  const s = await h.signup('a3-devs@example.com');
  for (let i = 0; i < MAX_DEVICE_ROWS + 5; i++) expect((await h.req('PUT', '/v1/devices/me', { deviceId: `flood_${1000 + i}`, platform: 'web' }, s.accessToken)).status).toBe(200);
  const n = await priv((q) => q.query('select count(*)::int as n from devices where user_id = $1', [s.user.id]));
  expect(n.rows[0].n).toBe(MAX_DEVICE_ROWS);
});

describe('print jobs', () => {
  const source = { kind: 'document' as const, collection: 'designs' as const, id: 'design:x' };

  test('a plan that ends mid-job still lets the phone report, but not take or re-send jobs', async () => {
    const s = await h.plusUser('a3-lapse@example.com');
    const mk = () => createSourceJob(h.ctx, s.user.id, { deviceId: 'ai_1', deviceName: 'AI', title: 'T', copies: 1, source });
    const [one, two] = [await mk(), await mk()];
    const patch = (id: string, status: string) => h.req('PATCH', `/v1/print-jobs/${id}`, { deviceId: 'phone_a3', status }, s.accessToken);
    expect((await patch(one.id, 'received')).status).toBe(200);
    await h.setPlan('a3-lapse@example.com', 'free');
    expect((await patch(one.id, 'printing')).status).toBe(200);
    expect((await patch(one.id, 'failed')).json.status).toBe('failed');
    expect((await patch(one.id, 'queued')).status).toBe(402);
    expect((await patch(two.id, 'received')).status).toBe(402);
  });

  test('one AI has a daily limit of jobs and of sheets; another AI has its own', async () => {
    const s = await h.plusUser('a3-ai@example.com');
    const mk = (deviceId: string, copies: number, pageCount = 1) => createSourceJob(h.ctx, s.user.id, { deviceId, deviceName: 'AI', title: 'T', copies, pageCount, source });
    await mk('ai_big', 20, AI_SHEETS_PER_DAY / 20);
    await expect(mk('ai_big', 1)).rejects.toMatchObject({ code: 'quota' });
    for (let i = 0; i < AI_JOBS_PER_DAY; i++) await mk('ai_many', 1);
    await expect(mk('ai_many', 1)).rejects.toMatchObject({ code: 'quota' });
    await mk('ai_new', 1);
  });
});

describe('AI connector tokens', () => {
  const API = 'http://127.0.0.1:8787';
  const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
  const form = async (body: Record<string, string>) => {
    const r = await h.app.inject({ method: 'POST', url: '/oauth/token', headers: { 'content-type': 'application/x-www-form-urlencoded' }, payload: new URLSearchParams(body).toString() });
    return { status: r.statusCode, json: r.json() };
  };
  const alive = async (token: string) => (await h.req('POST', '/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' }, token, { accept: 'application/json, text/event-stream' })).status !== 401;

  async function connect(email: string) {
    const s = await h.plusUser(email);
    const clientId = (await h.req('POST', '/oauth/register', { client_name: 'Claude', redirect_uris: [REDIRECT] })).json.client_id as string;
    const verifier = randomBytes(40).toString('base64url');
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    const qs = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: REDIRECT, code_challenge: challenge, code_challenge_method: 'S256', state: randomUUID(), resource: `${API}/mcp` });
    const a = await h.app.inject({ method: 'GET', url: `/oauth/authorize?${qs}` });
    const id = new URL(a.headers.location as string).searchParams.get('request')!;
    const ok = await h.req('POST', `/v1/oauth/requests/${id}/approve`, { scopes: ['documents.read'] }, s.accessToken);
    const code = new URL(ok.json.redirect).searchParams.get('code')!;
    const exchange = () => form({ grant_type: 'authorization_code', code, code_verifier: verifier, client_id: clientId, redirect_uri: REDIRECT });
    const first = await exchange();
    expect(first.status).toBe(200);
    return { tok: first.json, exchange, refresh: (t: string) => form({ grant_type: 'refresh_token', refresh_token: t, client_id: clientId }) };
  }

  test('using a code twice ends the access it gave', async () => {
    const c = await connect('a3-reuse@example.com');
    expect(await alive(c.tok.access_token)).toBe(true);
    expect((await c.exchange()).json.error).toBe('invalid_grant');
    expect(await alive(c.tok.access_token)).toBe(false);
    expect((await c.refresh(c.tok.refresh_token)).status).toBe(400);
  });

  test('a lost refresh reply can be retried once within a minute; the lost pair is dead', async () => {
    const c = await connect('a3-lost@example.com');
    const lost = (await c.refresh(c.tok.refresh_token)).json;
    h.kit.clock.advance(5_000);
    const retry = await c.refresh(c.tok.refresh_token);
    expect(retry.status).toBe(200);
    expect(await alive(retry.json.access_token)).toBe(true);
    expect(await alive(lost.access_token)).toBe(false);
    // A second retry, or the lost token turning up, is theft.
    expect((await c.refresh(lost.refresh_token)).status).toBe(400);
    expect(await alive(retry.json.access_token)).toBe(false);
  });

  test('an old refresh token is refused once its successor was used, or after a minute', async () => {
    const c = await connect('a3-old@example.com');
    const two = (await c.refresh(c.tok.refresh_token)).json;
    const three = (await c.refresh(two.refresh_token)).json;
    expect((await c.refresh(c.tok.refresh_token)).status).toBe(400);
    expect(await alive(three.access_token)).toBe(false);

    const d = await connect('a3-late@example.com');
    const next = (await d.refresh(d.tok.refresh_token)).json;
    h.kit.clock.advance(61_000);
    expect((await d.refresh(d.tok.refresh_token)).status).toBe(400);
    expect(await alive(next.access_token)).toBe(false);
  });
});

test('localhost never counts as an allowed website in production', () => {
  const prod = {
    NODE_ENV: 'production', DATABASE_URL: 'postgres://seznik_app:x@db/x', JWT_KEYS: 'k1:' + 'x'.repeat(40), PUBLIC_API_URL: 'https://api.test.in',
    SPACES_ENDPOINT: 'https://s.test', SPACES_BUCKET: 'b', SPACES_KEY: 'k', SPACES_SECRET: 's', RESEND_API_KEY: 're_x', EMAIL_FROM: 'A <a@test.in>',
    CORS_ORIGINS: 'https://web.test.in,http://localhost:5180,http://127.0.0.1:3000',
  };
  const cfg = loadConfig(prod);
  expect(cfg.corsOrigins).toEqual(['https://web.test.in']);
  expect(cfg.otpPepper).not.toBe('x'.repeat(40));
  expect(loadConfig({ ...prod, NODE_ENV: 'development' }).corsOrigins).toContain('http://localhost:5180');
});
