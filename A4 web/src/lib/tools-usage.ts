import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import {
  accountUsage,
  consumeOffline,
  type ConsumeResult,
  DEVICE_COUNT_KEY,
  FREE_LIMITS,
  PLUS_LIMITS,
  offlineUsage,
  type OfflineCount,
  parseUsage,
  type ToolKind,
  type ToolUsage,
  todayIndia,
} from '@/lib/convert/usage';
import { asPlan, convertPerTool } from '@/lib/plan';
import { errorParts } from '@/lib/sync/core/auth-client';
import { AuthError } from '@/lib/sync/core/errors';
import { mcpMockActive } from '~/lib/mcp/api';
import { useMcpAccount } from '~/lib/mcp/account';
import { readCloudConfig } from '~/lib/sync/config';
import { syncController } from '~/lib/sync/manager';

/**
 * The website's client for backend/TOOLS-USAGE.md (PDF & Convert daily limits). Signed with the cloud-sync
 * session like the assistant. Nobody is blocked for not having an account (same rules as the phone,
 * src/lib/convert/usage-client.ts):
 * - Signed in: the server counts.
 * - Signed out (or a site without cloud): the Free numbers (usage.ts FREE_LIMITS), counted in this browser.
 * - Signed in but the server cannot be reached, is slow, or rejects the session: the same browser count, so
 *   a bad connection never blocks work.
 * In the dev server `?mock=1` counts locally as a Free account.
 */

/** The same per-device counter the phone app uses (`deviceCounter` in usage.ts), kept in localStorage here. */
const OFFLINE_KEY = DEVICE_COUNT_KEY;
const MOCK_KEY = 'a4.tools.mock.v1';
const TIMEOUT_MS = 8_000;

class UsageHttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly body: unknown
  ) {
    super(message);
  }
}

function readCount(key: string): OfflineCount | null {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as Partial<OfflineCount> | null) : null;
    if (!parsed || typeof parsed.day !== 'string') return null;
    return { day: parsed.day, convert: Number(parsed.convert) || 0, pdf_save: Number(parsed.pdf_save) || 0 };
  } catch {
    return null;
  }
}

function writeCount(key: string, count: OfflineCount) {
  try {
    localStorage.setItem(key, JSON.stringify(count));
  } catch {
    // Private mode: the count lasts until the tab closes.
  }
}

/* ------------------------------------------------------------------ dev mock (?mock=1): a Free account */

function mockUsage(): ToolUsage {
  const u = offlineUsage(readCount(MOCK_KEY));
  return { ...u, offline: false };
}

function mockConsume(kind: ToolKind, count: number): ConsumeResult {
  const next = consumeOffline(readCount(MOCK_KEY), kind, count);
  if (!next) {
    const usage = mockUsage();
    return { ok: false, reason: 'limit', usage, message: `You have used all ${usage[kind].limit} ${kind === 'convert' ? 'conversions' : 'edited PDF saves'} for today` };
  }
  writeCount(MOCK_KEY, next);
  return { ok: true, usage: mockUsage() };
}

/** Dev only: start the mock's day again. */
export function resetMockUsage() {
  try {
    localStorage.removeItem(MOCK_KEY);
  } catch {
    // nothing to reset
  }
}

/* ------------------------------------------------------------------ server */

async function request(method: 'GET' | 'POST', path: string, body?: unknown): Promise<unknown> {
  const config = readCloudConfig();
  if (!config) throw new UsageHttpError(503, 'not_configured', 'Cloud is not set up on this site', null);
  const session = syncController().session;
  let forced = false;
  for (;;) {
    let token: string;
    try {
      token = await session.accessToken(forced);
    } catch (error) {
      if (error instanceof AuthError) throw new UsageHttpError(401, 'unauthorized', 'Sign in to use the PDF tools', null);
      throw error;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(`${config.apiUrl}${path}`, {
        method,
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
        credentials: 'omit',
        cache: 'no-store',
      });
    } catch {
      throw new UsageHttpError(0, 'network', 'Could not reach Seznik', null);
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 401 && !forced) {
      forced = true;
      continue;
    }
    let json: unknown = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    if (!res.ok) {
      const parts = errorParts(json);
      throw new UsageHttpError(res.status, parts.code, parts.message ?? 'Something went wrong', json);
    }
    return json;
  }
}

/** The browser's own count (Free numbers), for guests (no account). */
function browserUsage(guest: boolean, count = readCount(OFFLINE_KEY)): ToolUsage {
  const usage = offlineUsage(count);
  return guest ? { ...usage, offline: false, device: true } : usage;
}

function consumeInBrowser(kind: ToolKind, count: number): ConsumeResult {
  const next = consumeOffline(readCount(OFFLINE_KEY), kind, count);
  if (!next) {
    const message = `You have used today’s ${FREE_LIMITS[kind]} free ${kind === 'convert' ? 'conversions' : 'edited PDF saves'} in this browser. Professional gives ${PLUS_LIMITS[kind]} ${kind === 'convert' ? 'a day for each converter' : 'a day'}`;
    return { ok: false, reason: 'limit', usage: browserUsage(true), message };
  }
  writeCount(OFFLINE_KEY, next);
  return { ok: true, usage: browserUsage(true, next) };
}

/* ------------------------------------------------------------------ signed in, server unreachable */

/**
 * When a signed-in user's count cannot reach the server (offline, slow, 5xx, session rejected), the tool
 * still goes ahead (never fail closed). The use is remembered and sent to the server once it answers again,
 * so the account's numbers catch up; until then the allowance is the last numbers the server gave.
 */
const SERVER_KEY = 'a4.tools.server.v1';
const PENDING_KEY = 'a4.tools.pending.v1';
/** How long a Download / Print waits for the count before going ahead anyway. */
const DEADLINE_MS = 6_000;

type Pending = { id: string; day: string; kind: ToolKind; count: number; tool?: string };

/** The converter on screen ("word-to-pdf"): paid plans count each one on its own. */
const toolHere = () => /^\/pdf\/([a-z0-9-]{1,40})/.exec(window.location.pathname)?.[1];
const useBody = (kind: ToolKind, count: number, tool?: string) => ({ kind, ...(kind === 'convert' && tool ? { tool } : {}), ...(count === 1 ? {} : { count: Math.min(100, count) }) });

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode: kept for this tab only.
  }
}

function pendingList(): Pending[] {
  const list = readJson<Pending[]>(PENDING_KEY);
  const day = todayIndia();
  return Array.isArray(list) ? list.filter((p) => p && p.day === day && (p.kind === 'convert' || p.kind === 'pdf_save') && p.count > 0) : [];
}

function setPending(list: Pending[]) {
  writeJson(PENDING_KEY, list.length ? list : null);
}

function rememberServer(usage: ToolUsage, tool = toolHere()) {
  writeJson(SERVER_KEY, { ...usage, tool });
}

/** The plan in the saved sign-in, known without a connection. */
const savedPlan = () => asPlan(syncController().session.user()?.plan);

/** The last server numbers (today's) or the saved plan's own limits, plus the uses not yet sent. */
function fallbackUsage(): ToolUsage {
  const tool = toolHere();
  const base = accountUsage(parseUsage(readJson<unknown>(SERVER_KEY)), savedPlan(), Date.now(), tool);
  const each = convertPerTool(base.plan);
  const extra = pendingList();
  const counter = (kind: ToolKind) => {
    const used = base[kind].used + extra.filter((p) => p.kind === kind && (kind !== 'convert' || !each || p.tool === tool)).reduce((s, p) => s + p.count, 0);
    return { used, limit: base[kind].limit, remaining: Math.max(0, base[kind].limit - used) };
  };
  return { ...base, convert: counter('convert'), pdf_save: counter('pdf_save'), offline: true };
}

/** Uses whose server answer is still on its way (not to be sent twice). */
const inFlight = new Set<string>();
let reconciling = false;

/** Sends the uses made while the server could not be reached. Best effort; never throws. */
async function reconcile() {
  if (reconciling) return;
  reconciling = true;
  try {
    for (const p of pendingList()) {
      if (inFlight.has(p.id)) continue;
      try {
        const usage = parseUsage(await request('POST', '/v1/usage/tools/consume', useBody(p.kind, p.count, p.tool)));
        if (usage) rememberServer(usage, p.tool);
      } catch (error) {
        // Over the limit: the use already happened, so it is simply dropped. Anything else: try later.
        if (!(error instanceof UsageHttpError && (error.code === 'limit_reached' || error.status === 400))) break;
      }
      setPending(pendingList().filter((x) => x.id !== p.id));
    }
  } finally {
    reconciling = false;
  }
}

/* ------------------------------------------------------------------ status the pages show */

export type ChargeStatus = { charging: number; slow: boolean; sessionExpired: boolean };
let status: ChargeStatus = { charging: 0, slow: false, sessionExpired: false };
const listeners = new Set<() => void>();
function setStatus(patch: Partial<ChargeStatus>) {
  status = { ...status, ...patch };
  listeners.forEach((l) => l());
}

/** Whether a count is in progress (show "Preparing…"), slow, or the sign-in has expired. */
export function useChargeStatus(): ChargeStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status
  );
}

export function dismissSessionExpired() {
  setStatus({ sessionExpired: false });
}

/** Today's numbers. `guest` (signed out): counted in this browser. Never throws. */
export async function fetchToolUsage(guest = false): Promise<ToolUsage> {
  if (import.meta.env.DEV && mcpMockActive()) return mockUsage();
  if (guest) return browserUsage(true);
  try {
    const tool = toolHere();
    const usage = parseUsage(await request('GET', `/v1/usage/tools${tool ? `?tool=${tool}` : ''}`));
    if (!usage) return fallbackUsage();
    rememberServer(usage);
    if (pendingList().length) {
      await reconcile();
      return pendingList().length ? fallbackUsage() : (parseUsage(readJson<unknown>(SERVER_KEY)) ?? usage);
    }
    return usage;
  } catch {
    return fallbackUsage();
  }
}

/** Signed in, the server could not be used: go ahead if the last known allowance has room, and send it later. */
function consumeFallback(kind: ToolKind, count: number, id: string): ConsumeResult {
  const usage = fallbackUsage();
  if (usage[kind].remaining < count) {
    return { ok: false, reason: 'limit', usage, message: `You have used today’s ${usage[kind].limit} ${kind === 'convert' ? 'conversions' : 'edited PDF saves'}` };
  }
  setPending([...pendingList(), { id, day: todayIndia(), kind, count, tool: toolHere() }]);
  return { ok: true, usage: fallbackUsage() };
}

let seq = 0;

/**
 * Counts `count` uses of `kind`. `ok: false` means do not make it: 'limit' (show the limit panel) or
 * 'error' (show the message). Signed out: counted in this browser. Signed in: the server counts; when it is
 * offline, slow (over 6 s), failing or rejects the session, the tool goes ahead anyway and the use is sent
 * to the server later.
 */
export async function consumeTool(kind: ToolKind, count = 1, guest = false): Promise<ConsumeResult> {
  if (import.meta.env.DEV && mcpMockActive()) return mockConsume(kind, count);
  if (guest) return consumeInBrowser(kind, count);
  const id = `${Date.now().toString(36)}-${(seq += 1)}`;
  const body = useBody(kind, count, toolHere());
  type Outcome = { usage: ToolUsage | null } | { error: unknown } | { late: true };
  inFlight.add(id);
  const call: Promise<Outcome> = request('POST', '/v1/usage/tools/consume', body).then(
    (json) => ({ usage: parseUsage(json) }),
    (error: unknown) => ({ error })
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  const outcome = await Promise.race([call, new Promise<Outcome>((resolve) => (timer = setTimeout(() => resolve({ late: true }), DEADLINE_MS)))]);
  clearTimeout(timer);

  if ('late' in outcome) {
    // Go ahead now; if the server's answer arrives after all, it has counted the use and the note is dropped.
    const result = consumeFallback(kind, count, id);
    void call.then((late) => {
      inFlight.delete(id);
      if ('usage' in late && late.usage) {
        rememberServer(late.usage);
        setPending(pendingList().filter((p) => p.id !== id));
      } else if ('error' in late && late.error instanceof UsageHttpError && late.error.code === 'limit_reached') {
        setPending(pendingList().filter((p) => p.id !== id));
      }
    });
    return result;
  }
  inFlight.delete(id);
  if ('usage' in outcome && outcome.usage) {
    rememberServer(outcome.usage);
    if (pendingList().length) void reconcile();
    if (status.sessionExpired) setStatus({ sessionExpired: false });
    return { ok: true, usage: outcome.usage };
  }
  const error = 'error' in outcome ? outcome.error : null;
  if (error instanceof UsageHttpError && error.code === 'limit_reached') {
    const usage = parseUsage((error.body as { usage?: unknown } | null)?.usage) ?? fallbackUsage();
    rememberServer({ ...usage, offline: undefined });
    return { ok: false, reason: 'limit', usage, message: error.message };
  }
  if (error instanceof UsageHttpError && error.code === 'rate_limited') {
    return { ok: false, reason: 'error', message: 'Too many at once. Wait a few seconds and try again.' };
  }
  // The session was rejected: keep the user's work, let this one through and ask them to sign in again.
  if (error instanceof UsageHttpError && error.status === 401) setStatus({ sessionExpired: true });
  return consumeFallback(kind, count, id);
}

export type ToolAccess =
  | { state: 'loading' }
  | { state: 'signed-out' }
  | { state: 'not-configured' }
  | { state: 'ready'; usage: ToolUsage | null; error: string | null; guest?: boolean };

/**
 * The account and today's numbers for a PDF & Convert page. `run(kind, count)` counts and returns whether
 * the tool may go ahead; the page shows `limit` (the panel) when it may not.
 */
export function useToolUsage() {
  const account = useMcpAccount();
  // Signed out (or a site without cloud) still works: counted in this browser.
  const guest = account.state === 'signed-out' || account.state === 'not-configured';
  const ready = account.state === 'ready' || guest;
  const [usage, setUsage] = useState<ToolUsage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState<{ kind: ToolKind; usage: ToolUsage; message: string } | null>(null);

  const refresh = useCallback(async () => {
    try {
      setUsage(await fetchToolUsage(guest));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load your daily limits');
    }
  }, [guest]);

  useEffect(() => {
    if (!ready) return;
    let live = true;
    fetchToolUsage(guest)
      .then((u) => {
        if (!live) return;
        setUsage(u);
        setError(null);
      })
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : 'Could not load your daily limits'));
    return () => {
      live = false;
    };
  }, [ready, guest]);

  const run = useCallback(
    async (kind: ToolKind, count = 1): Promise<{ ok: true } | { ok: false; message: string; limit?: boolean }> => {
      setStatus({ charging: status.charging + 1 });
      const slow = setTimeout(() => setStatus({ slow: true }), 1_500);
      const r = await consumeTool(kind, count, guest).catch((): ConsumeResult => ({ ok: true, usage: fallbackUsage() }));
      clearTimeout(slow);
      setStatus({ charging: Math.max(0, status.charging - 1), slow: false });
      if (r.ok) {
        setUsage(r.usage);
        return { ok: true };
      }
      if (r.reason === 'limit') {
        setUsage(r.usage);
        setLimit({ kind, usage: r.usage, message: r.message });
        return { ok: false, message: r.message, limit: true };
      }
      return { ok: false, message: r.message };
    },
    [guest]
  );

  const access: ToolAccess = account.state === 'loading' ? { state: 'loading' } : { state: 'ready', usage, error, guest };

  return { access, usage, run, limit, clearLimit: () => setLimit(null), refresh };
}

/** Placeholder numbers while the first answer loads. */
export function emptyUsage(): ToolUsage {
  return { ...offlineUsage(null, Date.now(), savedPlan()), offline: undefined };
}
