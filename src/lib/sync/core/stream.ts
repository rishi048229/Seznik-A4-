import { ApiError, AuthError, OfflineModeError } from './errors';
import type { SocketFactory, SocketLike } from './ports';

/** Cancels a scheduled call. */
export type Cancel = () => void;
export type Scheduler = (ms: number, fn: () => void) => Cancel;

export const defaultScheduler: Scheduler = (ms, fn) => {
  const id = setTimeout(fn, ms);
  return () => clearTimeout(id);
};

export type StreamDeps = {
  /** A fresh single-use ticket (POST /v1/stream-ticket). Rejects with the usual errors. */
  getTicket: () => Promise<string>;
  /** wss://<api>/v1/stream */
  url: string;
  socket: SocketFactory;
  /** This install's id: a nudge caused by our own push is ignored. */
  deviceId: () => string;
  /** Something changed elsewhere: pull. */
  onChanged: () => void;
  /** A print job was created or changed on another device (no pull needed). */
  onPrintJob?: (hint: { id: string; status?: string; deviceId?: string }) => void;
  /** Another device of this account came, went, or changed its printer. */
  onDevices?: () => void;
  /** The socket is open and authenticated (true) or is not (false). */
  onLive: (live: boolean) => void;
  schedule?: Scheduler;
  random?: () => number;
  now?: () => number;
  /** Nudges arriving within this window become one pull. */
  coalesceMs?: number;
};

const BASE_MS = 1_000;
const MAX_MS = 30_000;
/** The server answers within 5 s or closes; we give it a little longer. */
const AUTH_TIMEOUT_MS = 10_000;
/** Too many connections for this user: back off properly before trying again. */
const BUSY_MS = 30_000;

type Phase = 'stopped' | 'waiting' | 'ticket' | 'connecting' | 'live';

/**
 * The realtime channel (backend/API.md "Realtime nudges"). The socket carries no data: "something changed" only,
 * so a missed message can never lose anything; the pull cursor stays the source of truth and callers poll while
 * the socket is down. Reconnects with exponential backoff and jitter and a new ticket each time.
 */
export class StreamClient {
  private phase: Phase = 'stopped';
  private attempts = 0;
  private generation = 0;
  private socket: SocketLike | null = null;
  private cancelTimer: Cancel | null = null;
  private cancelCoalesce: Cancel | null = null;
  private cancelAuth: Cancel | null = null;
  private readonly schedule: Scheduler;
  private readonly random: () => number;

  constructor(private readonly deps: StreamDeps) {
    this.schedule = deps.schedule ?? defaultScheduler;
    this.random = deps.random ?? Math.random;
  }

  isLive(): boolean {
    return this.phase === 'live';
  }

  isRunning(): boolean {
    return this.phase !== 'stopped';
  }

  start(): void {
    if (this.phase !== 'stopped') return;
    this.attempts = 0;
    this.generation += 1;
    this.connect(this.generation);
  }

  stop(): void {
    this.generation += 1;
    this.phase = 'stopped';
    this.cancelTimer?.();
    this.cancelTimer = null;
    this.cancelCoalesce?.();
    this.cancelCoalesce = null;
    this.closeSocket();
    this.deps.onLive(false);
  }

  /** Delay before reconnect attempt number `attempt` (1-based), jittered to 50-100%. */
  backoffMs(attempt: number): number {
    const base = Math.min(MAX_MS, BASE_MS * 2 ** (attempt - 1));
    return Math.round(base * (0.5 + this.random() * 0.5));
  }

  private closeSocket() {
    this.cancelAuth?.();
    this.cancelAuth = null;
    const socket = this.socket;
    this.socket = null;
    if (!socket) return;
    socket.onopen = socket.onmessage = socket.onclose = socket.onerror = null;
    try {
      socket.close(1000);
    } catch {
      // Already closed.
    }
  }

  private connect(gen: number) {
    if (gen !== this.generation) return;
    this.phase = 'ticket';
    this.deps.getTicket().then(
      (ticket) => this.open(gen, ticket),
      (error) => this.ticketFailed(gen, error),
    );
  }

  private ticketFailed(gen: number, error: unknown) {
    if (gen !== this.generation) return;
    // Signed out, no plan, or offline mode: reconnecting cannot help. The owner calls start() again when it can.
    if (error instanceof AuthError || error instanceof OfflineModeError) return this.halt();
    if (error instanceof ApiError && (error.code === 'plan_required' || error.code === 'unauthorized' || error.code === 'forbidden')) return this.halt();
    if (error instanceof ApiError && error.code === 'rate_limited') return this.retry(gen, Math.max(BUSY_MS, (error.retryAfterSec ?? 0) * 1000));
    this.retry(gen);
  }

  private halt() {
    this.generation += 1;
    this.phase = 'stopped';
    this.deps.onLive(false);
  }

  private open(gen: number, ticket: string) {
    if (gen !== this.generation) return;
    this.phase = 'connecting';
    let socket: SocketLike;
    try {
      socket = this.deps.socket(this.deps.url);
    } catch (error) {
      if (error instanceof OfflineModeError) return this.halt();
      return this.retry(gen);
    }
    this.socket = socket;
    const authTimer = this.schedule(AUTH_TIMEOUT_MS, () => {
      this.cancelAuth = null;
      if (gen === this.generation && this.phase === 'connecting') this.dropped(gen);
    });
    this.cancelAuth = authTimer;
    socket.onopen = () => {
      if (gen !== this.generation) return;
      try {
        socket.send(JSON.stringify({ t: 'auth', ticket }));
      } catch {
        this.dropped(gen);
      }
    };
    socket.onmessage = (event) => {
      if (gen !== this.generation) return;
      const message = parse(event.data);
      if (!message) return;
      if (message.t === 'ready') {
        authTimer();
        this.cancelAuth = null;
        this.phase = 'live';
        this.attempts = 0;
        this.deps.onLive(true);
        // We may have missed nudges while down: pull once now.
        this.nudge();
      } else if (message.t === 'changed') {
        if (typeof message.deviceId === 'string' && message.deviceId === this.deps.deviceId()) return;
        this.nudge();
      } else if (message.t === 'devices') {
        this.deps.onDevices?.();
      } else if (message.t === 'print-job') {
        if (typeof message.deviceId === 'string' && message.deviceId === this.deps.deviceId()) return;
        if (typeof message.id === 'string' && message.id.length <= 64) {
          this.deps.onPrintJob?.({
            id: message.id,
            status: typeof message.status === 'string' ? message.status : undefined,
            deviceId: typeof message.deviceId === 'string' ? message.deviceId : undefined,
          });
        }
      }
    };
    socket.onclose = (event) => {
      authTimer();
      this.cancelAuth = null;
      if (gen !== this.generation) return;
      this.socket = null;
      this.dropped(gen, event?.code);
    };
    socket.onerror = () => {
      // onclose follows; nothing to do here.
    };
  }

  private dropped(gen: number, code?: number) {
    if (gen !== this.generation) return;
    const wasLive = this.phase === 'live';
    this.closeSocket();
    if (wasLive) this.deps.onLive(false);
    this.retry(gen, code === 4429 ? BUSY_MS : undefined);
  }

  private retry(gen: number, forceMs?: number) {
    if (gen !== this.generation) return;
    this.phase = 'waiting';
    this.deps.onLive(false);
    this.attempts += 1;
    const wait = forceMs !== undefined ? Math.round(forceMs * (0.75 + this.random() * 0.5)) : this.backoffMs(this.attempts);
    this.cancelTimer?.();
    this.cancelTimer = this.schedule(wait, () => {
      this.cancelTimer = null;
      this.connect(gen);
    });
  }

  private nudge() {
    if (this.cancelCoalesce) return;
    this.cancelCoalesce = this.schedule(this.deps.coalesceMs ?? 250, () => {
      this.cancelCoalesce = null;
      this.deps.onChanged();
    });
  }
}

type Message = { t: string; deviceId?: unknown; id?: unknown; status?: unknown };

function parse(data: unknown): Message | null {
  if (typeof data !== 'string' || data.length > 2048) return null;
  try {
    const value = JSON.parse(data) as { t?: unknown };
    return value && typeof value.t === 'string' ? (value as Message) : null;
  } catch {
    return null;
  }
}

/** https://host/path -> wss://host/v1/stream (http -> ws for the local dev server). */
export function streamUrl(apiUrl: string): string {
  return `${apiUrl.replace(/\/+$/, '').replace(/^http/i, 'ws')}/v1/stream`;
}
