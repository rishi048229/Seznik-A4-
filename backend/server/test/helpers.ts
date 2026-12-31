import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app';
import type { Ctx } from '../context';
import { makeKit, type Kit } from '../testkit';

export interface Session { accessToken: string; refreshToken: string; user: { id: string; email: string | null; phone: string | null; plan: string } }

let ipn = 1;
export class Harness {
  ip = '10.0.0.1';
  constructor(public kit: Kit, public app: FastifyInstance, public ctx: Ctx) {}

  static async create(o: Parameters<typeof makeKit>[0] & { logStream?: { write(s: string): void }; paymentFetch?: typeof fetch } = {}) {
    const kit = await makeKit({ ...o, env: { TRUST_PROXY: '1', ...o.env } });
    kit.deps.paymentFetch = o.paymentFetch;
    const { app, ctx } = await buildApp(kit.deps, o.logStream ? { logStream: o.logStream } : { logger: false });
    await app.ready();
    return new Harness(kit, app, ctx);
  }

  async close() {
    await this.app.close();
    await this.kit.handle.db.close();
  }

  async req(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, body?: unknown, token?: string, extra: Record<string, string> = {}) {
    const res = await this.app.inject({
      method,
      url,
      headers: { 'x-forwarded-for': this.ip, ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...extra },
      payload: body !== undefined ? JSON.stringify(body) : undefined,
    });
    let json: any;
    try { json = res.body ? JSON.parse(res.body) : undefined; } catch { json = undefined; }
    return { status: res.statusCode, json, headers: res.headers };
  }

  /** The last 6-digit code mailed to `to`. */
  async lastCode(to: string): Promise<string> {
    await this.ctx.idle();
    const m = [...this.kit.email.outbox].reverse().find((x) => x.to === to) ?? undefined;
    const t = m?.text ?? [...this.kit.sms.outbox].reverse().find((x) => x.to === to)?.text;
    const code = /\b(\d{6})\b/.exec(t ?? '')?.[1];
    if (!code) throw new Error('no code sent to ' + to);
    return code;
  }

  async signup(email: string, password = 'correct horse battery', deviceId = 'dev_' + email.split('@')[0]): Promise<Session> {
    this.ip = `10.1.${ipn >> 8}.${ipn++ & 255}`; // each new account signs up from its own address
    const r = await this.req('POST', '/v1/auth/signup', { email, password });
    if (r.status !== 202) throw new Error('signup ' + r.status + JSON.stringify(r.json));
    const code = await this.lastCode(email);
    const v = await this.req('POST', '/v1/auth/verify-email', { email, code, password, deviceId, platform: 'web' });
    if (v.status !== 200) throw new Error('verify ' + v.status + JSON.stringify(v.json));
    return v.json;
  }

  async setPlan(email: string, plan: 'free' | 'plus' | 'business', expires: Date | null = null) {
    await this.kit.deps.db.tx(async (q) => {
      const u = (await q.query('select id from users where email = $1', [email])).rows[0];
      await this.ctx.setPlan(q, u.id, plan, expires);
    }, { privileged: true });
  }

  /** Signed-up user on the Plus plan. */
  async plusUser(email: string, deviceId?: string) {
    const s = await this.signup(email, undefined, deviceId);
    await this.setPlan(email, 'plus');
    return s;
  }
}

export const doc = (id: string, updatedAt: number, extra: Record<string, unknown> = {}) => ({
  collection: 'documents',
  id,
  updatedAt,
  data: { kind: 'bill', title: id, total: 100, ...extra },
});
