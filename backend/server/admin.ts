/**
 * Small operator commands until payments exist. Uses the DIRECT (owner) connection, so run it only from a trusted
 * shell: locally with the production env, or in the DigitalOcean console of the `api` component.
 *
 *   node dist/server/admin.js set-plan <account> <free|plus|business> [days]   # days omitted = no expiry
 *   node dist/server/admin.js show <account>
 *   node dist/server/admin.js stats
 * <account> is an email address, a phone number (+91...) or the account id: phone sign-ups have no email.
 * (locally: npx tsx server/admin.ts ...)
 */
import { loadConfig } from './config';
import { PLANS } from './shared/plan';
import { accountWhere } from './util';

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  const cfg = loadConfig({ ...process.env, NODE_ENV: process.env.NODE_ENV || 'production' });
  const url = cfg.databaseUrlDirect;
  if (!url) throw new Error('DATABASE_URL_DIRECT is required');
  const { Client } = await import('pg');
  const c = new Client({ connectionString: url });
  await c.connect();
  try {
    if (cmd === 'set-plan') {
      const [who, plan, days] = args;
      if (days !== undefined && !(Number(days) > 0)) throw new Error('days must be a number above 0');
      if (!who || !(PLANS as readonly string[]).includes(plan ?? '')) throw new Error('usage: set-plan <email|phone|id> <free|plus|business> [days]');
      const p = await c.query<{ limits: { storage_bytes: number } }>('select limits from plans where id = $1', [plan]);
      if (!p.rows[0]) throw new Error(`plan ${plan} is not in the plans table (run migrations)`);
      const expires = days ? new Date(Date.now() + Number(days) * 86_400_000) : null;
      const quota = plan === 'free' ? 104857600 : Number(p.rows[0].limits.storage_bytes);
      const w = accountWhere(who);
      const r = await c.query(
        `with u as (update users set plan = $2, plan_expires_at = $3, storage_quota_bytes = $4 where ${w.sql} and deleted_at is null returning id)
         insert into audit_log (user_id, action) select id, $5 from u returning user_id`,
        [w.value, plan, expires, quota, `plan_set_${plan}`],
      );
      if (!r.rowCount) throw new Error('no such account');
      console.log(`ok: ${who} is now on ${plan}${expires ? ` until ${expires.toISOString()}` : ''}. The apps pick it up on their next token refresh (within 15 minutes) or sign-in.`);
    } else if (cmd === 'show') {
      const w = accountWhere(args[0] ?? '');
      const r = await c.query(
        `select u.id, u.email, u.phone, u.plan, u.plan_expires_at, u.created_at, s.items_count, s.items_bytes, s.blobs_bytes,
                (select count(*) from devices d where d.user_id = u.id) as devices
           from users u left join user_sync s on s.user_id = u.id where ${w.sql.replace(/^(lower\()?/, '$1u.')}`,
        [w.value],
      );
      console.log(r.rows[0] ?? 'no such account');
    } else if (cmd === 'stats') {
      const r = await c.query(
        `select (select count(*) from users where deleted_at is null) as users,
                (select count(*) from users where plan <> 'free' and deleted_at is null) as paying,
                (select count(*) from devices) as devices,
                (select count(*) from items where deleted = false) as items,
                (select coalesce(sum(size_bytes), 0) from blobs) as blob_bytes`,
      );
      console.log(r.rows[0]);
    } else {
      console.log('commands: set-plan <email|phone|id> <plan> [days] | show <email|phone|id> | stats');
    }
  } finally {
    await c.end();
  }
}

main().catch((e) => {
  const msg = String(e?.message ?? e);
  console.error(msg.startsWith('Invalid configuration') ? msg : msg.split('\n')[0]);
  process.exit(1);
});
