// Item shape helpers shared by pull, export and push conflicts.
import type { Queryable } from './db';
import { clamp } from './util';

export interface WireItem {
  collection: string;
  id: string;
  rev: number;
  seq: number;
  updatedAt: number;
  deleted: boolean;
  deviceId: string;
  data?: unknown;
  blobs: string[];
}

export const ITEM_SELECT = `i.collection::text as collection, i.id, i.rev, i.seq, i.client_updated_at, i.deleted, i.device_id, i.data, i.size_bytes,
  coalesce((select array_agg('b/' || b.sha256 order by b.sha256) from item_blobs b
             where b.user_id = i.user_id and b.collection = i.collection and b.item_id = i.id), '{}') as blobs`;

export function toWire(r: any): WireItem {
  const w: WireItem = {
    collection: r.collection,
    id: r.id,
    rev: Number(r.rev),
    seq: Number(r.seq),
    updatedAt: Number(r.client_updated_at),
    deleted: !!r.deleted,
    deviceId: r.device_id,
    blobs: r.deleted ? [] : (r.blobs ?? []),
  };
  if (!r.deleted && r.data !== null && r.data !== undefined) w.data = r.data;
  return w;
}

export const cursorOf = (seq: number) => `s${seq}`;
export const seqOf = (c: string | null | undefined): number => (c ? Number(c.slice(1)) : 0);

const MAX_PAGE_BYTES = 4 * 1024 * 1024;

/** One page of changes after `afterSeq`, oldest first, cut at ~4 MB. The cursor is the last returned seq. */
export async function pullPage(q: Queryable, userId: string, afterSeq: number, limit: number, collections?: string[]) {
  const r = await q.query(
    `select ${ITEM_SELECT} from items i
      where i.user_id = $1 and i.seq > $2 ${collections ? 'and i.collection::text = any($4::text[])' : ''}
      order by i.seq limit $3`,
    collections ? [userId, afterSeq, limit + 1, collections] : [userId, afterSeq, limit + 1],
  );
  const items: WireItem[] = [];
  let bytes = 0;
  let more = r.rows.length > limit;
  for (const row of r.rows.slice(0, limit)) {
    bytes += Number(row.size_bytes) + 200;
    if (items.length && bytes > MAX_PAGE_BYTES) {
      more = true;
      break;
    }
    items.push(toWire(row));
  }
  const last = items.length ? items[items.length - 1].seq : afterSeq;
  return { items, cursor: cursorOf(last), hasMore: more };
}

/** A small, queryable summary of an item, derived on the server (never trusted from the client). */
export function deriveMeta(collection: string, id: string, data: any): Record<string, unknown> {
  const d = data && typeof data === 'object' ? data : {};
  const meta: Record<string, unknown> = {};
  const put = (k: string, v: unknown) => {
    if (v !== undefined) meta[k] = v;
  };
  if (collection === 'documents') {
    put('kind', clamp(d.kind ?? d.type ?? d.tool ?? d.toolId, 40));
    put('title', clamp(d.title ?? d.name ?? d.label));
    put('number', clamp(d.number ?? d.invoiceNo ?? d.billNo ?? d.invoiceNumber, 40));
    put('date', clamp(d.date ?? d.invoiceDate, 40));
    put('party', clamp(d.customer?.name ?? d.customerName ?? d.party ?? d.buyer?.name ?? d.clientName));
    const total = Number(d.total ?? d.grandTotal);
    if (Number.isFinite(total)) put('total', total);
  } else if (collection === 'designs') {
    put('title', clamp(d.title ?? d.name));
    if (Array.isArray(d.pages)) put('pages', Math.min(d.pages.length, 999));
    put('size', clamp(d.pageSize ?? d.size ?? d.preset, 40));
  } else if (collection === 'settings') {
    put('key', id.slice(0, 64));
  } else {
    put('kind', clamp(d.kind ?? d.tool ?? d.toolId, 40));
    put('title', clamp(d.title ?? d.name));
  }
  return meta;
}
