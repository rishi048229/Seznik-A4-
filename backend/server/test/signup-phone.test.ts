import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Harness } from './helpers';

const password = 'correct horse battery';
const device = { deviceId: 'dev_signupphone', platform: 'web' as const };
let h: Harness;
beforeAll(async () => {
  h = await Harness.create({ env: { SIGNUP_PHONE: 'true', SMS_COOLDOWN_SECONDS: '0' } });
});
afterAll(() => h.close());
let n = 0;
const fresh = () => {
  h.ip = `10.77.0.${++n}`;
};
const start = (email: string, phone?: string) => h.req('POST', '/v1/auth/signup', { email, password, ...(phone ? { phone } : {}) });
const emailStep = async (email: string) => h.req('POST', '/v1/auth/verify-email', { email, password, code: await h.lastCode(email), ...device });
const smsCount = async () => {
  await h.ctx.idle();
  return h.kit.sms.outbox.length;
};

describe('create account with an email and a mobile number', () => {
  it('opens only after both codes, and sends no SMS before the email is confirmed', async () => {
    fresh();
    const email = 'both@example.com';
    const before = await smsCount();
    expect((await start(email, '98765 00001')).status).toBe(202);
    expect(await smsCount()).toBe(before);
    // The SMS cannot be asked for yet, and the account cannot be opened.
    expect((await h.req('POST', '/v1/auth/signup-phone/start', { email, password })).status).toBe(401);
    const one = await emailStep(email);
    expect(one.status).toBe(200);
    expect(one.json).toEqual({ status: 'phone_required', to: '•••• 0001' });
    const shut = await h.req('POST', '/v1/auth/login', { identifier: email, password, ...device });
    expect([shut.status, shut.json.error.code]).toEqual([403, 'phone_not_verified']);
    expect((await h.req('POST', '/v1/auth/signup-phone/start', { email, password: 'not the password' })).status).toBe(401);
    expect(await smsCount()).toBe(before);
    expect((await h.req('POST', '/v1/auth/signup-phone/start', { email, password })).json).toEqual({ status: 'sent', to: '•••• 0001' });
    const code = await h.lastCode('+919876500001');
    const wrong = code === '000000' ? '111111' : '000000';
    expect((await h.req('POST', '/v1/auth/signup-phone/verify', { email, password, code: wrong, ...device })).status).toBe(400);
    const two = await h.req('POST', '/v1/auth/signup-phone/verify', { email, password, code, ...device });
    expect(two.status).toBe(200);
    expect(two.json.user).toMatchObject({ email, phone: '+919876500001' });
    // From now on: the email or the number with the password, or an SMS code, all open this one account.
    expect((await h.req('POST', '/v1/auth/login', { identifier: email, password, ...device })).status).toBe(200);
    expect((await h.req('POST', '/v1/auth/login', { identifier: '9876500001', password, ...device })).json.user.id).toBe(two.json.user.id);
  });

  it('asks for a number, and takes only Indian mobiles', async () => {
    fresh();
    expect((await start('nophone@example.com')).status).toBe(400);
    for (const bad of ['12345', '+14155550123', '1234567890']) expect((await start('bad@example.com', bad)).status).toBe(400);
  });

  it('lets the number be corrected; the code of the old number stops counting', async () => {
    fresh();
    const email = 'typo@example.com';
    await start(email, '9876500002');
    await emailStep(email);
    await h.req('POST', '/v1/auth/signup-phone/start', { email, password });
    const old = await h.lastCode('+919876500002');
    expect((await h.req('POST', '/v1/auth/signup-phone/start', { email, password, phone: '9876500003' })).json.to).toBe('•••• 0003');
    const code = await h.lastCode('+919876500003');
    if (old !== code) expect((await h.req('POST', '/v1/auth/signup-phone/verify', { email, password, code: old, ...device })).status).toBe(400);
    expect((await h.req('POST', '/v1/auth/signup-phone/verify', { email, password, code, ...device })).json.user.phone).toBe('+919876500003');
  });

  it('a number with its own account is said only after its code, and is not taken over', async () => {
    fresh();
    await h.req('POST', '/v1/auth/phone/start', { phone: '9876500004' });
    const owner = await h.req('POST', '/v1/auth/phone/verify', { phone: '9876500004', code: await h.lastCode('+919876500004'), ...device });
    const email = 'second@example.com';
    expect((await start(email, '9876500004')).status).toBe(202);
    await emailStep(email);
    expect((await h.req('POST', '/v1/auth/signup-phone/start', { email, password })).status).toBe(202);
    const r = await h.req('POST', '/v1/auth/signup-phone/verify', { email, password, code: await h.lastCode('+919876500004'), ...device });
    expect([r.status, r.json.error.code]).toEqual([409, 'phone_in_use']);
    await h.req('POST', '/v1/auth/phone/start', { phone: '9876500004' });
    const again = await h.req('POST', '/v1/auth/phone/verify', { phone: '9876500004', code: await h.lastCode('+919876500004'), ...device });
    expect(again.json.user.id).toBe(owner.json.user.id);
    expect(again.json.user.email).toBeNull();
  });

  it('a number that only waits does not open the account by SMS sign-in', async () => {
    fresh();
    const email = 'waits@example.com';
    await start(email, '9876500005');
    await emailStep(email);
    await h.req('POST', '/v1/auth/phone/start', { phone: '9876500005' });
    const r = await h.req('POST', '/v1/auth/phone/verify', { phone: '9876500005', code: await h.lastCode('+919876500005'), ...device });
    expect(r.json.user.email).toBeNull();
  });
});
