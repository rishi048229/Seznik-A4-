// Professional bought on the website: a Razorpay subscription that renews by itself (UPI Autopay, card, eMandate).
// The phone app sells through Google Play only, never through this.
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { Razorpay, type RazorpayPayment, type RazorpaySubscription } from '../adapters/razorpay';
import type { Ctx } from '../context';
import type { Queryable } from '../db';
import { E } from '../errors';
import { GST_PERCENT, PLAN_NAMES, PRICE_INR, priceOf } from '../shared/plan';
import { parse } from '../validate';

const PERIODS = ['month', 'year'] as const;
type Period = (typeof PERIODS)[number];
interface Sub {
  id: string; user_id: string; period: Period; amount: number; gst: number;
  status: 'created' | 'active' | 'past_due' | 'ended'; cancel_at_end: boolean; period_end: Date | null; created_at: Date;
}

const NAME = PLAN_NAMES.plus;
const DAY_MS = 24 * 3600 * 1000;
/** Banks can take a few days to collect a renewal: the plan stays on that long after the paid time. */
export const GRACE_MS = 3 * DAY_MS;
/** Razorpay allows ten years in one approval. */
const TIMES: Record<Period, number> = { month: 120, year: 10 };
/** How long an approval that was opened but not finished can still be used. */
const OPEN_MS = DAY_MS;

export async function billingRoutes(app: FastifyInstance, { ctx, fetchFn }: { ctx: Ctx; fetchFn?: typeof fetch }) {
  const cfg = ctx.cfg.billing;
  const pay = cfg ? new Razorpay(cfg.keyId, cfg.keySecret, cfg.webhookSecret, fetchFn) : null;
  const need = () => {
    if (!pay || !cfg) throw E.conflict(`${NAME} is not on sale yet`, 'not_on_sale');
    return pay;
  };
  const tx = <T>(fn: (q: Queryable) => Promise<T>) => ctx.db.tx(fn, { privileged: true });
  /** The one that is running or whose payment is late. */
  const running = (q: Queryable, userId: string) =>
    q.query<Sub>(`select * from billing_subscriptions where user_id = $1 and status in ('active', 'past_due') order by created_at desc limit 1`, [userId]).then((r) => r.rows[0]);

  /** Prices before GST, for everybody. `onSale: false` until the keys are set. */
  app.get('/v1/billing/offer', async () =>
    cfg ? { onSale: true, currency: 'INR', monthly: PRICE_INR.month, yearly: PRICE_INR.year, gstPercent: GST_PERCENT, renews: true } : { onSale: false },
  );

  /** What this account has, when the next payment is, and its last payments. */
  app.get('/v1/billing/me', async (req) => {
    const user = await ctx.authenticate(req);
    const { u, sub, payments } = await tx(async (q) => ({
      u: (await q.query<{ plan_expires_at: Date | null }>('select plan_expires_at from users where id = $1', [user.id])).rows[0],
      sub: await running(q, user.id),
      payments: (
        await q.query<{ id: string; period: Period; amount: number; gst: number; paid_at: Date; paid_until: Date }>(
          `select p.id, s.period, p.amount, p.gst, p.paid_at, p.paid_until from billing_payments p
             join billing_subscriptions s on s.id = p.subscription_id where p.user_id = $1 order by p.paid_at desc limit 24`,
          [user.id],
        )
      ).rows,
    }));
    const ends = sub?.period_end ?? (user.plan !== 'free' ? u?.plan_expires_at : null);
    return {
      plan: user.plan,
      until: ends ? new Date(ends).getTime() : null,
      autopay: sub ? { period: sub.period, amount: sub.amount, status: sub.cancel_at_end ? 'stopped' : sub.status === 'past_due' ? 'late' : 'on' } : null,
      payments: payments.map((p) => ({ id: p.id, period: p.period, amount: p.amount, gst: p.gst, paidAt: new Date(p.paid_at).getTime(), until: new Date(p.paid_until).getTime() })),
    };
  });

  /** Razorpay's id for a price, made the first time it is sold with this key. */
  async function planRef(api: Razorpay, period: Period): Promise<string> {
    const { total } = priceOf(period);
    const find = () => tx((q) => q.query<{ plan_ref: string }>('select plan_ref from billing_plans where key_id = $1 and period = $2 and amount = $3', [cfg!.keyId, period, total])).then((r) => r.rows[0]?.plan_ref);
    const known = await find();
    if (known) return known;
    const made = await api.createPlan(period, total, `Seznik A4 ${NAME}`, `₹${PRICE_INR[period]} + ${GST_PERCENT}% GST, every ${period}`);
    await tx((q) => q.query('insert into billing_plans (key_id, period, amount, plan_ref) values ($1, $2, $3, $4) on conflict do nothing', [cfg!.keyId, period, total, made.id]));
    return (await find()) ?? made.id;
  }

  app.post('/v1/billing/subscribe', async (req) => {
    const user = await ctx.authenticate(req);
    const { period } = parse(z.object({ period: z.enum(PERIODS) }).strict(), req.body);
    const api = need();
    await ctx.limiter.enforce(`billing:order:${user.id}`, 20, 3600);
    if (user.plan === 'business') throw E.conflict(`Your account already has Business, which includes ${NAME}`, 'has_business');
    const { total, gst } = priceOf(period);
    const now = ctx.now();
    const own = await tx(async (q) => ({
      u: (await q.query<{ plan: string; plan_expires_at: Date | null }>('select plan, plan_expires_at from users where id = $1', [user.id])).rows[0],
      sub: await running(q, user.id),
      open: (
        await q.query<Sub>(`select * from billing_subscriptions where user_id = $1 and status = 'created' and period = $2 and amount = $3 and created_at > $4 order by created_at desc limit 1`, [
          user.id, period, total, new Date(now - OPEN_MS / 2),
        ])
      ).rows[0],
    }));
    if (own.u?.plan === 'plus' && !own.u.plan_expires_at) throw E.conflict(`Your account already has ${NAME} with no end date`, 'has_plan');
    const live = own.sub?.period_end && new Date(own.sub.period_end).getTime() > now;
    if (own.sub?.status === 'active' && live) {
      throw own.sub.cancel_at_end
        ? E.conflict('You stopped autopay, and your plan is still on. You can start again when it ends.', 'has_subscription')
        : E.conflict(`${NAME} is already on and renews by itself`, 'has_subscription');
    }
    // Its payment failed: that approval is ended first, so the person is never charged by two.
    if (own.sub) await ctx.stopAutopay(user.id);
    // The payment window was closed and opened again: the same approval, not a second one.
    const id = own.open?.id ?? (await api.createSubscription(await planRef(api, period), TIMES[period], Math.floor((now + OPEN_MS) / 1000), { product: 'professional', period })).id;
    if (!own.open) await tx((q) => q.query('insert into billing_subscriptions (id, user_id, period, amount, gst, created_at) values ($1, $2, $3, $4, $5, $6)', [id, user.id, period, total, gst, new Date(now)]));
    return { subscriptionId: id, keyId: cfg!.keyId, amount: total, currency: 'INR', period };
  });

  /** A payment was collected: the plan is on until the end of that period. A payment counts once. */
  async function settle(q: Queryable, remote: RazorpaySubscription, payment: RazorpayPayment): Promise<{ until: Date; sub: Sub } | null> {
    const sub = (await q.query<Sub>('select * from billing_subscriptions where id = $1 for update', [remote.id])).rows[0];
    if (!sub || payment.status !== 'captured' || payment.currency !== 'INR' || payment.amount !== sub.amount || !remote.current_end) return null;
    const before = sub.period_end ? new Date(sub.period_end) : null;
    const end = new Date(remote.current_end * 1000);
    // Messages can arrive late or in the wrong order: the end only ever moves forward.
    const until = before && before > end ? before : end;
    const fresh = await q.query('insert into billing_payments (id, subscription_id, user_id, amount, gst, paid_until, paid_at) values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing returning id', [
      payment.id, sub.id, sub.user_id, sub.amount, sub.gst, end, new Date(ctx.now()),
    ]);
    await q.query(`update billing_subscriptions set status = case when status = 'ended' then 'ended' else 'active' end, period_end = $2, updated_at = now() where id = $1`, [sub.id, until]);
    const u = (await q.query<{ plan: string; plan_expires_at: Date | null }>('select plan, plan_expires_at from users where id = $1 for update', [sub.user_id])).rows[0];
    const keep = new Date(until.getTime() + (sub.cancel_at_end || sub.status === 'ended' ? 0 : GRACE_MS));
    // A larger, longer or never-ending plan (set by hand) is left as it is.
    const longer = u?.plan === 'plus' && (!u.plan_expires_at || new Date(u.plan_expires_at) > keep);
    if (u && u.plan !== 'business' && !longer) await ctx.setPlan(q, sub.user_id, 'plus', keep);
    if (fresh.rows[0]) await ctx.audit(q, sub.user_id, before ? 'plan_renewed' : 'plan_bought');
    return { until, sub };
  }

  /** No more payments will come: the plan ends when the paid time does, without the extra days for a late renewal. */
  async function noRenewal(q: Queryable, sub: Sub, status: 'active' | 'ended') {
    await q.query('update billing_subscriptions set status = $2, cancel_at_end = true, updated_at = now() where id = $1', [sub.id, status]);
    if (!sub.period_end) return;
    const end = new Date(sub.period_end);
    await q.query(`update users set plan_expires_at = $2 where id = $1 and plan = 'plus' and plan_expires_at = $3`, [sub.user_id, end, new Date(end.getTime() + GRACE_MS)]);
    ctx.forgetUser(sub.user_id);
  }

  /** Ends an approval at Razorpay at once. One that has ended already is fine. */
  async function end(api: Razorpay, id: string) {
    const remote = await api.subscription(id);
    if (!['cancelled', 'completed', 'expired'].includes(remote.status)) await api.cancelSubscription(id, false);
  }

  ctx.stopAutopay = async (userId) => {
    const subs = await tx((q) => q.query<Sub>(`select * from billing_subscriptions where user_id = $1 and status <> 'ended'`, [userId])).then((r) => r.rows);
    if (!subs.length) return;
    const api = need();
    for (const s of subs) {
      await end(api, s.id);
      await tx((q) => noRenewal(q, s, 'ended'));
    }
  };

  /** After one approval is paid, others the person opened and left cannot be paid any more. */
  function dropOthers(sub: Sub) {
    ctx.defer(async () => {
      const rest = await tx((q) => q.query<Sub>(`select * from billing_subscriptions where user_id = $1 and id <> $2 and status = 'created'`, [sub.user_id, sub.id])).then((r) => r.rows);
      for (const s of rest) {
        await end(need(), s.id);
        await tx((q) => noRenewal(q, s, 'ended'));
      }
    });
  }

  /** The browser calls this when the payment window closes, so the plan is on at once. */
  app.post('/v1/billing/confirm', async (req) => {
    const user = await ctx.authenticate(req);
    const b = parse(z.object({ subscriptionId: z.string().max(60), paymentId: z.string().max(60), signature: z.string().max(200) }).strict(), req.body);
    const api = need();
    await ctx.limiter.enforce(`billing:confirm:${user.id}`, 60, 3600);
    if (!api.checkoutSigned(b.subscriptionId, b.paymentId, b.signature)) throw E.badRequest('This payment could not be checked');
    const own = await tx((q) => q.query('select 1 from billing_subscriptions where id = $1 and user_id = $2', [b.subscriptionId, user.id]));
    if (!own.rows[0]) throw E.notFound('No such payment on this account');
    const [remote, payment] = await Promise.all([api.subscription(b.subscriptionId), api.payment(b.paymentId)]);
    const done = await tx((q) => settle(q, remote, payment));
    ctx.forgetUser(user.id);
    // Approved but not collected yet (some banks take longer): Razorpay's own message turns the plan on.
    if (!done) return { status: 'pending' };
    dropOthers(done.sub);
    return { status: 'active', until: done.until.getTime() };
  });

  /** Stops autopay. What is paid for stays until its end. */
  app.post('/v1/billing/cancel', async (req) => {
    const user = await ctx.authenticate(req);
    const api = need();
    await ctx.limiter.enforce(`billing:cancel:${user.id}`, 10, 3600);
    const sub = await tx((q) => running(q, user.id));
    if (!sub) throw E.notFound('This account has no autopay');
    if (!sub.cancel_at_end) {
      const remote = await api.subscription(sub.id);
      if (remote.status === 'active') {
        // The last of the ten years has no renewal left to stop.
        if (remote.remaining_count !== 0) await api.cancelSubscription(sub.id, true);
        await tx((q) => noRenewal(q, sub, 'active'));
      } else {
        await end(api, sub.id);
        await tx((q) => noRenewal(q, sub, 'ended'));
      }
      await tx((q) => ctx.audit(q, user.id, 'autopay_stopped', req));
    }
    return { until: sub.period_end ? new Date(sub.period_end).getTime() : null };
  });

  // Razorpay's own messages: every renewal, a failed payment, an end. Signed over the exact bytes, so no JSON parsing first.
  await app.register(async (hook) => {
    hook.removeAllContentTypeParsers();
    hook.addContentTypeParser('*', { parseAs: 'buffer' }, (_req, body, done) => done(null, body));
    hook.post('/v1/billing/razorpay/webhook', async (req) => {
      const api = need();
      const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const signature = String(req.headers['x-razorpay-signature'] ?? '');
      if (!raw.length || !api.webhookSigned(raw, signature)) throw E.unauthorized('Wrong signature');
      const event = JSON.parse(raw.toString('utf8')) as { event?: string; payload?: { payment?: { entity?: RazorpayPayment }; subscription?: { entity?: RazorpaySubscription } } };
      const said = event.payload?.subscription?.entity;
      const id = String(req.headers['x-razorpay-event-id'] ?? '').slice(0, 100);
      if (!said || !id || !event.event?.startsWith('subscription.')) return { ok: true };
      const sub = await tx((q) => q.query<Sub>('select * from billing_subscriptions where id = $1', [said.id])).then((r) => r.rows[0]);
      if (!sub) return { ok: true }; // Another product on the same Razorpay account, or an erased account.
      const p = event.payload?.payment?.entity;
      // Messages can come in the wrong order, so for everything but a payment Razorpay is asked how it stands now.
      const now = event.event === 'subscription.charged' ? said : await api.subscription(said.id);
      if (now.status === 'halted') await end(api, sub.id); // Every retry failed: the person starts again when they want.
      const done = await tx(async (q) => {
        // Only what is needed to trace it: no email, number, card or UPI details are kept.
        const payload = JSON.stringify({ subscription: said.id, status: now.status, payment: p?.id, amount: p?.amount });
        const fresh = await q.query(
          `insert into payment_events (provider, event_id, type, payload, processed_at) values ('razorpay', $1, $2, $3, now()) on conflict do nothing returning event_id`,
          [id, event.event, payload],
        );
        if (!fresh.rows[0]) return null;
        if (p && p.status === 'captured') {
          const paid = await settle(q, now.current_end ? now : said, p);
          if (paid) return paid;
        }
        const s = (await q.query<Sub>('select * from billing_subscriptions where id = $1 for update', [sub.id])).rows[0];
        if (['halted', 'cancelled', 'completed', 'expired'].includes(now.status)) await noRenewal(q, s, 'ended');
        else if (now.status === 'pending' && s.status === 'active') await q.query(`update billing_subscriptions set status = 'past_due', updated_at = now() where id = $1`, [s.id]);
        return null;
      });
      ctx.forgetUser(sub.user_id);
      if (done) dropOthers(done.sub);
      return { ok: true };
    });
  });
}
