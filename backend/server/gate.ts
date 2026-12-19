import type { Ctx, AuthUser } from './context';
import type { Queryable } from './db';
import { E } from './errors';

/**
 * Plan gate for sync routes.
 *  - write: needs a plan with sync.
 *  - read: needs a plan with sync, OR a lapsed plan that has data (read-only, so people can still get their data out).
 */
export async function requireSync(ctx: Ctx, q: Queryable, user: AuthUser, mode: 'read' | 'write'): Promise<void> {
  if (user.limits.sync) return;
  if (mode === 'read') {
    const r = await q.query<{ seq: string }>('select seq from user_sync where user_id = $1', [user.id]);
    if (r.rows[0] && Number(r.rows[0].seq) > 0) return;
  }
  throw E.planRequired(mode === 'write' ? 'Cloud sync needs a paid plan. Your data stays on this device.' : 'Cloud sync needs a paid plan');
}

export const WRITE_LIMIT = { max: 120, windowSec: 60 };
export async function writeLimit(ctx: Ctx, user: AuthUser) {
  await ctx.limiter.enforce(`write:u:${user.id}`, WRITE_LIMIT.max, WRITE_LIMIT.windowSec);
}
