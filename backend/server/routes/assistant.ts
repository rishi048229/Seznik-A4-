// Seznik Assistant: the in-app AI chat on the user's OWN AI key. Contract: backend/ASSISTANT.md.
import { randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { openKey, keyPreview, sealKey } from '../assistant/crypto';
import { runLoop } from '../assistant/loop';
import { SYSTEM_PROMPT, dateLine } from '../assistant/prompt';
import { PROVIDERS, PROVIDER_IDS, ProviderError, providerFor, type ProviderId } from '../assistant/providers';
import { TOOL_DEFS, execTool, runningLabel, type Card } from '../assistant/tools';
import type { AuthUser, Ctx } from '../context';
import type { Queryable } from '../db';
import { ApiError, E } from '../errors';
import { todayIndia } from '../mcp/documents';
import { parse } from '../validate';

/** Rows kept per thread (user and assistant messages together). */
export const MAX_THREAD_MESSAGES = 60;
export const CHAT_RATE = { max: 10, windowSec: 60 };
export const KEY_RATE = { max: 10, windowSec: 600 };
/** Items the assistant writes are pushed as this device, like any other device's change. */
export const ASSISTANT_DEVICE_ID = 'seznik-assistant';
const KEEP_ALIVE_MS = 15_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const monthIndia = (now: number) => todayIndia(now).slice(0, 7);
export const assistantLimit = (u: AuthUser) => Math.max(0, Number(u.limits.assistant_messages_month) || 0);

const off = () => new ApiError(503, 'assistant_off', 'The Seznik Assistant is not available right now');
const planRequired = () => E.planRequired('The Seznik Assistant needs the Plus or Business plan');
const noKey = (m = 'Connect your AI first (Claude, Gemini or ChatGPT) with your own API key') => new ApiError(409, 'no_key', m);
const limitReached = (limit: number) => new ApiError(429, 'limit_reached', `You have used all ${limit} assistant messages for this month`);

interface KeyRow { provider: ProviderId; key_ciphertext: Buffer; key_iv: Buffer; key_tag: Buffer; key_preview: string; models: string[]; model: string; created_at: Date }
interface ThreadRow { id: string; title: string; provider: ProviderId; model: string; message_count: number; created_at: Date; updated_at: Date }

const threadView = (t: ThreadRow) => ({ id: t.id, title: t.title, provider: t.provider, model: t.model, createdAt: new Date(t.created_at).getTime(), updatedAt: new Date(t.updated_at).getTime() });
export const threadTitle = (message: string) => message.replace(/\s+/g, ' ').trim().slice(0, 60).trim() || 'New chat';

export async function assistantRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  const adapter = (id: ProviderId) => providerFor(ctx.d.assistantProviders, id);
  const tx = <T>(user: AuthUser, fn: (q: Queryable) => Promise<T>) => ctx.db.tx(fn, { userId: user.id });

  const loadKey = (q: Queryable, userId: string) =>
    q.query<KeyRow>('select provider, key_ciphertext, key_iv, key_tag, key_preview, models, model, created_at from assistant_keys where user_id = $1', [userId]).then((r) => r.rows[0]);
  const usedThisMonth = (q: Queryable, userId: string, month: string) =>
    q.query<{ messages: number }>('select messages from assistant_usage where user_id = $1 and month = $2', [userId, month]).then((r) => Number(r.rows[0]?.messages ?? 0));

  async function status(user: AuthUser) {
    const month = monthIndia(ctx.now());
    const limit = assistantLimit(user);
    const [k, used] = await tx(user, async (q) => [await loadKey(q, user.id), await usedThisMonth(q, user.id, month)] as const);
    return {
      configured: !!ctx.cfg.assistantKeySecret,
      plan: user.plan,
      allowed: limit > 0,
      providers: PROVIDERS,
      connection: k ? { provider: k.provider, keyPreview: k.key_preview, model: k.model, models: k.models, connectedAt: new Date(k.created_at).getTime() } : null,
      usage: { month, used, limit },
    };
  }

  app.get('/v1/assistant', async (req) => status(await ctx.authenticate(req)));

  app.put('/v1/assistant/key', async (req) => {
    const user = await ctx.authenticate(req);
    const secret = ctx.cfg.assistantKeySecret;
    if (!secret) throw off();
    if (!assistantLimit(user)) throw planRequired();
    const b = parse(
      z.object({ provider: z.enum(PROVIDER_IDS as [ProviderId, ...ProviderId[]]), key: z.string().trim().min(8).max(500).regex(/^\S+$/), model: z.string().trim().min(1).max(120).optional() }).strict(),
      req.body,
    );
    await ctx.limiter.enforce(`assistant:key:u:${user.id}`, KEY_RATE.max, KEY_RATE.windowSec);
    const ad = adapter(b.provider);
    let models: string[];
    try {
      models = (await ad.listModels(b.key, AbortSignal.timeout(20_000))).filter((m) => m.length <= 120).slice(0, 300);
    } catch (e) {
      if (e instanceof ProviderError && e.code === 'key_invalid') throw new ApiError(400, 'invalid_key', 'The provider did not accept this key. Check it and paste it again.');
      throw new ApiError(502, 'provider_unreachable', 'Could not reach the AI provider to check the key. Try again in a moment.');
    }
    if (!models.length) throw new ApiError(400, 'invalid_key', 'This key has no chat models that can use tools.');
    if (b.model && !models.includes(b.model)) throw E.badRequest('That model is not available with this key');
    const model = b.model ?? ad.defaultModel(models);
    const sealed = sealKey(secret, user.id, b.provider, b.key);
    await tx(user, (q) =>
      q.query(
        `insert into assistant_keys (user_id, provider, key_ciphertext, key_iv, key_tag, key_preview, models, model, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, now(), now())
         on conflict (user_id) do update set provider = excluded.provider, key_ciphertext = excluded.key_ciphertext, key_iv = excluded.key_iv,
           key_tag = excluded.key_tag, key_preview = excluded.key_preview, models = excluded.models, model = excluded.model,
           created_at = now(), updated_at = now()`,
        [user.id, b.provider, sealed.ciphertext, sealed.iv, sealed.tag, keyPreview(b.key), models, model],
      ),
    );
    return status(user);
  });

  app.patch('/v1/assistant', async (req) => {
    const user = await ctx.authenticate(req);
    if (!ctx.cfg.assistantKeySecret) throw off();
    if (!assistantLimit(user)) throw planRequired();
    const b = parse(z.object({ model: z.string().trim().min(1).max(120) }).strict(), req.body);
    await tx(user, async (q) => {
      const k = await loadKey(q, user.id);
      if (!k) throw noKey();
      if (!k.models.includes(b.model)) throw E.badRequest('That model is not available with this key');
      await q.query('update assistant_keys set model = $2, updated_at = now() where user_id = $1', [user.id, b.model]);
    });
    return status(user);
  });

  // Allowed even when the assistant is off: a user can always remove their key.
  app.delete('/v1/assistant/key', async (req, reply) => {
    const user = await ctx.authenticate(req);
    await tx(user, (q) => q.query('delete from assistant_keys where user_id = $1', [user.id]));
    return reply.status(204).send();
  });

  app.get('/v1/assistant/threads', async (req) => {
    const user = await ctx.authenticate(req);
    ctx.memLimit(`assistant:read:${user.id}`, 120, 60_000);
    const r = await tx(user, (q) =>
      q.query<ThreadRow>('select id, title, provider, model, message_count, created_at, updated_at from assistant_threads where user_id = $1 order by updated_at desc limit 50', [user.id]),
    );
    return { threads: r.rows.map(threadView) };
  });

  app.get('/v1/assistant/threads/:id', async (req) => {
    const user = await ctx.authenticate(req);
    ctx.memLimit(`assistant:read:${user.id}`, 120, 60_000);
    const id = (req.params as { id: string }).id;
    if (!UUID.test(id)) throw E.notFound('No such chat');
    return tx(user, async (q) => {
      const t = (await q.query<ThreadRow>('select id, title, provider, model, message_count, created_at, updated_at from assistant_threads where user_id = $1 and id = $2', [user.id, id])).rows[0];
      if (!t) throw E.notFound('No such chat');
      const m = await q.query('select id, role, text, tools, cards, created_at from assistant_messages where user_id = $1 and thread_id = $2 order by seq', [user.id, id]);
      return {
        thread: threadView(t),
        messages: m.rows.map((r: any) => ({ id: r.id, role: r.role, text: r.text, tools: r.tools ?? [], cards: r.cards ?? [], createdAt: new Date(r.created_at).getTime() })),
      };
    });
  });

  app.delete('/v1/assistant/threads/:id', async (req, reply) => {
    const user = await ctx.authenticate(req);
    const id = (req.params as { id: string }).id;
    if (!UUID.test(id)) throw E.notFound('No such chat');
    const r = await tx(user, (q) => q.query('delete from assistant_threads where user_id = $1 and id = $2', [user.id, id]));
    if (!r.rowCount) throw E.notFound('No such chat');
    return reply.status(204).send();
  });

  app.post('/v1/assistant/chat', async (req, reply) => {
    const user = await ctx.authenticate(req);
    const secret = ctx.cfg.assistantKeySecret;
    if (!secret) throw off();
    const b = parse(z.object({ threadId: z.string().regex(UUID).optional(), message: z.string().trim().min(1).max(4000) }).strict(), req.body);

    // Every refusal before the stream is a normal JSON error.
    const limit = assistantLimit(user);
    if (!limit) throw planRequired();
    const now = ctx.now();
    const month = monthIndia(now);
    if ((await tx(user, (q) => usedThisMonth(q, user.id, month))) >= limit) throw limitReached(limit);
    await ctx.limiter.enforce(`assistant:chat:u:${user.id}`, CHAT_RATE.max, CHAT_RATE.windowSec);
    const k = await tx(user, (q) => loadKey(q, user.id));
    if (!k) throw noKey();
    const key = openKey(secret, user.id, k.provider, { ciphertext: k.key_ciphertext, iv: k.key_iv, tag: k.key_tag });
    if (!key) throw noKey('Your AI key needs to be connected again');
    let thread: ThreadRow | undefined;
    if (b.threadId) {
      thread = (await tx(user, (q) => q.query<ThreadRow>('select id, title, provider, model, message_count, created_at, updated_at from assistant_threads where user_id = $1 and id = $2', [user.id, b.threadId]))).rows[0];
      if (!thread) throw E.notFound('No such chat');
      if (thread.provider !== k.provider || thread.model !== k.model) throw E.conflict('This chat used a different AI model. Start a new chat.', 'thread_model_changed');
    }
    const ad = adapter(k.provider);

    if (thread && thread.message_count + 2 > MAX_THREAD_MESSAGES) {
      // Not counted: nothing was sent to the AI.
      const sse = openStream(ctx, req, reply);
      sse.send('thread', { id: thread.id, title: thread.title, provider: thread.provider, model: thread.model });
      sse.send('error', { code: 'too_long', message: 'This chat is too long. Start a new chat.' });
      return sse.end();
    }

    // Count the message (never past the limit, even with two requests at once), save the thread and the user message.
    const threadId = thread?.id ?? randomUUID();
    const title = thread?.title ?? threadTitle(b.message);
    const userNative = ad.userMessage(`${dateLine(now)}\n${b.message}`);
    const saved = await tx(user, async (q) => {
      const c = await q.query<{ messages: number }>(
        `insert into assistant_usage (user_id, month, messages) values ($1, $2, 1)
         on conflict (user_id, month) do update set messages = assistant_usage.messages + 1 where assistant_usage.messages < $3
         returning messages`,
        [user.id, month, limit],
      );
      if (!c.rows[0]) return null;
      if (!thread) await q.query('insert into assistant_threads (user_id, id, title, provider, model) values ($1, $2, $3, $4, $5)', [user.id, threadId, title, k.provider, k.model]);
      await q.query(`insert into assistant_messages (user_id, thread_id, id, role, native, text) values ($1, $2, $3, 'user', $4, $5)`, [
        user.id,
        threadId,
        randomUUID(),
        JSON.stringify([userNative]),
        b.message,
      ]);
      await q.query('update assistant_threads set message_count = message_count + 1, updated_at = now() where user_id = $1 and id = $2', [user.id, threadId]);
      const h = await q.query<{ native: unknown[] }>('select native from assistant_messages where user_id = $1 and thread_id = $2 order by seq', [user.id, threadId]);
      return { used: Number(c.rows[0].messages), history: h.rows.flatMap((r) => r.native) };
    });
    if (!saved) throw limitReached(limit);

    const sse = openStream(ctx, req, reply);
    sse.send('thread', { id: threadId, title, provider: k.provider, model: k.model });
    const writer = { user, deviceId: ASSISTANT_DEVICE_ID };
    let result;
    try {
      result = await runLoop({
        provider: ad,
        key,
        model: k.model,
        system: SYSTEM_PROMPT,
        history: saved.history,
        tools: TOOL_DEFS,
        signal: sse.signal,
        runningLabel,
        exec: (call) => execTool(ctx, writer, call.name, call.args, call.raw),
        events: {
          text: (delta) => sse.send('text', { delta }),
          tool: (e) => sse.send('tool', e),
          card: (c: Card) => sse.send('card', c),
        },
      });
    } catch (e) {
      ctx.logError(e, 'assistant loop failed');
      sse.send('error', { code: 'server_error', message: 'Something went wrong. Try again.' });
      return sse.end();
    }

    // Save the answer (also the partial text of a failed or stopped one) and the token counts.
    const messageId = randomUUID();
    try {
      await tx(user, async (q) => {
        const keep = result.native.length > 0 || result.text.length > 0;
        if (keep) {
          await q.query(`insert into assistant_messages (user_id, thread_id, id, role, native, text, tools, cards) values ($1, $2, $3, 'assistant', $4, $5, $6, $7)`, [
            user.id,
            threadId,
            messageId,
            JSON.stringify(result.native),
            result.text,
            JSON.stringify(result.tools),
            JSON.stringify(result.cards),
          ]);
        }
        await q.query('update assistant_usage set input_tokens = input_tokens + $3, output_tokens = output_tokens + $4 where user_id = $1 and month = $2', [
          user.id,
          month,
          result.usage.input,
          result.usage.output,
        ]);
        await q.query('update assistant_threads set message_count = message_count + $3, updated_at = now() where user_id = $1 and id = $2', [user.id, threadId, keep ? 1 : 0]);
      });
    } catch (e) {
      ctx.logError(e, 'assistant answer not saved');
      sse.send('error', { code: 'server_error', message: 'The answer could not be saved. Try again.' });
      return sse.end();
    }
    if (result.error) {
      if (result.error.code !== 'aborted') sse.send('error', { code: result.error.code, message: result.error.message });
    } else {
      sse.send('done', { messageId, usage: { used: saved.used, limit } });
    }
    return sse.end();
  });
}

/**
 * Server-sent events on the raw response (the reply is hijacked, as the MCP route does). Headers set so far (CORS,
 * request id) go along, plus the security headers the onSend hook would have added. Each event is written at once;
 * a comment line every 15 s keeps proxies from closing a quiet stream. `signal` aborts when the client goes away.
 */
function openStream(ctx: Ctx, req: FastifyRequest, reply: FastifyReply) {
  reply.hijack();
  const res = reply.raw;
  for (const [k, v] of Object.entries(reply.getHeaders())) if (v !== undefined) res.setHeader(k, v as any);
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'no-referrer');
  res.setHeader('content-security-policy', "default-src 'none'; frame-ancestors 'none'");
  if (ctx.cfg.nodeEnv === 'production') res.setHeader('strict-transport-security', 'max-age=15552000; includeSubDomains');
  res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' });
  // Write each event at once (no Nagle delay). Optional calls: app.inject's fake socket has neither.
  (req.raw.socket as { setNoDelay?: (v: boolean) => void } | undefined)?.setNoDelay?.(true);
  res.flushHeaders?.();

  const ac = new AbortController();
  const live = () => !res.writableEnded && !res.destroyed;
  res.on('close', () => {
    if (!res.writableFinished) ac.abort();
  });
  const ping = setInterval(() => {
    if (live()) res.write(': keep-alive\n\n');
  }, KEEP_ALIVE_MS);
  ping.unref();
  return {
    signal: ac.signal,
    send(event: string, data: unknown) {
      if (live()) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    },
    end() {
      clearInterval(ping);
      if (live()) res.end();
    },
  };
}
