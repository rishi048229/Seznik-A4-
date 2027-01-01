import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { confirmBlob } from '../blobstore';
import type { AuthUser, Ctx } from '../context';
import type { Queryable } from '../db';
import { ApiError, E } from '../errors';
import { requireFeature, requireSync, writeLimit } from '../gate';
import { todayIndia } from '../mcp/documents';
import { asPlan, FAR_PRINTS_PER_MONTH } from '../shared/plan';
import { BLOB_KEY, DEVICE_ID } from '../util';
import { parse } from '../validate';

/**
 * Print from anywhere (backend/API.md "Print jobs"). A device uploads a rendered PDF as a blob, then creates a job;
 * the user's phones get a `print-job` nudge, one of them takes it (received), prints it and reports the result.
 */

/** What one connected AI may send to the printer in a day: enough for a class, not for a runaway loop. */
export const AI_JOBS_PER_DAY = 30;
export const AI_SHEETS_PER_DAY = 200;
export const JOB_TTL_MS = 24 * 3600 * 1000;
export const MAX_OPEN_JOBS = 50;
export const JOB_STATUSES = ['queued', 'received', 'printing', 'done', 'failed', 'cancelled'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];
const OPEN: JobStatus[] = ['queued', 'received', 'printing'];

/** Allowed moves. `claimer` = only the phone that took the job may make this move. */
const MOVES: Record<JobStatus, Partial<Record<JobStatus, 'anyone' | 'claimer'>>> = {
  queued: { received: 'anyone', cancelled: 'anyone' },
  received: { printing: 'claimer', failed: 'claimer', cancelled: 'claimer', queued: 'claimer' },
  // Back from printing: the app was closed or lost its printer halfway, so the phone may take the job again or drop it.
  printing: { done: 'claimer', failed: 'claimer', received: 'claimer', queued: 'claimer', cancelled: 'claimer' },
  failed: { queued: 'anyone', cancelled: 'anyone' },
  done: {},
  cancelled: {},
};

/** A phone that has not reported for this long is gone: anyone on the account may send the job again or cancel it. */
export const STALE_CLAIM_MS = 30 * 60 * 1000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const createBody = z
  .object({
    /** Optional client id: sending the same id twice returns the first job (safe retries). */
    id: z.string().regex(UUID).optional(),
    deviceId: z.string().regex(DEVICE_ID),
    deviceName: z.string().trim().min(1).max(60).optional(),
    targetDevice: z.string().regex(DEVICE_ID).optional(),
    title: z.string().trim().min(1).max(120),
    pageCount: z.number().int().min(1).max(200),
    copies: z.number().int().min(1).max(20).optional(),
    pdf: z.string().regex(BLOB_KEY),
  })
  .strict();

const patchBody = z
  .object({
    deviceId: z.string().regex(DEVICE_ID),
    status: z.enum(JOB_STATUSES),
    error: z.string().trim().max(200).optional(),
  })
  .strict();

const listQuery = z
  .object({
    status: z.enum(['open', 'recent']).optional(),
    /** A phone asking "anything for me?": hides jobs another phone took, jobs for other phones and its own. */
    forDevice: z.string().regex(DEVICE_ID).optional(),
  })
  .strict();

type Row = {
  id: string;
  source_device: string;
  source_name: string | null;
  target_device: string | null;
  title: string;
  page_count: number;
  pdf_sha256: string | null;
  pdf_size: string | number | null;
  copies: number;
  status: JobStatus;
  error: string | null;
  claimed_by: string | null;
  created_at: Date;
  updated_at: Date;
  expires_at: Date;
  source: JobSource | null;
};

/** A job that names a synced item (a bill in documents, or a canvas design) instead of carrying a PDF: the phone renders it itself (MCP print_document). */
export interface JobSource { kind: 'document'; collection: 'documents' | 'designs'; id: string }

export function jobJson(r: Row) {
  return {
    id: r.id,
    title: r.title,
    pageCount: r.page_count,
    copies: r.copies,
    pdf: r.pdf_sha256 ? `b/${r.pdf_sha256}` : null,
    pdfSize: r.pdf_size === null || r.pdf_size === undefined ? null : Number(r.pdf_size),
    source: r.source ?? null,
    status: r.status,
    error: r.error,
    sourceDevice: r.source_device,
    sourceName: r.source_name,
    targetDevice: r.target_device,
    claimedBy: r.claimed_by,
    createdAt: new Date(r.created_at).getTime(),
    updatedAt: new Date(r.updated_at).getTime(),
    expiresAt: new Date(r.expires_at).getTime(),
  };
}

const COLS = 'id, source_device, source_name, target_device, title, page_count, pdf_sha256, pdf_size, copies, status, error, claimed_by, created_at, updated_at, expires_at, source';

/** This calendar month in India, "2027-01", and when it is over. */
export function monthIndia(now: number): { month: string; resetsAt: number } {
  const month = todayIndia(now).slice(0, 7);
  const [y, m] = month.split('-').map(Number);
  return { month, resetsAt: Date.parse(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01T00:00:00+05:30`) };
}

/** Far prints used this month and how many the plan gives. */
export async function farPrints(ctx: Ctx, user: AuthUser) {
  const { month, resetsAt } = monthIndia(ctx.now());
  const r = await ctx.db.tx((q) => q.query<{ jobs: number }>('select jobs from far_print_usage where user_id = $1 and month = $2', [user.id, month]), { userId: user.id });
  return { used: Number(r.rows[0]?.jobs ?? 0), limit: user.limits.far_prints_per_month ?? FAR_PRINTS_PER_MONTH[asPlan(user.plan)], resetsAt };
}

/** Counts one far print, in the same step that makes the job. Refuses it when the month is used up. */
async function countFarPrint(ctx: Ctx, q: Queryable, userId: string) {
  const plan = (await q.query<{ plan: string }>('select plan from users where id = $1', [userId])).rows[0]?.plan ?? 'free';
  const limit = (await ctx.plans(q)).get(plan)?.far_prints_per_month ?? FAR_PRINTS_PER_MONTH[asPlan(plan)];
  const { month } = monthIndia(ctx.now());
  const r = await q.query(
    `insert into far_print_usage (user_id, month, jobs) select $1::uuid, $2::text, 1 where $3::int > 0
     on conflict (user_id, month) do update set jobs = far_print_usage.jobs + 1 where far_print_usage.jobs < $3::int returning jobs`,
    [userId, month, limit],
  );
  if (!r.rows[0]) throw new ApiError(429, 'far_print_limit', `You have used all ${limit.toLocaleString('en-IN')} far prints of this month. They start again on the 1st. Printing on a printer connected here has no limit.`);
}

export function nudgePrintJob(ctx: Ctx, userId: string, deviceId: string, jobId: string, status: string) {
  void ctx.d.hub.publish(userId, { seq: 0, deviceId, kind: 'print-job', jobId, status }).catch((e) => ctx.logError(e, 'hub publish failed'));
}

/**
 * A print job without a PDF: `source` names a synced item the phone renders and prints (it shows up in the phone's
 * print inbox; it prints by itself only when the user turned on auto-print there). Same limits and nudge as a PDF job.
 */
export async function createSourceJob(
  ctx: Ctx,
  userId: string,
  j: { deviceId: string; deviceName: string; title: string; copies: number; pageCount?: number; source: JobSource },
) {
  const now = new Date(ctx.now());
  const row = await ctx.db.tx(
    async (q) => {
      const open = await q.query<{ n: number }>(`select count(*)::int as n from print_jobs where user_id = $1 and status = any($2) and expires_at > $3`, [userId, OPEN, now]);
      if (Number(open.rows[0]?.n ?? 0) >= MAX_OPEN_JOBS) throw E.quota('Too many print jobs are waiting. Print or cancel some first.');
      const sent = await q.query<{ jobs: number; sheets: number }>(
        `select count(*)::int as jobs, coalesce(sum(page_count * copies), 0)::int as sheets from print_jobs where user_id = $1 and source_device = $2 and created_at > $3`,
        [userId, j.deviceId, new Date(ctx.now() - 24 * 3600 * 1000)],
      );
      if (Number(sent.rows[0]?.jobs ?? 0) >= AI_JOBS_PER_DAY || Number(sent.rows[0]?.sheets ?? 0) + (j.pageCount ?? 1) * j.copies > AI_SHEETS_PER_DAY) {
        throw E.quota(`One AI app can print up to ${AI_JOBS_PER_DAY} documents and ${AI_SHEETS_PER_DAY} sheets a day. Print this one from the Seznik app or website instead.`);
      }
      await countFarPrint(ctx, q, userId);
      const r = await q.query<Row>(
        `insert into print_jobs (user_id, id, source_device, source_name, title, page_count, copies, source, created_at, updated_at, expires_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $9, $10)
         returning ${COLS}`,
        [userId, ctx.d.ids.uuid(), j.deviceId, j.deviceName.slice(0, 60), j.title.slice(0, 120), j.pageCount ?? 1, j.copies, JSON.stringify(j.source), now, new Date(ctx.now() + JOB_TTL_MS)],
      );
      return r.rows[0];
    },
    { userId },
  );
  nudgePrintJob(ctx, userId, j.deviceId, row.id, row.status);
  return jobJson(row);
}

/** Recent jobs (newest first), for the MCP printer_status tool. */
export async function recentJobs(ctx: Ctx, userId: string, limit = 10) {
  const r = await ctx.db.tx(
    (q) => q.query<Row>(`select ${COLS} from print_jobs where user_id = $1 and expires_at > $2 order by created_at desc limit $3`, [userId, new Date(ctx.now()), limit]),
    { userId },
  );
  return r.rows.map(jobJson);
}

export async function getJob(ctx: Ctx, userId: string, id: string) {
  if (!UUID.test(id)) return null;
  const r = await ctx.db.tx((q) => q.query<Row>(`select ${COLS} from print_jobs where user_id = $1 and id = $2 and expires_at > $3`, [userId, id, new Date(ctx.now())]), { userId });
  return r.rows[0] ? jobJson(r.rows[0]) : null;
}

/** An AI stops a job it or someone else on the account sent; only one no device has taken yet. */
export async function cancelJob(ctx: Ctx, userId: string, id: string, deviceId: string) {
  const row = await ctx.db.tx((q) => move(q, userId, id, { deviceId, status: 'cancelled' }, new Date(ctx.now())), { userId });
  nudgePrintJob(ctx, userId, deviceId, row.id, row.status);
  return jobJson(row);
}

export async function printJobRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  const nudge = (userId: string, deviceId: string, jobId: string, status: string) => nudgePrintJob(ctx, userId, deviceId, jobId, status);

  app.post('/v1/print-jobs', async (req, reply) => {
    const user = await ctx.authenticate(req);
    requireFeature(user, 'print_anywhere');
    await writeLimit(ctx, user);
    const b = parse(createBody, req.body);
    const sha = b.pdf.slice(2);
    const now = new Date(ctx.now());

    if (b.id) {
      const existing = await ctx.db.tx((q) => q.query<Row>(`select ${COLS} from print_jobs where user_id = $1 and id = $2`, [user.id, b.id]), { userId: user.id });
      if (existing.rows[0]) return jobJson(existing.rows[0]);
    }

    const blob = (
      await ctx.db.tx((q) => q.query<{ content_type: string; size_bytes: string }>('select content_type, size_bytes from blobs where user_id = $1 and sha256 = $2', [user.id, sha]), {
        userId: user.id,
      })
    ).rows[0];
    if (!blob) throw E.conflict('Upload the PDF first', 'not_uploaded');
    if (blob.content_type !== 'application/pdf') throw E.badRequest('The print file must be a PDF');
    if (!(await confirmBlob(ctx, user.id, sha))) throw E.conflict('The PDF is not uploaded yet', 'not_uploaded');

    const row = await ctx.db.tx(
      async (q) => {
        const open = await q.query<{ n: number }>(`select count(*)::int as n from print_jobs where user_id = $1 and status = any($2) and expires_at > $3`, [user.id, OPEN, now]);
        if (Number(open.rows[0]?.n ?? 0) >= MAX_OPEN_JOBS) throw E.quota('Too many print jobs are waiting. Print or cancel some first.');
        if (b.targetDevice) {
          const d = await q.query('select 1 from devices where user_id = $1 and device_id = $2', [user.id, b.targetDevice]);
          if (!d.rows[0]) throw E.badRequest('That phone is not signed in to this account');
        }
        // Keep the PDF's blob fresh: the collector keeps unreferenced blobs a day after their last use.
        await q.query('update blobs set created_at = $3 where user_id = $1 and sha256 = $2', [user.id, sha, now]);
        const r = await q.query<Row>(
          `insert into print_jobs (user_id, id, source_device, source_name, target_device, title, page_count, pdf_sha256, pdf_size, copies, created_at, updated_at, expires_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11, $12)
           on conflict (user_id, id) do nothing
           returning ${COLS}`,
          [user.id, b.id ?? ctx.d.ids.uuid(), b.deviceId, b.deviceName ?? null, b.targetDevice ?? null, b.title, b.pageCount, sha, Number(blob.size_bytes), b.copies ?? 1, now, new Date(ctx.now() + JOB_TTL_MS)],
        );
        if (r.rows[0]) {
          await countFarPrint(ctx, q, user.id); // Refused: the whole step is undone, the job too.
          return r.rows[0];
        }
        return (await q.query<Row>(`select ${COLS} from print_jobs where user_id = $1 and id = $2`, [user.id, b.id])).rows[0];
      },
      { userId: user.id },
    );
    nudge(user.id, b.deviceId, row.id, row.status);
    return reply.status(201).send(jobJson(row));
  });

  app.get('/v1/print-jobs', async (req) => {
    const user = await ctx.authenticate(req);
    requireFeature(user, 'print_anywhere');
    const qy = parse(listQuery, req.query);
    ctx.memLimit(`pj:list:${user.id}`, 240, 60_000);
    return ctx.db.tx(
      async (q) => {
        const now = new Date(ctx.now());
        const params: unknown[] = [user.id, now];
        let where = 'user_id = $1 and expires_at > $2';
        if ((qy.status ?? 'open') === 'open') {
          params.push(OPEN);
          where += ` and status = any($${params.length})`;
        }
        if (qy.forDevice) {
          params.push(qy.forDevice);
          const d = `$${params.length}`;
          where += ` and source_device <> ${d} and (target_device is null or target_device = ${d}) and (claimed_by is null or claimed_by = ${d})`;
        }
        const r = await q.query<Row>(`select ${COLS} from print_jobs where ${where} order by created_at desc limit 50`, params);
        return { jobs: r.rows.map(jobJson) };
      },
      { userId: user.id },
    );
  });

  app.get('/v1/print-jobs/:id', async (req) => {
    const user = await ctx.authenticate(req);
    const id = String((req.params as { id?: string }).id ?? '');
    if (!UUID.test(id)) throw E.notFound('No such print job');
    return ctx.db.tx(
      async (q) => {
        // One job by its id: also after the plan ended, so the sender still sees how a job already sent went.
        await requireSync(ctx, q, user, 'read');
        const r = await q.query<Row>(`select ${COLS} from print_jobs where user_id = $1 and id = $2 and expires_at > $3`, [user.id, id, new Date(ctx.now())]);
        if (!r.rows[0]) throw E.notFound('No such print job');
        return jobJson(r.rows[0]);
      },
      { userId: user.id },
    );
  });

  app.patch('/v1/print-jobs/:id', async (req) => {
    const user = await ctx.authenticate(req);
    await writeLimit(ctx, user);
    const id = String((req.params as { id?: string }).id ?? '');
    if (!UUID.test(id)) throw E.notFound('No such print job');
    const b = parse(patchBody, req.body);
    // A plan that ends in the middle of a job must not stop the phone from saying how it went (the sender would see
    // "printing" for a day). Only taking or re-sending a job needs a live plan.
    if (b.status === 'received' || b.status === 'queued') requireFeature(user, 'print_anywhere');
    const row = await ctx.db.tx((q) => move(q, user.id, id, b, new Date(ctx.now())), { userId: user.id });
    nudge(user.id, b.deviceId, row.id, row.status);
    return jobJson(row);
  });
}

/** Validates and applies one status change under a row lock. */
export async function move(q: Queryable, userId: string, id: string, b: { deviceId: string; status: JobStatus; error?: string }, now: Date): Promise<Row> {
  const cur = (await q.query<Row>(`select ${COLS} from print_jobs where user_id = $1 and id = $2 for update`, [userId, id])).rows[0];
  if (!cur) throw E.notFound('No such print job');
  if (new Date(cur.expires_at).getTime() <= now.getTime()) throw E.conflict('This print job has expired', 'expired');
  if (cur.status === b.status) {
    // Repeating the same report is harmless (a retried request), except taking a job someone else holds.
    if (cur.claimed_by && cur.claimed_by !== b.deviceId && (b.status === 'received' || b.status === 'printing')) throw E.conflict('Another phone took this job', 'taken');
    return cur;
  }
  const who = MOVES[cur.status][b.status];
  if (!who) throw E.conflict(`A ${cur.status} job cannot become ${b.status}`, 'bad_transition');
  const stale = now.getTime() - new Date(cur.updated_at).getTime() > STALE_CLAIM_MS && (b.status === 'queued' || b.status === 'cancelled');
  if (who === 'claimer' && cur.claimed_by !== b.deviceId && !stale) throw E.conflict('Another phone took this job', 'taken');
  if (b.status === 'received' && cur.target_device && cur.target_device !== b.deviceId) throw E.conflict('This job was sent to a different phone', 'taken');
  const claimed = b.status === 'received' ? b.deviceId : b.status === 'queued' ? null : cur.claimed_by;
  const error = b.status === 'failed' ? (b.error || 'Printing failed') : b.status === 'queued' ? null : cur.error;
  const r = await q.query<Row>(
    `update print_jobs set status = $3, claimed_by = $4, error = $5, updated_at = $6
      where user_id = $1 and id = $2 returning ${COLS}`,
    [userId, id, b.status, claimed, error, now],
  );
  return r.rows[0];
}
