import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { RESERVE_WINDOW_MS, confirmBlob } from '../blobstore';
import type { Ctx } from '../context';
import { E } from '../errors';
import { requireSync, writeLimit } from '../gate';
import { BLOB_KEY, SHA256_HEX } from '../util';
import { parse } from '../validate';

const MAX_BLOB = 8 * 1024 * 1024;
/** Print-from-anywhere PDFs (rendered A4 pages) and cloud files may be larger than one photo. */
export const MAX_PDF = 16 * 1024 * 1024;
/** Cloud files (src/lib/cloud-files.ts). No HTML or SVG: those come as plain bytes, so storage never serves a live page. */
const FILE_TYPES = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'text/csv',
  'text/plain',
  'application/octet-stream',
] as const;
const LARGE = new Set<string>(['application/pdf', ...FILE_TYPES]);
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/json', 'application/pdf', ...FILE_TYPES] as const;

export async function blobRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  const keyOf = (userId: string, sha: string) => `${userId}/b/${sha}`;

  app.post('/v1/blobs/upload-url', async (req) => {
    const user = await ctx.authenticate(req);
    await requireSync(ctx, ctx.db, user, 'write');
    await writeLimit(ctx, user);
    const b = parse(
      z
        .object({ sha256: z.string().regex(SHA256_HEX), size: z.number().int().min(1).max(MAX_PDF), contentType: z.enum(TYPES) })
        .strict()
        .refine((x) => LARGE.has(x.contentType) || x.size <= MAX_BLOB, { message: 'too large', path: ['size'] }),
      req.body,
    );
    const key = `b/${b.sha256}`;

    let contentType: string = b.contentType;
    const state = await ctx.db.tx(
      async (q) => {
        const row = (await q.query('select size_bytes, content_type, confirmed_at from blobs where user_id = $1 and sha256 = $2 for update', [user.id, b.sha256])).rows[0];
        if (row) {
          if (Number(row.size_bytes) !== b.size) throw E.badRequest('This hash was registered with a different size');
          // Same bytes, announced with another type (two devices can sniff a file differently): the first type stands.
          contentType = row.content_type;
          // Touch it: the cleanup job keeps unreferenced and unfinished blobs for a day after their last use.
          await q.query('update blobs set created_at = $3 where user_id = $1 and sha256 = $2', [user.id, b.sha256, new Date(ctx.now())]);
          return row.confirmed_at ? ('confirmed' as const) : ('pending' as const);
        }
        // Stored bytes plus uploads still in flight (reserved), under the user_sync row lock that pushes and
        // confirms also take: parallel upload-url calls cannot all pass on the same "used" value.
        const s = (
          await q.query(
            `select s.items_bytes + s.blobs_bytes as used,
                    (select coalesce(sum(b.size_bytes), 0) from blobs b where b.user_id = s.user_id and b.confirmed_at is null and b.created_at > $2) as reserved,
                    (select count(*)::int from blobs b where b.user_id = s.user_id and b.confirmed_at is null) as pending
               from user_sync s where s.user_id = $1 for update of s`,
            [user.id, new Date(ctx.now() - RESERVE_WINDOW_MS)],
          )
        ).rows[0];
        if (Number(s?.used ?? 0) + Number(s?.reserved ?? 0) + b.size > user.quotaBytes) throw E.quota();
        if (Number(s?.pending ?? 0) >= 500) throw E.quota('Too many unfinished uploads. Try again later.');
        await q.query('insert into blobs (user_id, sha256, size_bytes, content_type) values ($1, $2, $3, $4) on conflict do nothing', [user.id, b.sha256, b.size, b.contentType]);
        return 'pending' as const;
      },
      { userId: user.id },
    );
    if (state === 'confirmed') return { key, exists: true };
    if (state === 'pending' && (await confirmBlob(ctx, user.id, b.sha256))) return { key, exists: true };
    const put = await ctx.d.store.presignPut(keyOf(user.id, b.sha256), contentType, b.size, 900);
    return { key, exists: false, url: put.url, headers: put.headers };
  });

  // Optional: clients may call this after the PUT. A push that references the blob confirms it anyway.
  app.post('/v1/blobs/confirm', async (req) => {
    const user = await ctx.authenticate(req);
    await requireSync(ctx, ctx.db, user, 'write');
    await writeLimit(ctx, user);
    const b = parse(z.object({ key: z.string().regex(BLOB_KEY) }).strict(), req.body);
    if (!(await confirmBlob(ctx, user.id, b.key.slice(2)))) throw E.conflict('The file is not uploaded yet, or does not match what was announced', 'not_uploaded');
    return { key: b.key, exists: true };
  });

  app.post('/v1/blobs/download-url', async (req) => {
    const user = await ctx.authenticate(req);
    const b = parse(z.object({ key: z.string().regex(BLOB_KEY) }).strict(), req.body);
    const sha = b.key.slice(2);
    await ctx.db.tx(async (q) => {
      await requireSync(ctx, q, user, 'read');
      const r = await q.query('select 1 from blobs where user_id = $1 and sha256 = $2 and confirmed_at is not null', [user.id, sha]);
      if (!r.rows[0]) throw E.notFound('No such file');
    }, { userId: user.id });
    return { url: await ctx.d.store.presignGet(keyOf(user.id, sha), 600) };
  });
}
