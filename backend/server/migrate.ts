import { loadConfig } from './config';
import { migratePg } from './db';

/**
 * `npm run migrate` (prod: node dist/server/migrate.js, run by the PRE_DEPLOY job before every deploy):
 * 1. applies db/*.sql through the DIRECT (owner) connection, once each, in order;
 * 2. if DATABASE_URL connects as `seznik_app`, sets that role's password to the one in DATABASE_URL, so the API can
 *    log in without a manual SQL step (Neon wants a strong password: use 24+ random characters);
 * 3. refuses to finish if `seznik_app` could bypass row level security.
 * Only the minimum env is needed: DATABASE_URL_DIRECT (+ DATABASE_URL for step 2).
 */
void (async () => {
  const env = { ...process.env };
  const direct = env.DATABASE_URL_DIRECT || env.DATABASE_URL;
  if (!direct) throw new Error('DATABASE_URL_DIRECT (or DATABASE_URL) is required');
  // Validate the full config only when it is all there (the PRE_DEPLOY job has it); a local first run needs just the URL.
  if (env.JWT_KEYS && env.SPACES_KEY) loadConfig(env);
  const applied = await migratePg(direct);
  console.log(applied.length ? `applied: ${applied.join(', ')}` : 'database is up to date');

  const { Client } = await import('pg');
  const c = new Client({ connectionString: direct });
  await c.connect();
  try {
    if (env.DATABASE_URL) {
      const u = new URL(env.DATABASE_URL);
      const user = decodeURIComponent(u.username);
      const pass = decodeURIComponent(u.password);
      if (user === 'seznik_app' && pass) {
        const sql = await c.query<{ s: string }>(`select format('alter role seznik_app with login password %L', $1::text) as s`, [pass]);
        await c.query(sql.rows[0].s);
        console.log('seznik_app password set from DATABASE_URL');
      } else if (user !== 'seznik_app') {
        console.warn(`warning: DATABASE_URL connects as "${user}", not seznik_app: row level security would be bypassed`);
      }
    }
    const r = await c.query<{ rolbypassrls: boolean; rolsuper: boolean }>(`select rolbypassrls, rolsuper from pg_roles where rolname = 'seznik_app'`);
    const role = r.rows[0];
    if (!role) throw new Error('role seznik_app is missing after migrations');
    if (role.rolbypassrls || role.rolsuper) throw new Error('role seznik_app can bypass row level security: fix it before deploying');
    console.log('check: seznik_app cannot bypass row level security');
  } finally {
    await c.end();
  }
})().catch((e) => {
  const msg = String(e?.message ?? e);
  console.error('migration failed:', msg.startsWith('Invalid configuration') ? msg : msg.split('\n')[0]);
  process.exit(1);
});
