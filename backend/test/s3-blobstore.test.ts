import { S3Client } from '@aws-sdk/client-s3';
import { describe, expect, it } from 'vitest';
import { S3BlobStore } from '../src/s3-blobstore';

// Signing happens locally (no network, no AWS call); the credentials are fake.
const s3 = new S3Client({ region: 'ap-south-1', credentials: { accessKeyId: 'AKIAFAKEFAKEFAKEFAKE', secretAccessKey: 'fake' } });
const store = new S3BlobStore(s3, 'bucket-1');
const sha = 'ab'.repeat(32);

describe('S3BlobStore presigning', () => {
  it('binds content type, length and checksum into the signed PUT, and expires in 15 minutes', async () => {
    const put = await store.presignPut(`user-1/b/${sha}`, 1234, 'image/png', sha);
    const url = new URL(put.url);
    expect(url.hostname).toContain('bucket-1');
    expect(url.pathname).toBe(`/user-1/b/${sha}`);
    const signed = (url.searchParams.get('X-Amz-SignedHeaders') ?? '').split(';');
    expect(signed).toEqual(expect.arrayContaining(['content-length', 'content-type', 'x-amz-checksum-sha256']));
    expect(url.searchParams.get('X-Amz-Expires')).toBe('900');
    expect(put.headers).toEqual({ 'Content-Type': 'image/png', 'x-amz-checksum-sha256': Buffer.from(sha, 'hex').toString('base64') });
  });

  it('presigns a GET that expires in 10 minutes', async () => {
    const url = new URL(await store.presignGet(`user-1/b/${sha}`));
    expect(url.searchParams.get('X-Amz-Expires')).toBe('600');
    expect(url.searchParams.get('X-Amz-Signature')).toBeTruthy();
  });
});
