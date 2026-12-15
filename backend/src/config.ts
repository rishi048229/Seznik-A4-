/** Limits from backend/API.md. One place, so tests and the dev server use the same numbers. */
export const LIMITS = {
  maxItemBytes: 256 * 1024,
  maxRequestBytes: 1024 * 1024,
  maxPushItems: 50,
  maxBlobBytes: 8 * 1024 * 1024,
  quotaBytes: 500 * 1024 * 1024,
  maxItems: 20000,
  pullDefaultLimit: 100,
  pullMaxLimit: 200,
  /** Stay well under the 6 MB Lambda response limit. */
  maxResponseBytes: 4 * 1024 * 1024,
  /** Reject edits claiming to be from more than a day in the future (they would win every conflict). */
  maxClockSkewMs: 24 * 60 * 60 * 1000,
  presignPutSeconds: 15 * 60,
  presignGetSeconds: 10 * 60,
  /** Writes per user per minute on push and blob upload-url. */
  writesPerMinute: 120,
  maxBlobsPerItem: 50,
} as const;
