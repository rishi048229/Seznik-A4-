import { createHash } from 'node:crypto';
import type { ObjectStore } from '../ports';
import type { Config } from '../config';

/** DigitalOcean Spaces (S3 compatible). */
export async function createSpacesStore(spaces: NonNullable<Config['spaces']>): Promise<ObjectStore> {
  const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectsCommand, HeadObjectCommand, ListObjectsV2Command } = await import('@aws-sdk/client-s3');
  const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
  const s3 = new S3Client({
    endpoint: spaces.endpoint,
    region: spaces.region,
    forcePathStyle: false,
    credentials: { accessKeyId: spaces.key, secretAccessKey: spaces.secret },
  });
  const Bucket = spaces.bucket;
  return {
    async presignPut(key, contentType, size, ttl) {
      const url = await getSignedUrl(s3, new PutObjectCommand({ Bucket, Key: key, ContentType: contentType, ContentLength: size }), {
        expiresIn: ttl,
        signableHeaders: new Set(['content-type', 'content-length']),
      });
      return { url, headers: { 'Content-Type': contentType } };
    },
    presignGet: (key, ttl) => getSignedUrl(s3, new GetObjectCommand({ Bucket, Key: key }), { expiresIn: ttl }),
    async stat(key, expectedSize) {
      try {
        // HEAD first: a wrong size is answered without downloading anything.
        const head = await s3.send(new HeadObjectCommand({ Bucket, Key: key }));
        const length = Number(head.ContentLength ?? -1);
        if (expectedSize !== undefined && length >= 0 && length !== expectedSize) return { size: length, sha256: '' };
        // Never hash more than the announced size (+1 byte to notice a longer object), and never more than 17 MB.
        const cap = Math.min(expectedSize ?? 16 * 1024 * 1024, 16 * 1024 * 1024) + 1;
        const out = await s3.send(new GetObjectCommand({ Bucket, Key: key }));
        const h = createHash('sha256');
        let size = 0;
        for await (const chunk of out.Body as AsyncIterable<Uint8Array>) {
          h.update(chunk);
          size += chunk.length;
          if (size > cap) {
            (out.Body as { destroy?: () => void } | undefined)?.destroy?.();
            return { size, sha256: '' };
          }
        }
        return { size, sha256: h.digest('hex') };
      } catch (e: any) {
        if (e?.name === 'NotFound' || e?.name === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404) return null;
        throw e;
      }
    },
    async delete(keys) {
      for (let i = 0; i < keys.length; i += 1000) {
        const r = await s3.send(new DeleteObjectsCommand({ Bucket, Delete: { Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true } }));
        // Quiet mode lists only failures. A missing key is not a failure for S3 (deletes are idempotent).
        const errors = (r.Errors ?? []).filter((x) => x.Code !== 'NoSuchKey');
        if (errors.length) throw Object.assign(new Error(`could not delete ${errors.length} stored files`), { code: errors[0].Code ?? 'delete_failed', keys: errors.map((x) => x.Key).filter(Boolean) });
      }
    },
    async list(prefix) {
      const keys: string[] = [];
      let token: string | undefined;
      do {
        const r = await s3.send(new ListObjectsV2Command({ Bucket, Prefix: prefix, ContinuationToken: token, MaxKeys: 1000 }));
        for (const o of r.Contents ?? []) if (o.Key) keys.push(o.Key);
        token = r.IsTruncated ? r.NextContinuationToken : undefined;
      } while (token && keys.length < 100_000);
      return keys;
    },
  };
}

/** In-memory store for tests and the dev server. "Presigned" URLs point at the dev server's /dev/blob route. */
export class MemoryStore implements ObjectStore {
  readonly objects = new Map<string, { bytes: Buffer; contentType: string }>();
  constructor(private baseUrl = 'http://127.0.0.1:8787') {}
  async presignPut(key: string, contentType: string, _size: number, ttl: number) {
    return { url: `${this.baseUrl}/dev/blob/${key}?ttl=${ttl}`, headers: { 'Content-Type': contentType } };
  }
  async presignGet(key: string, _ttl: number) {
    return `${this.baseUrl}/dev/blob/${key}`;
  }
  put(key: string, bytes: Buffer, contentType = 'application/octet-stream') {
    this.objects.set(key, { bytes, contentType });
  }
  async stat(key: string) {
    const o = this.objects.get(key);
    return o ? { size: o.bytes.length, sha256: createHash('sha256').update(o.bytes).digest('hex') } : null;
  }
  /** Tests: keys whose delete fails. */
  readonly failDeletes = new Set<string>();
  async delete(keys: string[]) {
    const bad = keys.filter((k) => this.failDeletes.has(k));
    for (const k of keys) if (!this.failDeletes.has(k)) this.objects.delete(k);
    if (bad.length) throw Object.assign(new Error(`could not delete ${bad.length} stored files`), { code: 'InternalError', keys: bad });
  }
  async list(prefix: string) {
    return [...this.objects.keys()].filter((k) => k.startsWith(prefix));
  }
}
