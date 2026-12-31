/**
 * PDF & Convert daily limits, client side (phone and website). Contract: backend/TOOLS-USAGE.md.
 * The tools run on the device; the server only counts. This file has the shared types, words and the
 * small "no connection" allowance; each app brings its own HTTP client and storage.
 */
import { convertPerTool, isPaid, isUnlimited, TOOL_LIMITS, type Plan } from '@/lib/plan';

export type ToolKind = 'convert' | 'pdf_save';

export type Counter = { used: number; limit: number; remaining: number };

export type ToolUsage = {
  day: string;
  resetsAt: number;
  plan: string;
  convert: Counter;
  pdf_save: Counter;
  plus: Record<ToolKind, number>;
  /** Paid plans: `convert` is for one converter (`tool`), not for all of them together. */
  tool?: string;
  /** Set by the apps when the numbers are the device's own count (server unreachable). */
  offline?: boolean;
  /** Set by the apps when there is no account and the device counts the Free numbers itself. */
  device?: boolean;
};

/** From lib/plan.ts. Used for the offline allowance and before the first answer. */
export const FREE_LIMITS: Record<ToolKind, number> = TOOL_LIMITS.free;
export const PLUS_LIMITS: Record<ToolKind, number> = TOOL_LIMITS.plus;

export type ConsumeResult =
  | { ok: true; usage: ToolUsage }
  | { ok: false; reason: 'limit'; usage: ToolUsage; message: string }
  | { ok: false; reason: 'signin'; message: string }
  | { ok: false; reason: 'error'; message: string };

const NOUN: Record<ToolKind, [string, string]> = {
  convert: ['conversion', 'conversions'],
  pdf_save: ['PDF save', 'PDF saves'],
};

export function noun(kind: ToolKind, n: number) {
  return NOUN[kind][n === 1 ? 0 : 1];
}

/** "3 of 5 conversions left today" */
export function leftText(c: Counter, kind: ToolKind) {
  return isUnlimited(c.limit) ? 'No daily limit' : `${c.remaining} of ${c.limit} ${noun(kind, c.limit)} left today`;
}

/** "Professional gives 500 a day for each converter" */
export function plusText(usage: ToolUsage, kind: ToolKind) {
  return `Professional gives ${usage.plus[kind]} ${kind === 'convert' ? 'a day for each converter' : `${noun(kind, 2)} a day`}`;
}

/** "3 of 5 conversions left today · Professional gives 500 a day for each converter" */
export function usageLine(usage: ToolUsage, kind: ToolKind) {
  const c = usage[kind];
  const left = leftText(c, kind);
  const plus = !isPaid(usage.plan) && usage.plus[kind] > c.limit ? ` · ${plusText(usage, kind)}` : '';
  return `${left}${usage.offline ? ' (offline)' : usage.device ? ' on this device' : ''}${plus}`;
}

/** Both counts for the foot of a page; one line when neither has a limit. */
export function usageLines(usage: ToolUsage): string[] {
  const free = (kind: ToolKind) => isUnlimited(usage[kind].limit);
  if (free('convert') && free('pdf_save')) return ['No daily limit on conversions or PDF saves'];
  if (convertPerTool(usage.plan)) return [`${usage.convert.limit} a day for each converter`, `${usage.pdf_save.limit} edited PDF saves a day`];
  return (['convert', 'pdf_save'] as const).map((kind) => (free(kind) ? `No daily limit on ${noun(kind, 2)}` : usageLine(usage, kind)));
}

/** "Resets at midnight" / "Resets in 3 h" */
export function resetText(usage: ToolUsage, now = Date.now()) {
  const h = Math.max(0, Math.round((usage.resetsAt - now) / 3_600_000));
  return h <= 1 ? 'Resets within the hour' : `Resets in ${h} hours (midnight IST)`;
}

/** Yyyy-mm-dd in India (UTC+05:30), like the server. */
export function todayIndia(now = Date.now()) {
  return new Date(now + 330 * 60_000).toISOString().slice(0, 10);
}

export function resetsAtIndia(day: string) {
  return Date.parse(`${day}T00:00:00+05:30`) + 86_400_000;
}

/* ------------------------------------------------------------------ offline allowance */

/** What the device remembers while the server cannot be reached. */
export type OfflineCount = { day: string; convert: number; pdf_save: number };

/** Usage as counted on the device (Free numbers unless the account's saved plan is given), for when the server cannot be reached. */
export function offlineUsage(count: OfflineCount | null, now = Date.now(), plan: Plan = 'free'): ToolUsage {
  const limits = TOOL_LIMITS[plan];
  const day = todayIndia(now);
  const c = count && count.day === day ? count : { day, convert: 0, pdf_save: 0 };
  const one = (kind: ToolKind): Counter => ({ used: c[kind], limit: limits[kind], remaining: Math.max(0, limits[kind] - c[kind]) });
  return { day, resetsAt: resetsAtIndia(day), plan, convert: one('convert'), pdf_save: one('pdf_save'), plus: PLUS_LIMITS, offline: true };
}

/**
 * A signed-in person's numbers to start from without the server: the last ones it gave today, or the limits of the
 * plan in the saved sign-in (Professional stays Professional without a connection). `last` from before an upgrade gets the new limits.
 */
export function accountUsage(last: ToolUsage | null, plan: Plan, now = Date.now(), tool?: string): ToolUsage {
  const known = last && last.day === todayIndia(now) ? last : null;
  // Paid plans count each converter on its own: what is known of another one says nothing about this one.
  const today = known && convertPerTool(known.plan) && known.tool !== tool ? { ...known, tool, convert: { used: 0, limit: known.convert.limit, remaining: known.convert.limit } } : known;
  if (today && (isPaid(today.plan) || !isPaid(plan))) return today;
  return offlineUsage(today ? { day: today.day, convert: today.convert.used, pdf_save: today.pdf_save.used } : null, now, plan);
}

/** Counts `n` offline if it fits; returns the new count or null when the allowance is used up. */
export function consumeOffline(count: OfflineCount | null, kind: ToolKind, n: number, now = Date.now()): OfflineCount | null {
  const day = todayIndia(now);
  const c = count && count.day === day ? { ...count } : { day, convert: 0, pdf_save: 0 };
  if (c[kind] + n > FREE_LIMITS[kind]) return null;
  c[kind] += n;
  return c;
}

/* ------------------------------------------------------------------ device counter (phone and website) */

/** Where a device counter keeps its numbers: AsyncStorage on the phone, localStorage on the website. */
export type CounterStorage = {
  get: (key: string) => Promise<string | null> | string | null;
  set: (key: string, value: string) => Promise<void> | void;
};

/** The key both apps use for the device's own count. */
export const DEVICE_COUNT_KEY = 'a4.tools.offline.v1';

function parseCount(raw: string | null): OfflineCount | null {
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<OfflineCount> | null) : null;
    if (!parsed || typeof parsed.day !== 'string') return null;
    return { day: parsed.day, convert: Number(parsed.convert) || 0, pdf_save: Number(parsed.pdf_save) || 0 };
  } catch {
    return null;
  }
}

/**
 * A per-device daily counter against the Free limits (FREE_LIMITS), per India day. Used when there is no
 * account ("This phone only", signed out on the website) and when the server cannot be reached.
 * `guest: true` marks the numbers as "no account" (`device`), otherwise as "offline".
 */
export function deviceCounter(storage: CounterStorage, key = DEVICE_COUNT_KEY) {
  async function read(): Promise<OfflineCount | null> {
    try {
      return parseCount(await storage.get(key));
    } catch {
      return null;
    }
  }
  async function write(count: OfflineCount) {
    try {
      await storage.set(key, JSON.stringify(count));
    } catch {
      // A full disk or private browsing only loses the count.
    }
  }
  const mark = (usage: ToolUsage, guest: boolean): ToolUsage => (guest ? { ...usage, offline: false, device: true } : usage);
  return {
    async usage(guest: boolean): Promise<ToolUsage> {
      return mark(offlineUsage(await read()), guest);
    },
    async consume(kind: ToolKind, count: number, guest: boolean, limitMessage: string): Promise<ConsumeResult> {
      const current = await read();
      const next = consumeOffline(current, kind, count);
      if (!next) return { ok: false, reason: 'limit', usage: mark(offlineUsage(current), guest), message: limitMessage };
      await write(next);
      return { ok: true, usage: mark(offlineUsage(next), guest) };
    },
  };
}

/* ------------------------------------------------------------------ signed in, server unreachable (phone) */

type PendingUse = { id: string; day: string; kind: ToolKind; count: number; tool?: string };
type AccountNotes = { account: string; usage: ToolUsage | null; pending: PendingUse[] };

/** The key of the phone's notes about the signed-in account's numbers. */
export const ACCOUNT_COUNT_KEY = 'a4.tools.account.v1';

/**
 * A signed-in person's numbers while the server cannot be reached: the last ones it gave plus the uses made
 * since, instead of a second, separate count. The uses are kept and sent when the server answers again. Notes of
 * another account or another day are ignored. `plan` is the plan in the saved sign-in. (The website keeps the same in its lib/tools-usage.ts.)
 */
export function accountCounter(storage: CounterStorage, account: () => string, plan: () => Plan, key = ACCOUNT_COUNT_KEY) {
  let turn: Promise<unknown> = Promise.resolve();
  let seq = 0;
  let sending = false;
  /** One change at a time, so two uses never overwrite each other's note. */
  function next<T>(work: () => Promise<T>): Promise<T> {
    const run = turn.then(work, work);
    turn = run.catch(() => undefined);
    return run;
  }
  async function read(): Promise<AccountNotes> {
    const empty: AccountNotes = { account: account(), usage: null, pending: [] };
    try {
      const raw = JSON.parse((await storage.get(key)) ?? 'null') as Partial<AccountNotes> | null;
      if (!raw || raw.account !== empty.account) return empty;
      const day = todayIndia();
      const usage = parseUsage(raw.usage);
      const pending = Array.isArray(raw.pending) ? raw.pending.filter((p) => p && p.day === day && (p.kind === 'convert' || p.kind === 'pdf_save') && p.count > 0) : [];
      return { account: empty.account, usage: usage && usage.day === day ? usage : null, pending };
    } catch {
      return empty;
    }
  }
  async function write(notes: AccountNotes) {
    try {
      await storage.set(key, JSON.stringify(notes));
    } catch {
      // A full disk only loses the note.
    }
  }
  function numbers(notes: AccountNotes, tool?: string): ToolUsage {
    const base = accountUsage(notes.usage, plan(), Date.now(), tool);
    const each = convertPerTool(base.plan);
    const one = (kind: ToolKind): Counter => {
      const used = base[kind].used + notes.pending.filter((p) => p.kind === kind && (kind !== 'convert' || !each || p.tool === tool)).reduce((n, p) => n + p.count, 0);
      return { used, limit: base[kind].limit, remaining: Math.max(0, base[kind].limit - used) };
    };
    return { ...base, convert: one('convert'), pdf_save: one('pdf_save'), offline: true };
  }
  return {
    /** The best numbers without the server. */
    usage: async (tool?: string) => numbers(await read(), tool),
    /** Remembers what the server said. */
    remember: (usage: ToolUsage, tool?: string) => next(async () => write({ ...(await read()), usage: { ...usage, tool, offline: undefined } })),
    waiting: async () => (await read()).pending.length > 0,
    /** Counts a use the server could not be told about yet. */
    consume: (kind: ToolKind, count: number, limitMessage: string, tool?: string): Promise<ConsumeResult> =>
      next(async () => {
        const notes = await read();
        const now = numbers(notes, tool);
        if (now[kind].remaining < count) return { ok: false, reason: 'limit', usage: now, message: limitMessage };
        seq += 1;
        notes.pending.push({ id: `${Date.now().toString(36)}-${seq}`, day: todayIndia(), kind, count, tool });
        await write(notes);
        return { ok: true, usage: numbers(notes, tool) };
      }),
    /**
     * Sends the waiting uses. `send` returns the server's numbers, 'drop' when the server will never take this one
     * (over the limit: it already happened), or null to try again later.
     */
    async settle(send: (kind: ToolKind, count: number, tool?: string) => Promise<ToolUsage | 'drop' | null>) {
      if (sending) return;
      sending = true;
      try {
        const who = account();
        for (const p of (await read()).pending) {
          const answer = await send(p.kind, p.count, p.tool);
          if (!answer || account() !== who) return;
          await next(async () => {
            const notes = await read();
            await write({ ...notes, usage: answer === 'drop' ? notes.usage : { ...answer, tool: p.tool }, pending: notes.pending.filter((x) => x.id !== p.id) });
          });
        }
      } finally {
        sending = false;
      }
    },
  };
}

/** Parses the server's JSON (GET or the 200/429 consume bodies). */
export function parseUsage(json: unknown): ToolUsage | null {
  const o = json as Partial<ToolUsage> | null;
  const ok = (c: unknown): c is Counter => !!c && typeof (c as Counter).used === 'number' && typeof (c as Counter).limit === 'number';
  if (!o || typeof o.day !== 'string' || !ok(o.convert) || !ok(o.pdf_save)) return null;
  const counter = (c: Counter): Counter => ({ used: c.used, limit: c.limit, remaining: typeof c.remaining === 'number' ? c.remaining : Math.max(0, c.limit - c.used) });
  return {
    day: o.day,
    resetsAt: typeof o.resetsAt === 'number' ? o.resetsAt : resetsAtIndia(o.day),
    plan: typeof o.plan === 'string' ? o.plan : 'free',
    convert: counter(o.convert),
    pdf_save: counter(o.pdf_save),
    ...(typeof o.tool === 'string' ? { tool: o.tool } : {}),
    plus: { convert: Number(o.plus?.convert) || PLUS_LIMITS.convert, pdf_save: Number(o.plus?.pdf_save) || PLUS_LIMITS.pdf_save },
  };
}
