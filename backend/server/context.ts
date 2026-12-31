import type { FastifyRequest } from 'fastify';
import type { Config } from './config';
import type { Db, Queryable } from './db';
import { E } from './errors';
import type { MemoryStore } from './adapters/objectstore';
import type { ProviderAdapter, ProviderId } from './assistant/providers/types';
import type { Clock, EmailMessage, EmailSender, GoogleVerifier, Hub, Ids, ObjectStore, PasswordHasher, SmsSender } from './ports';
import { RateLimiter } from './ratelimit';
import { StreamRegistry } from './streams';
import { TokenService } from './tokens';
import { uuidFromName } from './util';
import { clientIp, ipKey } from './clientip';

export interface Deps {
  config: Config;
  db: Db;
  clock: Clock;
  ids: Ids;
  email: EmailSender;
  sms: SmsSender;
  store: ObjectStore;
  google: GoogleVerifier;
  hub: Hub;
  hasher: PasswordHasher;
  /** Dev server only: enables /dev/* routes (mail outbox, set plan, in-memory blob upload). */
  dev?: { emails: EmailMessage[]; sms: { to: string; text: string }[]; store: MemoryStore };
  /** Tests only: replace a Seznik Assistant provider adapter (the real ones call the user's AI provider). */
  assistantProviders?: Partial<Record<ProviderId, ProviderAdapter>>;
  /** Tests only: answers instead of Razorpay. */
  paymentFetch?: typeof fetch;
}

export interface PlanLimits { sync: boolean; storage_bytes: number; items: number; devices: number; assistant_messages_month?: number; far_prints_per_month?: number }

export interface AuthUser {
  id: string;
  email: string | null;
  phone: string | null;
  createdAt: Date;
  /** The plan that applies right now (a lapsed paid plan counts as 'free'). */
  plan: string;
  rawPlan: string;
  quotaBytes: number;
  limits: PlanLimits;
}

export class Ctx {
  readonly tokens: TokenService;
  readonly limiter: RateLimiter;
  readonly streams: StreamRegistry;
  private pending = new Set<Promise<unknown>>();
  private plansCache?: { at: number; plans: Map<string, PlanLimits> };
  private devUsers = new Set<string>();
  logError: (e: unknown, msg: string) => void = () => {};
  /** Structured log lines (set by buildApp to the Fastify logger; the worker logs JSON to stdout). */
  logWarn: (data: Record<string, unknown>, msg: string) => void = (data, msg) => console.warn(JSON.stringify({ level: 'warn', msg, ...data }));
  private alerted = new Map<string, number>();
  /** Alerts sent (tests read this). */
  readonly alerts: { kind: string; details: Record<string, string | number> }[] = [];

  constructor(readonly d: Deps) {
    this.tokens = new TokenService(d.config.jwtKeys, d.clock, d.config.limits.accessTtlSec);
    this.limiter = new RateLimiter(d.db, d.clock);
    this.streams = new StreamRegistry(this);
  }

  get db() { return this.d.db; }
  /** The real client address (see clientip.ts): use this, never `req.ip`. */
  ip(req: FastifyRequest): string {
    return clientIp(req, this.d.config.clientIpHeader, this.d.config.trustProxy);
  }
  /** What per-IP rate limits count under (an IPv6 address counts as its /64). */
  ipKey(req: FastifyRequest): string {
    return ipKey(this.ip(req));
  }
  get cfg() { return this.d.config; }
  now() { return this.d.clock.now(); }

  /** Runs work after the response is sent (email/SMS), so reply timing never reveals whether an account exists. */
  defer(work: () => Promise<unknown>) {
    const p = work().catch((e) => this.logError(e, 'deferred job failed'));
    this.pending.add(p);
    void p.finally(() => this.pending.delete(p));
  }
  /**
   * Something an operator must hear about (SMS budget nearly used, email or SMS provider failing, files that could
   * not be deleted). Always logged with `alert: <kind>` so a log drain can match it; also POSTed to
   * ALERT_WEBHOOK_URL when set, at most once per kind every 10 minutes. `details` must never hold user data
   * (no phone numbers, emails, codes or tokens): counts and short reasons only.
   */
  alert(kind: string, details: Record<string, string | number> = {}) {
    this.logWarn({ alert: kind, ...details }, `ALERT ${kind}`);
    if (this.alerts.length < 100) this.alerts.push({ kind, details });
    const url = this.cfg.alertWebhookUrl;
    if (!url) return;
    const now = this.now();
    if ((this.alerted.get(kind) ?? 0) > now - 10 * 60_000) return;
    this.alerted.set(kind, now);
    const text = `[Seznik A4 API] ${kind}${Object.keys(details).length ? ': ' + Object.entries(details).map(([k, v]) => `${k}=${v}`).join(', ') : ''}`;
    this.defer(async () => {
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, content: text, kind, details }), signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw Object.assign(new Error('alert webhook failed'), { code: `http_${res.status}` });
    });
  }

  /** Set by the payment routes: ends a person's autopay at once. Throws when Razorpay cannot be asked. */
  stopAutopay: (userId: string) => Promise<void> = async () => {};

  private failures = new Map<string, number[]>();
  /** A sign-in code (or other mail) could not be sent: alert when 3 or more fail within 5 minutes. */
  noteSendFailure(channel: string, reason?: string) {
    const now = this.now();
    const list = (this.failures.get(channel) ?? []).filter((t) => t > now - 5 * 60_000);
    list.push(now);
    this.failures.set(channel, list);
    this.logWarn({ channel, reason: reason?.slice(0, 80) }, 'send failed');
    if (list.length >= 3) this.alert(`${channel}_send_failing`, { failuresIn5Min: list.length, ...(reason ? { lastReason: reason.slice(0, 80) } : {}) });
  }

  private memHits = new Map<string, { n: number; reset: number }>();
  /** Cheap per-instance limiter for read-heavy routes (no database write per request). */
  memLimit(key: string, max: number, windowMs: number) {
    const now = this.now();
    if (this.memHits.size > 20_000) this.memHits.clear();
    let h = this.memHits.get(key);
    if (!h || h.reset <= now) this.memHits.set(key, (h = { n: 0, reset: now + windowMs }));
    if (++h.n > max) throw E.rateLimited((h.reset - now) / 1000, max, (h.reset - now) / 1000);
  }
  async idle() {
    while (this.pending.size) await Promise.all([...this.pending]);
  }

  async plans(q: Queryable = this.db): Promise<Map<string, PlanLimits>> {
    const c = this.plansCache;
    if (c && this.now() - c.at < 60_000) return c.plans;
    const r = await q.query<{ id: string; limits: PlanLimits }>('select id, limits from plans');
    const plans = new Map(r.rows.map((p) => [p.id, p.limits]));
    this.plansCache = { at: this.now(), plans };
    return plans;
  }

  async loadUser(q: Queryable, id: string, tokenVersion?: number): Promise<AuthUser | null> {
    const r = await q.query(
      `select id, email, phone, plan, plan_expires_at, token_version, storage_quota_bytes, created_at
         from users where id = $1 and deleted_at is null`,
      [id],
    );
    const u = r.rows[0];
    if (!u || (tokenVersion !== undefined && Number(u.token_version) !== tokenVersion)) return null;
    const plans = await this.plans(q);
    const live = u.plan !== 'free' && (!u.plan_expires_at || new Date(u.plan_expires_at).getTime() > this.now());
    const plan = live ? u.plan : 'free';
    return {
      id: u.id,
      email: u.email ?? null,
      phone: u.phone ?? null,
      createdAt: new Date(u.created_at),
      plan,
      rawPlan: u.plan,
      quotaBytes: Number(u.storage_quota_bytes),
      limits: plans.get(plan) ?? { sync: false, storage_bytes: 0, items: 0, devices: 1 },
    };
  }

  /** Bearer token -> user. Plan and token version come from the database on every request. */
  async authenticate(req: FastifyRequest): Promise<AuthUser> {
    const m = /^Bearer (.{1,4096})$/i.exec(req.headers.authorization ?? '');
    if (!m) throw E.unauthorized();
    const token = m[1];
    if (this.cfg.devAuth && this.cfg.nodeEnv === 'development' && token.startsWith('dev-')) return this.devUser(token.slice(4));
    const claims = await this.tokens.verify(token);
    const ttl = this.cfg.authCacheMs;
    const hit = ttl > 0 ? this.userCache.get(claims.sub) : undefined;
    if (hit && hit.tv === claims.tv && this.now() - hit.at < ttl) return hit.user;
    // `users` and `plans` have no row level security: one plain query, no transaction round trips.
    const user = await this.loadUser(this.db, claims.sub, claims.tv);
    if (!user) throw E.unauthorized('Your session is not valid. Sign in again.');
    if (ttl > 0) {
      if (this.userCache.size > 5000) this.userCache.clear();
      this.userCache.set(claims.sub, { at: this.now(), tv: claims.tv, user });
    }
    return user;
  }

  private userCache = new Map<string, { at: number; tv: number; user: AuthUser }>();
  /** Signed out everywhere / password changed / account deleted: forget the cached user, close live sockets. */
  endSessions(userId: string) {
    this.forgetUser(userId);
    this.streams.closeUser(userId);
  }
  /** The account changed (signed out everywhere, password, plan, deleted): the next request reads it again. */
  forgetUser(userId: string) {
    this.userCache.delete(userId);
  }

  /** The old dev server's `Bearer dev-<name>` shortcut. Only reachable with NODE_ENV=development and DEV_AUTH=1. */
  private async devUser(name: string): Promise<AuthUser> {
    if (!/^[a-z0-9_-]{1,32}$/i.test(name)) throw E.unauthorized();
    const id = uuidFromName(name.toLowerCase());
    if (!this.devUsers.has(id)) {
      await this.db.tx(
        async (q) => {
          await q.query(
            `insert into users (id, email, email_verified_at, plan, storage_quota_bytes) values ($1, $2, now(), 'plus', 209715200)
             on conflict (id) do nothing`,
            [id, `${name.toLowerCase()}@dev.local`],
          );
          await q.query('insert into user_sync (user_id) values ($1) on conflict do nothing', [id]);
        },
        { privileged: true },
      );
      this.devUsers.add(id);
    }
    const u = await this.db.tx((q) => this.loadUser(q, id), { userId: id });
    if (!u) throw E.unauthorized();
    return u;
  }

  async audit(q: Queryable, userId: string | null, action: string, req?: FastifyRequest) {
    await q.query('insert into audit_log (user_id, action, ip, user_agent) values ($1, $2, $3, $4)', [
      userId,
      action,
      req && /^[0-9a-f:.]+$/i.test(this.ip(req)) ? this.ip(req) : null,
      String(req?.headers['user-agent'] ?? '').slice(0, 200) || null,
    ]);
  }

  /** Sets the plan and the matching storage quota (payment webhooks and the dev route use this). */
  async setPlan(q: Queryable, userId: string, plan: string, expires: Date | null) {
    this.forgetUser(userId);
    const plans = await this.plans(q);
    const l = plans.get(plan);
    if (!l) throw E.badRequest('Unknown plan');
    await q.query('update users set plan = $2, plan_expires_at = $3, storage_quota_bytes = $4 where id = $1', [
      userId,
      plan,
      expires,
      plan === 'free' ? 104857600 : l.storage_bytes,
    ]);
  }
}
