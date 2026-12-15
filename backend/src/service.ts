import { LIMITS } from './config';
import { ApiError } from './errors';
import type { BlobStore, Profile, Repo } from './repo';
import {
  downloadUrlBody,
  exportQuery,
  parse,
  pullBody,
  pushBody,
  uploadUrlBody,
  type PushItem,
} from './schemas';
import { toApiItem, type ApiItem, type Meta, type StoredItem } from './types';

export interface Deps {
  repo: Repo;
  blobs: BlobStore;
  /** Removes the Cognito user (production: AdminDeleteUser; dev server: no-op). */
  deleteIdentity: (username: string) => Promise<void>;
  now: () => number;
}

const cursorOf = (seq: number) => `s${seq}`;
const seqOf = (cursor: string | null | undefined) => (cursor ? Number(cursor.slice(1)) : 0);
const usedBytes = (m: Meta) => m.itemBytes + m.blobBytes;
const objectKey = (user: string, key: string) => `${user}/${key}`;

async function limitWrites(deps: Deps, user: string): Promise<void> {
  const window = Math.floor(deps.now() / 60_000);
  const n = await deps.repo.bumpRate(user, 'w', window, deps.now());
  if (n > LIMITS.writesPerMinute) throw new ApiError('rate_limited', 'Too many requests, slow down and retry shortly');
}

// ---- GET /v1/me ------------------------------------------------------------------------------

export async function me(deps: Deps, user: string, profile: Profile) {
  const meta = await deps.repo.ensureMeta(user, deps.now());
  const out: Record<string, unknown> = {
    userId: user,
    createdAt: meta.createdAt,
    usage: { items: meta.itemCount, bytes: usedBytes(meta), quotaBytes: LIMITS.quotaBytes },
  };
  if (profile.email) out.email = profile.email;
  if (profile.phone) out.phone = profile.phone;
  return out;
}

// ---- POST /v1/sync/pull and GET /v1/export -----------------------------------------------------

async function page(deps: Deps, user: string, cursor: string | null | undefined, limit: number, collections?: Parameters<Repo['queryBySeq']>[3]) {
  const after = seqOf(cursor);
  const res = await deps.repo.queryBySeq(user, after, limit, collections);
  // Keep the response under the Lambda size limit: always return at least one item, then stop at the budget.
  const items: StoredItem[] = [];
  let bytes = 0;
  let trimmed = false;
  for (const it of res.items) {
    const cost = it.size + 400;
    if (items.length > 0 && bytes + cost > LIMITS.maxResponseBytes) {
      trimmed = true;
      break;
    }
    items.push(it);
    bytes += cost;
  }
  let nextSeq: number;
  if (trimmed) nextSeq = items[items.length - 1].seq;
  else nextSeq = res.cursorSeq ?? after;
  const hasMore = trimmed || res.hasMore;
  return { items: items.map(toApiItem) as ApiItem[], cursor: cursorOf(nextSeq), hasMore };
}

export async function pull(deps: Deps, user: string, body: unknown) {
  const b = parse(pullBody, body ?? {});
  return page(deps, user, b.cursor, b.limit ?? LIMITS.pullDefaultLimit, b.collections);
}

export async function exportAll(deps: Deps, user: string, query: unknown) {
  const q = parse(exportQuery, query ?? {});
  return page(deps, user, q.cursor, LIMITS.pullDefaultLimit);
}

// ---- POST /v1/sync/push ------------------------------------------------------------------------

type Result =
  | { collection: string; id: string; status: 'ok'; rev: number; seq: number }
  | { collection: string; id: string; status: 'conflict'; rev: number; seq: number; serverItem: ApiItem }
  | { collection: string; id: string; status: 'rejected'; reason: string };

const MAX_ATTEMPTS = 6;

async function pushOne(deps: Deps, user: string, deviceId: string, it: PushItem): Promise<Result> {
  const { collection, id } = it;
  const rejected = (reason: string): Result => ({ collection, id, status: 'rejected', reason });
  const deleted = it.deleted === true;

  if (!deleted && it.data === undefined) return rejected('data is required unless deleted');
  if (deleted && it.data !== undefined) return rejected('a deleted item carries no data');
  if (it.updatedAt > deps.now() + LIMITS.maxClockSkewMs) return rejected('updatedAt is too far in the future');

  const data = deleted ? undefined : JSON.stringify(it.data);
  const size = data === undefined ? 0 : Buffer.byteLength(data);
  if (size > LIMITS.maxItemBytes) return rejected('item is larger than 256 KB; store the body as a blob');

  const blobs = [...new Set(it.blobs ?? [])];
  for (const key of blobs) {
    if (!(await deps.repo.getBlob(user, key.slice(2)))) return rejected('unknown blob; upload it first');
  }

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const meta = await deps.repo.getMeta(user);
    if (!meta) return rejected('account not initialised');
    const existing = await deps.repo.getItem(user, collection, id);

    // Re-sending the same edit from the same device is a no-op.
    if (existing && existing.updatedAt === it.updatedAt && existing.deviceId === deviceId && existing.deleted === deleted) {
      return { collection, id, status: 'ok', rev: existing.rev, seq: existing.seq };
    }

    const existingRev = existing?.rev ?? 0;
    const accept = (it.baseRev ?? 0) === existingRev || it.updatedAt > (existing?.updatedAt ?? -1);
    if (!accept && existing) {
      return { collection, id, status: 'conflict', rev: existing.rev, seq: existing.seq, serverItem: toApiItem(existing) };
    }

    const bytesDelta = size - (existing?.size ?? 0);
    const itemCountDelta = existing ? 0 : 1;
    if (bytesDelta > 0 && usedBytes(meta) + bytesDelta > LIMITS.quotaBytes) return rejected('storage quota exceeded');
    if (itemCountDelta > 0 && meta.itemCount + 1 > LIMITS.maxItems) return rejected('too many items');

    const item: StoredItem = {
      collection,
      id,
      rev: existingRev + 1,
      seq: meta.counter + 1,
      updatedAt: it.updatedAt,
      deleted,
      deviceId,
      size,
      blobs: deleted ? [] : blobs,
      ...(data !== undefined ? { data } : {}),
    };
    const ok = await deps.repo.writeItem(user, {
      item,
      expectedCounter: meta.counter,
      expectedRev: existing ? existing.rev : null,
      itemCountDelta,
      bytesDelta,
    });
    if (ok) return { collection, id, status: 'ok', rev: item.rev, seq: item.seq };
    // Another write for this user landed between our read and write: read again and retry.
  }
  return rejected('server busy, retry');
}

export async function push(deps: Deps, user: string, body: unknown) {
  const b = parse(pushBody, body);
  await deps.repo.ensureMeta(user, deps.now());
  await limitWrites(deps, user);
  const results: Result[] = [];
  for (const it of b.items) results.push(await pushOne(deps, user, b.deviceId, it));
  return { results };
}

// ---- blobs -------------------------------------------------------------------------------------

export async function blobUploadUrl(deps: Deps, user: string, body: unknown) {
  const b = parse(uploadUrlBody, body);
  const meta = await deps.repo.ensureMeta(user, deps.now());
  await limitWrites(deps, user);
  const key = `b/${b.sha256}`;
  const obj = objectKey(user, key);

  const rec = await deps.repo.getBlob(user, b.sha256);
  if (rec) {
    if (rec.size !== b.size || rec.contentType !== b.contentType) {
      throw new ApiError('bad_request', 'A blob with this hash was registered with a different size or type');
    }
    if (await deps.blobs.exists(obj)) return { key, exists: true };
  } else {
    if (usedBytes(meta) + b.size > LIMITS.quotaBytes) throw new ApiError('quota', 'Storage quota exceeded');
    await deps.repo.putBlobIfAbsent(user, { sha256: b.sha256, size: b.size, contentType: b.contentType, createdAt: deps.now() });
  }
  const put = await deps.blobs.presignPut(obj, b.size, b.contentType, b.sha256);
  return { key, exists: false, url: put.url, headers: put.headers };
}

export async function blobDownloadUrl(deps: Deps, user: string, body: unknown) {
  const b = parse(downloadUrlBody, body);
  const rec = await deps.repo.getBlob(user, b.key.slice(2));
  if (!rec) throw new ApiError('not_found', 'No such blob');
  return { url: await deps.blobs.presignGet(objectKey(user, b.key)) };
}

// ---- DELETE /v1/me -----------------------------------------------------------------------------

export async function deleteAccount(deps: Deps, user: string, username: string) {
  await deps.blobs.deletePrefix(`${user}/`);
  await deps.repo.deleteUser(user);
  await deps.deleteIdentity(username);
}
