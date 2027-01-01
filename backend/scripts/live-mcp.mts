// Runs scripts/mcp-e2e.mts against a live deployment with a throwaway Plus account, then deletes it.
//   set -a; . ./.env; set +a; npx tsx scripts/live-mcp.mts https://<api>
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { hash } from '@node-rs/argon2';
import pg from 'pg';

const API = (process.argv[2] ?? '').replace(/\/+$/, '');
if (!API.startsWith('https://')) throw new Error('usage: live-mcp.mts https://<api>');
const DIRECT = process.env.DATABASE_URL_DIRECT;
if (!DIRECT) throw new Error('DATABASE_URL_DIRECT is required (source backend/.env)');

const db = new pg.Client({ connectionString: DIRECT });
await db.connect();
const stamp = Date.now();
const email = `live-mcp-${stamp}@seznik-a4.test`;
const password = `Lm!${randomBytes(12).toString('base64url')}`;
let userId = '';
let code = 1;
try {
  const mig = await db.query<{ version: string }>('select version from schema_migrations order by version');
  console.log(`Neon migrations: ${mig.rows.map((r) => r.version.replace(/\.sql$/, '')).join(', ')}`);
  const u = await db.query<{ id: string }>(
    `insert into users (email, email_verified_at, password_hash, plan, storage_quota_bytes) values ($1, now(), $2, 'plus', 209715200) returning id`,
    [email, await hash(password)],
  );
  userId = u.rows[0].id;
  const login = await fetch(`${API}/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identifier: email, password, deviceId: `live_mcp_${stamp}`, platform: 'web', deviceName: 'Live MCP check' }) });
  const { accessToken } = (await login.json()) as { accessToken?: string };
  if (!accessToken) throw new Error(`login failed: ${login.status}`);
  code = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/mcp-e2e.mts', API, accessToken], { stdio: 'inherit' }).status ?? 1;
  const del = await fetch(`${API}/v1/me`, { method: 'DELETE', headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' }, body: JSON.stringify({ password }) });
  console.log(`throwaway account deleted: ${del.status === 204 ? 'yes' : `no (${del.status})`}`);
} finally {
  if (userId) await db.query('delete from users where id = $1 and deleted_at is null', [userId]).catch(() => {});
  await db.end();
}
process.exit(code);
