import type { Db } from './db';
import type { Clock } from './ports';
import { E } from './errors';

export interface Hit { allowed: boolean; count: number; limit: number; remaining: number; resetSec: number }

/** Fixed-window counters in Postgres, so every API instance shares them. */
export class RateLimiter {
  constructor(private db: Db, private clock: Clock) {}

  async hit(key: string, limit: number, windowSec: number): Promise<Hit> {
    const now = this.clock.now();
    const r = await this.db.query<{ count: number; window_start: Date }>(
      `insert into rate_limits (key, window_start, count) values ($1, $2, 1)
       on conflict (key) do update set
         window_start = case when rate_limits.window_start <= $3 then $2 else rate_limits.window_start end,
         count = case when rate_limits.window_start <= $3 then 1 else rate_limits.count + 1 end
       returning count, window_start`,
      [key, new Date(now), new Date(now - windowSec * 1000)],
    );
    const count = Number(r.rows[0].count);
    const resetSec = Math.max(1, (new Date(r.rows[0].window_start).getTime() + windowSec * 1000 - now) / 1000);
    return { allowed: count <= limit, count, limit, remaining: Math.max(0, limit - count), resetSec };
  }

  /** Counts a hit and throws 429 when the window is over the limit. */
  async enforce(key: string, limit: number, windowSec: number): Promise<Hit> {
    const h = await this.hit(key, limit, windowSec);
    if (!h.allowed) throw E.rateLimited(h.resetSec, limit, h.resetSec);
    return h;
  }

  /** Current count without adding one (used to refuse a locked account before checking its password). */
  async peek(key: string, windowSec: number): Promise<number> {
    const r = await this.db.query<{ count: number }>(`select count from rate_limits where key = $1 and window_start > $2`, [
      key,
      new Date(this.clock.now() - windowSec * 1000),
    ]);
    return r.rows[0] ? Number(r.rows[0].count) : 0;
  }

  async reset(key: string): Promise<void> {
    await this.db.query('delete from rate_limits where key = $1', [key]);
  }
}
