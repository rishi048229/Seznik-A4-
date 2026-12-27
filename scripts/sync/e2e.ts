/**
 * End-to-end check of the apps' sync core against the REAL backend (backend/server on an in-process Postgres).
 *   npx tsx scripts/sync/e2e.ts
 *
 * It starts `backend/server/dev.ts` on a random port (and stops only that process), then drives the same
 * SyncController the phone and the website use, over real HTTP and a real WebSocket:
 *   capabilities -> sign up -> read the code from the dev outbox -> verify -> free plan -> upgrade -> push a design
 *   and a document -> a second device pulls them -> its socket is nudged -> refresh rotation -> reuse detection ->
 *   Google -> devices -> change password -> sign out everywhere -> delete account.
 * Nothing leaves this computer: email and SMS are printed by the dev server, Google is a fake id token.
 */
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';

import {
  type BlobPort,
  type Collection,
  type CollectionAdapter,
  type CryptoPort,
  type KeyValue,
  type SecureStorage,
  type SocketLike,
  SyncController,
} from '../../src/lib/sync/core';

const require = createRequire(import.meta.url);
const backend = path.resolve(process.cwd(), 'backend');
const PORT = 18000 + Math.floor(Math.random() * 1000);
const BASE = `http://127.0.0.1:${PORT}`;

let failed = 0;
let total = 0;
function check(name: string, ok: unknown, extra = '') {
  total += 1;
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `   ${extra}`}`);
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until(fn: () => boolean | Promise<boolean>, ms = 6000) {
  const end = Date.now() + ms;
  while (!(await fn())) {
    if (Date.now() > end) return false;
    await sleep(25);
  }
  return true;
}

// ---- a device: real network, in-memory storage ---------------------------------------------

class Mem implements KeyValue, SecureStorage {
  readonly map = new Map<string, string>();
  async get(k: string) {
    return this.map.get(k) ?? null;
  }
  async set(k: string, v: string) {
    this.map.set(k, v);
  }
  async remove(k: string) {
    this.map.delete(k);
  }
}
const crypto: CryptoPort = {
  randomBytes: (n) => new Uint8Array(randomBytes(n)),
  sha256: async (b) => new Uint8Array(createHash('sha256').update(b).digest()),
};
const noBlobs: BlobPort = { read: async () => null, cached: async () => null, save: async (k) => `file:///${k}` };

class Store implements CollectionAdapter {
  readonly data = new Map<string, unknown>();
  constructor(readonly collection: Collection) {}
  handles() {
    return true;
  }
  async list() {
    return [...this.data.keys()];
  }
  async read(id: string) {
    return this.data.has(id) ? JSON.parse(JSON.stringify(this.data.get(id))) : null;
  }
  async write(id: string, v: unknown) {
    this.data.set(id, v);
  }
  async remove(id: string) {
    this.data.delete(id);
  }
}

type Device = { c: SyncController; docs: Store; designs: Store; secure: Mem; skew: { ms: number }; requests: () => number };

async function device(name: string, config: { apiUrl: string } | null = { apiUrl: BASE }): Promise<Device> {
  const secure = new Mem();
  const docs = new Store('documents');
  const designs = new Store('designs');
  const settings = new Store('settings');
  const skew = { ms: 0 };
  let count = 0;
  const c = new SyncController({
    kv: new Mem(),
    secure,
    crypto,
    blobPort: noBlobs,
    fetch: (url, init) => {
      count += 1;
      return fetch(url, { method: init?.method, headers: init?.headers, body: init?.body as BodyInit | undefined }) as never;
    },
    adapters: [docs, designs, settings],
    config,
    platform: 'web',
    deviceName: () => name,
    socket: (url) => new WebSocket(url) as unknown as SocketLike,
    now: () => Date.now() + skew.ms,
  });
  await c.load();
  return { c, docs, designs, secure, skew, requests: () => count };
}

const api = async (method: string, p: string, body?: unknown, token?: string) => {
  const r = await fetch(BASE + p, {
    method,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  return { status: r.status, json: text ? JSON.parse(text) : undefined };
};

async function codeFor(email: string): Promise<string> {
  await until(async () => ((await api('GET', `/dev/outbox?to=${encodeURIComponent(email)}`)).json?.emails?.length ?? 0) > 0, 4000);
  const outbox = await api('GET', `/dev/outbox?to=${encodeURIComponent(email)}`);
  const text: string = outbox.json?.emails?.at(-1)?.text ?? '';
  return /\b(\d{6})\b/.exec(text)?.[1] ?? '';
}

// ---- run -----------------------------------------------------------------------------------

const child = spawn(process.execPath, [require.resolve('tsx/cli', { paths: [backend] }), 'server/dev.ts'], {
  cwd: backend,
  env: { ...process.env, PORT: String(PORT), NODE_ENV: 'development', DEV_AUTH: '1', ARGON2_MEMORY_KIB: '1024', GOOGLE_CLIENT_IDS: 'dev-client' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
child.stdout.on('data', (d) => (serverLog += d));
child.stderr.on('data', (d) => (serverLog += d));

async function main() {
  let up = false;
  for (let i = 0; i < 200 && !up; i += 1) {
    try {
      up = (await fetch(`${BASE}/healthz`)).ok;
    } catch {
      await sleep(200);
    }
  }
  check('the real backend starts', up, serverLog.slice(-400));
  if (!up) return;

  // Offline mode: no request at all, whatever the app does.
  const idle = await device('idle');
  idle.docs.data.set('bill:1', { title: 'x' });
  idle.c.localChanged('documents', 'bill:1');
  await idle.c.syncNow();
  idle.c.startRealtime();
  await sleep(100);
  check('offline mode sends zero requests and opens no socket', idle.requests() === 0 && !idle.c.isLive());

  const email = `e2e${Date.now()}@example.com`;
  const password = 'correct horse battery';
  const a = await device('Chrome on Windows');

  const caps = await a.c.capabilities();
  check('capabilities: email, Google (configured) and phone (dev SMS)', caps.email && caps.google && caps.phone, JSON.stringify(caps));

  // Sign up + email code.
  const first = await a.c.signUpEmail(email, password);
  check('sign-up asks for the emailed code', first.next === 'confirm');
  const code = await codeFor(email);
  check('the code arrived in the dev outbox', code.length === 6);
  let wrong = '';
  try {
    await a.c.confirmCode('000000');
  } catch (e) {
    wrong = (e as Error).message;
  }
  check('a wrong code is refused with plain words', /not right|expired/i.test(wrong), wrong);
  const done = await a.c.confirmCode(code);
  check('the right code signs in', done.next === 'done');
  check('the account starts on the free plan', a.c.getSnapshot().user?.plan === 'free');

  // Free plan: 402 is a state, not an error.
  a.docs.data.set('bill:1', { title: 'First bill', total: 100 });
  a.designs.data.set('d1', { title: 'Poster', pages: [] });
  a.c.localChanged('documents', 'bill:1');
  a.c.localChanged('designs', 'd1');
  await a.c.syncNow();
  const free = a.c.getSnapshot().sync;
  check('free plan: status plan-required, no error text, changes kept', free.status === 'plan-required' && free.error === null && free.pending >= 2, JSON.stringify(free));

  // Upgrade (dev route), "check my plan again".
  await api('POST', '/dev/plan', { email, plan: 'plus' });
  const me = await a.c.me();
  check('me() sees the new plan', me.plan === 'plus' && a.c.getSnapshot().user?.plan === 'plus');
  check('syncing starts right after the upgrade', await until(() => a.c.getSnapshot().sync.status === 'idle' && a.c.getSnapshot().sync.pending === 0), JSON.stringify(a.c.getSnapshot().sync));

  // Second device.
  const b = await device('Pixel');
  const bIn = await b.c.signIn(email, password);
  check('second device signs in with email and password', bIn.next === 'done');
  await b.c.syncNow();
  check('device B pulled the design and the document', b.docs.data.has('bill:1') && b.designs.data.has('d1'));

  // Realtime.
  a.c.startRealtime();
  b.c.startRealtime();
  check('both devices go Live (websocket authenticated with a ticket)', await until(() => a.c.isLive() && b.c.isLive()));
  a.docs.data.set('bill:2', { title: 'Second bill' });
  a.c.localChanged('documents', 'bill:2');
  const t0 = Date.now();
  void a.c.syncNow({ manual: true });
  const arrived = await until(() => b.docs.data.has('bill:2'), 5000);
  check('a change on A reaches B through the websocket nudge (no timer)', arrived, `waited ${Date.now() - t0} ms`);
  console.log(`      (arrived in ${Date.now() - t0} ms)`);
  check('the writer is not nudged by its own push', a.c.getSnapshot().sync.status === 'idle');
  const devices = await a.c.devices();
  check('device list shows both devices', devices.length === 2, JSON.stringify(devices));

  // Refresh rotation (clock jumps 20 minutes ahead on A; the real server rotates the token).
  const before = a.secure.map.get('a4.sync.auth.refresh');
  a.skew.ms += 20 * 60_000;
  a.docs.data.set('bill:3', { title: 'After refresh' });
  a.c.localChanged('documents', 'bill:3');
  await a.c.syncNow({ manual: true });
  const after = a.secure.map.get('a4.sync.auth.refresh');
  check('the refresh token rotated', !!before && !!after && before !== after);
  check('syncing still works after the refresh', a.c.getSnapshot().sync.status === 'idle' && a.c.getSnapshot().sync.pending === 0);
  check('B got bill:3 too', await until(() => b.docs.data.has('bill:3'), 5000));

  // Reuse detection on a throw-away device.
  const c = await device('Throwaway');
  await c.c.signIn(email, password);
  const leaked = c.secure.map.get('a4.sync.auth.refresh')!;
  c.skew.ms += 20 * 60_000;
  await c.c.session.accessToken(); // the app rotates it
  c.skew.ms += 20 * 60_000;
  await c.c.session.accessToken(); // and again: a spent token whose successor was used is theft, not a lost reply
  const replay = await api('POST', '/v1/auth/refresh', { refreshToken: leaked, deviceId: c.c.deviceId() });
  check('replaying a spent refresh token is refused', replay.status === 401);
  c.skew.ms += 20 * 60_000;
  c.docs.data.set('x', { t: 1 });
  c.c.localChanged('documents', 'x');
  await c.c.syncNow({ manual: true });
  check('the throw-away device is signed out (reuse ended its chain)', c.c.getSnapshot().sync.status === 'signed-out' && c.c.needsSignIn());

  // Google (the dev server accepts "dev-google:<email>:<sub>").
  const g = await device('Google device');
  const gIn = await g.c.signInWithGoogle(async () => `dev-google:${email}:g-sub-1`);
  check('Google ID token signs in to the same account (verified email)', gIn.next === 'done' && g.c.getSnapshot().user?.email === email);

  // Revoke B, change password, sign out everywhere.
  const bId = b.c.deviceId();
  await a.c.revokeDevice(bId);
  check('revoking a device removes it from the list', !(await a.c.devices()).some((d) => d.deviceId === bId));
  const newPassword = 'another long password 42';
  let badCurrent = '';
  try {
    await a.c.changePassword('not my password', newPassword);
  } catch (e) {
    badCurrent = (e as Error).message;
  }
  check('wrong current password is refused', /not right/i.test(badCurrent), badCurrent);
  await a.c.changePassword(password, newPassword);
  check('this device stays signed in after changing the password', a.c.session.isSignedIn());
  const old = await api('POST', '/v1/auth/login', { identifier: email, password, deviceId: 'x', platform: 'web' });
  const fresh = await api('POST', '/v1/auth/login', { identifier: email, password: newPassword, deviceId: 'x', platform: 'web' });
  check('the old password stops working, the new one works', old.status === 401 && fresh.status === 200);
  await a.c.syncNow({ manual: true });
  check('A keeps syncing with the new session', a.c.getSnapshot().sync.status === 'idle');
  await a.c.signOutEverywhere();
  check('sign out everywhere ends this device', a.c.getSnapshot().mode === 'offline' && a.secure.map.size === 0);
  const afterAll = await api('POST', '/v1/auth/refresh', { refreshToken: fresh.json.refreshToken, deviceId: 'x' });
  check('every other session is gone too', afterAll.status === 401);

  // Account deletion.
  const d = await device('Deleter');
  await d.c.signIn(email, newPassword);
  await d.c.syncNow({ manual: true });
  await d.c.signOut({ deleteCloud: { password: newPassword } });
  await sleep(300);
  const gone = await api('POST', '/v1/auth/login', { identifier: email, password: newPassword, deviceId: 'x', platform: 'web' });
  check('delete account: the account can no longer sign in', gone.status === 401, String(gone.status));

  for (const dev of [a, b, c, g, d, idle]) dev.c.stopRealtime();
}

main()
  .catch((error) => {
    failed += 1;
    console.log('FAIL  unexpected error', error);
    console.log(serverLog.slice(-800));
  })
  .finally(() => {
    child.kill();
    console.log(`\n${total - failed}/${total} passed`);
    setTimeout(() => process.exit(failed ? 1 : 0), 200);
  });
