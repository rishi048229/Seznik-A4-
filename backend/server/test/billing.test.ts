import { createHmac } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { GRACE_MS } from '../routes/billing';
import { Harness, type Session } from './helpers';

const SECRET = 'rzp-secret';
const HOOK = 'hook-secret';
const env = { RAZORPAY_KEY_ID: 'rzp_test_1', RAZORPAY_KEY_SECRET: SECRET, RAZORPAY_WEBHOOK_SECRET: HOOK };
const sign = (key: string, text: string) => createHmac('sha256', key).update(text).digest('hex');
const MONTH = 30 * 24 * 3600 * 1000;

/** Razorpay, as far as we use it. */
interface Remote { id: string; plan_id: string; status: string; current_end: number | null; remaining_count: number; atEnd?: boolean }
const plans: { id: string; period: string; amount: number }[] = [];
const subs = new Map<string, Remote>();
const payments = new Map<string, { id: string; amount: number; currency: string; status: string }>();
let n = 0;
let down = false;
const paymentFetch = (async (url: string, init?: RequestInit) => {
  if (down) throw new Error('offline');
  const path = String(url).replace('https://api.razorpay.com/v1', '');
  const body = init?.body ? JSON.parse(String(init.body)) : undefined;
  const send = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status });
  if (path === '/plans') {
    const plan = { id: `plan_${++n}`, period: body.period, amount: body.item.amount };
    plans.push(plan);
    return send(plan);
  }
  if (path === '/subscriptions') {
    const s: Remote = { id: `sub_${++n}`, plan_id: body.plan_id, status: 'created', current_end: null, remaining_count: body.total_count };
    subs.set(s.id, s);
    return send(s);
  }
  const s = /^\/subscriptions\/([^/]+)(\/cancel)?$/.exec(path);
  if (s) {
    const r = subs.get(s[1]);
    if (!r) return send({}, 400);
    if (s[2]) {
      // The same refusals as Razorpay's.
      if (['cancelled', 'completed', 'expired'].includes(r.status)) return send({}, 400);
      if (body.cancel_at_cycle_end) {
        if (r.status !== 'active' || r.remaining_count === 0) return send({}, 400);
        r.atEnd = true;
      } else r.status = 'cancelled';
    }
    return send(r);
  }
  const p = payments.get(path.replace('/payments/', ''));
  return p ? send(p) : send({}, 400);
}) as unknown as typeof fetch;

let h: Harness;
beforeAll(async () => {
  h = await Harness.create({ env, paymentFetch });
});
afterAll(async () => {
  await h.close();
});
beforeEach(() => {
  down = false;
});

const open = (s: Session, period = 'month') => h.req('POST', '/v1/billing/subscribe', { period }, s.accessToken);
/** The bank takes one period's money. */
const charge = (id: string, over: Partial<{ amount: number; status: string }> = {}) => {
  const r = subs.get(id)!;
  const plan = plans.find((x) => x.id === r.plan_id)!;
  const p = { id: `pay_${++n}`, amount: plan.amount, currency: 'INR', status: 'captured', ...over };
  payments.set(p.id, p);
  if (p.status === 'captured') {
    r.status = 'active';
    r.remaining_count -= 1;
    r.current_end = Math.floor(((r.current_end ? r.current_end * 1000 : h.kit.clock.now()) + (plan.period === 'yearly' ? 365 * 24 * 3600 * 1000 : MONTH)) / 1000);
  }
  return p;
};
const confirm = (s: Session, id: string, pay: { id: string }, key = SECRET) =>
  h.req('POST', '/v1/billing/confirm', { subscriptionId: id, paymentId: pay.id, signature: sign(key, `${pay.id}|${id}`) }, s.accessToken);
const buy = async (s: Session, period = 'month') => {
  const o = await open(s, period);
  expect(o.status).toBe(200);
  const id = o.json.subscriptionId as string;
  const pay = charge(id);
  const done = await confirm(s, id, pay);
  expect(done.json.status).toBe('active');
  return { id, pay, until: done.json.until as number };
};
const plan = async (s: Session) => (await h.ctx.db.tx((q) => h.ctx.loadUser(q, s.user.id), { privileged: true }))?.plan;
const mine = async (s: Session) => (await h.req('GET', '/v1/billing/me', undefined, s.accessToken)).json;
const webhook = (event: string, id: string, eventId: string, pay?: unknown, key = HOOK) => {
  const body = { event, payload: { subscription: { entity: { ...subs.get(id) } }, ...(pay ? { payment: { entity: pay } } : {}) } };
  return h.req('POST', '/v1/billing/razorpay/webhook', body, undefined, { 'x-razorpay-signature': sign(key, JSON.stringify(body)), 'x-razorpay-event-id': eventId });
};
/** Moves the clock while `work` runs, then puts it back (sign-ins would run out). */
const at = async (time: number, work: () => Promise<void>) => {
  const back = h.kit.clock.t;
  h.kit.clock.t = time;
  try {
    await work();
  } finally {
    h.kit.clock.t = back;
  }
};

describe('not on sale', () => {
  test('without all three keys nothing can be bought, and an account can still be deleted', async () => {
    const off = await Harness.create({ env: { ...env, RAZORPAY_WEBHOOK_SECRET: '' }, paymentFetch });
    const s = await off.signup('off@example.com');
    expect((await off.req('GET', '/v1/billing/offer')).json).toEqual({ onSale: false });
    expect((await off.req('POST', '/v1/billing/subscribe', { period: 'month' }, s.accessToken)).json.error.code).toBe('not_on_sale');
    expect((await off.req('POST', '/v1/billing/razorpay/webhook', {})).status).toBe(409);
    await expect(off.ctx.stopAutopay(s.user.id)).resolves.toBeUndefined();
    await off.close();
  });
});

describe('buying Professional', () => {
  test('the offer is public and says GST; buying needs sign-in, a known period and no price from the browser', async () => {
    expect((await h.req('GET', '/v1/billing/offer')).json).toEqual({ onSale: true, currency: 'INR', monthly: 199, yearly: 999, gstPercent: 18, renews: true });
    expect((await h.req('POST', '/v1/billing/subscribe', { period: 'month' })).status).toBe(401);
    const s = await h.signup('period@example.com');
    expect((await open(s, 'week')).status).toBe(400);
    expect((await h.req('POST', '/v1/billing/subscribe', { period: 'month', amount: 1 }, s.accessToken)).status).toBe(400);
  });

  test('a paid month turns it on once, however often it is confirmed; GST is written down', async () => {
    const s = await h.signup('month@example.com');
    const o = await open(s);
    expect(o.json).toMatchObject({ keyId: 'rzp_test_1', amount: 23482, currency: 'INR' });
    const id = o.json.subscriptionId;
    // Closed and opened again: the same approval.
    expect((await open(s)).json.subscriptionId).toBe(id);
    expect(await plan(s)).toBe('free');
    const pay = charge(id);
    const first = await confirm(s, id, pay);
    expect(first.json).toEqual({ status: 'active', until: subs.get(id)!.current_end! * 1000 });
    expect((await confirm(s, id, pay)).json.until).toBe(first.json.until);
    expect((await webhook('subscription.charged', id, 'evt_same', pay)).status).toBe(200);
    expect(await plan(s)).toBe('plus');
    expect(await mine(s)).toMatchObject({
      plan: 'plus', until: first.json.until, autopay: { period: 'month', amount: 23482, status: 'on' },
      payments: [{ id: pay.id, period: 'month', amount: 23482, gst: 3582, until: first.json.until }],
    });
    expect((await mine(s)).payments).toHaveLength(1);
    expect((await open(s, 'year')).json.error.code).toBe('has_subscription');
  });

  test('each price is made once at Razorpay', async () => {
    await buy(await h.signup('y1@example.com'), 'year');
    await buy(await h.signup('y2@example.com'), 'year');
    expect(plans.filter((p) => p.period === 'yearly')).toEqual([expect.objectContaining({ amount: 117882 })]);
  });

  test('false signatures, other people’s approvals and wrong amounts are refused', async () => {
    const s = await h.signup('real@example.com');
    const t = await h.signup('thief@example.com');
    const id = (await open(s)).json.subscriptionId;
    const pay = charge(id);
    expect((await confirm(s, id, pay, 'guess')).status).toBe(400);
    expect((await confirm(t, id, pay)).status).toBe(404);
    const other = (await open(t)).json.subscriptionId;
    expect((await confirm(t, other, charge(other, { amount: 100 }))).json).toEqual({ status: 'pending' });
    expect(await plan(t)).toBe('free');
  });

  test('a payment not collected yet waits; Razorpay’s message turns it on, and no private details are kept', async () => {
    const s = await h.signup('closed@example.com');
    const id = (await open(s)).json.subscriptionId;
    expect((await confirm(s, id, charge(id, { status: 'authorized' }))).json).toEqual({ status: 'pending' });
    const pay = { ...charge(id), email: 'x@example.com', contact: '+911234567890' };
    expect((await webhook('subscription.charged', id, 'evt_1', pay, 'wrong')).status).toBe(401);
    expect(await plan(s)).toBe('free');
    expect((await webhook('subscription.charged', id, 'evt_1', pay)).status).toBe(200);
    expect(await plan(s)).toBe('plus');
    const kept = await h.ctx.db.tx((q) => q.query('select payload from payment_events'), { privileged: true });
    expect(JSON.stringify(kept.rows)).not.toContain('example.com');
  });

  test('paying one approval ends the other one that was left open', async () => {
    const s = await h.signup('two@example.com');
    const year = (await open(s, 'year')).json.subscriptionId;
    await buy(s, 'month');
    await h.ctx.idle();
    expect(subs.get(year)!.status).toBe('cancelled');
  });

  test('a plan given by hand is never shortened', async () => {
    const s = await h.plusUser('forever@example.com');
    expect((await open(s)).json.error.code).toBe('has_plan');
    await h.setPlan('forever@example.com', 'business');
    expect((await open(s)).json.error.code).toBe('has_business');
  });

  test('Razorpay not answering is said plainly', async () => {
    const s = await h.signup('down@example.com');
    down = true;
    const r = await open(s);
    expect([r.status, r.json.error.code]).toEqual([502, 'payment_unavailable']);
  });
});

describe('autopay', () => {
  test('a renewal moves the end; the old message arriving late does not move it back', async () => {
    const s = await h.signup('renew@example.com');
    const b = await buy(s);
    const old = { ...subs.get(b.id)! };
    const next = charge(b.id);
    expect((await webhook('subscription.charged', b.id, 'evt_r1', next)).status).toBe(200);
    const until = subs.get(b.id)!.current_end! * 1000;
    expect(until).toBe(b.until + MONTH);
    expect((await mine(s)).until).toBe(until);
    const now = { ...subs.get(b.id)! };
    subs.set(b.id, old);
    await webhook('subscription.charged', b.id, 'evt_r0', b.pay);
    subs.set(b.id, now);
    const after = await mine(s);
    expect(after.until).toBe(until);
    expect(after.payments).toHaveLength(2);
  });

  test('a late renewal keeps the plan for three days, then it stops by itself', async () => {
    const s = await h.signup('late@example.com');
    const b = await buy(s);
    subs.get(b.id)!.status = 'pending';
    await webhook('subscription.pending', b.id, 'evt_p');
    expect((await mine(s)).autopay.status).toBe('late');
    await at(b.until + GRACE_MS - 1000, async () => expect(await plan(s)).toBe('plus'));
    await at(b.until + GRACE_MS + 1000, async () => expect(await plan(s)).toBe('free'));
    // Every retry failed: that approval is ended, and the person can start a new one.
    subs.get(b.id)!.status = 'halted';
    await webhook('subscription.halted', b.id, 'evt_h');
    expect(subs.get(b.id)!.status).toBe('cancelled');
    expect((await mine(s)).autopay).toBeNull();
    expect((await open(s)).status).toBe(200);
  });

  test('starting again after a failed payment ends the old approval first', async () => {
    const s = await h.signup('restart@example.com');
    const b = await buy(s);
    subs.get(b.id)!.status = 'pending';
    await webhook('subscription.pending', b.id, 'evt_p2');
    const again = await open(s);
    expect(again.status).toBe(200);
    expect(again.json.subscriptionId).not.toBe(b.id);
    expect(subs.get(b.id)!.status).toBe('cancelled');
  });

  test('stopping keeps what is paid for, to the day, and takes no more money', async () => {
    const s = await h.signup('stop@example.com');
    const b = await buy(s, 'year');
    expect((await h.req('POST', '/v1/billing/cancel', {}, s.accessToken)).json).toEqual({ until: b.until });
    expect(subs.get(b.id)).toMatchObject({ status: 'active', atEnd: true });
    expect((await h.req('POST', '/v1/billing/cancel', {}, s.accessToken)).status).toBe(200);
    expect((await mine(s)).autopay.status).toBe('stopped');
    expect(await plan(s)).toBe('plus');
    await at(b.until - 1000, async () => expect(await plan(s)).toBe('plus'));
    await at(b.until + 1000, async () => expect(await plan(s)).toBe('free'));
    subs.get(b.id)!.status = 'cancelled';
    await webhook('subscription.cancelled', b.id, 'evt_c');
    expect(await plan(s)).toBe('plus');
    expect((await mine(s)).until).toBe(b.until);
  });

  test('nothing to stop is said, and a failed stop changes nothing', async () => {
    const s = await h.signup('nostop@example.com');
    expect((await h.req('POST', '/v1/billing/cancel', {}, s.accessToken)).status).toBe(404);
    await buy(s);
    down = true;
    expect((await h.req('POST', '/v1/billing/cancel', {}, s.accessToken)).status).toBe(502);
    down = false;
    expect((await mine(s)).autopay.status).toBe('on');
  });

  test('deleting the account ends autopay first; if that fails the account stays', async () => {
    const s = await h.signup('gone@example.com');
    const b = await buy(s);
    down = true;
    await expect(h.ctx.stopAutopay(s.user.id)).rejects.toThrow();
    down = false;
    expect(subs.get(b.id)!.status).toBe('active');
    await h.ctx.stopAutopay(s.user.id);
    expect(subs.get(b.id)!.status).toBe('cancelled');
  });

  test('messages about other products on the same Razorpay account are ignored', async () => {
    subs.set('sub_other', { id: 'sub_other', plan_id: 'x', status: 'active', current_end: 1, remaining_count: 1 });
    expect((await webhook('subscription.charged', 'sub_other', 'evt_o')).status).toBe(200);
  });
});
