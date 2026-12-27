import { SignJWT, generateKeyPair } from 'jose';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createGoogleVerifier } from '../adapters/google';
import { Harness } from './helpers';

let h: Harness;
let privateKey: CryptoKey;
const CLIENT = 'client-1.apps.googleusercontent.com';

async function googleToken(over: Record<string, unknown> = {}, o: { aud?: string; iss?: string; exp?: number } = {}) {
  return new SignJWT({ email: 'g@example.com', email_verified: true, name: 'Gee', ...over })
    .setProtectedHeader({ alg: 'RS256', kid: 'g1' })
    .setSubject((over.sub as string) ?? 'google-sub-1')
    .setIssuer(o.iss ?? 'https://accounts.google.com')
    .setAudience(o.aud ?? CLIENT)
    .setIssuedAt(Math.floor(h.kit.clock.now() / 1000))
    .setExpirationTime(o.exp ?? Math.floor(h.kit.clock.now() / 1000) + 3600)
    .sign(privateKey);
}

beforeAll(async () => {
  const kp = await generateKeyPair('RS256');
  privateKey = kp.privateKey;
  h = await Harness.create({ google: createGoogleVerifier([CLIENT], async () => kp.publicKey, () => Date.now()) });
  h.kit.clock.t = Date.now();
  // the Google verifier reads the clock the same way the app does
  (h.kit.deps.google as any) = createGoogleVerifier([CLIENT], async () => kp.publicKey, () => h.kit.clock.now());
  (h.ctx.d as any).google = h.kit.deps.google;
});
afterAll(async () => { await h.close(); });

const device = { deviceId: 'dev_x', platform: 'web' };

describe('email signup and verification', () => {
  test('signup answers the same for new, pending and registered emails, and never says which', async () => {
    const a = await h.req('POST', '/v1/auth/signup', { email: 'same@example.com', password: 'a long enough pass' });
    await h.ctx.idle();
    const sent = h.kit.email.outbox.length;
    const b = await h.req('POST', '/v1/auth/signup', { email: 'same@example.com', password: 'another long pass' });
    expect([a.status, b.status]).toEqual([202, 202]);
    expect(a.json).toEqual(b.json);
    // finish verification, then sign up again: still 202, and no email goes out for a verified account
    const code = await h.lastCode('same@example.com');
    const v = await h.req('POST', '/v1/auth/verify-email', { email: 'same@example.com', code, password: 'another long pass', ...device });
    expect(v.status).toBe(200);
    await h.ctx.idle();
    const before = h.kit.email.outbox.length;
    h.ip = '10.9.9.9';
    const c = await h.req('POST', '/v1/auth/signup', { email: 'same@example.com', password: 'third long pass!' });
    await h.ctx.idle();
    expect(c.status).toBe(202);
    expect(c.json).toEqual(a.json);
    expect(h.kit.email.outbox.length).toBe(before);
    expect(sent).toBeGreaterThan(0);
  });

  test('verify-email needs the signup password and the code, and returns a session', async () => {
    await h.req('POST', '/v1/auth/signup', { email: 'v1@example.com', password: 'my secret phrase' });
    const code = await h.lastCode('v1@example.com');
    expect((await h.req('POST', '/v1/auth/verify-email', { email: 'v1@example.com', code, password: 'wrong password!', ...device })).status).toBe(400);
    const ok = await h.req('POST', '/v1/auth/verify-email', { email: 'v1@example.com', code, password: 'my secret phrase', ...device });
    expect(ok.status).toBe(200);
    expect(ok.json.accessToken).toBeTruthy();
    expect(ok.json.refreshToken).toBeTruthy();
    expect(ok.json.user.email).toBe('v1@example.com');
    // a code works once
    expect((await h.req('POST', '/v1/auth/verify-email', { email: 'v1@example.com', code, password: 'my secret phrase', ...device })).status).toBe(400);
  });

  test('five wrong codes burn the challenge, even the right one fails afterwards', async () => {
    await h.req('POST', '/v1/auth/signup', { email: 'burn@example.com', password: 'my secret phrase' });
    const code = await h.lastCode('burn@example.com');
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      expect((await h.req('POST', '/v1/auth/verify-email', { email: 'burn@example.com', code: wrong, password: 'my secret phrase', ...device })).status).toBe(400);
    }
    expect((await h.req('POST', '/v1/auth/verify-email', { email: 'burn@example.com', code, password: 'my secret phrase', ...device })).status).toBe(400);
  });

  test('codes expire after 10 minutes', async () => {
    await h.req('POST', '/v1/auth/signup', { email: 'exp@example.com', password: 'my secret phrase' });
    const code = await h.lastCode('exp@example.com');
    h.kit.clock.advance(11 * 60_000);
    expect((await h.req('POST', '/v1/auth/verify-email', { email: 'exp@example.com', code, password: 'my secret phrase', ...device })).status).toBe(400);
  });

  test('weak passwords are refused', async () => {
    for (const pw of ['short', 'password123', '11111111', 'x'.repeat(129)]) {
      expect((await h.req('POST', '/v1/auth/signup', { email: 'weak@example.com', password: pw })).status).toBe(400);
    }
    expect((await h.req('POST', '/v1/auth/signup', { email: 'weakname@example.com', password: 'weakname-2024' })).status).toBe(400);
  });

  test('unverified accounts cannot log in; the answer only appears after the right password', async () => {
    await h.req('POST', '/v1/auth/signup', { email: 'unv@example.com', password: 'my secret phrase' });
    const r = await h.req('POST', '/v1/auth/login', { identifier: 'unv@example.com', password: 'my secret phrase', ...device });
    expect(r.status).toBe(403);
    expect(r.json.error.code).toBe('email_not_verified');
    const bad = await h.req('POST', '/v1/auth/login', { identifier: 'unv@example.com', password: 'nope nope nope', ...device });
    expect(bad.status).toBe(401);
  });

  test('sends are limited per email address (unknown addresses count the same)', async () => {
    let last = 0;
    for (let i = 0; i < 7; i++) last = (await h.req('POST', '/v1/auth/resend-verification', { email: 'ghost@example.com' })).status;
    expect(last).toBe(429);
  });
});

describe('login', () => {
  test('unknown account and wrong password look the same', async () => {
    await h.signup('known@example.com', 'my secret phrase');
    const a = await h.req('POST', '/v1/auth/login', { identifier: 'known@example.com', password: 'wrong wrong wrong', ...device });
    const b = await h.req('POST', '/v1/auth/login', { identifier: 'nobody@example.com', password: 'wrong wrong wrong', ...device });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.json).toEqual(b.json);
  });

  test('10 wrong passwords lock the account for a while, even for the right password', async () => {
    await h.signup('lock@example.com', 'my secret phrase');
    for (let i = 0; i < 10; i++) await h.req('POST', '/v1/auth/login', { identifier: 'lock@example.com', password: 'wrong wrong ' + i, ...device });
    const r = await h.req('POST', '/v1/auth/login', { identifier: 'lock@example.com', password: 'my secret phrase', ...device });
    expect(r.status).toBe(429);
    expect(r.headers['retry-after']).toBeTruthy();
    // after the window it works again
    h.kit.clock.advance(16 * 60_000);
    h.ip = '10.7.7.7';
    expect((await h.req('POST', '/v1/auth/login', { identifier: 'lock@example.com', password: 'my secret phrase', ...device })).status).toBe(200);
  });

  test('a successful login works with email in any case', async () => {
    await h.signup('case@example.com', 'my secret phrase');
    const r = await h.req('POST', '/v1/auth/login', { identifier: ' Case@Example.com ', password: 'my secret phrase', ...device });
    expect(r.status).toBe(200);
  });
});

describe('sessions', () => {
  test('refresh rotates the token; reusing an old one kills the whole chain', async () => {
    const s = await h.signup('rot@example.com', 'my secret phrase', 'dev_rot');
    const r1 = await h.req('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken, deviceId: 'dev_rot' });
    expect(r1.status).toBe(200);
    expect(r1.json.refreshToken).not.toBe(s.refreshToken);
    expect((await h.req('GET', '/v1/me', undefined, r1.json.accessToken)).status).toBe(200);
    // the first token again, after the one-minute grace for a lost response (see audit-fixes.test.ts): theft signal
    h.kit.clock.advance(61_000);
    const reuse = await h.req('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken, deviceId: 'dev_rot' });
    expect(reuse.status).toBe(401);
    // the newest token of that family is dead too
    const after = await h.req('POST', '/v1/auth/refresh', { refreshToken: r1.json.refreshToken, deviceId: 'dev_rot' });
    expect(after.status).toBe(401);
    const log = await h.kit.deps.db.query(`select action from audit_log where action = 'refresh_reuse'`);
    expect(log.rows.length).toBeGreaterThan(0);
  });

  test('a refresh token from another device is refused and revoked', async () => {
    const s = await h.signup('wd@example.com', 'my secret phrase', 'dev_a');
    expect((await h.req('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken, deviceId: 'dev_b' })).status).toBe(401);
    expect((await h.req('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken, deviceId: 'dev_a' })).status).toBe(401);
  });

  test('logout revokes that session only', async () => {
    const a = await h.signup('lo@example.com', 'my secret phrase', 'dev_1');
    const b = await h.req('POST', '/v1/auth/login', { identifier: 'lo@example.com', password: 'my secret phrase', deviceId: 'dev_2', platform: 'android' });
    expect((await h.req('POST', '/v1/auth/logout', { refreshToken: a.refreshToken })).status).toBe(204);
    expect((await h.req('POST', '/v1/auth/refresh', { refreshToken: a.refreshToken, deviceId: 'dev_1' })).status).toBe(401);
    expect((await h.req('POST', '/v1/auth/refresh', { refreshToken: b.json.refreshToken, deviceId: 'dev_2' })).status).toBe(200);
  });

  test('logout-all kills access tokens and refresh tokens everywhere', async () => {
    const s = await h.signup('la@example.com', 'my secret phrase', 'dev_1');
    expect((await h.req('POST', '/v1/auth/logout-all', undefined, s.accessToken)).status).toBe(204);
    expect((await h.req('GET', '/v1/me', undefined, s.accessToken)).status).toBe(401);
    expect((await h.req('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken, deviceId: 'dev_1' })).status).toBe(401);
  });

  test('access tokens expire after 15 minutes', async () => {
    const s = await h.signup('ttl@example.com', 'my secret phrase', 'dev_t');
    h.kit.clock.advance(16 * 60_000);
    expect((await h.req('GET', '/v1/me', undefined, s.accessToken)).status).toBe(401);
  });

  test('tampered and foreign tokens are refused', async () => {
    const s = await h.signup('tamper@example.com', 'my secret phrase', 'dev_t2');
    const [hd, pl, sig] = s.accessToken.split('.');
    const forged = `${hd}.${Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(pl, 'base64url').toString()), sub: '00000000-0000-0000-0000-000000000001' })).toString('base64url')}.${sig}`;
    expect((await h.req('GET', '/v1/me', undefined, forged)).status).toBe(401);
    const alg = await new SignJWT({ tv: 0 }).setProtectedHeader({ alg: 'HS256', kid: 'unknown' }).setSubject('x').setIssuer('seznik-a4').setAudience('seznik-a4-api').setJti('1').setExpirationTime('1h').sign(new TextEncoder().encode('x'.repeat(40)));
    expect((await h.req('GET', '/v1/me', undefined, alg)).status).toBe(401);
    expect((await h.req('GET', '/v1/me')).status).toBe(401);
    expect((await h.req('GET', '/v1/me', undefined, 'dev-alice')).status).toBe(401); // dev shortcut is off outside development
  });

  test('devices can be listed and revoked', async () => {
    const a = await h.signup('dv@example.com', 'my secret phrase', 'dev_a');
    await h.req('POST', '/v1/auth/login', { identifier: 'dv@example.com', password: 'my secret phrase', deviceId: 'dev_b', platform: 'android', deviceName: 'Pixel' });
    const list = await h.req('GET', '/v1/auth/devices', undefined, a.accessToken);
    expect(list.json.devices.map((d: any) => d.deviceId).sort()).toEqual(['dev_a', 'dev_b']);
    expect((await h.req('DELETE', '/v1/auth/devices/dev_b', undefined, a.accessToken)).status).toBe(204);
    expect((await h.req('GET', '/v1/auth/devices', undefined, a.accessToken)).json.devices).toHaveLength(1);
  });
});

describe('passwords', () => {
  test('forgot + reset: a code resets the password, kills old sessions, never reveals the account', async () => {
    const s = await h.signup('fp@example.com', 'my secret phrase', 'dev_f');
    const ghost = await h.req('POST', '/v1/auth/forgot-password', { email: 'nobody-here@example.com' });
    const real = await h.req('POST', '/v1/auth/forgot-password', { email: 'fp@example.com' });
    expect(ghost.status).toBe(202);
    expect(real.json).toEqual(ghost.json);
    await h.ctx.idle();
    expect(h.kit.email.outbox.some((m) => m.to === 'nobody-here@example.com')).toBe(false);
    const code = await h.lastCode('fp@example.com');
    expect((await h.req('POST', '/v1/auth/reset-password', { email: 'fp@example.com', code, newPassword: 'short' })).status).toBe(400);
    expect((await h.req('POST', '/v1/auth/reset-password', { email: 'fp@example.com', code: '000000', newPassword: 'a brand new pass' })).status).toBe(400);
    const ok = await h.req('POST', '/v1/auth/reset-password', { email: 'fp@example.com', code, newPassword: 'a brand new pass' });
    expect(ok.status).toBe(204);
    expect((await h.req('GET', '/v1/me', undefined, s.accessToken)).status).toBe(401);
    expect((await h.req('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken, deviceId: 'dev_f' })).status).toBe(401);
    expect((await h.req('POST', '/v1/auth/login', { identifier: 'fp@example.com', password: 'my secret phrase', ...device })).status).toBe(401);
    expect((await h.req('POST', '/v1/auth/login', { identifier: 'fp@example.com', password: 'a brand new pass', ...device })).status).toBe(200);
  });

  test('change-password needs the current password and gives this device a fresh session', async () => {
    const s = await h.signup('cp@example.com', 'my secret phrase', 'dev_c');
    expect((await h.req('POST', '/v1/auth/change-password', { currentPassword: 'wrong wrong wrong', newPassword: 'another new pass', deviceId: 'dev_c', platform: 'web' }, s.accessToken)).status).toBe(403);
    const ok = await h.req('POST', '/v1/auth/change-password', { currentPassword: 'my secret phrase', newPassword: 'another new pass', deviceId: 'dev_c', platform: 'web' }, s.accessToken);
    expect(ok.status).toBe(200);
    expect((await h.req('GET', '/v1/me', undefined, s.accessToken)).status).toBe(401);
    expect((await h.req('GET', '/v1/me', undefined, ok.json.accessToken)).status).toBe(200);
  });
});

describe('Google', () => {
  const body = (idToken: string) => ({ idToken, deviceId: 'dev_g', platform: 'android' });

  test('a good token creates a verified account and signs in; the second time it is the same user', async () => {
    const r = await h.req('POST', '/v1/auth/google', body(await googleToken()));
    expect(r.status).toBe(200);
    expect(r.json.user.email).toBe('g@example.com');
    const again = await h.req('POST', '/v1/auth/google', body(await googleToken()));
    expect(again.json.user.id).toBe(r.json.user.id);
  });

  test('wrong audience, wrong issuer, expired, bad signature and unverified email are refused', async () => {
    expect((await h.req('POST', '/v1/auth/google', body(await googleToken({}, { aud: 'someone-else' })))).status).toBe(401);
    expect((await h.req('POST', '/v1/auth/google', body(await googleToken({}, { iss: 'https://evil.example.com' })))).status).toBe(401);
    expect((await h.req('POST', '/v1/auth/google', body(await googleToken({}, { exp: Math.floor(h.kit.clock.now() / 1000) - 3600 })))).status).toBe(401);
    const other = await generateKeyPair('RS256');
    const forged = await new SignJWT({ email: 'g@example.com', email_verified: true }).setProtectedHeader({ alg: 'RS256' }).setSubject('s').setIssuer('https://accounts.google.com').setAudience(CLIENT).setExpirationTime('1h').sign(other.privateKey);
    expect((await h.req('POST', '/v1/auth/google', body(forged))).status).toBe(401);
    const unv = await h.req('POST', '/v1/auth/google', body(await googleToken({ email: 'unv-g@example.com', email_verified: false, sub: 'sub-unv' })));
    expect(unv.status).toBe(401);
  });

  test('it links to an existing verified account with the same email', async () => {
    const s = await h.signup('link@example.com', 'my secret phrase', 'dev_l');
    const r = await h.req('POST', '/v1/auth/google', body(await googleToken({ email: 'link@example.com', sub: 'sub-link' })));
    expect(r.status).toBe(200);
    expect(r.json.user.id).toBe(s.user.id);
  });

  test('linking to a never-verified account drops the squatter password', async () => {
    await h.req('POST', '/v1/auth/signup', { email: 'squat@example.com', password: 'squatter password' });
    const g = await h.req('POST', '/v1/auth/google', body(await googleToken({ email: 'squat@example.com', sub: 'sub-squat' })));
    expect(g.status).toBe(200);
    const pw = await h.req('POST', '/v1/auth/login', { identifier: 'squat@example.com', password: 'squatter password', ...device });
    expect(pw.status).toBe(401);
  });
});

describe('phone OTP', () => {
  test('start sends an SMS, verify creates the user on first use and signs in', async () => {
    const start = await h.req('POST', '/v1/auth/phone/start', { phone: '98765 43210' });
    expect(start.status).toBe(202);
    const code = await h.lastCode('+919876543210'); // bare Indian numbers become +91
    const bad = await h.req('POST', '/v1/auth/phone/verify', { phone: '+919876543210', code: code === '000000' ? '111111' : '000000', ...device });
    expect(bad.status).toBe(400);
    const ok = await h.req('POST', '/v1/auth/phone/verify', { phone: '9876543210', code, ...device });
    expect(ok.status).toBe(200);
    expect(ok.json.user.phone).toBe('+919876543210');
    // second login is the same user (after the one-code-a-minute cooldown)
    h.kit.clock.advance(61_000);
    await h.req('POST', '/v1/auth/phone/start', { phone: '+919876543210' });
    const code2 = await h.lastCode('+919876543210');
    const again = await h.req('POST', '/v1/auth/phone/verify', { phone: '+919876543210', code: code2, ...device });
    expect(again.json.user.id).toBe(ok.json.user.id);
  });

  test('five wrong attempts burn the code; sends are limited per number', async () => {
    await h.req('POST', '/v1/auth/phone/start', { phone: '+919811111111' });
    const code = await h.lastCode('+919811111111');
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) await h.req('POST', '/v1/auth/phone/verify', { phone: '+919811111111', code: wrong, ...device });
    expect((await h.req('POST', '/v1/auth/phone/verify', { phone: '+919811111111', code, ...device })).status).toBe(400);
    let last = 0;
    for (let i = 0; i < 6; i++) last = (await h.req('POST', '/v1/auth/phone/start', { phone: '+919822222222' })).status;
    expect(last).toBe(429);
  });

  test('rejects invalid numbers', async () => {
    expect((await h.req('POST', '/v1/auth/phone/start', { phone: '12345678' })).status).toBe(400);
    expect((await h.req('POST', '/v1/auth/phone/start', { phone: 'not a phone' })).status).toBe(400);
  });
});

describe('phone OTP without an SMS provider', () => {
  test('answers 503 sms_not_configured and never pretends to send', async () => {
    const off = await Harness.create({ smsAvailable: false });
    const r = await off.req('POST', '/v1/auth/phone/start', { phone: '+919876543210' });
    expect(r.status).toBe(503);
    expect(r.json.error.code).toBe('sms_not_configured');
    expect(off.kit.sms.outbox).toHaveLength(0);
    await off.close();
  });
});

describe('capabilities', () => {
  test('GET /v1/auth/config needs no sign-in and says which methods are set up', async () => {
    const r = await h.req('GET', '/v1/auth/config');
    expect(r.status).toBe(200);
    expect(r.json.email).toBe(true);
    expect(typeof r.json.google).toBe('boolean');
    expect(typeof r.json.phone).toBe('boolean');
  });
});
