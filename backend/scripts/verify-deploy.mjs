// Checks a deployed API end to end and prints PASS / FAIL / SKIP per step.
//
//   npm run verify:deploy -- https://api.yourdomain.in
//   npm run verify:deploy -- https://api.yourdomain.in --origin https://yourdomain.in
//   npm run verify:deploy -- https://api.yourdomain.in --origin https://yourdomain.in --email you@yourdomain.in [--delete]
//
// Without --email it only uses public endpoints (health, readiness, auth config, CORS, security headers, a signup
// that answers 202 for an address you own is NOT sent). With --email it creates (or signs in to) a real account:
// it signs up, asks you to type the 6-digit code from the email, checks /v1/me, the plan gate, and (when the
// account is on Plus, e.g. after `node dist/server/admin.js set-plan you@... plus`) the realtime websocket and a
// sync push/pull round trip between two devices. --delete removes the test account at the end.
import { createInterface } from 'node:readline/promises';
import WebSocket from 'ws';

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const BASE = (args.find((a) => /^https?:\/\//.test(a)) ?? '').replace(/\/+$/, '');
if (!BASE) {
  console.log('usage: npm run verify:deploy -- https://api.yourdomain.in [--origin https://yourdomain.in] [--email you@x.in] [--password ...] [--delete]');
  process.exit(2);
}
const ORIGIN = flag('--origin');
const EMAIL = flag('--email');
const PASSWORD = flag('--password') ?? `verify-${Math.random().toString(36).slice(2)}-${Date.now()}`;
const DELETE = args.includes('--delete');

let failed = 0;
const check = (name, ok, extra = '') => {
  if (ok === null) return console.log(`SKIP  ${name}${extra ? '  ' + extra : ''}`);
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !extra ? '' : '  ' + extra}`);
};
const call = async (method, path, body, token, headers = {}) => {
  const t0 = Date.now();
  try {
    const r = await fetch(BASE + path, {
      method,
      headers: { 'user-agent': 'seznik-verify-deploy', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15_000),
    });
    const text = await r.text();
    let json;
    try { json = text ? JSON.parse(text) : undefined; } catch { json = undefined; }
    return { status: r.status, json, headers: r.headers, ms: Date.now() - t0 };
  } catch (e) {
    return { status: 0, json: undefined, headers: new Headers(), ms: Date.now() - t0, error: String(e?.message ?? e) };
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

console.log(`Checking ${BASE}\n`);

// ---- public ----------------------------------------------------------------------------------------------------
check('uses https', BASE.startsWith('https://') ? true : null, 'http is only fine for a local test');
const health = await call('GET', '/healthz');
check('/healthz answers (process is up)', health.status === 200 && health.json?.ok === true, health.error ?? `status ${health.status}`);
const ready = await call('GET', '/readyz');
check(`/readyz answers (database reachable, ${ready.ms} ms)`, ready.status === 200 && ready.json?.ready === true, ready.error ?? `status ${ready.status}`);
const sec = health.headers;
check('security headers (nosniff, no-store, HSTS)', sec.get('x-content-type-options') === 'nosniff' && /no-store/.test(sec.get('cache-control') ?? '') && (!BASE.startsWith('https') || !!sec.get('strict-transport-security')));
const cfg = await call('GET', '/v1/auth/config');
check('/v1/auth/config', cfg.status === 200 && cfg.json?.email === true, JSON.stringify(cfg.json));
if (cfg.status === 200) console.log(`      sign-in methods: email=${cfg.json.email} google=${cfg.json.google} phone=${cfg.json.phone}`);
const nf = await call('GET', '/v1/does-not-exist');
check('unknown routes answer a JSON 404', nf.status === 404 && nf.json?.error?.code === 'not_found');
const unauth = await call('GET', '/v1/me');
check('/v1/me without a token is refused (401)', unauth.status === 401);

if (ORIGIN) {
  const pre = await call('OPTIONS', '/v1/auth/login', undefined, undefined, { origin: ORIGIN, 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type,authorization' });
  check(`CORS allows the website ${ORIGIN}`, pre.headers.get('access-control-allow-origin') === ORIGIN, `allow-origin=${pre.headers.get('access-control-allow-origin')}`);
  const evil = await call('OPTIONS', '/v1/auth/login', undefined, undefined, { origin: 'https://evil.example', 'access-control-request-method': 'POST' });
  check('CORS refuses other websites', evil.headers.get('access-control-allow-origin') !== 'https://evil.example');
} else {
  check('CORS for the website', null, 'pass --origin https://yourdomain.in to check it');
}

// ---- account flow ------------------------------------------------------------------------------------------------
if (!EMAIL) {
  check('sign-up, sync and realtime', null, 'pass --email you@yourdomain.in to run the account checks');
} else {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  let session;
  const su = await call('POST', '/v1/auth/signup', { email: EMAIL, password: PASSWORD });
  check('signup answers 202', su.status === 202, JSON.stringify(su.json));
  const code = (await rl.question(`\nType the 6-digit code emailed to ${EMAIL} (or press Enter if the account already exists): `)).trim();
  if (code) {
    const v = await call('POST', '/v1/auth/verify-email', { email: EMAIL, code, password: PASSWORD, deviceId: 'verify_a', platform: 'web', deviceName: 'verify-deploy A' });
    check('email code verifies and returns a session (Resend delivered the email)', v.status === 200 && !!v.json?.accessToken, JSON.stringify(v.json));
    session = v.json;
  } else {
    const pw = flag('--password') ? PASSWORD : (await rl.question('Password for the existing account: ')).trim();
    const l = await call('POST', '/v1/auth/login', { identifier: EMAIL, password: pw, deviceId: 'verify_a', platform: 'web', deviceName: 'verify-deploy A' });
    check('existing account signs in', l.status === 200, JSON.stringify(l.json));
    session = l.json;
  }
  rl.close();

  if (session?.accessToken) {
    const me = await call('GET', '/v1/me', undefined, session.accessToken);
    check('/v1/me returns the account and plan', me.status === 200 && !!me.json?.plan, JSON.stringify(me.json));
    const plan = me.json?.plan;
    console.log(`      plan: ${plan} (${me.json?.planStatus})`);
    const r = await call('POST', '/v1/auth/refresh', { refreshToken: session.refreshToken, deviceId: 'verify_a' });
    check('refresh token rotates', r.status === 200 && r.json?.refreshToken && r.json.refreshToken !== session.refreshToken, JSON.stringify(r.json));
    if (r.status === 200) session = r.json;

    const pull = await call('POST', '/v1/sync/pull', { cursor: null, deviceId: 'verify_a' }, session.accessToken);
    if (me.json?.limits?.sync !== true) {
      check('free plan: sync is refused with 402 plan_required', pull.status === 402 && pull.json?.error?.code === 'plan_required', JSON.stringify(pull.json));
      check('realtime + sync round trip', null, `account is on "${plan}". Run: node dist/server/admin.js set-plan ${EMAIL} plus  (DigitalOcean console), then re-run`);
    } else {
      check('sync pull works', pull.status === 200, JSON.stringify(pull.json));
      const b = await call('POST', '/v1/auth/login', { identifier: EMAIL, password: flag('--password') ?? PASSWORD, deviceId: 'verify_b', platform: 'android', deviceName: 'verify-deploy B' });
      if (b.status !== 200) {
        check('second device signs in', false, 'pass --password to run the two-device check on an existing account');
      } else {
        const t = await call('POST', '/v1/stream-ticket', { deviceId: 'verify_b' }, b.json.accessToken);
        check('stream ticket', t.status === 200 && !!t.json?.ticket, JSON.stringify(t.json));
        const wsUrl = BASE.replace(/^http/, 'ws') + '/v1/stream';
        const msgs = [];
        let ws;
        try {
          ws = new WebSocket(wsUrl, ORIGIN ? { headers: { origin: ORIGIN } } : undefined);
          ws.on('message', (m) => msgs.push(JSON.parse(m.toString())));
          await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); setTimeout(() => rej(new Error('timeout')), 10_000); });
          ws.send(JSON.stringify({ t: 'auth', ticket: t.json?.ticket }));
          const end = Date.now() + 8000;
          while (!msgs.some((m) => m.t === 'ready') && Date.now() < end) await sleep(50);
          check('websocket connects through the proxy and authenticates', msgs.some((m) => m.t === 'ready'));
        } catch (e) {
          check('websocket connects through the proxy and authenticates', false, String(e?.message ?? e));
        }
        const id = `verify_${Date.now()}`;
        const t0 = Date.now();
        const push = await call('POST', '/v1/sync/push', { deviceId: 'verify_a', items: [{ collection: 'settings', id, updatedAt: Date.now(), data: { verify: true } }] }, session.accessToken);
        check('device A pushes an item', push.json?.results?.[0]?.status === 'ok', JSON.stringify(push.json));
        const end = Date.now() + 8000;
        while (!msgs.some((m) => m.t === 'changed') && Date.now() < end) await sleep(25);
        const nudged = msgs.some((m) => m.t === 'changed');
        check(`device B gets the realtime nudge${nudged ? ` (${Date.now() - t0} ms)` : ''}`, nudged);
        const pb = await call('POST', '/v1/sync/pull', { cursor: null, deviceId: 'verify_b' }, b.json.accessToken);
        check('device B pulls the item', !!pb.json?.items?.some((x) => x.id === id), JSON.stringify(pb.json)?.slice(0, 300));
        await call('POST', '/v1/sync/push', { deviceId: 'verify_a', items: [{ collection: 'settings', id, updatedAt: Date.now(), deleted: true }] }, session.accessToken);
        ws?.close();
        await call('POST', '/v1/auth/logout', { refreshToken: b.json.refreshToken }, b.json.accessToken);
      }
    }
    if (DELETE) {
      const d = await call('DELETE', '/v1/me', undefined, session.accessToken);
      check('test account deleted', d.status === 204, `status ${d.status}`);
    } else {
      await call('POST', '/v1/auth/logout', { refreshToken: session.refreshToken }, session.accessToken);
    }
  }
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
