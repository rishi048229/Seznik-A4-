import type { Ctx } from './context';

/**
 * Marks an uploaded blob as confirmed once the stored object matches its registered size and SHA-256.
 * Returns false when the object is missing or different (it is then removed so the same key can be uploaded again).
 */
export async function confirmBlob(ctx: Ctx, userId: string, sha: string): Promise<boolean> {
  const row = (
    await ctx.db.tx((q) => q.query('select size_bytes, confirmed_at from blobs where user_id = $1 and sha256 = $2', [userId, sha]), { userId })
  ).rows[0];
  if (!row) return false;
  if (row.confirmed_at) return true;
  const key = `${userId}/b/${sha}`;
  const st = await ctx.d.store.stat(key);
  if (!st) return false;
  if (st.size !== Number(row.size_bytes) || st.sha256 !== sha) {
    await ctx.d.store.delete([key]).catch(() => {});
    return false;
  }
  await ctx.db.tx(
    async (q) => {
      const u = await q.query('update blobs set confirmed_at = $3 where user_id = $1 and sha256 = $2 and confirmed_at is null returning size_bytes', [userId, sha, new Date(ctx.now())]);
      if (u.rows[0]) await q.query('update user_sync set blobs_bytes = blobs_bytes + $2 where user_id = $1', [userId, Number(u.rows[0].size_bytes)]);
    },
    { userId },
  );
  return true;
}
