export type ApiErrorCode =
  | 'bad_request'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'too_large'
  | 'quota'
  | 'rate_limited'
  | 'server'
  | 'invalid_response';

/** The backend answered with an error. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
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
  | 'user_not_found'
  | 'user_exists'
  | 'not_confirmed'
  | 'code_mismatch'
  | 'code_expired'
  | 'password_policy'
  | 'limit'
  | 'expired'
  | 'cancelled'
  | 'not_configured'
  | 'unsupported'
  | 'other';

/** Sign-in or sign-up problem, with wording a person can act on. */
export class AuthError extends Error {
  readonly code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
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
