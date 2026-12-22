/**
 * PDF & Convert daily limits, client side (phone and website). Contract: backend/TOOLS-USAGE.md.
 * The tools run on the device; the server only counts. This file has the shared types, words and the
 * small "no connection" allowance; each app brings its own HTTP client and storage.
 */

export type ToolKind = 'convert' | 'pdf_save';

export type Counter = { used: number; limit: number; remaining: number };

export type ToolUsage = {
  day: string;
  resetsAt: number;
  plan: string;
  convert: Counter;
  pdf_save: Counter;
  plus: Record<ToolKind, number>;
  /** Set by the apps when the numbers are the device's own count (server unreachable). */
  offline?: boolean;
};

/** Same numbers as the Free plan (db/007_tools_usage.sql). Used for the offline allowance and before the first answer. */
export const FREE_LIMITS: Record<ToolKind, number> = { convert: 10, pdf_save: 5 };
export const PLUS_LIMITS: Record<ToolKind, number> = { convert: 500, pdf_save: 500 };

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

/** "7 of 10 conversions left today · Plus gives 500" */
export function usageLine(usage: ToolUsage, kind: ToolKind) {
  const c = usage[kind];
  const left = `${c.remaining} of ${c.limit} ${noun(kind, c.limit)} left today`;
  const plus = usage.plan === 'free' && usage.plus[kind] > c.limit ? ` · Plus gives ${usage.plus[kind]}` : '';
  return `${left}${plus}${usage.offline ? ' (offline)' : ''}`;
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

/** Usage as counted on the device (Free numbers), for when the server cannot be reached. */
export function offlineUsage(count: OfflineCount | null, now = Date.now()): ToolUsage {
  const day = todayIndia(now);
  const c = count && count.day === day ? count : { day, convert: 0, pdf_save: 0 };
  const one = (kind: ToolKind): Counter => ({ used: c[kind], limit: FREE_LIMITS[kind], remaining: Math.max(0, FREE_LIMITS[kind] - c[kind]) });
  return { day, resetsAt: resetsAtIndia(day), plan: 'free', convert: one('convert'), pdf_save: one('pdf_save'), plus: PLUS_LIMITS, offline: true };
}

/** Counts `n` offline if it fits; returns the new count or null when the allowance is used up. */
export function consumeOffline(count: OfflineCount | null, kind: ToolKind, n: number, now = Date.now()): OfflineCount | null {
  const day = todayIndia(now);
  const c = count && count.day === day ? { ...count } : { day, convert: 0, pdf_save: 0 };
  if (c[kind] + n > FREE_LIMITS[kind]) return null;
  c[kind] += n;
  return c;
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
    plus: { convert: Number(o.plus?.convert) || PLUS_LIMITS.convert, pdf_save: Number(o.plus?.pdf_save) || PLUS_LIMITS.pdf_save },
  };
}
