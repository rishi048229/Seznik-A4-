/** One error type for every expected failure. The HTTP layer turns it into `{ error: { code, message } }`. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly headers?: Record<string, string>,
  ) {
    super(message);
  }
}

export const E = {
  badRequest: (m = 'Invalid request') => new ApiError(400, 'bad_request', m),
  unauthorized: (m = 'Sign in required') => new ApiError(401, 'unauthorized', m),
  forbidden: (m = 'Not allowed', code = 'forbidden') => new ApiError(403, code, m),
  notFound: (m = 'Not found') => new ApiError(404, 'not_found', m),
  conflict: (m: string, code = 'conflict') => new ApiError(409, code, m),
  tooLarge: (m = 'Request is too large') => new ApiError(413, 'too_large', m),
  quota: (m = 'Storage quota exceeded') => new ApiError(413, 'quota', m),
  planRequired: (m = 'Cloud sync needs a paid plan') => new ApiError(402, 'plan_required', m),
  resync: () => new ApiError(409, 'resync_required', 'Your copy is too old; pull everything again'),
  smsNotConfigured: () => new ApiError(503, 'sms_not_configured', 'Phone sign-in is not available right now'),
  /** The global SMS budget is used up (same code as "not configured", so every app version offers email instead). */
  smsPaused: () => new ApiError(503, 'sms_not_configured', 'Phone sign-in codes are paused for a while. Sign in with your email instead, or try again later.', { 'retry-after': '3600' }),
  rateLimited: (retryAfterSec: number, limit: number, reset: number) =>
    new ApiError(429, 'rate_limited', 'Too many requests, slow down', {
      'retry-after': String(Math.max(1, Math.ceil(retryAfterSec))),
      'ratelimit-limit': String(limit),
      'ratelimit-remaining': '0',
      'ratelimit-reset': String(Math.max(1, Math.ceil(reset))),
    }),
  server: (m = 'Something went wrong') => new ApiError(500, 'server', m),
};
