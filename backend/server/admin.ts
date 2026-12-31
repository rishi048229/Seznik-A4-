/**
 * Small operator commands until payments exist. Uses the DIRECT (owner) connection, so run it only from a trusted
 * shell: locally with the production env, or in the DigitalOcean console of the `api` component.
 *
 *   node dist/server/admin.js set-plan <account> <free|plus|business> [days]   # days omitted = no expiry
 *   node dist/server/admin.js show <account>
 *   node dist/server/admin.js stats
 *   node dist/server/admin.js add-tester <email> <file>   # a verified Plus account; its password is written to <file>
 * <account> is an email address, a phone number (+91...) or the account id: phone sign-ups have no email.
 * (locally: npx tsx server/admin.ts ...)
 */
import { randomInt } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import { createArgon2Hasher } from './adapters/hasher';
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
    } else if (cmd === 'add-tester') {
      // For store reviewers and testers: signs in with email and password, no code by email or SMS.
      const [email, file] = args;
      if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !file) throw new Error('usage: add-tester <email> <file for the password>');
      const letters = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
      const password = Array.from({ length: 14 }, () => letters[randomInt(letters.length)]).join('');
      const hash = await (await createArgon2Hasher(cfg.argon2)).hash(password);
      // The file first: an account must never exist with a password nobody knows. `wx` refuses to overwrite.
      await writeFile(file, `Email: ${email.toLowerCase()}\nPassword: ${password}\n`, { flag: 'wx', mode: 0o600 });
      try {
        await c.query('begin');
        const r = await c.query<{ id: string }>(
          `insert into users (email, email_verified_at, password_hash, display_name, plan, storage_quota_bytes)
           values ($1, now(), $2, 'App reviewer', 'plus', (select (limits->>'storage_bytes')::bigint from plans where id = 'plus')) returning id`,
          [email.toLowerCase(), hash],
        );
        await c.query('insert into user_sync (user_id) values ($1) on conflict do nothing', [r.rows[0].id]);
        await c.query('insert into audit_log (user_id, action) values ($1, $2)', [r.rows[0].id, 'tester_added']);
        await c.query('commit');
      } catch (e) {
        await c.query('rollback');
        await unlink(file);
        throw (e as { code?: string }).code === '23505' ? new Error('an account with this email already exists') : e;
      }
      console.log(`ok: ${email.toLowerCase()} is a Professional account with no end date. The password is in ${file}`);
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
      console.log('commands: set-plan <email|phone|id> <plan> [days] | show <email|phone|id> | add-tester <email> <file> | stats');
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
