import type { Ctx } from './context';
import type { Queryable } from './db';

// Background jobs. Every job is idempotent, works in small batches and holds a Postgres advisory lock,
// so two workers (or a worker plus a manual run) never do the same batch twice.

export interface JobReport {
  expired: number;
  tombstones: number;
  blobs: number;
  accounts: number;
  printJobs: number;
  /** Stored files deleted on a retry (earlier deletes failed, or a purged account's late uploads). */
  fileRetries: number;
  skipped: string[];
}

const LOCK_BASE = 727300;
const DAY = 24 * 3600 * 1000;

async function locked<T>(ctx: Ctx, n: number, fn: (q: Queryable) => Promise<T>): Promise<T | undefined> {
  return ctx.db.tx(
    async (q) => {
      const r = await q.query<{ got: boolean }>('select pg_try_advisory_xact_lock($1) as got', [LOCK_BASE + n]);
      if (!r.rows[0]?.got) return undefined;
      return fn(q);
    },
    { privileged: true },
  );
}

export async function runJobs(ctx: Ctx, opts: { batch?: number } = {}): Promise<JobReport> {
  const batch = opts.batch ?? 500;
  const now = ctx.now();
  const ago = (ms: number) => new Date(now - ms);
  const report: JobReport = { expired: 0, tombstones: 0, blobs: 0, accounts: 0, printJobs: 0, fileRetries: 0, skipped: [] };
  let firstError: unknown;
  // One failing step (say, the file store is down) must not stop the others; the run still ends as failed.
  const step = async (name: string, n: number, fn: (q: Queryable) => Promise<number>): Promise<number> => {
    try {
      const v = await locked(ctx, n, fn);
      if (v === undefined) report.skipped.push(name);
      return v ?? 0;
    } catch (e) {
      firstError ??= e;
      ctx.logError(e, `worker step failed: ${name}`);
      return 0;
    }
  };

  // 1. Expired tokens, codes, tickets, counters.
  report.expired = await step('expired', 1, async (q) => {
      let n = 0;
      n += (await q.query('delete from refresh_tokens where expires_at < $1 or revoked_at < $2', [ago(7 * DAY), ago(30 * DAY)])).rowCount;
      n += (await q.query('delete from otp_challenges where expires_at < $1', [ago(DAY)])).rowCount;
      n += (await q.query('delete from stream_tickets where expires_at < $1', [new Date(now)])).rowCount;
      n += (await q.query('delete from rate_limits where window_start < $1', [ago(DAY)])).rowCount;
      // MCP / OAuth: consent requests and codes are minutes long; tokens linger a week after expiry for reuse detection.
      n += (await q.query('delete from oauth_requests where expires_at < $1', [ago(DAY)])).rowCount;
      n += (await q.query('delete from oauth_codes where expires_at < $1', [ago(DAY)])).rowCount;
      n += (await q.query('delete from oauth_tokens where expires_at < $1 or revoked_at < $2', [ago(7 * DAY), ago(30 * DAY)])).rowCount;
      n += (await q.query('delete from mcp_activity where at < $1', [ago(90 * DAY)])).rowCount;
      n += (await q.query('delete from durable_counters where window_start < $1', [ago(3 * DAY)])).rowCount;
      // The security trail keeps IP addresses for 90 days (privacy policy), then the rows go.
      n += (await q.query('delete from audit_log where created_at < $1', [ago(AUDIT_RETENTION_DAYS * DAY)])).rowCount;
      // Self-registered AI clients: never used within 7 days, or idle for 90, and no live connection.
      n += (
        await q.query(
          `delete from oauth_clients c
            where ((c.last_used_at is null and c.created_at < $2) or coalesce(c.last_used_at, c.created_at) < $1)
              and not exists (select 1 from mcp_connections m where m.client_id = c.client_id and m.revoked_at is null)`,
          [ago(90 * DAY), ago(7 * DAY)],
        )
      ).rowCount;
      return n;
    });

  // 2. Old tombstones. A tombstone is kept while a device that was active recently has not pulled past it.
  //    purge_floor tells a client that slept longer than that to pull everything again (resync_required).
  report.tombstones = await step('tombstones', 2, async (q) => {
      const r = await q.query<{ user_id: string; seq: string }>(
        `with victims as (
           select i.user_id, i.collection, i.id, i.seq from items i
            where i.deleted and i.server_updated_at < $1
              and not exists (select 1 from devices d where d.user_id = i.user_id and d.last_pulled_seq < i.seq and d.last_seen_at > $2)
            order by i.server_updated_at limit $3 for update skip locked),
         gone as (
           delete from items i using victims v
            where i.user_id = v.user_id and i.collection = v.collection and i.id = v.id returning i.user_id, i.seq)
         select user_id, max(seq) as seq from gone group by user_id`,
        [ago(30 * DAY), ago(60 * DAY), batch],
      );
      for (const row of r.rows) await q.query('update user_sync set purge_floor = greatest(purge_floor, $2) where user_id = $1', [row.user_id, Number(row.seq)]);
      return r.rows.length;
    });

  // 3. Blobs nobody references (or never finished uploading) for over a day: remove the file, then the row.
  report.blobs = await step('blobs', 3, async (q) => {
      const r = await q.query<{ user_id: string; sha256: string; size_bytes: number; confirmed_at: Date | null }>(
        `select b.user_id, b.sha256, b.size_bytes, b.confirmed_at from blobs b
          where b.created_at < $1
            and (b.confirmed_at is null or not exists (select 1 from item_blobs ib where ib.user_id = b.user_id and ib.sha256 = b.sha256))
            and not exists (select 1 from print_jobs pj where pj.user_id = b.user_id and pj.pdf_sha256 = b.sha256 and pj.expires_at > $3)
          order by b.created_at limit $2 for update skip locked`,
        [ago(DAY), batch, new Date(now)],
      );
      if (!r.rows.length) return 0;
      // Files that fail to delete are recorded and retried (step 6); their rows still go, so usage stays right.
      await deleteOrRecord(ctx, q, r.rows.map((x) => `${x.user_id}/b/${x.sha256}`));
      for (const x of r.rows) {
        await q.query('delete from blobs where user_id = $1 and sha256 = $2', [x.user_id, x.sha256]);
        if (x.confirmed_at) await q.query('update user_sync set blobs_bytes = greatest(0, blobs_bytes - $2) where user_id = $1', [x.user_id, Number(x.size_bytes)]);
      }
      return r.rows.length;
    });

  // 5. Print jobs past their 24 h life. Their PDFs become unreferenced and step 3 collects them a day later.
  report.printJobs = await step('printJobs', 5, async (q) => {
      const r = await q.query(
        `delete from print_jobs p using (select user_id, id from print_jobs where expires_at <= $1 order by expires_at limit $2 for update skip locked) v
          where p.user_id = v.user_id and p.id = v.id`,
        [new Date(now), batch],
      );
      return r.rowCount;
    });

  // 4. Accounts asked to be deleted: stored files first, then the user row (cascades everything else).
  report.accounts = await step('accounts', 4, async (q) => {
      const due = await q.query<{ id: string }>(`select id from users where deleted_at is not null and deleted_at <= $1 order by deleted_at limit 20 for update skip locked`, [
        ago(ctx.cfg.accountDeleteGraceHours * 3600 * 1000),
      ]);
      for (const u of due.rows) {
        // Everything stored under the account's prefix, not only what the blobs table lists (orphans included).
        const rows = await q.query<{ sha256: string }>('select sha256 from blobs where user_id = $1', [u.id]);
        const keys = new Set(rows.rows.map((k) => `${u.id}/b/${k.sha256}`));
        if (ctx.d.store.list) for (const k of await ctx.d.store.list(`${u.id}/`)) keys.add(k);
        await deleteOrRecord(ctx, q, [...keys]);
        // An upload URL handed out before the deletion stays valid for 15 minutes: sweep the prefix again later.
        await q.query(`insert into blob_deletions (key, next_at) values ($1, $2) on conflict (key) do update set next_at = excluded.next_at`, [`${u.id}/`, ago(-30 * 60_000)]);
        // The account's sign-in history loses its IP addresses and devices now; the rows lose the account id below.
        await q.query('update audit_log set ip = null, user_agent = null where user_id = $1', [u.id]);
        await q.query('delete from users where id = $1', [u.id]);
        await q.query(`insert into audit_log (user_id, action) values (null, 'account_purged')`);
      }
      return due.rows.length;
    });

  // 6. Stored files whose delete failed earlier, and purged accounts' prefixes (late uploads). Backoff per entry.
  report.fileRetries = await step('fileRetries', 6, async (q) => {
      const r = await q.query<{ key: string; attempts: number }>(
        `select key, attempts from blob_deletions where next_at <= $1 order by next_at limit 200 for update skip locked`,
        [new Date(now)],
      );
      let done = 0;
      for (const row of r.rows) {
        try {
          // The same photo may have been added again since: that file is in use, only the old request to delete it goes.
          const file = /^([0-9a-f-]{36})\/b\/([0-9a-f]{64})$/.exec(row.key);
          if (file && (await q.query('select 1 from blobs where user_id = $1 and sha256 = $2', [file[1], file[2]])).rows[0]) {
            await q.query('delete from blob_deletions where key = $1', [row.key]);
            continue;
          }
          const keys = row.key.endsWith('/') ? (ctx.d.store.list ? await ctx.d.store.list(row.key) : []) : [row.key];
          if (keys.length) await ctx.d.store.delete(keys);
          await q.query('delete from blob_deletions where key = $1', [row.key]);
          done += keys.length;
        } catch (e: any) {
          const attempts = Number(row.attempts) + 1;
          const wait = Math.min(7 * DAY, 15 * 60_000 * 2 ** Math.min(attempts, 10));
          await q.query('update blob_deletions set attempts = $2, last_error = $3, next_at = $4 where key = $1', [
            row.key,
            attempts,
            String(e?.code ?? e?.name ?? 'error').slice(0, 200),
            new Date(now + wait),
          ]);
          if (attempts === 10) ctx.alert('stored_file_delete_failing', { attempts, reason: String(e?.code ?? e?.name ?? 'error').slice(0, 60) });
        }
      }
      return done;
    });
  if (firstError) throw firstError;
  return report;
}

export const AUDIT_RETENTION_DAYS = 90;

/** Deletes stored files; any that fail are written to blob_deletions for step 6 instead of being forgotten. */
async function deleteOrRecord(ctx: Ctx, q: Queryable, keys: string[]) {
  if (!keys.length) return;
  try {
    await ctx.d.store.delete(keys);
  } catch (e: any) {
    const failed: string[] = Array.isArray(e?.keys) && e.keys.length ? e.keys : keys;
    await q.query(
      `insert into blob_deletions (key, last_error) select k, $2 from unnest($1::text[]) as k on conflict (key) do nothing`,
      [failed, String(e?.code ?? e?.name ?? 'error').slice(0, 200)],
    );
    ctx.logWarn({ count: failed.length, code: e?.code ?? e?.name }, 'stored files not deleted; will retry');
  }
}

// CLI: `npm run worker` loops every WORKER_INTERVAL_SECONDS; `npm run worker -- --once` runs once and exits.
if (require.main === module) {
  void (async () => {
    const { loadConfig } = await import('./config');
    const { buildProdCtx } = await import('./boot');
    const once = process.argv.includes('--once');
    const { ctx, close } = await buildProdCtx(loadConfig());
    let stop = false;
    const shutdown = () => {
      stop = true;
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
    do {
      try {
        console.log(JSON.stringify({ msg: 'worker run', report: await runJobs(ctx) }));
      } catch (e: any) {
        console.error(JSON.stringify({ msg: 'worker failed', name: e?.name, code: e?.code }));
        if (once) process.exitCode = 1;
      }
      if (once) break;
      for (let s = 0; s < ctx.cfg.workerIntervalSeconds && !stop; s++) await new Promise((r) => setTimeout(r, 1000));
    } while (!stop);
    await close();
  })();
}
