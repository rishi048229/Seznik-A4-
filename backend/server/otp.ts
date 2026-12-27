import { randomInt } from 'node:crypto';
import type { Ctx } from './context';
import { codeEmail, type CodePurpose } from './emails';
import { hmac, istParts, safeEqual } from './util';

const hashCode = (ctx: Ctx, purpose: string, target: string, code: string) =>
  hmac(ctx.cfg.otpPepper, `otp|${purpose}|${target}|${code}`);

/** Creates a fresh 6-digit code (older live ones for the same target and purpose stop working) and sends it. */
export async function sendCode(ctx: Ctx, o: { target: string; channel: 'email' | 'sms'; purpose: CodePurpose }): Promise<void> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const now = ctx.now();
  await ctx.db.tx(
    async (q) => {
      await q.query(`update otp_challenges set consumed_at = $3 where target = $1 and purpose = $2 and consumed_at is null`, [o.target, o.purpose, new Date(now)]);
      await q.query(`insert into otp_challenges (target, channel, purpose, code_hash, expires_at) values ($1, $2, $3, $4, $5)`, [
        o.target,
        o.channel,
        o.purpose,
        hashCode(ctx, o.purpose, o.target, code),
        new Date(now + ctx.cfg.limits.otpTtlSec * 1000),
      ]);
    },
    { privileged: true },
  );
  const minutes = Math.round(ctx.cfg.limits.otpTtlSec / 60);
  if (o.channel === 'email') await emailBudget(ctx);
  try {
    if (o.channel === 'email') {
      await ctx.d.email.send(codeEmail(o.target, o.purpose, code, minutes));
    } else {
      const text = `Your Seznik A4 code is ${code}. It expires in ${minutes} minutes. If you did not ask for it, ignore this message.`;
      await ctx.d.sms.send(o.target, text, { code, minutes });
    }
  } catch (e: any) {
    // Provider message only (adapters never put the address or the code in it).
    ctx.noteSendFailure(o.channel, String(e?.code ?? e?.message ?? 'error').split('\n')[0]);
    throw e;
  }
}

/** EMAIL_DAILY_BUDGET (default 450 on Gmail SMTP): a warning alert at 80 %, nothing more sent past 100 %. */
async function emailBudget(ctx: Ctx) {
  const budget = ctx.cfg.emailDailyBudget;
  if (!budget) return;
  const { day } = istParts(ctx.now());
  const h = await ctx.limiter.hit(`email:global:d:${day}`, budget, 2 * 24 * 3600, { durable: true });
  if (h.count === Math.ceil(budget * 0.8)) ctx.alert('email_daily_budget_80_percent', { used: h.count, budget, day });
  if (!h.allowed) {
    if (h.count === budget + 1) ctx.alert('email_daily_budget_exhausted', { budget, day });
    throw Object.assign(new Error('email budget exhausted'), { code: 'email_budget' });
  }
}

/** True when `code` is the live code for (target, purpose). Wrong guesses are counted; 5 burns the code. */
export async function verifyCode(ctx: Ctx, o: { target: string; purpose: CodePurpose; code: string }): Promise<boolean> {
  const now = new Date(ctx.now());
  return ctx.db.tx(
    async (q) => {
      const r = await q.query(
        `select id, code_hash, attempts, max_attempts, expires_at from otp_challenges
          where target = $1 and purpose = $2 and consumed_at is null order by created_at desc limit 1 for update`,
        [o.target, o.purpose],
      );
      const row = r.rows[0];
      if (!row || new Date(row.expires_at).getTime() <= now.getTime()) return false;
      if (safeEqual(Buffer.from(row.code_hash), hashCode(ctx, o.purpose, o.target, o.code))) {
        await q.query('update otp_challenges set consumed_at = $2 where id = $1', [row.id, now]);
        return true;
      }
      const attempts = Number(row.attempts) + 1;
      await q.query('update otp_challenges set attempts = $2, consumed_at = $3 where id = $1', [
        row.id,
        attempts,
        attempts >= Number(row.max_attempts) ? now : null,
      ]);
      return false;
    },
    { privileged: true },
  );
}
