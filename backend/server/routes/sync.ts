import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { confirmBlob } from '../blobstore';
import type { AuthUser, Ctx } from '../context';
import { ApiError, E } from '../errors';
import { requireSync, writeLimit } from '../gate';
import { ITEM_SELECT, deriveMeta, pullPage, seqOf, toWire, type WireItem } from '../items';
import { BASE_ID, BLOB_KEY, CURSOR, DEVICE_ID, hasUnstorableText } from '../util';
import { parse } from '../validate';

const COLLECTIONS = ['documents', 'designs', 'settings', 'recents'] as const;
const collection = z.enum(COLLECTIONS);
const epochMs = z.number().int().min(1).max(9_999_999_999_999);
const MAX_ITEM_BYTES = 256 * 1024;
const DAY = 24 * 3600 * 1000;

const pullBody = z
  .object({
    cursor: z.string().regex(CURSOR).nullable().optional(),
    collections: z.array(collection).min(1).max(COLLECTIONS.length).optional(),
    limit: z.number().int().min(1).max(200).optional(),
    deviceId: z.string().regex(DEVICE_ID).optional(),
  })
  .strict();

const pushItem = z
  .object({
    collection,
    id: z.string().regex(BASE_ID),
    baseRev: z.number().int().min(0).optional(),
    updatedAt: epochMs,
    deleted: z.boolean().optional(),
    data: z.record(z.string(), z.unknown()).optional(),
    blobs: z.array(z.string().regex(BLOB_KEY)).max(50).optional(),
  })
  .strict();
const pushBody = z.object({ deviceId: z.string().regex(DEVICE_ID), items: z.array(pushItem).min(1).max(50) }).strict();

type Result = { collection: string; id: string; status: 'ok' | 'conflict' | 'rejected'; rev?: number; seq?: number; serverItem?: WireItem; reason?: string };

export async function syncRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  app.post('/v1/sync/pull', async (req) => {
    const user = await ctx.authenticate(req);
    const b = parse(pullBody, req.body);
    ctx.memLimit(`pull:${user.id}`, 300, 60_000);
    return ctx.db.tx(
      async (q) => {
        await requireSync(ctx, q, user, 'read');
        const afterSeq = seqOf(b.cursor);
        if (b.cursor) {
          const f = await q.query('select purge_floor from user_sync where user_id = $1', [user.id]);
          if (afterSeq < Number(f.rows[0]?.purge_floor ?? 0)) throw E.resync();
        }
        const page = await pullPage(q, user.id, afterSeq, b.limit ?? 100, b.collections);
        if (b.deviceId && !page.hasMore) {
          await q.query('update devices set last_pulled_seq = greatest(last_pulled_seq, $3), last_seen_at = now() where user_id = $1 and device_id = $2', [user.id, b.deviceId, seqOf(page.cursor)]);
        }
        return page;
      },
      { userId: user.id },
    );
  });

  app.post('/v1/sync/push', async (req) => {
    const user = await ctx.authenticate(req);
    await requireSync(ctx, ctx.db, user, 'write');
    await writeLimit(ctx, user);
    const b = parse(pushBody, req.body);
    return pushItems(ctx, user, b.deviceId, b.items);
  });
}

export type PushInput = z.infer<typeof pushItem>;
export type PushResult = Result;

/**
 * The one write path for synced items: shape rules, blob checks, item-count limit, sync_push() (seq bump, quota,
 * last-writer-wins) and the realtime nudge. Used by POST /v1/sync/push and by the MCP tools, so a bill an AI makes
 * reaches the phone and the website exactly like one made on another device. The caller checks plan and rate limits.
 */
export async function pushItems(ctx: Ctx, user: AuthUser, deviceId: string, items: PushInput[]): Promise<{ results: Result[] }> {
  const b = { deviceId, items };
  const now = ctx.now();
  const results: Result[] = new Array(b.items.length);
  const reject = (i: number, reason: string) => {
    const it = b.items[i];
    results[i] = { collection: it.collection, id: it.id, status: 'rejected', reason };
  };

  // 1. Shape rules from API.md (size, tombstones, clock, blob references).
  type Prep = { idx: number; row: Record<string, unknown>; shas: string[] };
  const prepared: Prep[] = [];
  for (let i = 0; i < b.items.length; i++) {
    const it = b.items[i];
    if (it.updatedAt > now + DAY) { reject(i, 'updatedAt is too far in the future'); continue; }
    const shas = new Set((it.blobs ?? []).map((k) => k.slice(2)));
    let size = 0;
    let dataBlob: string | null = null;
    if (it.deleted) {
      if (it.data !== undefined) { reject(i, 'a deleted item carries no data'); continue; }
    } else {
      if (it.data === undefined) { reject(i, 'data is required unless deleted'); continue; }
      const text = JSON.stringify(it.data);
      size = Buffer.byteLength(text, 'utf8');
      if (hasUnstorableText(text)) { reject(i, 'data contains characters that cannot be stored'); continue; }
      if (size > MAX_ITEM_BYTES) { reject(i, 'item is larger than 256 KB; store the body as a blob'); continue; }
      const ref = (it.data as any).$blob;
      if (typeof ref === 'string' && BLOB_KEY.test(ref)) {
        dataBlob = ref.slice(2);
        shas.add(dataBlob);
      }
    }
    prepared.push({
      idx: i,
      shas: [...shas],
      row: {
        collection: it.collection,
        id: it.id,
        // null = the client did not say which version it edited (older apps, first uploads): see sync_push().
        base_rev: it.baseRev ?? null,
        client_updated_at: it.updatedAt,
        deleted: !!it.deleted,
        meta: it.deleted ? {} : deriveMeta(it.collection, it.id, it.data),
        data: it.deleted ? null : it.data,
        data_blob: dataBlob,
        size_bytes: size,
        blobs: it.deleted ? [] : [...shas],
      },
    });
  }

  // 2. Blob references must be registered and confirmed (confirmed here on first use).
  const allShas = [...new Set(prepared.flatMap((p) => p.shas))];
  if (allShas.length) {
    // One query for all of them; only the ones not confirmed yet need a storage check (a few at a time).
    const known = await ctx.db.tx((q) => q.query('select sha256, confirmed_at from blobs where user_id = $1 and sha256 = any($2::text[])', [user.id, allShas]), { userId: user.id });
    const ok = new Set<string>(known.rows.map((r: any) => r.sha256 as string));
    const unconfirmed = known.rows.filter((r: any) => !r.confirmed_at).map((r: any) => r.sha256 as string);
    for (let i = 0; i < unconfirmed.length; i += 4) {
      const part = unconfirmed.slice(i, i + 4);
      const done = await Promise.all(part.map((sha) => confirmBlob(ctx, user.id, sha).catch((e) => (e instanceof ApiError ? false : Promise.reject(e)))));
      part.forEach((sha, n) => !done[n] && ok.delete(sha));
    }
    for (let n = prepared.length - 1; n >= 0; n--) {
      if (prepared[n].shas.some((s) => !ok.has(s))) {
        reject(prepared[n].idx, 'unknown blob; upload it first');
        prepared.splice(n, 1);
      }
    }
  }
  if (!prepared.length) return { results };

  // 3. One transaction: item-count limit, then the whole batch through sync_push().
  const out = await ctx.db.tx(
    async (q) => {
      const live = prepared.filter((p) => !p.row.deleted);
      if (live.length) {
        const ex = await q.query(
          `select collection::text as collection, id, deleted from items where user_id = $1 and (collection::text, id) in (select * from unnest($2::text[], $3::text[]))`,
          [user.id, live.map((p) => p.row.collection), live.map((p) => p.row.id)],
        );
        const existing = new Map<string, boolean>(ex.rows.map((r: any) => [`${r.collection}/${r.id}`, !!r.deleted]));
        const cnt = Number((await q.query('select items_count from user_sync where user_id = $1', [user.id])).rows[0]?.items_count ?? 0);
        let room = user.limits.items - cnt;
        for (const p of [...prepared]) {
          if (p.row.deleted) continue;
          const k = `${p.row.collection}/${p.row.id}`;
          const isNew = !existing.has(k) || existing.get(k) === true;
          if (!isNew) continue;
          if (room <= 0) {
            reject(p.idx, 'too many items');
            prepared.splice(prepared.indexOf(p), 1);
          } else room--;
        }
      }
      if (!prepared.length) return null;
      const r = await q.query('select * from sync_push($1, $2, $3::jsonb)', [user.id, b.deviceId, JSON.stringify(prepared.map((p) => p.row))]);
      const rows = r.rows.sort((a: any, c: any) => Number(a.ord) - Number(c.ord));
      const conflicts = rows.filter((x: any) => x.status === 'conflict');
      const server = new Map<string, WireItem>();
      if (conflicts.length) {
        const s = await q.query(
          `select ${ITEM_SELECT} from items i where i.user_id = $1 and (i.collection::text, i.id) in (select * from unnest($2::text[], $3::text[]))`,
          [user.id, conflicts.map((c: any) => c.out_collection), conflicts.map((c: any) => c.out_id)],
        );
        for (const row of s.rows) server.set(`${row.collection}/${row.id}`, toWire(row));
      }
      return { rows, server };
    },
    { userId: user.id },
  );

  let maxSeq = 0;
  if (out) {
    out.rows.forEach((r: any, n: number) => {
      const idx = prepared[n].idx;
      const base = { collection: r.out_collection as string, id: r.out_id as string };
      if (r.status === 'ok') {
        results[idx] = { ...base, status: 'ok', rev: Number(r.out_rev), seq: Number(r.out_seq) };
        maxSeq = Math.max(maxSeq, Number(r.out_seq));
      } else if (r.status === 'conflict') {
        results[idx] = { ...base, status: 'conflict', rev: Number(r.out_rev), seq: Number(r.out_seq), serverItem: out.server.get(`${base.collection}/${base.id}`) };
      } else {
        results[idx] = { ...base, status: 'rejected', reason: 'storage quota exceeded' };
      }
    });
  }
  // Nudge other devices only after the transaction committed.
  if (maxSeq > 0) {
    void ctx.d.hub.publish(user.id, { seq: maxSeq, deviceId: b.deviceId }).catch((e) => ctx.logError(e, 'hub publish failed'));
  }
  return { results };
}
