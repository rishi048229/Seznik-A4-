import { LIMITS } from './config';
import { ApiError } from './errors';

export interface Req {
  /** The caller, from the verified token. Never taken from the request body or path. */
  sub: string;
  /** Cognito username (for deleting the identity); defaults to `sub`. */
  username: string;
  accessToken?: string;
  method: string;
  path: string;
  query: Record<string, string | undefined>;
  body?: string;
}

export interface Resp {
  status: number;
  body?: unknown;
}

export function parseJsonBody(req: Req): unknown {
  if (req.body === undefined || req.body === '') return undefined;
  if (Buffer.byteLength(req.body) > LIMITS.maxRequestBytes) throw new ApiError('too_large', 'Request is larger than 1 MB');
  try {
    return JSON.parse(req.body);
  } catch {
    throw new ApiError('bad_request', 'Body is not valid JSON');
  }
}

export function errorResp(err: unknown): Resp {
  if (err instanceof ApiError) return { status: err.status, body: { error: { code: err.code, message: err.message } } };
  return { status: 500, body: { error: { code: 'server', message: 'Something went wrong on our side' } } };
}
