import { bytesToHex, utf8Bytes } from './base64';
import type { BlobPort, CryptoPort } from './ports';
import type { ApiClient } from './api';
import { BLOB_KEY_PATTERN, CLOUD_FILE_PREFIX, MAX_BLOB_BYTES } from './types';

/**
 * Photos inside designs and documents. A local image reference (file://, content://, data:image/)
 * is uploaded once (content-addressed, so the same picture is never stored twice) and replaced by
 * `sync-blob:<key>` in the synced copy. On the way back the reference becomes a cached local file.
 */

export const BLOB_PREFIX = 'sync-blob:';

export class ImageTooLargeError extends Error {
  constructor() {
    super('A photo is larger than 8 MB');
    this.name = 'ImageTooLargeError';
  }
}

export function isLocalImageRef(value: string): boolean {
  return value.startsWith('file://') || value.startsWith('content://') || value.startsWith('data:image/');
}

export async function mapStrings(value: unknown, fn: (text: string) => Promise<string>): Promise<unknown> {
  if (typeof value === 'string') return fn(value);
  if (Array.isArray(value)) {
    const out: unknown[] = [];
    for (const item of value) out.push(await mapStrings(item, fn));
    return out;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = await mapStrings(v, fn);
    return out;
  }
  return value;
}

/** Longest picture reference used as a cache key as it is; data: URLs (whole pictures) are hashed instead. */
export const MAX_CACHE_KEY = 512;

export type KeyCache = { get(uri: string): string | undefined; set(uri: string, key: string): void };

export class BlobSync {
  constructor(
    private readonly api: ApiClient,
    private readonly port: BlobPort,
    private readonly crypto: CryptoPort,
    private readonly keys: KeyCache
  ) {}

  /** Uploads every local image inside `data`; returns the copy to send and the blob keys it uses. */
  async toRemote(data: unknown): Promise<{ data: unknown; blobs: string[] }> {
    const used = new Set<string>();
    const mapped = await mapStrings(data, async (text) => {
      if (text.startsWith(CLOUD_FILE_PREFIX) && BLOB_KEY_PATTERN.test(text.slice(CLOUD_FILE_PREFIX.length))) used.add(text.slice(CLOUD_FILE_PREFIX.length));
      if (!isLocalImageRef(text)) return text;
      const name = await this.cacheName(text);
      let key = this.keys.get(name);
      if (!key) {
        const file = await this.port.read(text);
        if (!file) return text; // gone from this phone: leave it, it only matters here
        if (file.bytes.length > MAX_BLOB_BYTES) throw new ImageTooLargeError();
        key = await this.upload(file.bytes, file.contentType);
        this.keys.set(name, key);
      }
      used.add(key);
      return BLOB_PREFIX + key;
    });
    return { data: mapped, blobs: [...used] };
  }

  /**
   * The website keeps pictures as data: URLs of several MB. Used as they are, they would all be written into the saved
   * sync state, which then no longer fits the browser's storage and is lost.
   */
  private async cacheName(ref: string): Promise<string> {
    return ref.length <= MAX_CACHE_KEY ? ref : `#${bytesToHex(await this.crypto.sha256(utf8Bytes(ref)))}`;
  }

  /** Uploads bytes (deduplicated by hash) and returns the blob key. */
  async upload(bytes: Uint8Array, contentType: string): Promise<string> {
    const sha256 = bytesToHex(await this.crypto.sha256(bytes));
    const res = await this.api.uploadUrl({ sha256, size: bytes.length, contentType });
    if (!res.exists) {
      if (!res.url) throw new Error('No upload address');
      await this.api.putBlob(res.url, res.headers ?? {}, bytes);
    }
    return res.key;
  }

  /** Downloads every blob `data` points at and swaps the references for local files. */
  async fromRemote(data: unknown): Promise<unknown> {
    return mapStrings(data, async (text) => {
      if (!text.startsWith(BLOB_PREFIX)) return text;
      const key = text.slice(BLOB_PREFIX.length);
      if (!BLOB_KEY_PATTERN.test(key)) return text;
      const local = await this.download(key);
      this.keys.set(await this.cacheName(local), key);
      return local;
    });
  }

  async download(key: string): Promise<string> {
    const cached = await this.port.cached(key);
    if (cached) return cached;
    const url = await this.api.downloadUrl(key);
    const bytes = await this.api.getBlob(url);
    return this.port.save(key, bytes);
  }

  async downloadBytes(key: string): Promise<Uint8Array> {
    const url = await this.api.downloadUrl(key);
    return this.api.getBlob(url);
  }
}
