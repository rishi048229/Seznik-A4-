import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Ctx } from '../context';
import type { Queryable } from '../db';
import { E } from '../errors';
import { newDeviceEmail } from '../emails';
import { sendCode, verifyCode } from '../otp';
import { checkPassword } from '../passwords';
import { DEVICE_ID, normalizeEmail, normalizePhone, sha256, sha256hex } from '../util';
import { parse } from '../validate';

const email = z.string().trim().min(3).max(254).email().transform(normalizeEmail);
const password = z.string().min(1).max(128);
const code = z.string().regex(/^\d{6}$/);
const device = { deviceId: z.string().regex(DEVICE_ID), platform: z.enum(['android', 'ios', 'web']).default('web'), deviceName: z.string().trim().max(60).optional() };
const strict = <T extends z.ZodRawShape>(s: T) => z.object(s).strict();

interface DeviceInfo { deviceId: string; platform: 'android' | 'ios' | 'web'; deviceName?: string }
interface UserRow { id: string; email: string | null; phone: string | null; plan: string; token_version: number; display_name: string | null; password_hash: string | null; email_verified_at: Date | null; phone_verified_at: Date | null }

const USER_COLS = 'id, email, phone, plan, token_version, display_name, password_hash, email_verified_at, phone_verified_at';
const PW_FAIL_WINDOW = 15 * 60;

export async function authRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  let dummy: Promise<string> | undefined;
  const dummyHash = () => (dummy ??= ctx.d.hasher.hash('not-a-real-password-for-timing'));

  const ipLimit = (req: FastifyRequest, bucket = 'auth', max = 60, windowSec = 60) => ctx.limiter.enforce(`${bucket}:ip:${req.ip}`, max, windowSec);

  /** Creates a refresh token + device row and an access token. Runs inside the caller's privileged transaction. */
  async function startSession(q: Queryable, u: Pick<UserRow, 'id' | 'email' | 'phone' | 'plan' | 'token_version' | 'display_name'>, dev: DeviceInfo, familyId?: string) {
    const refresh = ctx.d.ids.token(32);
    const now = ctx.now();
    await q.query(`insert into refresh_tokens (user_id, family_id, device_id, token_hash, expires_at) values ($1, $2, $3, $4, $5)`, [
      u.id,
      familyId ?? ctx.d.ids.uuid(),
      dev.deviceId,
      sha256(refresh),
      new Date(now + ctx.cfg.limits.refreshTtlSec * 1000),
    ]);
    const ins = await q.query<{ inserted: boolean }>(
      `insert into devices (user_id, device_id, platform, name) values ($1, $2, $3, $4)
       on conflict (user_id, device_id) do update set platform = excluded.platform, name = coalesce(excluded.name, devices.name), last_seen_at = now()
       returning (xmax = 0) as inserted`,
      [u.id, dev.deviceId, dev.platform, dev.deviceName ?? null],
    );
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

  const revokeAll = (q: Queryable, userId: string) => q.query('update refresh_tokens set revoked_at = now() where user_id = $1 and revoked_at is null', [userId]);

  async function failLogin(key: string, ip: string) {
    await Promise.all([ctx.limiter.hit(`pwfail:a:${key}`, 10, PW_FAIL_WINDOW), ctx.limiter.hit(`pwfail:i:${ip}`, 50, PW_FAIL_WINDOW)]);
  }
  async function lockedOut(key: string, ip: string) {
    const [a, i] = await Promise.all([ctx.limiter.peek(`pwfail:a:${key}`, PW_FAIL_WINDOW), ctx.limiter.peek(`pwfail:i:${ip}`, PW_FAIL_WINDOW)]);
    if (a >= 10 || i >= 50) throw E.rateLimited(PW_FAIL_WINDOW / 3, 10, PW_FAIL_WINDOW / 3);
  }

  /** Limits OTP sends per target (hashed, so unknown targets count too) and per IP. */
  async function otpSendLimits(req: FastifyRequest, target: string) {
    await ctx.limiter.enforce(`otp:t:${sha256hex(target)}`, 5, 3600);
    await ctx.limiter.enforce(`otp:ip:${req.ip}`, 20, 3600);
  }

  // ---- email + password ------------------------------------------------------------------

  app.post('/v1/auth/signup', async (req, reply) => {
    const b = parse(strict({ email, password, name: z.string().trim().max(80).optional() }), req.body);
    await ipLimit(req, 'signup', 10, 3600);
    checkPassword(b.password, b.email);
    await otpSendLimits(req, b.email);
    const hash = await ctx.d.hasher.hash(b.password); // always computed, so existing and new emails cost the same
    const send = await ctx.db.tx(
      async (q) => {
        const u = await findUser(q, 'email', b.email);
        if (!u) {
          try {
            await createUser(q, { email: b.email, hash, name: b.name });
            return true;
          } catch (e: any) {
            if (e?.code === '23505') return false; // raced with another signup for the same email
            throw e;
          }
        }
        if (!u.email_verified_at) {
          // Latest signup wins on a never-verified account, and verify-email re-checks this password.
          await q.query('update users set password_hash = $2 where id = $1', [u.id, hash]);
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
        return startSession(q, u, b);
      },
      { privileged: true },
    );
  });

  app.post('/v1/auth/login', async (req) => {
    const b = parse(strict({ identifier: z.string().trim().min(3).max(254), password, ...device }), req.body);
    await ipLimit(req, 'login', 60, 60);
    const isEmail = b.identifier.includes('@');
    const ident = isEmail ? normalizeEmail(b.identifier) : normalizePhone(b.identifier);
    const key = sha256hex(ident ?? b.identifier.toLowerCase()).slice(0, 32);
    await lockedOut(key, req.ip);
    const u = ident ? await ctx.db.tx((q) => findUser(q, isEmail ? 'email' : 'phone', ident), { privileged: true }) : undefined;
    const ok = await ctx.d.hasher.verify(u?.password_hash ?? (await dummyHash()), b.password);
    if (!u || !u.password_hash || !ok) {
      await failLogin(key, req.ip);
      throw E.unauthorized('Wrong email, phone number or password');
    }
    if (isEmail ? !u.email_verified_at : !u.phone_verified_at) throw E.forbidden('Verify your email first. We can send the code again.', 'email_not_verified');
    await ctx.limiter.reset(`pwfail:a:${key}`);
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
    await ctx.db.tx(
      async (q) => {
        const u = await findUser(q, 'email', b.email);
        if (!u) return;
        await q.query(
          `update users set password_hash = $2, token_version = token_version + 1, email_verified_at = coalesce(email_verified_at, $3) where id = $1`,
          [u.id, hash, new Date(ctx.now())],
        );
        await revokeAll(q, u.id);
        await ctx.audit(q, u.id, 'password_reset', req);
      },
      { privileged: true },
    );
    await ctx.limiter.reset(`pwfail:a:${sha256hex(b.email).slice(0, 32)}`);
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
    return ctx.db.tx(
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
  });

  // ---- phone OTP -------------------------------------------------------------------------

  app.post('/v1/auth/phone/start', async (req, reply) => {
    const b = parse(strict({ phone: z.string().trim().min(8).max(20) }), req.body);
    const phone = normalizePhone(b.phone);
    if (!phone) throw E.badRequest('Enter a valid mobile number');
    if (!ctx.d.sms.available) throw E.smsNotConfigured();
    await ipLimit(req, 'phone', 10, 3600);
    await otpSendLimits(req, phone);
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
          `select id, user_id, family_id, device_id, expires_at, used_at, revoked_at from refresh_tokens where token_hash = $1 for update`,
          [sha256(b.refreshToken)],
        );
        const t = r.rows[0];
        if (!t || t.revoked_at || new Date(t.expires_at).getTime() <= ctx.now()) return { fail: true as const };
        if (t.used_at || t.device_id !== b.deviceId) {
          // An already-used token (or the right token on the wrong device) means it leaked: kill the whole chain.
          await q.query('update refresh_tokens set revoked_at = now() where family_id = $1 and revoked_at is null', [t.family_id]);
          await ctx.audit(q, t.user_id, t.used_at ? 'refresh_reuse' : 'refresh_wrong_device', req);
          return { fail: true as const };
        }
        const u = await findUser(q, 'id', t.user_id);
        if (!u) return { fail: true as const };
        await q.query('update refresh_tokens set used_at = $2 where id = $1', [t.id, new Date(ctx.now())]);
        const dev = await q.query<{ platform: DeviceInfo['platform']; name: string | null }>('select platform, name from devices where user_id = $1 and device_id = $2', [u.id, b.deviceId]);
        return { fail: false as const, session: await startSession(q, u, { deviceId: b.deviceId, platform: dev.rows[0]?.platform ?? 'web', deviceName: dev.rows[0]?.name ?? undefined }, t.family_id) };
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
        await q.query('delete from devices where user_id = $1', [user.id]);
        await ctx.audit(q, user.id, 'logout_all', req);
      },
      { privileged: true },
    );
    return reply.status(204).send();
  });

  app.post('/v1/auth/change-password', async (req) => {
    const user = await ctx.authenticate(req);
    const b = parse(strict({ currentPassword: password.optional(), newPassword: password, ...device }), req.body);
    await ctx.limiter.enforce(`chpw:u:${user.id}`, 10, 900);
    checkPassword(b.newPassword, user.email, user.phone);
    const hash = await ctx.d.hasher.hash(b.newPassword);
    return ctx.db.tx(
      async (q) => {
        const u = (await findUser(q, 'id', user.id))!;
        if (u.password_hash) {
          if (!b.currentPassword || !(await ctx.d.hasher.verify(u.password_hash, b.currentPassword))) throw E.forbidden('Your current password is not right', 'wrong_password');
        }
        await q.query('update users set password_hash = $2, token_version = token_version + 1 where id = $1', [u.id, hash]);
        await revokeAll(q, u.id);
        await ctx.audit(q, u.id, 'password_changed', req);
        return startSession(q, { ...u, token_version: Number(u.token_version) + 1 }, b);
      },
      { privileged: true },
    );
  });

  app.get('/v1/auth/devices', async (req) => {
    const user = await ctx.authenticate(req);
    const r = await ctx.db.tx(
      (q) => q.query(`select device_id, platform, name, created_at, last_seen_at from devices where user_id = $1 order by last_seen_at desc limit 50`, [user.id]),
      { userId: user.id },
    );
    return {
      devices: r.rows.map((d: any) => ({ deviceId: d.device_id, platform: d.platform, name: d.name, createdAt: new Date(d.created_at).getTime(), lastSeenAt: new Date(d.last_seen_at).getTime() })),
    };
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
    return reply.status(204).send();
  });
}
