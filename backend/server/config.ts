import { createHmac } from 'node:crypto';

export type Env = Record<string, string | undefined>;

export interface Config {
  nodeEnv: 'development' | 'test' | 'production';
  host: string;
  port: number;
  databaseUrl?: string; // pooled (PgBouncer) connection: the API
  /** Connections this process keeps to the pooled database (Neon's pooler takes thousands). */
  dbPoolMax: number;
  databaseUrlDirect?: string; // direct connection: migrations, LISTEN/NOTIFY, the worker's advisory locks
  jwtKeys: { kid: string; secret: string }[]; // first key signs, all keys verify (rotation)
  otpPepper: string;
  spaces?: { endpoint: string; region: string; bucket: string; key: string; secret: string };
  googleClientIds: string[];
  resendApiKey?: string;
  /** SMTP instead of Resend (Gmail / Google Workspace / any provider). Used when SMTP_HOST is set. */
  smtp?: { host: string; port: number; secure: boolean; user?: string; pass?: string };
  emailFrom: string;
  /** Which mail service sends: 'smtp' when SMTP_HOST is set, else 'resend'. EMAIL_PROVIDER=resend|smtp overrides. */
  emailProvider: 'smtp' | 'resend';
  /** Optional Reply-To for transactional mail (e.g. your support inbox). */
  emailReplyTo?: string;
  /** Email the account owner when a new device signs in (default: on in production). */
  newDeviceAlerts: boolean;
  smsProvider: 'console' | 'msg91';
  msg91AuthKey?: string;
  msg91TemplateId?: string;
  msg91Api: 'flow' | 'otp';
  corsOrigins: string[];
  /** Create account needs a mobile number too (when SMS works). On in production; SIGNUP_PHONE=false turns it off. */
  signupPhone: boolean;
  publicApiUrl: string;
  /** The website (consent page for AI connections, Studio links in AI answers). Origin, no trailing slash. */
  websiteUrl: string;
  /** Number of proxies in front of the app whose X-Forwarded-For entry is trusted (0 = none). */
  trustProxy: number;
  /**
   * The header the hosting platform puts the real client IP in (read only when trustProxy > 0). Default in
   * production behind a proxy: `do-connecting-ip` (DigitalOcean App Platform). CLIENT_IP_HEADER=none turns it off.
   */
  clientIpHeader?: string;
  /** Phone sign-in codes: global SMS budgets (all numbers together) and per-number / per-IP caps. */
  sms: { dailyBudget: number; hourlyBudget: number; perNumberDaily: number; perNumberCooldownSec: number; perIpDaily: number };
  /** Sign-in / reset emails: global daily budget (Gmail SMTP caps a day's recipients). 0 = no budget. */
  emailDailyBudget: number;
  /** Optional https webhook (Slack / Discord / any JSON receiver) that gets operational alerts. Never carries user data. */
  alertWebhookUrl?: string;
  /**
   * How long an authenticated user (plan, token version) is reused without asking the database again, per API
   * instance. Sign-out-everywhere, password changes and account deletion clear it at once on this instance.
   * Default 15 s (0 in tests).
   */
  authCacheMs: number;
  hubMode: 'memory' | 'pg';
  devAuth: boolean;
  accountDeleteGraceHours: number;
  workerIntervalSeconds: number;
  /** AES-256-GCM key for users' own AI keys (Seznik Assistant). Unset: the assistant is off. */
  assistantKeySecret?: Buffer;
  /** Selling Professional on the website. Set only when both Razorpay keys and the webhook secret are there. */
  billing?: { keyId: string; keySecret: string; webhookSecret: string };
  argon2: { memoryCost: number; timeCost: number };
  limits: {
    accessTtlSec: number;
    refreshTtlSec: number;
    otpTtlSec: number;
    ticketTtlSec: number;
    maxStreamsPerUser: number;
  };
}

const list = (v?: string): string[] => (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const bool = (v?: string): boolean => v === '1' || v === 'true';
const int = (v: string | undefined, d: number): number => {
  const n = Number(v);
  return v !== undefined && v !== '' && Number.isFinite(n) ? Math.trunc(n) : d;
};

/** Reads and validates the environment once at boot. In production a missing or weak value stops the server. */
export function loadConfig(env: Env = process.env): Config {
  const nodeEnv = (['development', 'test', 'production'].includes(env.NODE_ENV ?? '') ? env.NODE_ENV : 'development') as Config['nodeEnv'];
  const prod = nodeEnv === 'production';
  const problems: string[] = [];

  // JWT_KEYS="kid1:secret1,kid2:secret2" (first signs). JWT_SECRET is a one-key shorthand.
  let jwtKeys = list(env.JWT_KEYS).map((p) => {
    const i = p.indexOf(':');
    return { kid: p.slice(0, i), secret: p.slice(i + 1) };
  });
  if (!jwtKeys.length && env.JWT_SECRET) jwtKeys = [{ kid: 'k1', secret: env.JWT_SECRET }];
  if (!jwtKeys.length && !prod) jwtKeys = [{ kid: 'dev', secret: 'dev-only-secret-dev-only-secret-dev-only!' }];
  for (const k of jwtKeys) if (!k.kid || k.secret.length < 32) problems.push('JWT_KEYS entries must be "kid:secret" with a secret of at least 32 characters');
  if (!jwtKeys.length) problems.push('JWT_KEYS (or JWT_SECRET) is required');

  const spaces =
    env.SPACES_ENDPOINT && env.SPACES_BUCKET && env.SPACES_KEY && env.SPACES_SECRET
      ? { endpoint: env.SPACES_ENDPOINT, region: env.SPACES_REGION || 'blr1', bucket: env.SPACES_BUCKET, key: env.SPACES_KEY, secret: env.SPACES_SECRET }
      : undefined;

  const cfg: Config = {
    nodeEnv,
    host: env.HOST || (prod ? '0.0.0.0' : '127.0.0.1'),
    port: int(env.PORT, 8080),
    databaseUrl: env.DATABASE_URL || undefined,
    dbPoolMax: Math.max(2, Math.min(100, int(env.DB_POOL_MAX, 20))),
    databaseUrlDirect: env.DATABASE_URL_DIRECT || env.DATABASE_URL || undefined,
    jwtKeys,
    // Its own secret when set; otherwise derived, so the key that signs sessions is never used directly for codes.
    otpPepper: env.OTP_PEPPER || (jwtKeys[0] ? createHmac('sha256', jwtKeys[0].secret).update('seznik-otp-pepper').digest('hex') : ''),
    spaces,
    googleClientIds: list(env.GOOGLE_CLIENT_IDS || env.GOOGLE_CLIENT_ID),
    resendApiKey: env.RESEND_API_KEY || undefined,
    smtp: env.SMTP_HOST
      ? {
          host: env.SMTP_HOST,
          port: Number(env.SMTP_PORT || 465),
          secure: env.SMTP_SECURE !== undefined ? bool(env.SMTP_SECURE) : Number(env.SMTP_PORT || 465) === 465,
          user: env.SMTP_USER || undefined,
          pass: env.SMTP_PASS || undefined,
        }
      : undefined,
    emailFrom: env.EMAIL_FROM || 'Seznik A4 <no-reply@example.com>',
    emailProvider: env.EMAIL_PROVIDER === 'resend' ? 'resend' : env.EMAIL_PROVIDER === 'smtp' ? 'smtp' : env.SMTP_HOST ? 'smtp' : 'resend',
    emailReplyTo: env.EMAIL_REPLY_TO || undefined,
    newDeviceAlerts: env.NEW_DEVICE_ALERTS !== undefined ? bool(env.NEW_DEVICE_ALERTS) : prod,
    smsProvider: env.SMS_PROVIDER === 'msg91' ? 'msg91' : 'console',
    msg91AuthKey: env.MSG91_AUTH_KEY || undefined,
    msg91TemplateId: env.MSG91_TEMPLATE_ID || undefined,
    msg91Api: env.MSG91_API === 'otp' ? 'otp' : 'flow',
    // A page on somebody's own computer never gets to call the live API, even if a test address is left in the setting.
    corsOrigins: list(env.CORS_ORIGINS).filter((o) => !prod || !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(o)),
    signupPhone: env.SIGNUP_PHONE !== undefined ? bool(env.SIGNUP_PHONE) : prod,
    publicApiUrl: (env.PUBLIC_API_URL || `http://127.0.0.1:${int(env.PORT, 8080)}`).replace(/\/+$/, ''),
    websiteUrl: (env.WEBSITE_URL || 'https://a4.seznik.in').replace(/\/+$/, ''),
    trustProxy: env.TRUST_PROXY === 'true' ? 1 : Math.max(0, int(env.TRUST_PROXY, 0)),
    clientIpHeader: undefined,
    sms: {
      dailyBudget: Math.max(0, int(env.SMS_DAILY_BUDGET, 300)),
      hourlyBudget: Math.max(0, int(env.SMS_HOURLY_BUDGET, 0)),
      perNumberDaily: Math.max(1, int(env.SMS_PER_NUMBER_DAILY, 8)),
      perNumberCooldownSec: Math.max(0, int(env.SMS_COOLDOWN_SECONDS, 60)),
      perIpDaily: Math.max(1, int(env.SMS_PER_IP_DAILY, 20)),
    },
    emailDailyBudget: Math.max(0, int(env.EMAIL_DAILY_BUDGET, 0)),
    alertWebhookUrl: env.ALERT_WEBHOOK_URL || undefined,
    authCacheMs: Math.max(0, Math.min(60_000, int(env.AUTH_CACHE_MS, nodeEnv === 'test' ? 0 : 15_000))),
    hubMode: env.HUB_MODE === 'pg' ? 'pg' : 'memory',
    devAuth: bool(env.DEV_AUTH),
    accountDeleteGraceHours: Math.max(0, int(env.ACCOUNT_DELETE_GRACE_HOURS, 0)),
    workerIntervalSeconds: Math.max(30, int(env.WORKER_INTERVAL_SECONDS, 900)),
    assistantKeySecret: undefined,
    argon2: { memoryCost: int(env.ARGON2_MEMORY_KIB, 19456), timeCost: int(env.ARGON2_TIME_COST, 2) },
    limits: { accessTtlSec: 900, refreshTtlSec: 60 * 24 * 3600, otpTtlSec: 600, ticketTtlSec: 60, maxStreamsPerUser: 8 },
  };

  // Hourly SMS budget: a quarter of the daily one unless set (stops one burst from using up the whole day).
  if (!cfg.sms.hourlyBudget) cfg.sms.hourlyBudget = Math.max(10, Math.ceil(cfg.sms.dailyBudget / 4));
  // Gmail / Google Workspace SMTP stops sending for a day after ~500 / ~2,000 recipients (and may suspend the
  // account). Unless EMAIL_DAILY_BUDGET is set, stay under Gmail's consumer cap so attackers cannot burn it.
  if (env.EMAIL_DAILY_BUDGET === undefined && cfg.emailProvider === 'smtp' && cfg.smtp && /(^|\.)gmail\.com$/i.test(cfg.smtp.host)) cfg.emailDailyBudget = 450;
  if (cfg.alertWebhookUrl && !/^https:\/\/[^\s]+$/.test(cfg.alertWebhookUrl)) problems.push('ALERT_WEBHOOK_URL must be an https URL');
  const ipHeader = (env.CLIENT_IP_HEADER ?? '').trim().toLowerCase();
  if (ipHeader === 'none' || ipHeader === 'off') cfg.clientIpHeader = undefined;
  else if (ipHeader) {
    if (/^[a-z0-9-]{1,64}$/.test(ipHeader)) cfg.clientIpHeader = ipHeader;
    else problems.push('CLIENT_IP_HEADER must be a header name such as do-connecting-ip (or none)');
  } else if (prod && cfg.trustProxy > 0) cfg.clientIpHeader = 'do-connecting-ip';

  // ASSISTANT_KEY_SECRET: base64 of exactly 32 random bytes. Generate: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
  const aks = (env.ASSISTANT_KEY_SECRET ?? '').trim();
  if (aks) {
    const raw = /^[A-Za-z0-9+/]+={0,2}$/.test(aks) ? Buffer.from(aks, 'base64') : Buffer.alloc(0);
    if (raw.length === 32) cfg.assistantKeySecret = raw;
    else problems.push('ASSISTANT_KEY_SECRET must be base64 of exactly 32 random bytes (or unset to turn the assistant off)');
  }

  // Professional on the website (prices: shared/plan.ts): everything or nothing, so a half-filled setting never takes money it cannot confirm.
  const bill = [env.RAZORPAY_KEY_ID, env.RAZORPAY_KEY_SECRET, env.RAZORPAY_WEBHOOK_SECRET].map((v) => (v ?? '').trim());
  if (bill.every(Boolean)) cfg.billing = { keyId: bill[0], keySecret: bill[1], webhookSecret: bill[2] };

  if (cfg.devAuth && nodeEnv !== 'development') problems.push('DEV_AUTH is only allowed when NODE_ENV=development');
  if (prod) {
    if (!cfg.databaseUrl) problems.push('DATABASE_URL (pooled Neon connection) is required');
    if (!cfg.spaces) problems.push('SPACES_ENDPOINT, SPACES_BUCKET, SPACES_KEY and SPACES_SECRET are required');
    if (!cfg.corsOrigins.length) problems.push('CORS_ORIGINS is required (comma-separated website origins)');
    if (!cfg.resendApiKey && !cfg.smtp) problems.push('Email is required for sign-in codes: set SMTP_HOST/SMTP_USER/SMTP_PASS (Gmail, Workspace, any SMTP) or RESEND_API_KEY');
    if (cfg.emailProvider === 'resend' && !cfg.resendApiKey) problems.push('EMAIL_PROVIDER=resend needs RESEND_API_KEY');
    if (cfg.emailProvider === 'smtp' && !cfg.smtp) problems.push('EMAIL_PROVIDER=smtp needs SMTP_HOST');
    if (cfg.smtp && (!cfg.smtp.user || !cfg.smtp.pass)) problems.push('SMTP_USER and SMTP_PASS are required with SMTP_HOST');
    if (cfg.hubMode === 'pg' && !cfg.databaseUrlDirect) problems.push('HUB_MODE=pg needs DATABASE_URL_DIRECT');
    if (!env.PUBLIC_API_URL) problems.push('PUBLIC_API_URL is required');
    if (cfg.argon2.memoryCost < 19456) problems.push('ARGON2_MEMORY_KIB must be at least 19456 in production');
    if (env.PUBLIC_API_URL && !/^https:\/\/[^/]+$/.test(cfg.publicApiUrl)) problems.push('PUBLIC_API_URL must be an https origin with no path, e.g. https://api.yourdomain.in');
    if (!/^https:\/\/[^/\s]+$/.test(cfg.websiteUrl)) problems.push('WEBSITE_URL must be an https origin with no path, e.g. https://yourdomain.in');
    for (const o of cfg.corsOrigins) {
      if (!/^https?:\/\/[^/\s]+$/.test(o)) problems.push(`CORS_ORIGINS entry "${o}" must be an origin like https://yourdomain.in (no path, no trailing slash)`);
    }
    if (/@example\.com/i.test(cfg.emailFrom)) problems.push('EMAIL_FROM must use your own verified sending domain, e.g. "Seznik A4 <no-reply@yourdomain.in>"');
    if (/CHANGE_ME/.test([env.DATABASE_URL, env.DATABASE_URL_DIRECT, env.JWT_KEYS, env.SPACES_KEY, env.SPACES_SECRET, env.RESEND_API_KEY, env.SMTP_PASS].join(' '))) {
      problems.push('A secret still contains the CHANGE_ME placeholder');
    }
    if (cfg.databaseUrl && /neondb_owner/.test(cfg.databaseUrl)) problems.push('DATABASE_URL must use the seznik_app role, not the owner (owners bypass row level security)');
  }
  if (cfg.smsProvider === 'msg91' && (!cfg.msg91AuthKey || !cfg.msg91TemplateId)) problems.push('SMS_PROVIDER=msg91 needs MSG91_AUTH_KEY and MSG91_TEMPLATE_ID');
  if (problems.length) throw new Error('Invalid configuration:\n - ' + [...new Set(problems)].join('\n - '));
  return cfg;
}
