import type { Ctx } from './context';
import { E } from './errors';

/** Unconfirmed uploads younger than this count as reserved storage (presigned PUT URLs live 15 minutes). */
export const RESERVE_WINDOW_MS = 60 * 60 * 1000;

/**
 * Marks an uploaded blob as confirmed once the stored object matches its registered size and SHA-256.
 * Returns false when the object is missing or different (it is then removed so the same key can be uploaded again).
 *
 * Quota: the check runs again here while holding the user's `user_sync` row lock (the same lock every push and
 * every upload-url takes), so parallel uploads cannot together go over the quota. Over quota: the stored file and
 * its row are removed and a `quota` error is thrown.
 */
export async function confirmBlob(ctx: Ctx, userId: string, sha: string): Promise<boolean> {
  const row = (
    await ctx.db.tx((q) => q.query('select size_bytes, confirmed_at from blobs where user_id = $1 and sha256 = $2', [userId, sha]), { userId })
  ).rows[0];
  if (!row) return false;
  if (row.confirmed_at) return true;
  const key = `${userId}/b/${sha}`;
  const size = Number(row.size_bytes);
  const st = await ctx.d.store.stat(key, size);
  if (!st) return false;
  if (st.size !== size || st.sha256 !== sha) {
    await ctx.d.store.delete([key]).catch(() => {});
    return false;
  }
  const out = await ctx.db.tx(
    async (q) => {
      const s = (
        await q.query<{ used: string; quota: string }>(
          `select s.items_bytes + s.blobs_bytes as used, u.storage_quota_bytes as quota
             from user_sync s join users u on u.id = s.user_id where s.user_id = $1 for update of s`,
          [userId],
        )
      ).rows[0];
      const b = (await q.query('select confirmed_at from blobs where user_id = $1 and sha256 = $2', [userId, sha])).rows[0];
      if (!b) return 'gone' as const;
      if (b.confirmed_at) return 'ok' as const; // a parallel call confirmed it first
      if (s && Number(s.used) + size > Number(s.quota)) {
        await q.query('delete from blobs where user_id = $1 and sha256 = $2 and confirmed_at is null', [userId, sha]);
        return 'quota' as const;
      }
      await q.query('update blobs set confirmed_at = $3 where user_id = $1 and sha256 = $2', [userId, sha, new Date(ctx.now())]);
      await q.query('update user_sync set blobs_bytes = blobs_bytes + $2 where user_id = $1', [userId, size]);
      return 'ok' as const;
    },
    { userId },
  );
  if (out === 'quota') {
    await ctx.d.store.delete([key]).catch(() => {});
    throw E.quota();
  }
  return out === 'ok';
}
