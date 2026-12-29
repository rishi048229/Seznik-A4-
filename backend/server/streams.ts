import type { WebSocket } from 'ws';
import type { Ctx } from './context';

interface Conn { ws: WebSocket; deviceId: string; unsubscribe: () => void }

/** Open websockets per user. Messages are tiny "something changed" nudges; the pull cursor stays the source of truth. */
export class StreamRegistry {
  private conns = new Map<string, Set<Conn>>();
  constructor(private ctx: Ctx) {}

  count(userId: string) {
    return this.conns.get(userId)?.size ?? 0;
  }

  /** Device ids with a live socket on THIS instance (with several instances, combine with devices.last_seen_at). */
  deviceIds(userId: string): Set<string> {
    return new Set([...(this.conns.get(userId) ?? [])].filter((c) => c.ws.readyState === c.ws.OPEN).map((c) => c.deviceId));
  }

  add(userId: string, ws: WebSocket, deviceId: string): boolean {
    // The socket may have closed while its ticket was checked: its 'close' event is over, so nothing would ever
    // remove it again and it would use up one of the user's places for good.
    if (ws.readyState !== ws.OPEN) return false;
    let set = this.conns.get(userId);
    if (!set) this.conns.set(userId, (set = new Set()));
    if (set.size >= this.ctx.cfg.limits.maxStreamsPerUser) return false;
    const conn: Conn = { ws, deviceId, unsubscribe: () => {} };
    conn.unsubscribe = this.ctx.d.hub.subscribe(userId, (note) => {
      if (note.deviceId === deviceId) return; // the writer already knows
      if (ws.readyState !== ws.OPEN) return;
      if (ws.bufferedAmount > 64 * 1024) return; // slow reader: drop the nudge, its next pull catches up
      if (note.kind === 'print-job') ws.send(JSON.stringify({ t: 'print-job', id: note.jobId, status: note.status, deviceId: note.deviceId }));
      else if (note.kind === 'devices') ws.send(JSON.stringify({ t: 'devices', deviceId: note.deviceId }));
      else ws.send(JSON.stringify({ t: 'changed', seq: note.seq, deviceId: note.deviceId }));
    });
    set.add(conn);
    this.tell(userId, deviceId);
    let gone = false;
    const drop = () => {
      if (gone) return;
      gone = true;
      conn.unsubscribe();
      set!.delete(conn);
      if (!set!.size) this.conns.delete(userId);
      this.tell(userId, deviceId);
    };
    ws.on('close', drop);
    ws.on('error', drop);
    // ping every 25 s; a client that missed the previous ping is dead
    let alive = true;
    ws.on('pong', () => (alive = true));
    const timer = setInterval(() => {
      if (!alive) return void ws.terminate();
      alive = false;
      ws.ping();
    }, 25_000);
    ws.on('close', () => clearInterval(timer));
    return true;
  }

  /** The account's other devices hear that this one came, went, or changed its printer, and read the list again. */
  tell(userId: string, deviceId: string) {
    void this.ctx.d.hub.publish(userId, { seq: 0, deviceId, kind: 'devices' }).catch((e) => this.ctx.logError(e, 'hub publish failed'));
  }

  closeUser(userId: string) {
    for (const c of [...(this.conns.get(userId) ?? [])]) c.ws.close(4401, 'signed out');
  }

  /** One signed-out device (revoked from the device list). */
  closeDevice(userId: string, deviceId: string) {
    for (const c of [...(this.conns.get(userId) ?? [])]) if (c.deviceId === deviceId) c.ws.close(4401, 'signed out');
  }
}
