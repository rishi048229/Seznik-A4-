import { afterAll, describe, expect, test } from 'vitest';
import { ResendEmail, SmtpEmail } from '../adapters/email';
import { Msg91Sms } from '../adapters/sms';
import { codeEmail, newDeviceEmail } from '../emails';
import { Harness } from './helpers';

type Call = { url: string; init: RequestInit };
const fakeFetch = (responses: Array<{ status: number; body?: unknown }>) => {
  const calls: Call[] = [];
  const fn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const r = responses[Math.min(calls.length - 1, responses.length - 1)];
    return new Response(r.body === undefined ? '{}' : JSON.stringify(r.body), { status: r.status });
  }) as unknown as typeof fetch;
  return { fn, calls };
};

describe('email templates', () => {
  test('code emails carry the code in text and html but never in the subject', () => {
    for (const p of ['verify', 'login', 'reset'] as const) {
      const m = codeEmail('a@b.in', p, '042913', 10);
      expect(m.subject).not.toContain('042913');
      expect(m.text).toContain('042913');
      expect(m.html).toContain('042913');
      expect(m.text).toContain('10 minutes');
    }
  });
  test('new-device alert escapes the device name', () => {
    const m = newDeviceEmail('a@b.in', { deviceName: '<script>x</script>', platform: 'android', when: new Date(0) });
    expect(m.html).not.toContain('<script>x');
    expect(m.text).not.toMatch(/\b\d{6}\b/);
  });
});

describe('Resend adapter', () => {
  test('sends html + text with a User-Agent and an idempotency key', async () => {
    const f = fakeFetch([{ status: 200, body: { id: 'e1' } }]);
    await new ResendEmail('re_key', 'Seznik A4 <no-reply@seznik.test>', f.fn, 'help@seznik.test').send(codeEmail('a@b.in', 'verify', '123456', 10));
    expect(f.calls).toHaveLength(1);
    const h = f.calls[0].init.headers as Record<string, string>;
    expect(f.calls[0].url).toBe('https://api.resend.com/emails');
    expect(h.authorization).toBe('Bearer re_key');
    expect(h['user-agent']).toMatch(/seznik/);
    expect(h['idempotency-key']).toBeTruthy();
    const body = JSON.parse(String(f.calls[0].init.body));
    expect(body).toMatchObject({ to: ['a@b.in'], reply_to: 'help@seznik.test' });
    expect(body.html).toContain('123456');
  });
  test('retries once on 429/5xx with the same idempotency key, never on 4xx', async () => {
    const f = fakeFetch([{ status: 503 }, { status: 200 }]);
    await new ResendEmail('k', 'x <x@y.z>', f.fn).send(codeEmail('a@b.in', 'login', '111111', 10));
    expect(f.calls).toHaveLength(2);
    const k = (c: Call) => (c.init.headers as Record<string, string>)['idempotency-key'];
    expect(k(f.calls[0])).toBe(k(f.calls[1]));
    const g = fakeFetch([{ status: 403 }]);
    await expect(new ResendEmail('k', 'x <x@y.z>', g.fn).send(codeEmail('a@b.in', 'login', '111111', 10))).rejects.toThrow(/403/);
    expect(g.calls).toHaveLength(1);
  });
});

describe('SMTP adapter', () => {
  function fakeTransport(answers: Array<'ok' | number>) {
    const sent: any[] = [];
    let opts: any = null;
    const create = ((o: any) => {
      opts = o;
      return {
        sendMail: async (m: any) => {
          const a = answers.shift() ?? 'ok';
          if (a !== 'ok') throw Object.assign(new Error('smtp'), { responseCode: a });
          sent.push(m);
          return {};
        },
      };
    }) as any;
    return { create, sent, opts: () => opts };
  }
  test('sends the code email with auth, from and reply-to', async () => {
    const t = fakeTransport(['ok']);
    await new SmtpEmail({ host: 'smtp.gmail.com', port: 465, secure: true, user: 'a4@seznik.test', pass: 'app-pass' }, 'Seznik A4 <a4@seznik.test>', 'help@seznik.test', t.create).send(
      codeEmail('a@b.in', 'verify', '123456', 10),
    );
    expect(t.opts()).toMatchObject({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: 'a4@seznik.test', pass: 'app-pass' } });
    expect(t.sent[0]).toMatchObject({ from: 'Seznik A4 <a4@seznik.test>', to: 'a@b.in', replyTo: 'help@seznik.test' });
    expect(t.sent[0].text).toContain('123456');
  });
  test('retries once on a temporary failure, fails at once on auth errors', async () => {
    const t = fakeTransport([421, 'ok']);
    await new SmtpEmail({ host: 'h', port: 587, secure: false, user: 'u', pass: 'p' }, 'x <x@y.z>', undefined, t.create).send(codeEmail('a@b.in', 'login', '111111', 10));
    expect(t.sent).toHaveLength(1);
    const bad = fakeTransport([535, 'ok']);
    await expect(new SmtpEmail({ host: 'h', port: 465, secure: true, user: 'u', pass: 'p' }, 'x <x@y.z>', undefined, bad.create).send(codeEmail('a@b.in', 'login', '111111', 10))).rejects.toThrow(/535/);
    expect(bad.sent).toHaveLength(0);
  });
});

describe('MSG91 adapter', () => {
  test('by default posts our own code to the Flow endpoint for an SMS template', async () => {
    const f = fakeFetch([{ status: 200, body: { type: 'success', message: 'm1' } }]);
    await new Msg91Sms('auth', 'tmpl', f.fn).send('+919876543210', 'ignored', { code: '654321', minutes: 10 });
    expect(f.calls[0].url).toBe('https://control.msg91.com/api/v5/flow');
    expect(JSON.parse(String(f.calls[0].init.body))).toEqual({ template_id: 'tmpl', short_url: '0', recipients: [{ mobiles: '919876543210', OTP: '654321' }] });
    expect((f.calls[0].init.headers as Record<string, string>).authkey).toBe('auth');
  });
  test('with MSG91_API=otp posts our own code to the OTP endpoint with the authkey header', async () => {
    const f = fakeFetch([{ status: 200, body: { type: 'success', request_id: 'r1' } }]);
    await new Msg91Sms('auth', 'tmpl', f.fn, 'otp').send('+919876543210', 'ignored', { code: '654321', minutes: 10 });
    const u = new URL(f.calls[0].url);
    expect(u.origin + u.pathname).toBe('https://control.msg91.com/api/v5/otp');
    expect(Object.fromEntries(u.searchParams)).toEqual({ template_id: 'tmpl', mobile: '919876543210', otp: '654321', otp_expiry: '10' });
    expect((f.calls[0].init.headers as Record<string, string>).authkey).toBe('auth');
  });
  test('an error body fails the send', async () => {
    const f = fakeFetch([{ status: 200, body: { type: 'error', message: 'invalid template' } }]);
    await expect(new Msg91Sms('a', 't', f.fn).send('+919876543210', '', { code: '1', minutes: 10 })).rejects.toThrow();
  });
});

describe('new-device alert', () => {
  let h: Harness;
  afterAll(async () => { await h?.close(); });
  test('first device: no alert; a second device: one alert to the owner; refresh: none', async () => {
    h = await Harness.create({ env: { NEW_DEVICE_ALERTS: '1' } });
    await h.signup('alert@example.com', 'correct horse battery', 'dev_one');
    await h.ctx.idle();
    const alerts = () => h.kit.email.outbox.filter((m) => m.to === 'alert@example.com' && m.kind === 'alert');
    expect(alerts()).toHaveLength(0);
    const s = await h.req('POST', '/v1/auth/login', { identifier: 'alert@example.com', password: 'correct horse battery', deviceId: 'dev_two', platform: 'android', deviceName: 'Galaxy' });
    expect(s.status).toBe(200);
    await h.ctx.idle();
    expect(alerts()).toHaveLength(1);
    expect(alerts()[0].text).toContain('Galaxy');
    const r = await h.req('POST', '/v1/auth/refresh', { refreshToken: s.json.refreshToken, deviceId: 'dev_two' });
    expect(r.status).toBe(200);
    await h.ctx.idle();
    expect(alerts()).toHaveLength(1);
  });
});
