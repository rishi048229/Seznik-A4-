import type { ChangeNote, Hub } from '../ports';

type Fn = (n: ChangeNote) => void;

class Registry {
  private subs = new Map<string, Set<Fn>>();
  add(userId: string, fn: Fn): () => void {
    let set = this.subs.get(userId);
    if (!set) this.subs.set(userId, (set = new Set()));
    set.add(fn);
    return () => {
      set!.delete(fn);
      if (!set!.size) this.subs.delete(userId);
    };
  }
  dispatch(userId: string, n: ChangeNote) {
    for (const fn of [...(this.subs.get(userId) ?? [])]) {
      try {
        fn(n);
      } catch {
        /* one broken socket must not stop the others */
      }
    }
  }
}

/** One API instance: everything is in this process. */
export class MemoryHub implements Hub {
  private reg = new Registry();
  async publish(userId: string, n: ChangeNote) {
    this.reg.dispatch(userId, n);
  }
  subscribe(userId: string, fn: Fn) {
    return this.reg.add(userId, fn);
  }
  async close() {}
}

export const NOTIFY_CHANNEL = 'user_changed';
export const encodeNote = (userId: string, n: ChangeNote) =>
  JSON.stringify(n.kind === 'print-job' ? { u: userId, s: n.seq, d: n.deviceId, k: 'pj', j: n.jobId, st: n.status } : { u: userId, s: n.seq, d: n.deviceId, ...(n.kind === 'devices' ? { k: 'dv' } : {}) });
export function decodeNote(payload: string): { userId: string; note: ChangeNote } | null {
  try {
    const p = JSON.parse(payload);
    if (typeof p.u === 'string' && Number.isFinite(p.s) && typeof p.d === 'string') {
      if (p.k === 'pj' && typeof p.j === 'string') return { userId: p.u, note: { seq: p.s, deviceId: p.d, kind: 'print-job', jobId: p.j, status: typeof p.st === 'string' ? p.st : undefined } };
      if (p.k === 'dv') return { userId: p.u, note: { seq: p.s, deviceId: p.d, kind: 'devices' } };
      return { userId: p.u, note: { seq: p.s, deviceId: p.d } };
    }
  } catch {
    /* ignore */
  }
  return null;
}

export interface PgListener {
  connect(): Promise<void>;
  query(text: string): Promise<unknown>;
  on(ev: 'notification' | 'error' | 'end', fn: (arg: any) => void): unknown;
  end(): Promise<void>;
}
export interface PgNotifier { query(text: string, params?: unknown[]): Promise<unknown> }

/**
 * Several API instances: Postgres LISTEN/NOTIFY carries the nudge. LISTEN needs a session-level connection,
 * so `listenerFactory` must use the DIRECT Neon URL, never the pooler. `publish` goes through the normal pool.
 */
export class PgHub implements Hub {
  private reg = new Registry();
  private listener?: PgListener;
  private closed = false;
  private retry = 1000;
  constructor(private notifier: PgNotifier, private listenerFactory: () => PgListener, private onError: (e: unknown) => void = () => {}) {}

  async start(): Promise<void> {
    await this.connect();
  }
  private async connect() {
    if (this.closed) return;
    const l = this.listenerFactory();
    l.on('notification', (m: { channel: string; payload?: string }) => {
      if (m.channel !== NOTIFY_CHANNEL || !m.payload) return;
      const d = decodeNote(m.payload);
      if (d) this.reg.dispatch(d.userId, d.note);
    });
    let gone = false; // a lost connection reports both 'error' and 'end': reconnect once
    const lost = () => {
      if (this.closed || gone) return;
      gone = true;
      this.listener = undefined;
      this.reconnectLater();
    };
    l.on('error', (e) => {
      this.onError(e);
      lost();
    });
    l.on('end', lost);
    try {
      await l.connect();
      await l.query(`LISTEN ${NOTIFY_CHANNEL}`);
    } catch (e) {
      gone = true; // the caller decides about the next try
      void Promise.resolve(l.end()).catch(() => {});
      throw e;
    }
    this.retry = 1000;
    this.listener = l;
  }
  private reconnectLater() {
    if (this.closed) return;
    const t = setTimeout(() => {
      this.connect().catch((e) => {
        this.onError(e);
        this.reconnectLater(); // the database may still be coming back
      });
    }, (this.retry = Math.min(this.retry * 2, 30_000)));
    t.unref?.();
  }
  async publish(userId: string, n: ChangeNote) {
    // The listener (also in this process) delivers it, so local and remote sockets take one path.
    await this.notifier.query('select pg_notify($1, $2)', [NOTIFY_CHANNEL, encodeNote(userId, n)]);
  }
  subscribe(userId: string, fn: Fn) {
    return this.reg.add(userId, fn);
  }
  async close() {
    this.closed = true;
    await this.listener?.end().catch(() => {});
  }
}
