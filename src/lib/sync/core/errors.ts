export type ApiErrorCode =
  | 'bad_request'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'too_large'
  | 'quota'
  | 'rate_limited'
  | 'plan_required'
  | 'resync_required'
  | 'email_not_verified'
  | 'wrong_password'
  | 'conflict'
  | 'not_uploaded'
  | 'bad_transition'
  | 'taken'
  | 'expired'
  | 'sms_not_configured'
  | 'google_not_configured'
  | 'server'
  | 'invalid_response';

/** The backend answered with an error. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  /** Seconds the server asked us to wait (Retry-After), when it sent one. */
  readonly retryAfterSec?: number;
  constructor(status: number, code: ApiErrorCode, message: string, retryAfterSec?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

/** The request never got an answer (no internet, timeout, DNS). Safe to retry later. */
export class NetworkError extends Error {
  constructor(message = 'No internet connection') {
    super(message);
    this.name = 'NetworkError';
  }
}

/** Offline mode (or no sign-in yet) blocked a request. This is the guarantee, not a failure. */
export class OfflineModeError extends Error {
  constructor(message = 'Cloud sync is off') {
    super(message);
    this.name = 'OfflineModeError';
  }
}

export type AuthErrorCode =
  | 'invalid_credentials'
  | 'not_confirmed'
  | 'phone_not_confirmed'
  | 'bad_code'
  | 'password_policy'
  | 'wrong_password'
  | 'rate_limited'
  | 'plan_required'
  | 'sms_not_configured'
  | 'google_not_configured'
  | 'expired'
  | 'cancelled'
  | 'not_configured'
  | 'other';

/** Sign-in or sign-up problem, with wording a person can act on. */
export class AuthError extends Error {
  readonly code: AuthErrorCode;
  /** For rate_limited: seconds until trying again makes sense. */
  readonly retryAfterSec?: number;
  constructor(code: AuthErrorCode, message: string, retryAfterSec?: number) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

/** "in 2 minutes" / "in 40 seconds" for a Retry-After value. */
export function waitText(seconds: number | undefined): string {
  const s = Math.max(1, Math.round(seconds ?? 60));
  if (s < 90) return `${s} seconds`;
  const m = Math.round(s / 60);
  return m < 90 ? `${m} minutes` : `${Math.round(m / 60)} hours`;
}

/**
 * Turns an error from a /v1/auth/* call into words a person can act on. The server's own messages are
 * plain language by contract, so they are shown for codes where the exact reason matters (a weak
 * password, a wrong code); everything else gets fixed wording here.
 */
export function authErrorFrom(status: number, code: string, serverMessage: string | undefined, retryAfterSec?: number): AuthError {
  const msg = serverMessage && serverMessage.length > 0 && serverMessage.length < 200 ? serverMessage : undefined;
  if (status === 429 || code === 'rate_limited') {
    return new AuthError('rate_limited', `Too many attempts. Try again in ${waitText(retryAfterSec)}.`, retryAfterSec);
  }
  if (code === 'email_not_verified') return new AuthError('not_confirmed', 'Verify your email first. We can send the code again.');
  if (code === 'phone_not_verified') return new AuthError('phone_not_confirmed', 'Confirm your mobile number to finish your account.');
  if (code === 'wrong_password') return new AuthError('wrong_password', 'Your current password is not right.');
  if (code === 'confirm_required') return new AuthError('other', msg ?? 'Confirm it is you first.');
  if (code === 'plan_required' || status === 402) return new AuthError('plan_required', 'Cloud sync is part of the Professional plan.');
  if (code === 'sms_not_configured') return new AuthError('sms_not_configured', 'Phone sign-in is not available right now. Use your email instead.');
  if (code === 'google_not_configured') return new AuthError('google_not_configured', 'Google sign-in is not available right now. Use your email instead.');
  if (status === 401) return new AuthError('invalid_credentials', msg ?? 'Wrong email, phone number or password.');
  if (status === 400) {
    if (/code/i.test(msg ?? '')) return new AuthError('bad_code', 'That code is not right or has expired. Ask for a new one.');
    if (/password/i.test(msg ?? '')) return new AuthError('password_policy', msg ?? 'Choose a stronger password.');
    return new AuthError('other', msg ?? 'Please check what you typed and try again.');
  }
  if (status === 403) return new AuthError('other', msg ?? 'This is not allowed.');
  if (status >= 500) return new AuthError('other', 'The server had a problem. Please try again in a moment.');
  return new AuthError('other', msg ?? 'Something went wrong. Please try again.');
}

/** Plain words for a backend error. The backend's own text (field paths, codes) is never shown. */
export function friendlyApiError(error: ApiError): string {
  switch (error.code) {
    case 'bad_request':
      return 'Some items could not be sent. Everything else keeps syncing.';
    case 'too_large':
      return 'An item is too big to sync.';
    case 'forbidden':
      return 'This account is not allowed to sync.';
    case 'not_found':
      return 'The cloud service could not be found. Try again later.';
    case 'server':
      return 'The cloud had a problem. We will try again soon.';
    case 'quota':
      return 'Your cloud storage is full. Free some space or remove large photos.';
    case 'plan_required':
      return 'Cloud sync is part of the Professional plan.';
    default:
      return 'Sync stopped because of an unexpected problem.';
  }
}

/** Plain words for why the cloud refused one item. */
export function friendlyReason(reason: string): string {
  if (/larger than 256|too[ _]large/i.test(reason)) return 'Too big to sync';
  if (/quota|storage/i.test(reason)) return 'Your cloud storage is full';
  if (/too many items/i.test(reason)) return 'Too many items in your account';
  if (/future/i.test(reason)) return "This phone's clock looks wrong";
  if (/larger than 8 ?MB|photo/i.test(reason)) return 'A photo is larger than 8 MB';
  if (/invalid|bad[ _]request|format|required|carries no data/i.test(reason)) return 'Could not be sent in this form';
  if (reason.length > 80 || /[:;]\s*\w+\.\d|_format/.test(reason)) return 'The cloud did not accept this item';
  return reason;
}
