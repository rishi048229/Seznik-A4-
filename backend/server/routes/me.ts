import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { confirmTarget, requireOwner } from '../confirm';
import type { Ctx } from '../context';
import { requireFeature, trimDevices } from '../gate';
import { pullPage, seqOf } from '../items';
import { planAllows } from '../shared/plan';
import { farPrints } from './print-jobs';
import { CURSOR, DEVICE_ID } from '../util';
import { parse } from '../validate';

export async function meRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  async function usage(userId: string) {
    const r = await ctx.db.tx((q) => q.query('select items_count, items_bytes, blobs_bytes, seq from user_sync where user_id = $1', [userId]), { userId });
    const u = r.rows[0];
    return { items: Number(u?.items_count ?? 0), bytes: Number(u?.items_bytes ?? 0) + Number(u?.blobs_bytes ?? 0), seq: Number(u?.seq ?? 0) };
  }

  app.get('/v1/me', async (req) => {
    const user = await ctx.authenticate(req);
    const [u, own, far] = await Promise.all([usage(user.id), confirmTarget(ctx, user.id), planAllows(user.plan, 'print_anywhere') ? farPrints(ctx, user) : null]);
    const lapsed = !user.limits.sync && u.seq > 0;
    return {
      userId: user.id,
      email: user.email ?? undefined,
      phone: user.phone ?? undefined,
      createdAt: user.createdAt.getTime(),
      /** false: signed in with an SMS code or Google only, so the apps ask for a code instead of a password. */
      hasPassword: !!own.hash,
      plan: user.plan,
      planStatus: user.limits.sync ? 'active' : lapsed ? 'lapsed' : 'free',
      limits: user.limits,
      usage: { items: u.items, bytes: u.bytes, quotaBytes: user.quotaBytes },
      ...(far ? { farPrints: far } : {}),
    };
  });

  app.delete('/v1/me', async (req, reply) => {
    const user = await ctx.authenticate(req);
    const proof = parse(z.object({ password: z.string().min(1).max(128).optional(), code: z.string().regex(/^\d{6}$/).optional() }).strict(), req.body ?? {});
    await requireOwner(ctx, req, user, proof);
    await ctx.limiter.enforce(`delete:u:${user.id}`, 5, 3600);
    // First, so an erased account is never charged again. If Razorpay cannot be asked, nothing is deleted.
    await ctx.stopAutopay(user.id);
    // Soft delete now (sign-in stops, tokens die); the worker removes rows and stored files.
    await ctx.db.tx(
      async (q) => {
        await q.query('update users set deleted_at = $2, token_version = token_version + 1 where id = $1', [user.id, new Date(ctx.now())]);
        await q.query('update refresh_tokens set revoked_at = now() where user_id = $1 and revoked_at is null', [user.id]);
        await q.query('delete from stream_tickets where user_id = $1', [user.id]);
        await q.query('delete from assistant_keys where user_id = $1', [user.id]); // the user's own AI key goes at once
        await ctx.audit(q, user.id, 'account_deleted', req);
      },
      { privileged: true },
    );
    ctx.endSessions(user.id);
    return reply.status(204).send();
  });

  app.put('/v1/devices/me', async (req) => {
    const user = await ctx.authenticate(req);
    const b = parse(
      z.object({
        deviceId: z.string().regex(DEVICE_ID),
        platform: z.enum(['android', 'ios', 'web']),
        name: z.string().trim().max(60).optional(),
        appVersion: z.string().trim().max(30).optional(),
        pushToken: z.string().max(500).nullable().optional(),
        lastPulledSeq: z.number().int().min(0).optional(),
      }).strict(),
      req.body,
    );
    await ctx.db.tx(
      async (q) => {
        const r = await q.query<{ inserted: boolean }>(
          `insert into devices (user_id, device_id, platform, name, app_version, push_token, last_pulled_seq)
           values ($1, $2, $3, $4, $5, $6, coalesce($7, 0))
           on conflict (user_id, device_id) do update set platform = excluded.platform,
             name = coalesce(excluded.name, devices.name), app_version = coalesce(excluded.app_version, devices.app_version),
             push_token = case when $8 then excluded.push_token else devices.push_token end,
             last_pulled_seq = greatest(devices.last_pulled_seq, coalesce($7, 0)), last_seen_at = now()
           returning (xmax = 0) as inserted`,
          [user.id, b.deviceId, b.platform, b.name ?? null, b.appVersion ?? null, b.pushToken ?? null, b.lastPulledSeq ?? null, b.pushToken !== undefined],
        );
        if (r.rows[0]?.inserted) await trimDevices(q, user.id);
      },
      { userId: user.id },
    );
    return { ok: true };
  });

  /** Far print: the printer this device has connected now (null: none), and whether jobs print there without asking. */
  app.put('/v1/devices/me/printer', async (req) => {
    const user = await ctx.authenticate(req);
    requireFeature(user, 'print_anywhere');
    ctx.memLimit(`printer:${user.id}`, 120, 60_000);
    const b = parse(
      z.object({
        deviceId: z.string().regex(DEVICE_ID),
        printer: z.object({ name: z.string().trim().min(1).max(60), state: z.enum(['ready', 'printing']) }).strict().nullable(),
        auto: z.boolean(),
      }).strict(),
      req.body,
    );
    // Only a device already in the list: one that was just signed out must not come back this way.
    await ctx.db.tx(
      (q) => q.query('update devices set printer_name = $3, printer_state = $4, auto_print = $5, last_seen_at = now() where user_id = $1 and device_id = $2', [user.id, b.deviceId, b.printer?.name ?? null, b.printer?.state ?? null, b.auto]),
      { userId: user.id },
    );
    ctx.streams.tell(user.id, b.deviceId);
    return { ok: true };
  });

  // Data portability: allowed on every plan, including lapsed and free (it just returns what exists).
  app.get('/v1/export', async (req) => {
    const user = await ctx.authenticate(req);
    const q = parse(z.object({ cursor: z.string().regex(CURSOR).optional() }).strict(), req.query);
    ctx.memLimit(`export:${user.id}`, 120, 60_000);
    return ctx.db.tx((tx) => pullPage(tx, user.id, seqOf(q.cursor), 100), { userId: user.id });
  });
}
