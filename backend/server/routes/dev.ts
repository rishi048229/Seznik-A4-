import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Ctx } from '../context';
import { E } from '../errors';
import { PLANS, type Plan } from '../shared/plan';
import { SHA256_HEX } from '../util';
import { parse } from '../validate';

/** Local dev + smoke test only (registered when Deps.dev is set). Never in production. */
export async function devRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  const dev = ctx.d.dev!;

  app.get('/dev/outbox', async (req) => {
    const to = (req.query as any)?.to;
    return {
      emails: dev.emails.filter((m) => !to || m.to === to),
      sms: dev.sms.filter((m) => !to || m.to === to),
    };
  });

  app.post('/dev/plan', async (req, reply) => {
    const b = parse(z.object({ email: z.string(), plan: z.enum(PLANS as [Plan, ...Plan[]]) }).strict(), req.body);
    const r = await ctx.db.tx(async (q) => {
      const u = (await q.query('select id from users where email = $1 and deleted_at is null', [b.email.toLowerCase()])).rows[0];
      if (!u) return false;
      await ctx.setPlan(q, u.id, b.plan, null);
      return true;
    }, { privileged: true });
    if (!r) throw E.notFound('No such user');
    return reply.send({ ok: true });
  });

  // In-memory object store: the "presigned" URLs from MemoryStore point here.
  app.register(async (blob) => {
    blob.addContentTypeParser('*', { parseAs: 'buffer', bodyLimit: 17 * 1024 * 1024 }, (_req, body, done) => done(null, body));
    blob.put('/dev/blob/*', { bodyLimit: 17 * 1024 * 1024 }, async (req, reply) => {
      const key = (req.params as any)['*'] as string;
      if (!/^[0-9a-f-]{36}\/b\/[a-f0-9]{64}$/.test(key) || !SHA256_HEX.test(key.slice(-64))) throw E.badRequest('bad key');
      dev.store.put(key, Buffer.isBuffer(req.body) ? req.body : Buffer.from(String(req.body ?? '')), String(req.headers['content-type'] ?? ''));
      return reply.status(200).send({ ok: true });
    });
    blob.get('/dev/blob/*', async (req, reply) => {
      const o = dev.store.objects.get((req.params as any)['*']);
      if (!o) throw E.notFound();
      return reply.header('content-type', o.contentType).send(o.bytes);
    });
  });
}
