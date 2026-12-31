import type { Ctx, AuthUser } from './context';
import type { Queryable } from './db';
import { E } from './errors';
import { PLAN_FEATURES, planAllows, type PlanFeature } from './shared/plan';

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
  throw E.planRequired(mode === 'write' ? 'Cloud sync needs the Professional plan. Your data stays on this device.' : 'Cloud sync needs a paid plan');
}

/**
 * Gate for the paid features that are not "your own saved data": printing from anywhere, AI connections, live updates.
 * A plan that ended counts as Free here at once, for reading too. The table is src/lib/plan.ts (shared with the apps).
 */
export function requireFeature(user: AuthUser, feature: PlanFeature): void {
  if (user.limits.sync && planAllows(user.plan, feature)) return;
  throw E.planRequired(`${PLAN_FEATURES[feature].title} is part of the Professional plan`);
}

/** Newest devices kept per account. Clients choose their own device ids, so without a cap the list could grow forever. */
export const MAX_DEVICE_ROWS = 50;
/** Forgets the longest-unseen devices past the cap. Their sign-ins stay valid and list them again when next used. */
export async function trimDevices(q: Queryable, userId: string): Promise<void> {
  await q.query(
    `delete from devices where user_id = $1 and device_id in
       (select device_id from devices where user_id = $1 order by last_seen_at desc, device_id offset ${MAX_DEVICE_ROWS})`,
    [userId],
  );
}

export const WRITE_LIMIT = { max: 120, windowSec: 60 };
export async function writeLimit(ctx: Ctx, user: AuthUser) {
  await ctx.limiter.enforce(`write:u:${user.id}`, WRITE_LIMIT.max, WRITE_LIMIT.windowSec);
}
