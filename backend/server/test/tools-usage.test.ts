import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { todayIndia } from '../mcp/documents';
import { DEFAULT_TOOL_LIMITS, MAX_CONSUME, resetsAtIndia, toolLimit } from '../routes/tools-usage';
import { UNLIMITED } from '../shared/plan';
import { Harness } from './helpers';

let h: Harness;
beforeAll(async () => {
  h = await Harness.create();
});
afterAll(async () => {
  await h.close();
});

const consume = (token: string, body: unknown) => h.req('POST', '/v1/usage/tools/consume', body, token);
const status = (token: string) => h.req('GET', '/v1/usage/tools', undefined, token);

describe('GET /v1/usage/tools', () => {
  test('needs sign-in', async () => {
    expect((await h.req('GET', '/v1/usage/tools')).status).toBe(401);
    expect((await h.req('POST', '/v1/usage/tools/consume', { kind: 'convert' })).status).toBe(401);
  });

  test('a new free account has 5 conversions and 5 PDF saves today, and sees the Professional numbers', async () => {
    const s = await h.signup('tools-free@example.com');
    const r = await status(s.accessToken);
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({
      plan: 'free',
      day: todayIndia(h.kit.clock.now()),
      convert: { used: 0, limit: 5, remaining: 5 },
      pdf_save: { used: 0, limit: 5, remaining: 5 },
      perTool: false,
      plus: { convert: 500, pdf_save: 500 },
    });
    expect(r.json.resetsAt).toBe(resetsAtIndia(r.json.day));
    expect(r.json.resetsAt).toBeGreaterThan(h.kit.clock.now());
  });

  test('Plus and Business limits come from the plans table', async () => {
    const p = await h.plusUser('tools-plus@example.com');
    expect((await status(p.accessToken)).json).toMatchObject({ plan: 'plus', perTool: true, convert: { limit: 500 }, pdf_save: { limit: 500 } });
    const b = await h.signup('tools-biz@example.com');
    await h.setPlan('tools-biz@example.com', 'business');
    expect((await status(b.accessToken)).json).toMatchObject({ plan: 'business', convert: { limit: UNLIMITED }, pdf_save: { limit: UNLIMITED } });
  });

  test('a lapsed Plus plan counts as Free', async () => {
    const s = await h.signup('tools-lapsed@example.com');
    await h.setPlan('tools-lapsed@example.com', 'plus', new Date(h.kit.clock.now() - 1000));
    expect((await status(s.accessToken)).json).toMatchObject({ plan: 'free', convert: { limit: 5 } });
  });
});

describe('POST /v1/usage/tools/consume', () => {
  test('counts down and refuses with 429 limit_reached at the limit', async () => {
    const s = await h.signup('tools-count@example.com');
    for (let i = 1; i <= 5; i++) {
      const r = await consume(s.accessToken, { kind: 'convert' });
      expect(r.status).toBe(200);
      expect(r.json).toMatchObject({ kind: 'convert', counted: 1, convert: { used: i, limit: 5, remaining: 5 - i } });
    }
    const over = await consume(s.accessToken, { kind: 'convert' });
    expect(over.status).toBe(429);
    expect(over.json.error.code).toBe('limit_reached');
    expect(over.json.error.message).toMatch(/all 5 conversions/);
    expect(over.json).toMatchObject({ kind: 'convert', usage: { convert: { used: 5, remaining: 0 } } });
    // PDF saves are counted separately.
    const save = await consume(s.accessToken, { kind: 'pdf_save' });
    expect(save.json).toMatchObject({ pdf_save: { used: 1, limit: 5, remaining: 4 }, convert: { used: 5 } });
  });

  test('a batch is all or nothing', async () => {
    const s = await h.signup('tools-batch@example.com');
    expect((await consume(s.accessToken, { kind: 'convert', count: 3 })).json.convert.remaining).toBe(2);
    const r = await consume(s.accessToken, { kind: 'convert', count: 3 });
    expect(r.status).toBe(429);
    expect(r.json.error.message).toMatch(/Only 2 of your 5/);
    expect((await status(s.accessToken)).json.convert.used).toBe(3);
    expect((await consume(s.accessToken, { kind: 'convert', count: 2 })).json.convert.remaining).toBe(0);
    // A first request bigger than the limit inserts nothing.
    const t = await h.signup('tools-big@example.com');
    expect((await consume(t.accessToken, { kind: 'pdf_save', count: 6 })).status).toBe(429);
    expect((await status(t.accessToken)).json.pdf_save.used).toBe(0);
  });

  test('requests at the same time never go past the limit', async () => {
    const s = await h.signup('tools-race@example.com');
    const results = await Promise.all(Array.from({ length: 8 }, () => consume(s.accessToken, { kind: 'pdf_save' })));
    expect(results.filter((r) => r.status === 200)).toHaveLength(5);
    expect(results.filter((r) => r.status === 429)).toHaveLength(3);
    expect((await status(s.accessToken)).json.pdf_save).toEqual({ used: 5, limit: 5, remaining: 0 });
  });

  test('Professional: 500 a day for each converter on its own; Starter: 5 for all together', async () => {
    const p = await h.plusUser('tools-plus2@example.com');
    const word = { kind: 'convert', tool: 'word-to-pdf' };
    for (let i = 0; i < 5; i++) expect((await consume(p.accessToken, { ...word, count: 100 })).status).toBe(200);
    const over = await consume(p.accessToken, word);
    expect(over.status).toBe(429);
    expect(over.json.error.message).toBe('You have used all 500 uses of this converter for today');
    expect((await consume(p.accessToken, { kind: 'convert', tool: 'pdf-to-excel' })).json.convert).toEqual({ used: 1, limit: 500, remaining: 499 });
    // An app from before this sends no name.
    expect((await consume(p.accessToken, { kind: 'convert' })).json.convert.used).toBe(1);
    const of = async (tool?: string) => (await h.req('GET', `/v1/usage/tools${tool ? `?tool=${tool}` : ''}`, undefined, p.accessToken)).json.convert.used;
    expect([await of('word-to-pdf'), await of('pdf-to-excel'), await of('merge'), await of()]).toEqual([500, 1, 0, 500]);
    const f = await h.signup('tools-each@example.com');
    expect((await consume(f.accessToken, { ...word, count: 4 })).status).toBe(200);
    expect((await consume(f.accessToken, { kind: 'convert', tool: 'pdf-to-excel', count: 2 })).status).toBe(429);
    expect((await consume(f.accessToken, { kind: 'convert', tool: 'pdf-to-excel' })).json.convert).toEqual({ used: 5, limit: 5, remaining: 0 });
  });

  test('one converter used by many requests at once never goes past its limit', async () => {
    const p = await h.plusUser('tools-race2@example.com');
    const all = await Promise.all(Array.from({ length: 8 }, () => consume(p.accessToken, { kind: 'convert', tool: 'merge', count: 100 })));
    expect(all.filter((r) => r.status === 200)).toHaveLength(5);
  });

  test('rejects bad bodies', async () => {
    const s = await h.signup('tools-bad@example.com');
    for (const body of [{}, { kind: 'print' }, { kind: 'convert', count: 0 }, { kind: 'convert', count: MAX_CONSUME + 1 }, { kind: 'convert', count: 1.5 }, { kind: 'convert', extra: 1 }, { kind: 'convert', tool: 'A b' }]) {
      expect((await consume(s.accessToken, body)).status).toBe(400);
    }
  });

  test('a limit of 0 refuses everything with a plan message', async () => {
    const s = await h.signup('tools-zero@example.com');
    await h.kit.deps.db.tx((q) => q.query(`update plans set limits = limits || '{"pdf_edit_saves_per_day": 0}'::jsonb where id = 'free'`), { privileged: true });
    (h.ctx as any).plansCache = undefined;
    try {
      const r = await consume(s.accessToken, { kind: 'pdf_save' });
      expect(r.status).toBe(429);
      expect(r.json.error.message).toMatch(/not part of your plan/);
    } finally {
      await h.kit.deps.db.tx((q) => q.query(`update plans set limits = limits || '{"pdf_edit_saves_per_day": 5}'::jsonb where id = 'free'`), { privileged: true });
      (h.ctx as any).plansCache = undefined;
    }
  });

  test("yesterday's use does not count today, and rows are owner-only", async () => {
    const s = await h.signup('tools-day@example.com');
    const other = await h.signup('tools-other@example.com');
    await h.kit.deps.db.tx((q) => q.query(`insert into tool_usage (user_id, day, converts) values ($1, '2000-01-01', 10)`, [s.user.id]), { privileged: true });
    expect((await status(s.accessToken)).json.convert.used).toBe(0);
    await consume(s.accessToken, { kind: 'convert', count: 2 });
    expect((await status(other.accessToken)).json.convert.used).toBe(0);
    // Under the other user's id, row level security hides the first user's rows.
    const seen = await h.kit.deps.db.tx((q) => q.query('select * from tool_usage where user_id = $1', [s.user.id]), { userId: other.user.id });
    expect(seen.rows).toHaveLength(0);
    const own = await h.kit.deps.db.tx((q) => q.query('select day, converts from tool_usage where user_id = $1 order by day', [s.user.id]), { userId: s.user.id });
    expect(own.rows.map((r: any) => [r.day, r.converts])).toEqual([['2000-01-01', 10], [todayIndia(h.kit.clock.now()), 2]]);
  });
});

describe('helpers', () => {
  test('the day turns at midnight in India, not UTC', () => {
    expect(todayIndia(Date.parse('2026-12-21T18:29:00Z'))).toBe('2026-12-21');
    expect(todayIndia(Date.parse('2026-12-21T18:30:00Z'))).toBe('2026-12-22');
    expect(resetsAtIndia('2026-12-22')).toBe(Date.parse('2026-12-22T18:30:00Z'));
  });
  test('limits fall back to the defaults when a plan has no value', () => {
    expect(toolLimit({ plan: 'plus', limits: {} as any }, 'convert')).toBe(DEFAULT_TOOL_LIMITS.plus.convert);
    expect(toolLimit({ plan: 'unknown', limits: {} as any }, 'pdf_save')).toBe(5);
    expect(toolLimit({ plan: 'free', limits: { convert_per_day: 3 } as any }, 'convert')).toBe(3);
  });
});
