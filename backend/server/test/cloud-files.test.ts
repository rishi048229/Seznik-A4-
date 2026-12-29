// Cloud files (src/lib/cloud-files.ts): what storage accepts, and that sync keeps the file in use without downloading it.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { Harness } from './helpers';

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MB = 1024 * 1024;

describe('storage', () => {
  let h: Harness;
  beforeAll(async () => { h = await Harness.create(); });
  afterAll(() => h.close());
  const ask = (token: string, contentType: string, size: number, seed = contentType + size) =>
    h.req('POST', '/v1/blobs/upload-url', { sha256: createHash('sha256').update(seed).digest('hex'), size, contentType }, token);

  test('documents up to 16 MB; photos keep 8 MB; web pages are refused', async () => {
    const s = await h.plusUser('files@example.com');
    for (const type of [DOCX, 'text/csv', 'application/octet-stream', 'application/pdf']) expect((await ask(s.accessToken, type, 12 * MB)).status, type).toBe(200);
    expect((await ask(s.accessToken, DOCX, 17 * MB)).status).toBe(400);
    expect((await ask(s.accessToken, 'image/png', 9 * MB)).status).toBe(400);
    expect((await ask(s.accessToken, 'text/html', 10)).status).toBe(400);
    expect((await ask(s.accessToken, 'image/svg+xml', 10)).status).toBe(400);
  });

  test('a free account cannot store files', async () => {
    const s = await h.signup('files-free@example.com');
    expect((await ask(s.accessToken, DOCX, 10)).status).toBe(402);
  });
});

test('sync reports the file as used and does not download it', async () => {
  const { BlobSync } = await import(/* @vite-ignore */ pathToFileURL(join(__dirname, '..', '..', '..', 'src', 'lib', 'sync', 'core', 'blobs.ts')).href);
  const api = { uploadUrl: vi.fn(), downloadUrl: vi.fn() };
  const sync = new BlobSync(api, {}, {}, new Map());
  const key = `b/${'a'.repeat(64)}`;
  const record = { name: 'Letter.docx', ref: `cloud-file:${key}` };
  expect(await sync.toRemote(record)).toEqual({ data: record, blobs: [key] });
  expect(await sync.fromRemote(record)).toEqual(record);
  expect((await sync.toRemote({ note: 'cloud-file: is just text' })).blobs).toEqual([]);
  expect(api.uploadUrl).not.toHaveBeenCalled();
  expect(api.downloadUrl).not.toHaveBeenCalled();
});
