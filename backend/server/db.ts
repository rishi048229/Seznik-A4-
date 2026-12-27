import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PGlite as PGliteT } from '@electric-sql/pglite';

export interface QueryResult<T> { rows: T[]; rowCount: number }
export interface Queryable { query<T = any>(text: string, params?: unknown[]): Promise<QueryResult<T>> }
/** `userId`: row level security scopes every statement to this user. `privileged`: auth lookups and jobs only. */
export interface TxContext { userId?: string; privileged?: boolean }
export interface Db extends Queryable {
  tx<T>(fn: (q: Queryable) => Promise<T>, ctx?: TxContext): Promise<T>;
  ping(): Promise<void>;
  close(): Promise<void>;
}

// statement_timeout is set per transaction (the Neon pooler does not accept it as a connection option).
const CTX_SQL = `select set_config('app.user_id', $1, true), set_config('app.bypass', $2, true), set_config('statement_timeout', '20000', true)`;
const ctxParams = (c?: TxContext): [string, string] => [c?.userId ?? '', c?.privileged ? 'on' : ''];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/**
 * BEGIN and the transaction settings in ONE round trip (simple query protocol, so no bind parameters: the only
 * interpolated value is a user id that must be a uuid). The database is a network hop away from the API, so every
 * round trip saved counts on every request.
 */
export function beginSql(c?: TxContext): string {
  const [userId, bypass] = ctxParams(c);
  if (userId && !UUID_RE.test(userId)) throw new Error('invalid user id for transaction context');
  return `begin; select set_config('app.user_id', '${userId}', true), set_config('app.bypass', '${bypass}', true), set_config('statement_timeout', '20000', true)`;
}

// ---------------------------------------------------------------------------------------------
// Postgres (Neon) through a pg Pool
// ---------------------------------------------------------------------------------------------
export async function createPgDb(connectionString: string, opts: { max?: number } = {}): Promise<Db> {
  const { Pool } = await import('pg');
  const pool = new Pool({ connectionString, max: opts.max ?? 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 10_000, keepAlive: true, query_timeout: 45_000 });
  pool.on('error', () => {}); // an idle client dropped by the server must not crash the process
  return {
    async query(text, params) {
      const r = await pool.query(text, params as any[]);
      return { rows: r.rows, rowCount: r.rowCount ?? r.rows.length };
    },
    async tx(fn, ctx) {
      const c = await pool.connect();
      // The pool only listens for errors on idle clients. When the database drops this connection in the middle of a
      // transaction (a Neon restart or failover) the client emits 'error', and without a listener that ends the process.
      let broken: Error | undefined;
      const onError = (e: Error) => {
        broken = e;
      };
      c.on('error', onError);
      try {
        await c.query(beginSql(ctx));
        const out = await fn({
          async query(text, params) {
            const r = await c.query(text, params as any[]);
            return { rows: r.rows, rowCount: r.rowCount ?? r.rows.length };
          },
        });
        await c.query('commit');
        return out;
      } catch (e) {
        await c.query('rollback').catch((r: Error) => {
          broken ??= r; // the connection's state is unknown: never hand it to the next request
        });
        throw e;
      } finally {
        c.release(broken); // a broken client is thrown away, not reused
        if (!broken) c.removeListener('error', onError);
      }
    },
    async ping() {
      await pool.query('select 1');
    },
    async close() {
      await pool.end();
    },
  };
}

// ---------------------------------------------------------------------------------------------
// PGlite (in-process Postgres): tests and the local dev server
// ---------------------------------------------------------------------------------------------
export interface PgliteHandle {
  db: Db;
  exec(sql: string): Promise<void>;
  migrateTarget: MigrationTarget;
  /** After migrations: drop to the unprivileged `seznik_app` role so row level security applies, like production. */
  enforceRls(): Promise<void>;
}
export async function createPgliteDb(opts: { dataDir?: string } = {}): Promise<PgliteHandle> {
  const { PGlite } = await import('@electric-sql/pglite');
  const { citext } = await import('@electric-sql/pglite/contrib/citext');
  const lite = opts.dataDir ? new PGlite(opts.dataDir, { extensions: { citext } }) : new PGlite({ extensions: { citext } });
  const wrap = (q: { query: PGliteT['query'] }): Queryable => ({
    async query(text, params) {
      const r = await q.query(text, params as any[]);
      return { rows: r.rows as any[], rowCount: r.affectedRows ?? r.rows.length };
    },
  });
  const db: Db = {
    ...wrap(lite),
    tx: (fn, ctx) =>
      lite.transaction(async (t) => {
        await t.query(CTX_SQL, ctxParams(ctx));
        return fn(wrap(t as any));
      }),
    async ping() {
      await lite.query('select 1');
    },
    async close() {
      await lite.close();
    },
  };
  const exec = async (sql: string) => {
    await lite.exec(sql);
  };
  return {
    db,
    exec,
    migrateTarget: { exec, query: (t, p) => db.query(t, p) },
    enforceRls: async () => {
      await lite.exec('set role seznik_app');
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Migrations: backend/db/NNN_name.sql, applied once each, in order, under an advisory lock
// ---------------------------------------------------------------------------------------------
export interface MigrationTarget {
  exec(sql: string): Promise<void>;
  query<T = any>(text: string, params?: unknown[]): Promise<QueryResult<T>>;
}

export function migrationsDir(): string {
  return process.env.MIGRATIONS_DIR || join(__dirname, '..', 'db');
}

export async function migrate(target: MigrationTarget, dir = migrationsDir()): Promise<string[]> {
  await target.exec('create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now())');
  const done = new Set((await target.query<{ version: string }>('select version from schema_migrations')).rows.map((r) => r.version));
  const files = readdirSync(dir).filter((f) => /^\d{3}_[A-Za-z0-9_.-]+\.sql$/.test(f)).sort();
  const applied: string[] = [];
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = readFileSync(join(dir, f), 'utf8');
    // Some tables force row level security on their owner too: a migration must see (and fix) every row.
    await target.exec(`begin;\nselect set_config('app.bypass', 'on', true);\n${sql}\n;insert into schema_migrations (version) values ('${f}');\ncommit;`);
    applied.push(f);
  }
  return applied;
}

/** Applies pending migrations through the DIRECT Neon connection (never the pooler). */
export async function migratePg(directUrl: string): Promise<string[]> {
  const { Client } = await import('pg');
  const c = new Client({ connectionString: directUrl });
  await c.connect();
  try {
    await c.query('select pg_advisory_lock(727274)');
    return await migrate({
      exec: async (sql) => {
        await c.query(sql);
      },
      query: async (t, p) => {
        const r = await c.query(t, p as any[]);
        return { rows: r.rows, rowCount: r.rowCount ?? r.rows.length };
      },
    });
  } finally {
    await c.query('select pg_advisory_unlock(727274)').catch(() => {});
    await c.end();
  }
}
