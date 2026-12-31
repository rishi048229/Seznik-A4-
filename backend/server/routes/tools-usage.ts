// PDF & Convert daily limits: the converters and the PDF editor run on the user's device, the server only counts.
// Contract: backend/TOOLS-USAGE.md.
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AuthUser, Ctx } from '../context';
import type { Queryable } from '../db';
import { asPlan, convertPerTool, TOOL_LIMITS } from '../shared/plan';
import { todayIndia } from '../mcp/documents';
import { parse } from '../validate';

export type ToolKind = 'convert' | 'pdf_save';
export const TOOL_KINDS = ['convert', 'pdf_save'] as const;

/** Plan limit keys (plans.limits) and the usage column for each kind. */
const LIMIT_KEY: Record<ToolKind, string> = { convert: 'convert_per_day', pdf_save: 'pdf_edit_saves_per_day' };
const COLUMN: Record<ToolKind, 'converts' | 'pdf_saves'> = { convert: 'converts', pdf_save: 'pdf_saves' };

/** Used when a plan row has no value yet (before migration 007 ran). Same numbers as the migration. */
export const DEFAULT_TOOL_LIMITS: Record<string, Record<ToolKind, number>> = TOOL_LIMITS;

/** Most a single consume call may count (e.g. a batch of files converted together). */
export const MAX_CONSUME = 100;
export const READ_RATE = { max: 120, windowMs: 60_000 };
export const CONSUME_RATE = { max: 120, windowMs: 60_000 };

export function toolLimit(user: Pick<AuthUser, 'plan' | 'limits'>, kind: ToolKind): number {
  const raw = (user.limits as unknown as Record<string, unknown>)[LIMIT_KEY[kind]];
  const n = Number(raw);
  if (raw !== undefined && raw !== null && Number.isFinite(n)) return Math.max(0, Math.floor(n));
  return TOOL_LIMITS[asPlan(user.plan)][kind];
}

/** The next midnight in India (UTC+05:30, no daylight saving), as epoch ms. */
export function resetsAtIndia(day: string): number {
  return Date.parse(`${day}T00:00:00+05:30`) + 24 * 3600 * 1000;
}

interface Row { converts: number; pdf_saves: number; by_tool: Record<string, number> | null }

/** A converter's own id, such as "word-to-pdf". Apps from before this send none. */
const TOOL = z.string().regex(/^[a-z0-9-]{1,40}$/);
/** Different names one account can count under in a day (there are about 40 tools). */
const MAX_TOOLS = 80;

export async function toolUsageRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  const tx = <T>(user: AuthUser, fn: (q: Queryable) => Promise<T>) => ctx.db.tx(fn, { userId: user.id });

  async function upgradeLimits(): Promise<Record<ToolKind, number>> {
    const plus = (await ctx.plans()).get('plus');
    return {
      convert: toolLimit({ plan: 'plus', limits: (plus ?? {}) as AuthUser['limits'] }, 'convert'),
      pdf_save: toolLimit({ plan: 'plus', limits: (plus ?? {}) as AuthUser['limits'] }, 'pdf_save'),
    };
  }

  async function view(user: AuthUser, day: string, row: Row | undefined, tool?: string) {
    const each = convertPerTool(user.plan);
    const one = (kind: ToolKind) => {
      // Paid plans count each converter on its own. Without a name: the one used most today.
      const used = kind === 'convert' && each ? (tool ? Number(row?.by_tool?.[tool] ?? 0) : Math.max(0, ...Object.values(row?.by_tool ?? {}).map(Number))) : Number(row?.[COLUMN[kind]] ?? 0);
      const limit = toolLimit(user, kind);
      return { used, limit, remaining: Math.max(0, limit - used) };
    };
    return {
      day,
      resetsAt: resetsAtIndia(day),
      plan: user.plan,
      perTool: each,
      convert: one('convert'),
      pdf_save: one('pdf_save'),
      plus: await upgradeLimits(),
    };
  }

  const load = (q: Queryable, userId: string, day: string) =>
    q.query<Row>('select converts, pdf_saves, by_tool from tool_usage where user_id = $1 and day = $2', [userId, day]).then((r) => r.rows[0]);

  app.get('/v1/usage/tools', async (req) => {
    const user = await ctx.authenticate(req);
    const { tool } = parse(z.object({ tool: TOOL.optional() }), req.query);
    ctx.memLimit(`tools:read:${user.id}`, READ_RATE.max, READ_RATE.windowMs);
    const day = todayIndia(ctx.now());
    return view(user, day, await tx(user, (q) => load(q, user.id, day)), tool);
  });

  app.post('/v1/usage/tools/consume', async (req, reply) => {
    const user = await ctx.authenticate(req);
    const b = parse(z.object({ kind: z.enum(TOOL_KINDS), tool: TOOL.optional(), count: z.number().int().min(1).max(MAX_CONSUME).optional() }).strict(), req.body);
    ctx.memLimit(`tools:consume:${user.id}`, CONSUME_RATE.max, CONSUME_RATE.windowMs);
    const count = b.count ?? 1;
    const day = todayIndia(ctx.now());
    const limit = toolLimit(user, b.kind);
    const col = COLUMN[b.kind];

    // All or nothing, and never past the limit even with two requests at once: the row only changes when the new
    // total still fits; a new row is only inserted when the count fits.
    const counted = await tx(user, async (q) => {
      if (b.kind === 'convert') {
        // `converts` stays the total of all converters; the limit is on it (Starter) or on this converter (paid).
        const tool = b.tool ?? 'other';
        const each = convertPerTool(user.plan);
        const r = await q.query<Row>(
          `insert into tool_usage (user_id, day, converts, by_tool) select $1::uuid, $2::text, $3::int, jsonb_build_object($5::text, $3::int) where $3::int <= $4::int
           on conflict (user_id, day) do update set converts = tool_usage.converts + $3::int, updated_at = now(),
               by_tool = tool_usage.by_tool || jsonb_build_object($5::text, coalesce((tool_usage.by_tool->>$5::text)::int, 0) + $3::int)
             where (case when $6::boolean then coalesce((tool_usage.by_tool->>$5::text)::int, 0) else tool_usage.converts end) + $3::int <= $4::int
               and (tool_usage.by_tool ? $5::text or (select count(*) from jsonb_object_keys(tool_usage.by_tool)) < ${MAX_TOOLS})
           returning converts, pdf_saves, by_tool`,
          [user.id, day, count, limit, tool, each],
        );
        return { row: r.rows[0], current: r.rows[0] ? undefined : await load(q, user.id, day) };
      }
      const r = await q.query<Row>(
        `insert into tool_usage (user_id, day, ${col}) select $1::uuid, $2::text, $3::int where $3::int <= $4::int
         on conflict (user_id, day) do update set ${col} = tool_usage.${col} + excluded.${col}, updated_at = now()
           where tool_usage.${col} + excluded.${col} <= $4::int
         returning converts, pdf_saves, by_tool`,
        [user.id, day, count, limit],
      );
      return { row: r.rows[0], current: r.rows[0] ? undefined : await load(q, user.id, day) };
    });

    const usage = await view(user, day, counted.row ?? counted.current, b.kind === 'convert' ? (b.tool ?? 'other') : undefined);
    if (!counted.row) {
      const left = usage[b.kind].remaining;
      const what = b.kind === 'convert' ? (usage.perTool ? 'uses of this converter' : 'conversions') : 'edited PDF saves';
      const message =
        left > 0
          ? `Only ${left} of your ${limit} ${what} are left today`
          : limit > 0
            ? `You have used all ${limit} ${what} for today`
            : `${b.kind === 'convert' ? 'Converting' : 'Saving edited PDFs'} is not part of your plan`;
      return reply.status(429).send({ error: { code: 'limit_reached', message }, kind: b.kind, usage });
    }
    return { kind: b.kind, counted: count, ...usage };
  });
}
