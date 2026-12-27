import { randomUUID } from 'node:crypto';
import { createArgon2Hasher } from './adapters/hasher';
import { createGoogleVerifier } from './adapters/google';
import { MemoryHub, PgHub } from './adapters/hub';
import { ResendEmail, SmtpEmail } from './adapters/email';
import { ConsoleSms, DisabledSms, Msg91Sms } from './adapters/sms';
import { createSpacesStore } from './adapters/objectstore';
import type { Config } from './config';
import { Ctx, type Deps } from './context';
import { createPgDb } from './db';
import type { Hub } from './ports';
import { randomToken } from './util';

export const realClock = { now: () => Date.now() };
export const realIds = { uuid: () => randomUUID(), token: (n = 32) => randomToken(n) };

/** Production wiring: Neon (pooled), Spaces, Resend, Google JWKS. Used by the API and the worker. */
export async function buildProdDeps(cfg: Config): Promise<{ deps: Deps; close: () => Promise<void> }> {
  if (!cfg.databaseUrl) throw new Error('DATABASE_URL is required');
  if (!cfg.spaces) throw new Error('Spaces settings are required');
  const db = await createPgDb(cfg.databaseUrl, { max: cfg.dbPoolMax });
  let hub: Hub = new MemoryHub();
  if (cfg.hubMode === 'pg') {
    const { Client } = await import('pg');
    const pg = new PgHub(db, () => new Client({ connectionString: cfg.databaseUrlDirect }) as any, (e: any) => console.error(JSON.stringify({ msg: 'hub listener error', code: e?.code })));
    await pg.start();
    hub = pg;
  }
  const deps: Deps = {
    config: cfg,
    db,
    clock: realClock,
    ids: realIds,
    // A transactional service on your own domain (Resend; set EMAIL_PROVIDER=resend + RESEND_API_KEY) has no
    // Gmail daily cap and better deliverability; any SMTP server (SES, Postmark, Zoho, Gmail) works through SMTP_*.
    email:
      cfg.emailProvider === 'smtp' && cfg.smtp
        ? new SmtpEmail(cfg.smtp, cfg.emailFrom, cfg.emailReplyTo)
        : new ResendEmail(cfg.resendApiKey!, cfg.emailFrom, fetch, cfg.emailReplyTo),
    // Phone sign-in only when MSG91 is configured (needs DLT registration in India); otherwise it is hidden.
    sms:
      cfg.smsProvider === 'msg91' && cfg.msg91AuthKey && cfg.msg91TemplateId
        ? new Msg91Sms(cfg.msg91AuthKey, cfg.msg91TemplateId, fetch, cfg.msg91Api)
        : cfg.nodeEnv === 'production'
          ? new DisabledSms()
          : new ConsoleSms(true),
    store: await createSpacesStore(cfg.spaces),
    google: createGoogleVerifier(cfg.googleClientIds),
    hub,
    hasher: await createArgon2Hasher(cfg.argon2),
  };
  return { deps, close: async () => { await hub.close(); await db.close(); } };
}

export async function buildProdCtx(cfg: Config) {
  const { deps, close } = await buildProdDeps(cfg);
  return { ctx: new Ctx(deps), close };
}
