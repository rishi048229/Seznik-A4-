import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Ctx } from '../context';
import { requireSync } from '../gate';
import { DEVICE_ID, randomToken, sha256 } from '../util';
import { parse } from '../validate';

export async function streamRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  const registry = ctx.streams;
  const ttl = ctx.cfg.limits.ticketTtlSec;

  app.post('/v1/stream-ticket', async (req) => {
    const user = await ctx.authenticate(req);
    await ctx.limiter.enforce(`ticket:u:${user.id}`, 30, 60);
    const b = parse(z.object({ deviceId: z.string().regex(DEVICE_ID) }).strict(), req.body);
    await ctx.db.tx((q) => requireSync(ctx, q, user, 'read'), { userId: user.id });
    const ticket = randomToken(32);
    await ctx.db.query('insert into stream_tickets (ticket_hash, user_id, device_id, expires_at) values ($1, $2, $3, $4)', [
      sha256(ticket),
      user.id,
      b.deviceId,
      new Date(ctx.now() + ttl * 1000),
    ]);
    return { ticket, expiresIn: ttl };
  });

  // The ticket travels in the first message, never in the URL (URLs end up in logs).
  const pending = new Map<string, number>(); // sockets that have not sent a valid ticket yet, per IP
  app.get('/v1/stream', { websocket: true }, (socket, req) => {
    let authed = false;
    const ip = ctx.ipKey(req);
    const n = (pending.get(ip) ?? 0) + 1;
    if (n > 20) return void socket.close(4429, 'too many connections');
    pending.set(ip, n);
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      const left = (pending.get(ip) ?? 1) - 1;
      if (left <= 0) pending.delete(ip);
      else pending.set(ip, left);
    };
    socket.on('close', release);
    const timer = setTimeout(() => {
      if (!authed) socket.close(4401, 'auth timeout');
    }, 5000);
    socket.once('message', (raw: Buffer) => {
      void (async () => {
        try {
          const msg = JSON.parse(raw.toString());
          const ticket = typeof msg?.ticket === 'string' && msg.t === 'auth' ? msg.ticket : '';
          if (!ticket || ticket.length > 100) throw new Error('bad');
          // Single use: the delete only returns a row once.
          const r = await ctx.db.query('delete from stream_tickets where ticket_hash = $1 returning user_id, device_id, expires_at', [sha256(ticket)]);
          const t = r.rows[0];
          if (!t || new Date(t.expires_at).getTime() <= ctx.now()) throw new Error('bad');
          authed = true;
          clearTimeout(timer);
          release();
          if (!registry.add(t.user_id, socket as any, t.device_id)) return void socket.close(4429, 'too many connections');
          socket.send(JSON.stringify({ t: 'ready' }));
        } catch {
          socket.close(4401, 'unauthorized');
        }
      })();
    });
    socket.on('close', () => clearTimeout(timer));
  });
}

