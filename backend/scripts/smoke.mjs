// End-to-end smoke test against the real dev server (in-process Postgres, no network services).
//   npm run smoke
// Starts server/dev.ts, signs up, verifies by reading the code from /dev/outbox, pushes a design from device A,
// pulls it on device B and checks that B (and only B) gets the websocket nudge.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import WebSocket from 'ws';

const require = createRequire(import.meta.url);
const PORT = 18000 + Math.floor(Math.random() * 1000);
const BASE = `http://127.0.0.1:${PORT}`;
const results = [];
const check = (name, ok, extra = '') => {
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + extra}`);
};
const call = async (method, path, body, token) => {
  const r = await fetch(BASE + path, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  return { status: r.status, json: text ? JSON.parse(text) : undefined };
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 4000) => { const end = Date.now() + ms; while (!fn()) { if (Date.now() > end) return false; await sleep(20); } return true; };

const child = spawn(process.execPath, [require.resolve('tsx/cli'), 'server/dev.ts'], { env: { ...process.env, PORT: String(PORT), NODE_ENV: 'development', DEV_AUTH: '1', ARGON2_MEMORY_KIB: '1024' }, stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
child.stdout.on('data', (d) => (log += d));
child.stderr.on('data', (d) => (log += d));

const sockets = [];
try {
  let up = false;
  for (let i = 0; i < 150 && !up; i++) { try { up = (await fetch(BASE + '/healthz')).ok; } catch { await sleep(200); } }
  check('server starts and /healthz answers', up, log.slice(-500));
  if (!up) throw new Error('server did not start');

  const email = `smoke${Date.now()}@example.com`, password = 'smoke test password';
  const signup = await call('POST', '/v1/auth/signup', { email, password });
  check('signup answers 202', signup.status === 202, JSON.stringify(signup));
  await sleep(300);
  const outbox = await call('GET', `/dev/outbox?to=${encodeURIComponent(email)}`);
  const code = /\b(\d{6})\b/.exec(outbox.json?.emails?.at(-1)?.text ?? '')?.[1];
  check('the code arrived in the dev outbox', !!code);
  const a = await call('POST', '/v1/auth/verify-email', { email, code, password, deviceId: 'smoke_a', platform: 'web' });
  check('verify-email returns a session', a.status === 200 && !!a.json?.accessToken, JSON.stringify(a));

  const free = await call('POST', '/v1/sync/pull', { cursor: null }, a.json.accessToken);
  check('free plan is refused (402 plan_required)', free.status === 402 && free.json?.error?.code === 'plan_required');
  await call('POST', '/dev/plan', { email, plan: 'plus' });
  const b = await call('POST', '/v1/auth/login', { identifier: email, password, deviceId: 'smoke_b', platform: 'android' });
  check('second device signs in', b.status === 200, JSON.stringify(b));

  const open = async (session, deviceId) => {
    const t = await call('POST', '/v1/stream-ticket', { deviceId }, session.accessToken);
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}/v1/stream`);
    sockets.push(ws);
    const msgs = [];
    ws.on('message', (m) => msgs.push(JSON.parse(m.toString())));
    await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
    ws.send(JSON.stringify({ t: 'auth', ticket: t.json.ticket }));
    await until(() => msgs.some((m) => m.t === 'ready'));
    return msgs;
  };
  const msgsA = await open(a.json, 'smoke_a');
  const msgsB = await open(b.json, 'smoke_b');
  check('both websockets are ready', msgsA.some((m) => m.t === 'ready') && msgsB.some((m) => m.t === 'ready'));

  const push = await call('POST', '/v1/sync/push', { deviceId: 'smoke_a', items: [{ collection: 'designs', id: 'design_1', updatedAt: Date.now(), data: { title: 'Smoke design', pages: [{ elements: [] }] } }] }, a.json.accessToken);
  check('device A pushes a design', push.json?.results?.[0]?.status === 'ok', JSON.stringify(push));
  check('device B gets a websocket nudge', await until(() => msgsB.some((m) => m.t === 'changed' && m.seq === 1)), JSON.stringify(msgsB));
  await sleep(200);
  check('device A (the writer) gets none', !msgsA.some((m) => m.t === 'changed'));

  const pulled = await call('POST', '/v1/sync/pull', { cursor: null, deviceId: 'smoke_b' }, b.json.accessToken);
  check('device B pulls the design', pulled.json?.items?.length === 1 && pulled.json.items[0].data.title === 'Smoke design' && pulled.json.cursor === 's1', JSON.stringify(pulled.json));

  const dev = await call('GET', '/v1/me', undefined, 'dev-alice');
  check('Bearer dev-alice shortcut works in development', dev.status === 200 && dev.json?.plan === 'plus');
  const exp = await call('GET', '/v1/export', undefined, b.json.accessToken);
  check('export returns the design', exp.json?.items?.length === 1);
  const del = await call('DELETE', '/v1/me', undefined, b.json.accessToken);
  check('delete account answers 204', del.status === 204);
  check('the old token stops working at once', (await call('GET', '/v1/me', undefined, a.json.accessToken)).status === 401);
} catch (e) {
  check('smoke run completed', false, String(e?.message ?? e));
} finally {
  for (const s of sockets) try { s.terminate(); } catch {}
  child.kill();
}
const failed = results.filter((r) => !r).length;
console.log(`\n${failed ? 'SMOKE FAILED' : 'SMOKE PASSED'}: ${results.length - failed}/${results.length} checks`);
process.exit(failed ? 1 : 0);
