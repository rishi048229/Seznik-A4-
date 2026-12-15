import { z } from 'zod';
import { ApiError } from './errors';
import { BLOB_TYPES, COLLECTIONS } from './types';
import { LIMITS } from './config';

export const ID = /^[A-Za-z0-9_:.-]{1,64}$/;
export const DEVICE_ID = /^[A-Za-z0-9_-]{1,64}$/;
export const BLOB_KEY = /^b\/[a-f0-9]{64}$/;
export const SHA256 = /^[a-f0-9]{64}$/;
export const CURSOR = /^s\d{1,15}$/;

const collection = z.enum(COLLECTIONS);
const epochMs = z.number().int().min(1).max(9_999_999_999_999);

export const pullBody = z
  .object({
    cursor: z.string().regex(CURSOR).nullable().optional(),
    collections: z.array(collection).min(1).max(COLLECTIONS.length).optional(),
    limit: z.number().int().min(1).max(LIMITS.pullMaxLimit).optional(),
  })
  .strict();

const pushItem = z
  .object({
    collection,
    id: z.string().regex(ID),
    baseRev: z.number().int().min(0).optional(),
    updatedAt: epochMs,
    deleted: z.boolean().optional(),
    data: z.record(z.string(), z.unknown()).optional(),
    blobs: z.array(z.string().regex(BLOB_KEY)).max(LIMITS.maxBlobsPerItem).optional(),
  })
  .strict();

export const pushBody = z
  .object({
    deviceId: z.string().regex(DEVICE_ID),
    items: z.array(pushItem).min(1).max(LIMITS.maxPushItems),
  })
  .strict();

export const uploadUrlBody = z
  .object({
    sha256: z.string().regex(SHA256),
    size: z.number().int().min(1).max(LIMITS.maxBlobBytes),
    contentType: z.enum(BLOB_TYPES),
  })
  .strict();

export const downloadUrlBody = z.object({ key: z.string().regex(BLOB_KEY) }).strict();

export const exportQuery = z.object({ cursor: z.string().regex(CURSOR).optional() }).strict();

export type PushItem = z.infer<typeof pushItem>;

/** Parse and validate; the error message names the offending fields but never echoes their values. */
export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const r = schema.safeParse(value);
  if (r.success) return r.data;
  const where = r.error.issues
    .slice(0, 3)
    .map((i) => (i.path.length ? i.path.join('.') : 'body') + ': ' + i.code)
    .join('; ');
  throw new ApiError('bad_request', `Invalid request (${where})`);
}
