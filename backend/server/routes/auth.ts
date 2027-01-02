import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { confirmTarget, maskTarget, requireOwner } from '../confirm';
import type { Ctx } from '../context';
import type { Queryable } from '../db';
import { E } from '../errors';
import { newDeviceEmail } from '../emails';
import { trimDevices } from '../gate';
import { sendCode, verifyCode } from '../otp';
import { checkPassword } from '../passwords';
import { DEVICE_ID, istParts, normalizeEmail, normalizeIndianMobile, normalizePhone, sha256, sha256hex } from '../util';
import { parse } from '../validate';

const SHOWN_ACTIVITY = ['login', 'login_google', 'login_phone', 'google_linked', 'password_changed', 'password_reset', 'device_revoked', 'others_signed_out', 'logout_all', 'email_verified'];

const email = z.string().trim().min(3).max(254).email().transform(normalizeEmail);
const password = z.string().min(1).max(128);
const code = z.string().regex(/^\d{6}$/);
const device = { deviceId: z.string().regex(DEVICE_ID), platform: z.enum(['android', 'ios', 'web']).default('web'), deviceName: z.string().trim().max(60).optional() };
const strict = <T extends z.ZodRawShape>(s: T) => z.object(s).strict();

interface DeviceInfo { deviceId: string; platform: 'android' | 'ios' | 'web'; deviceName?: string }
interface UserRow { id: string; email: string | null; phone: string | null; plan: string; token_version: number; display_name: string | null; password_hash: string | null; email_verified_at: Date | null; phone_verified_at: Date | null; pending_phone: string | null }

const USER_COLS = 'id, email, phone, plan, token_version, display_name, password_hash, email_verified_at, phone_verified_at, pending_phone';
const PW_FAIL_WINDOW = 15 * 60;
/** A refresh token re-sent this soon after it was rotated, from the same device, is a lost response, not theft. */
export const REFRESH_GRACE_MS = 60_000;
/** A sign-in that keeps refreshing still ends after this long: the person signs in again once a year. */
export const SESSION_MAX_MS = 365 * 24 * 3600 * 1000;

export async function authRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  let dummy: Promise<string> | undefined;
  const dummyHash = () => (dummy ??= ctx.d.hasher.hash('not-a-real-password-for-timing'));

  const ipLimit = (req: FastifyRequest, bucket = 'auth', max = 60, windowSec = 60) => ctx.limiter.enforce(`${bucket}:ip:${ctx.ipKey(req)}`, max, windowSec);

  /** Creates a refresh token + device row and an access token. Runs inside the caller's privileged transaction. */
  async function startSession(q: Queryable, u: Pick<UserRow, 'id' | 'email' | 'phone' | 'plan' | 'token_version' | 'display_name'>, dev: DeviceInfo, familyId?: string, parentId?: string, startedAt?: Date) {
    const refresh = ctx.d.ids.token(32);
    const now = ctx.now();
    await q.query(`insert into refresh_tokens (user_id, family_id, device_id, token_hash, expires_at, parent_id, family_started_at) values ($1, $2, $3, $4, $5, $6, $7)`, [
      u.id,
      familyId ?? ctx.d.ids.uuid(),
      dev.deviceId,
      sha256(refresh),
      new Date(now + ctx.cfg.limits.refreshTtlSec * 1000),
      parentId ?? null,
      startedAt ?? new Date(now),
    ]);
    const ins = await q.query<{ inserted: boolean }>(
      `insert into devices (user_id, device_id, platform, name) values ($1, $2, $3, $4)
       on conflict (user_id, device_id) do update set platform = excluded.platform, name = coalesce(excluded.name, devices.name), last_seen_at = now()
       returning (xmax = 0) as inserted`,
      [u.id, dev.deviceId, dev.platform, dev.deviceName ?? null],
    );
    if (ins.rows[0]?.inserted) await trimDevices(q, u.id);
    // New device on an account that already had one: tell the owner (never on the very first sign-in).
    if (ctx.cfg.newDeviceAlerts && u.email && ins.rows[0]?.inserted) {
      const others = await q.query<{ n: string }>('select count(*) as n from devices where user_id = $1 and device_id <> $2', [u.id, dev.deviceId]);
      if (Number(others.rows[0]?.n ?? 0) > 0) {
        const to = u.email;
        const when = new Date(now);
        ctx.defer(() => ctx.d.email.send(newDeviceEmail(to, { deviceName: dev.deviceName, platform: dev.platform, when })));
      }
    }
    const access = await ctx.tokens.sign(u.id, Number(u.token_version), u.plan, ctx.d.ids.uuid());
    return {
      accessToken: access,
      refreshToken: refresh,
      expiresIn: ctx.cfg.limits.accessTtlSec,
      user: { id: u.id, email: u.email, phone: u.phone, plan: u.plan, displayName: u.display_name },
    };
  }

  const findUser = async (q: Queryable, by: 'email' | 'phone' | 'id', v: string): Promise<UserRow | undefined> =>
    (await q.query<UserRow>(`select ${USER_COLS} from users where ${by} = $1 and deleted_at is null`, [v])).rows[0];

  async function createUser(q: Queryable, f: { email?: string; phone?: string; hash?: string | null; name?: string | null; emailVerified?: boolean; phoneVerified?: boolean }): Promise<UserRow> {
    const id = ctx.d.ids.uuid();
    const r = await q.query<UserRow>(
      `insert into users (id, email, email_verified_at, phone, phone_verified_at, password_hash, display_name)
       values ($1, $2, $3, $4, $5, $6, $7) returning ${USER_COLS}`,
      [id, f.email ?? null, f.emailVerified ? new Date(ctx.now()) : null, f.phone ?? null, f.phoneVerified ? new Date(ctx.now()) : null, f.hash ?? null, f.name ?? null],
    );
    await q.query('insert into user_sync (user_id) values ($1) on conflict do nothing', [id]);
    return r.rows[0];
  }

  /** Signed up with a mobile number whose SMS code was never entered. If SMS is switched off nobody is kept out. */
  const needsPhone = (u: UserRow) => !!u.pending_phone && !u.phone && ctx.d.sms.available === true;

  const revokeAll = (q: Queryable, userId: string) => q.query('update refresh_tokens set revoked_at = now() where user_id = $1 and revoked_at is null', [userId]);
  /**
   * Every AI connection (OAuth-approved apps and personal keys) and their tokens stop working. Used when the account
   * may have been taken over: password reset, password change, sign out everywhere. Someone who got in once and
   * approved an AI app or made a key must not keep access after the owner recovers the account.
   */
  async function revokeAi(q: Queryable, userId: string) {
    const now = new Date(ctx.now());
    await q.query('update mcp_connections set revoked_at = $2 where user_id = $1 and revoked_at is null', [userId, now]);
    await q.query('update oauth_tokens set revoked_at = $2 where user_id = $1 and revoked_at is null', [userId, now]);
  }

  // Wrong passwords: 10 per account from one address, 50 from one address, and 100 per account from everywhere. The
  // small limit is per address so that a stranger who knows an email cannot keep its owner locked out.
  async function failLogin(key: string, ip: string) {
    await Promise.all([
      ctx.limiter.hit(`pwfail:p:${key}:${ip}`, 10, PW_FAIL_WINDOW),
      ctx.limiter.hit(`pwfail:a:${key}`, 100, PW_FAIL_WINDOW),
      ctx.limiter.hit(`pwfail:i:${ip}`, 50, PW_FAIL_WINDOW),
    ]);
  }
  async function lockedOut(key: string, ip: string) {
    const [p, a, i] = await Promise.all([
      ctx.limiter.peek(`pwfail:p:${key}:${ip}`, PW_FAIL_WINDOW),
      ctx.limiter.peek(`pwfail:a:${key}`, PW_FAIL_WINDOW),
      ctx.limiter.peek(`pwfail:i:${ip}`, PW_FAIL_WINDOW),
    ]);
    if (p >= 10 || a >= 100 || i >= 50) throw E.rateLimited(PW_FAIL_WINDOW / 3, 10, PW_FAIL_WINDOW / 3);
  }

  /** Limits OTP sends per target (hashed, so unknown targets count too) and per IP. */
  async function otpSendLimits(req: FastifyRequest, target: string) {
    await ctx.limiter.enforce(`otp:t:${sha256hex(target)}`, 5, 3600);
    await ctx.limiter.enforce(`otp:ip:${ctx.ipKey(req)}`, 20, 3600);
  }

  /**
   * SMS pumping protection for phone sign-in codes (every SMS costs money). In order, so one abuser is stopped by
   * their own limits before they can spend the shared budget:
   *   per number: one code per cooldown (default 60 s), 5 an hour (otpSendLimits), SMS_PER_NUMBER_DAILY a day
   *   per IP (/64 for IPv6): 10 starts and 20 codes an hour, SMS_PER_IP_DAILY a day
   *   everyone together: SMS_HOURLY_BUDGET an hour and SMS_DAILY_BUDGET a day (Indian calendar day). Past it,
   *   phone codes fail closed with a friendly "use email" answer and an alert; at 80 % a warning alert goes out.
   * The daily counters live in `durable_counters` (a logged table) so a database restart cannot reset the budget.
   */
  async function smsLimits(req: FastifyRequest, phone: string) {
    const s = ctx.cfg.sms;
    const target = sha256hex(phone).slice(0, 32);
    const { day, hour } = istParts(ctx.now());
    if (s.perNumberCooldownSec > 0) await ctx.limiter.enforce(`sms:cool:${target}`, 1, s.perNumberCooldownSec);
    await otpSendLimits(req, phone);
    await ctx.limiter.enforce(`sms:t:d:${target}`, s.perNumberDaily, 24 * 3600, { durable: true });
    await ctx.limiter.enforce(`sms:ip:d:${ctx.ipKey(req)}`, s.perIpDaily, 24 * 3600, { durable: true });
    const h = await ctx.limiter.hit(`sms:global:h:${hour}`, s.hourlyBudget, 2 * 3600, { durable: true });
    if (!h.allowed) {
      if (h.count === h.limit + 1) ctx.alert('sms_hourly_budget_exhausted', { budget: s.hourlyBudget, hour });
      throw E.smsPaused();
    }
    const d = await ctx.limiter.hit(`sms:global:d:${day}`, s.dailyBudget, 2 * 24 * 3600, { durable: true });
    if (!d.allowed) {
      if (d.count === d.limit + 1) ctx.alert('sms_daily_budget_exhausted', { budget: s.dailyBudget, day });
      throw E.smsPaused();
    }
    if (d.count === Math.ceil(s.dailyBudget * 0.8)) ctx.alert('sms_daily_budget_80_percent', { used: d.count, budget: s.dailyBudget, day });
  }

  /**
   * Hook for a human check (Play Integrity in the app, Turnstile / reCAPTCHA on the website) before anything that
   * costs money. No provider is configured yet, so this lets everything through; wire the provider's verify call
   * here and start sending `captchaToken` from the clients.
   */
  async function requireHuman(_req: FastifyRequest, _token: string | undefined): Promise<void> {
    return;
  }

  // ---- email + password ------------------------------------------------------------------

  app.post('/v1/auth/signup', async (req, reply) => {
    const b = parse(strict({ email, password, name: z.string().trim().max(80).optional(), phone: z.string().trim().max(20).optional() }), req.body);
    await ipLimit(req, 'signup', 10, 3600);
    // The number only waits here. Its SMS goes out after the email code was right, so a bot cannot spend SMS from this form.
    const smsOn = ctx.d.sms.available === true;
    if (smsOn && ctx.cfg.signupPhone && !b.phone) throw E.badRequest('Enter your mobile number too. If you do not see a box for it, update the app.');
    const pending = smsOn && b.phone ? normalizeIndianMobile(b.phone) : null;
    if (smsOn && b.phone && !pending) throw E.badRequest('Enter a valid Indian mobile number');
    checkPassword(b.password, b.email, pending);
    await otpSendLimits(req, b.email);
    const hash = await ctx.d.hasher.hash(b.password); // always computed, so existing and new emails cost the same
    const send = await ctx.db.tx(
      async (q) => {
        const u = await findUser(q, 'email', b.email);
        if (!u) {
          try {
            const made = await createUser(q, { email: b.email, hash, name: b.name });
            if (pending) await q.query('update users set pending_phone = $2 where id = $1', [made.id, pending]);
            return true;
          } catch (e: any) {
            if (e?.code === '23505') return false; // raced with another signup for the same email
            throw e;
          }
        }
        if (!u.email_verified_at) {
          // Latest signup wins on a never-verified account, and verify-email re-checks this password.
          await q.query('update users set password_hash = $2, pending_phone = $3 where id = $1', [u.id, hash, pending]);
          return true;
        }
        return false; // already registered and verified: answer the same, send nothing
      },
      { privileged: true },
    );
    if (send) ctx.defer(() => sendCode(ctx, { target: b.email, channel: 'email', purpose: 'verify' }));
    return reply.status(202).send({ status: 'verify_required' });
  });

  app.post('/v1/auth/resend-verification', async (req, reply) => {
    const b = parse(strict({ email }), req.body);
    await ipLimit(req, 'resend', 20, 3600);
    await otpSendLimits(req, b.email);
    const u = await ctx.db.tx((q) => findUser(q, 'email', b.email), { privileged: true });
    if (u && !u.email_verified_at) ctx.defer(() => sendCode(ctx, { target: b.email, channel: 'email', purpose: 'verify' }));
    return reply.status(202).send({ status: 'sent_if_pending' });
  });

  app.post('/v1/auth/verify-email', async (req) => {
    const b = parse(strict({ email, code, password, ...device }), req.body);
    await ipLimit(req, 'verify', 30, 900);
    const invalid = () => E.badRequest('That code is not right or has expired');
    const u = await ctx.db.tx((q) => findUser(q, 'email', b.email), { privileged: true });
    // The password must match the one given at signup (stops a pre-registered squatter's password surviving verification).
    const pwOk = await ctx.d.hasher.verify(u?.password_hash ?? (await dummyHash()), b.password);
    if (!u || !u.password_hash || !pwOk) throw invalid();
    if (!(await verifyCode(ctx, { target: b.email, purpose: 'verify', code: b.code }))) throw invalid();
    return ctx.db.tx(
      async (q) => {
        await q.query('update users set email_verified_at = coalesce(email_verified_at, $2) where id = $1', [u.id, new Date(ctx.now())]);
        await ctx.audit(q, u.id, 'email_verified', req);
        if (needsPhone(u)) return { status: 'phone_required' as const, to: maskTarget(u.pending_phone!) };
        return startSession(q, u, b);
      },
      { privileged: true },
    );
  });

  /** The account behind the second step of Create account: right password, email confirmed, number still to confirm. */
  async function halfMade(req: FastifyRequest, mail: string, pass: string): Promise<UserRow> {
    const key = sha256hex(mail).slice(0, 32);
    await lockedOut(key, ctx.ipKey(req));
    const u = await ctx.db.tx((q) => findUser(q, 'email', mail), { privileged: true });
    const ok = await ctx.d.hasher.verify(u?.password_hash ?? (await dummyHash()), pass);
    if (!u || !u.password_hash || !ok || !u.email_verified_at) {
      await failLogin(key, ctx.ipKey(req));
      throw E.unauthorized('Wrong email, phone number or password');
    }
    if (!needsPhone(u)) throw E.badRequest('This account is ready. Sign in with your email and password.');
    return u;
  }

  /** Create account, step 2: sends the SMS. `phone` changes the number (a typing mistake). */
  app.post('/v1/auth/signup-phone/start', async (req, reply) => {
    const b = parse(strict({ email, password, phone: z.string().trim().max(20).optional() }), req.body);
    await ipLimit(req, 'phone', 10, 3600);
    const u = await halfMade(req, b.email, b.password);
    const phone = b.phone ? normalizeIndianMobile(b.phone) : u.pending_phone;
    if (!phone) throw E.badRequest('Enter a valid Indian mobile number');
    await smsLimits(req, phone);
    if (phone !== u.pending_phone) await ctx.db.tx((q) => q.query('update users set pending_phone = $2 where id = $1', [u.id, phone]), { privileged: true });
    ctx.defer(() => sendCode(ctx, { target: phone, channel: 'sms', purpose: 'verify' }));
    return reply.status(202).send({ status: 'sent', to: maskTarget(phone) });
  });

  /** Create account, step 2: the SMS code. The account opens here. */
  app.post('/v1/auth/signup-phone/verify', async (req) => {
    const b = parse(strict({ email, password, code, ...device }), req.body);
    await ipLimit(req, 'verify', 30, 900);
    const u = await halfMade(req, b.email, b.password);
    const phone = u.pending_phone!;
    if (!(await verifyCode(ctx, { target: phone, purpose: 'verify', code: b.code }))) throw E.badRequest('That code is not right or has expired');
    const inUse = () => E.conflict('This number already has its own Seznik account. Sign in with the number, or use another number here.', 'phone_in_use');
    try {
      return await ctx.db.tx(
        async (q) => {
          // Only now is it said that the number is taken: the person has shown that it is theirs.
          if (await findUser(q, 'phone', phone)) throw inUse();
          // `pending_phone = $2`: a number changed in another window meanwhile is not confirmed by this code.
          const done = await q.query('update users set phone = $2, phone_verified_at = $3, pending_phone = null where id = $1 and pending_phone = $2', [u.id, phone, new Date(ctx.now())]);
          if (!done.rowCount) throw E.badRequest('That code is not right or has expired');
          await ctx.audit(q, u.id, 'phone_verified', req);
          return startSession(q, { ...u, phone }, b);
        },
        { privileged: true },
      );
    } catch (e: any) {
      if (e?.code === '23505') throw inUse();
      throw e;
    }
  });

  app.post('/v1/auth/login', async (req) => {
    const b = parse(strict({ identifier: z.string().trim().min(3).max(254), password, ...device }), req.body);
    await ipLimit(req, 'login', 60, 60);
    const isEmail = b.identifier.includes('@');
    const ident = isEmail ? normalizeEmail(b.identifier) : normalizePhone(b.identifier);
    const key = sha256hex(ident ?? b.identifier.toLowerCase()).slice(0, 32);
    await lockedOut(key, ctx.ipKey(req));
    const u = ident ? await ctx.db.tx((q) => findUser(q, isEmail ? 'email' : 'phone', ident), { privileged: true }) : undefined;
    const ok = await ctx.d.hasher.verify(u?.password_hash ?? (await dummyHash()), b.password);
    if (!u || !u.password_hash || !ok) {
      await failLogin(key, ctx.ipKey(req));
      throw E.unauthorized('Wrong email, phone number or password');
    }
    if (isEmail ? !u.email_verified_at : !u.phone_verified_at) throw E.forbidden('Verify your email first. We can send the code again.', 'email_not_verified');
    if (needsPhone(u)) throw E.forbidden('Confirm your mobile number to finish your account.', 'phone_not_verified');
    await Promise.all([ctx.limiter.reset(`pwfail:p:${key}:${ctx.ipKey(req)}`), ctx.limiter.reset(`pwfail:a:${key}`)]);
    return ctx.db.tx(
      async (q) => {
        await ctx.audit(q, u.id, 'login', req);
        return startSession(q, u, b);
      },
      { privileged: true },
    );
  });

  app.post('/v1/auth/forgot-password', async (req, reply) => {
    const b = parse(strict({ email }), req.body);
    await ipLimit(req, 'forgot', 20, 3600);
    await otpSendLimits(req, b.email);
    const u = await ctx.db.tx((q) => findUser(q, 'email', b.email), { privileged: true });
    if (u) ctx.defer(() => sendCode(ctx, { target: b.email, channel: 'email', purpose: 'reset' }));
    return reply.status(202).send({ status: 'sent_if_account_exists' });
  });

  app.post('/v1/auth/reset-password', async (req, reply) => {
    const b = parse(strict({ email, code, newPassword: password }), req.body);
    await ipLimit(req, 'reset', 30, 900);
    checkPassword(b.newPassword, b.email);
    if (!(await verifyCode(ctx, { target: b.email, purpose: 'reset', code: b.code }))) throw E.badRequest('That code is not right or has expired');
    const hash = await ctx.d.hasher.hash(b.newPassword);
    const userId = await ctx.db.tx(
      async (q) => {
        const u = await findUser(q, 'email', b.email);
        if (!u) return null;
        await q.query(
          `update users set password_hash = $2, token_version = token_version + 1, email_verified_at = coalesce(email_verified_at, $3) where id = $1`,
          [u.id, hash, new Date(ctx.now())],
        );
        await revokeAll(q, u.id);
        await revokeAi(q, u.id);
        await ctx.audit(q, u.id, 'password_reset', req);
        return u.id;
      },
      { privileged: true },
    );
    if (userId) ctx.endSessions(userId);
    const failKey = sha256hex(b.email).slice(0, 32);
    await Promise.all([ctx.limiter.reset(`pwfail:p:${failKey}:${ctx.ipKey(req)}`), ctx.limiter.reset(`pwfail:a:${failKey}`)]);
    return reply.status(204).send();
  });

  // ---- what this server can do ------------------------------------------------------------

  /** Lets the apps hide sign-in methods that are not set up (no secrets, safe to cache briefly). */
  app.get('/v1/auth/config', async (_req, reply) => {
    return reply.send({ email: true, google: ctx.cfg.googleClientIds.length > 0, phone: ctx.d.sms.available === true });
  });

  // ---- Google ----------------------------------------------------------------------------

  app.post('/v1/auth/google', async (req) => {
    const b = parse(strict({ idToken: z.string().min(20).max(4096), ...device }), req.body);
    await ipLimit(req, 'google', 30, 60);
    const g = await ctx.d.google.verify(b.idToken);
    const run = () => ctx.db.tx(
      async (q) => {
        const linked = await q.query<{ user_id: string }>(`select user_id from auth_identities where provider = 'google' and subject = $1`, [g.sub]);
        let u = linked.rows[0] ? await findUser(q, 'id', linked.rows[0].user_id) : undefined;
        if (!u) {
          if (!g.email || !g.emailVerified) throw E.unauthorized('Your Google account has no verified email, so it cannot be used to sign in.');
          const mail = normalizeEmail(g.email);
          const existing = await findUser(q, 'email', mail);
          if (existing) {
            // Link only because Google vouches for the address. If the local account was never verified, an attacker
            // may have registered it with their own password: drop that password so it cannot be used on this account.
            if (!existing.email_verified_at) {
              await q.query('update users set password_hash = null, token_version = token_version + 1 where id = $1', [existing.id]);
              await revokeAll(q, existing.id);
            }
            await q.query('update users set email_verified_at = coalesce(email_verified_at, $2) where id = $1', [existing.id, new Date(ctx.now())]);
            u = (await findUser(q, 'id', existing.id))!;
          } else {
            u = await createUser(q, { email: mail, name: g.name ?? null, emailVerified: true });
          }
          await q.query(`insert into auth_identities (user_id, provider, subject, email) values ($1, 'google', $2, $3) on conflict do nothing`, [u.id, g.sub, mail]);
          await ctx.audit(q, u.id, 'google_linked', req);
        }
        await ctx.audit(q, u.id, 'login_google', req);
        return startSession(q, u, b);
      },
      { privileged: true },
    );
    try {
      return await run();
    } catch (e: any) {
      if (e?.code === '23505') return run(); // two first-time sign-ins raced: the second finds the account
      throw e;
    }
  });

  // ---- phone OTP -------------------------------------------------------------------------

  app.post('/v1/auth/phone/start', async (req, reply) => {
    const b = parse(strict({ phone: z.string().trim().min(8).max(20), captchaToken: z.string().max(4096).optional() }), req.body);
    if (!normalizePhone(b.phone)) throw E.badRequest('Enter a valid mobile number');
    const phone = normalizeIndianMobile(b.phone);
    if (!phone) throw E.badRequest('Phone sign-in works with Indian mobile numbers (+91) only. Use your email to sign in instead.');
    if (!ctx.d.sms.available) throw E.smsNotConfigured();
    await requireHuman(req, b.captchaToken);
    await ipLimit(req, 'phone', 10, 3600);
    await smsLimits(req, phone);
    ctx.defer(() => sendCode(ctx, { target: phone, channel: 'sms', purpose: 'login' }));
    return reply.status(202).send({ status: 'sent' });
  });

  app.post('/v1/auth/phone/verify', async (req) => {
    const b = parse(strict({ phone: z.string().trim().min(8).max(20), code, ...device }), req.body);
    const phone = normalizePhone(b.phone);
    if (!phone) throw E.badRequest('Enter a valid mobile number');
    await ipLimit(req, 'verify', 30, 900);
    if (!(await verifyCode(ctx, { target: phone, purpose: 'login', code: b.code }))) throw E.badRequest('That code is not right or has expired');
    const run = () =>
      ctx.db.tx(
        async (q) => {
          let u = await findUser(q, 'phone', phone);
          if (!u) u = await createUser(q, { phone, phoneVerified: true });
          else if (!u.phone_verified_at) await q.query('update users set phone_verified_at = $2 where id = $1', [u.id, new Date(ctx.now())]);
          await ctx.audit(q, u.id, 'login_phone', req);
          return startSession(q, u, b);
        },
        { privileged: true },
      );
    try {
      return await run();
    } catch (e: any) {
      if (e?.code === '23505') return run(); // two first-time verifications raced: the second finds the user
      throw e;
    }
  });

  // ---- sessions --------------------------------------------------------------------------

  app.post('/v1/auth/refresh', async (req) => {
    const b = parse(strict({ refreshToken: z.string().min(20).max(200), deviceId: z.string().regex(DEVICE_ID) }), req.body);
    await ipLimit(req, 'refresh', 120, 60);
    const out = await ctx.db.tx(
      async (q) => {
        const r = await q.query(
          `select id, user_id, family_id, device_id, expires_at, used_at, revoked_at, grace_used_at, family_started_at from refresh_tokens where token_hash = $1 for update`,
          [sha256(b.refreshToken)],
        );
        const t = r.rows[0];
        const now = ctx.now();
        if (!t || t.revoked_at || new Date(t.expires_at).getTime() <= now || now - new Date(t.family_started_at).getTime() > SESSION_MAX_MS) return { fail: true as const };
        const killFamily = async (why: string) => {
          await q.query('update refresh_tokens set revoked_at = now() where family_id = $1 and revoked_at is null', [t.family_id]);
          await ctx.audit(q, t.user_id, why, req);
          return { fail: true as const };
        };
        // The right token on the wrong device means it leaked: kill the whole chain.
        if (t.device_id !== b.deviceId) return killFamily('refresh_wrong_device');
        if (t.used_at) {
          // Already rotated. Theft, unless the rotation's response never arrived (a mobile network dropped it, or the
          // app died before saving the new token): then the same device sends the old token again moments later
          // and the token it was rotated into was never used. That case gets ONE retry: the unused child is spent
          // (marked used, so if it ever shows up it counts as reuse and kills the chain) and a fresh one is issued.
          const fresh = now - new Date(t.used_at).getTime() <= REFRESH_GRACE_MS && !t.grace_used_at;
          if (!fresh) return killFamily('refresh_reuse');
          const child = (
            await q.query(`select id, used_at, revoked_at from refresh_tokens where parent_id = $1 order by created_at desc limit 1 for update`, [t.id])
          ).rows[0];
          if (!child || child.used_at || child.revoked_at) return killFamily('refresh_reuse');
          await q.query('update refresh_tokens set used_at = $2 where id = $1', [child.id, new Date(now)]);
          await q.query('update refresh_tokens set grace_used_at = $2 where id = $1', [t.id, new Date(now)]);
          await ctx.audit(q, t.user_id, 'refresh_retry', req);
        } else {
          await q.query('update refresh_tokens set used_at = $2 where id = $1', [t.id, new Date(now)]);
        }
        const u = await findUser(q, 'id', t.user_id);
        if (!u) return { fail: true as const };
        const dev = await q.query<{ platform: DeviceInfo['platform']; name: string | null }>('select platform, name from devices where user_id = $1 and device_id = $2', [u.id, b.deviceId]);
        return { fail: false as const, session: await startSession(q, u, { deviceId: b.deviceId, platform: dev.rows[0]?.platform ?? 'web', deviceName: dev.rows[0]?.name ?? undefined }, t.family_id, t.id, new Date(t.family_started_at)) };
      },
      { privileged: true },
    );
    if (out.fail) throw E.unauthorized('Your session ended. Sign in again.');
    return out.session;
  });

  app.post('/v1/auth/logout', async (req, reply) => {
    const b = parse(strict({ refreshToken: z.string().min(20).max(200) }), req.body);
    await ipLimit(req, 'logout', 60, 60);
    await ctx.db.tx(
      (q) =>
        q.query(`update refresh_tokens set revoked_at = now() where revoked_at is null and family_id in (select family_id from refresh_tokens where token_hash = $1)`, [sha256(b.refreshToken)]),
      { privileged: true },
    );
    return reply.status(204).send();
  });

  app.post('/v1/auth/logout-all', async (req, reply) => {
    const user = await ctx.authenticate(req);
    await ctx.db.tx(
      async (q) => {
        await q.query('update users set token_version = token_version + 1 where id = $1', [user.id]);
        await revokeAll(q, user.id);
        await revokeAi(q, user.id);
        await q.query('delete from devices where user_id = $1', [user.id]);
        await ctx.audit(q, user.id, 'logout_all', req);
      },
      { privileged: true },
    );
    ctx.endSessions(user.id);
    return reply.status(204).send();
  });

  /** Sends a code to the account's own email (or phone) for DELETE /v1/me and for setting a first password. */
  app.post('/v1/auth/confirm/start', async (req, reply) => {
    const user = await ctx.authenticate(req);
    await ipLimit(req, 'confirm', 20, 3600);
    const { target } = await confirmTarget(ctx, user.id);
    if (!target) throw E.badRequest('This account has no confirmed email or phone number');
    if (target.channel === 'sms') {
      if (!ctx.d.sms.available) throw E.smsNotConfigured();
      await smsLimits(req, target.to);
    } else await otpSendLimits(req, target.to);
    ctx.defer(() => sendCode(ctx, { target: target.to, channel: target.channel, purpose: 'confirm' }));
    return reply.status(202).send({ status: 'sent', channel: target.channel, to: maskTarget(target.to) });
  });

  app.post('/v1/auth/change-password', async (req) => {
    const user = await ctx.authenticate(req);
    // keepAiConnections: the person chose to keep their connected AI apps and keys (default: they are disconnected).
    const b = parse(strict({ currentPassword: password.optional(), code: code.optional(), newPassword: password, keepAiConnections: z.boolean().optional(), ...device }), req.body);
    await ctx.limiter.enforce(`chpw:u:${user.id}`, 10, 900);
    checkPassword(b.newPassword, user.email, user.phone);
    // No password yet (SMS or Google sign-in): a stolen access token must not be able to set one, so a code is needed.
    if (!(await confirmTarget(ctx, user.id)).hash) await requireOwner(ctx, req, user, { code: b.code });
    const hash = await ctx.d.hasher.hash(b.newPassword);
    const session = await ctx.db.tx(
      async (q) => {
        const u = (await findUser(q, 'id', user.id))!;
        if (u.password_hash) {
          if (!b.currentPassword || !(await ctx.d.hasher.verify(u.password_hash, b.currentPassword))) throw E.forbidden('Your current password is not right', 'wrong_password');
        }
        await q.query('update users set password_hash = $2, token_version = token_version + 1 where id = $1', [u.id, hash]);
        await revokeAll(q, u.id);
        if (!b.keepAiConnections) await revokeAi(q, u.id);
        await ctx.audit(q, u.id, 'password_changed', req);
        return startSession(q, { ...u, token_version: Number(u.token_version) + 1 }, b);
      },
      { privileged: true },
    );
    // Other devices' live sockets close now (their sessions already ended); this device reconnects with its new session.
    ctx.endSessions(user.id);
    return session;
  });

  app.get('/v1/auth/devices', async (req) => {
    const user = await ctx.authenticate(req);
    const r = await ctx.db.tx(
      (q) => q.query(`select device_id, platform, name, created_at, last_seen_at, printer_name, printer_state, auto_print from devices where user_id = $1 order by last_seen_at desc limit 50`, [user.id]),
      { userId: user.id },
    );
    const online = ctx.streams.deviceIds(user.id);
    return {
      devices: r.rows.map((d: any) => ({ online: online.has(d.device_id), printer: d.printer_name ? { name: d.printer_name, state: d.printer_state ?? 'ready' } : null, auto: d.auto_print, deviceId: d.device_id, platform: d.platform, name: d.name, createdAt: new Date(d.created_at).getTime(), lastSeenAt: new Date(d.last_seen_at).getTime() })),
    };
  });

  /** Signs every other device out at once (their access ends now, not when their token runs out) and gives this one a new session. */
  app.post('/v1/auth/devices/sign-out-others', async (req) => {
    const user = await ctx.authenticate(req);
    const b = parse(strict({ ...device }), req.body);
    await ctx.limiter.enforce(`others:u:${user.id}`, 10, 900);
    const session = await ctx.db.tx(
      async (q) => {
        await q.query('update users set token_version = token_version + 1 where id = $1', [user.id]);
        await revokeAll(q, user.id);
        await q.query('delete from devices where user_id = $1 and device_id <> $2', [user.id, b.deviceId]);
        await ctx.audit(q, user.id, 'others_signed_out', req);
        return startSession(q, (await findUser(q, 'id', user.id))!, b);
      },
      { privileged: true },
    );
    ctx.endSessions(user.id);
    return session;
  });

  /** What happened to this account lately, for its owner: sign-ins, password changes, devices signed out. */
  app.get('/v1/auth/activity', async (req) => {
    const user = await ctx.authenticate(req);
    ctx.memLimit(`activity:${user.id}`, 60, 60_000);
    const r = await ctx.db.tx(
      (q) => q.query<{ action: string; user_agent: string | null; created_at: Date }>('select action, user_agent, created_at from audit_log where user_id = $1 and action = any($2) order by created_at desc limit 20', [user.id, SHOWN_ACTIVITY]),
      { privileged: true },
    );
    return { activity: r.rows.map((a) => ({ action: a.action, userAgent: a.user_agent, at: new Date(a.created_at).getTime() })) };
  });

  app.delete('/v1/auth/devices/:deviceId', async (req, reply) => {
    const user = await ctx.authenticate(req);
    const { deviceId } = parse(strict({ deviceId: z.string().regex(DEVICE_ID) }), req.params);
    await ctx.db.tx(
      async (q) => {
        await q.query('update refresh_tokens set revoked_at = now() where user_id = $1 and device_id = $2 and revoked_at is null', [user.id, deviceId]);
        await q.query('delete from devices where user_id = $1 and device_id = $2', [user.id, deviceId]);
        await ctx.audit(q, user.id, 'device_revoked', req);
      },
      { userId: user.id },
    );
    ctx.streams.closeDevice(user.id, deviceId);
    ctx.streams.tell(user.id, deviceId);
    return reply.status(204).send();
  });
}
