/**
 * The login rule of the phone app: nobody uses it without an account, and nobody who has signed in once is
 * locked out for being offline.
 *
 *   loading  the saved sign-in is still being read: keep the splash screen, show neither login nor Home
 *   closed   no account on this phone: only the sign-in screens exist
 *   open     an account is signed in (with or without internet, whatever the age of its access token)
 */
export type GateState = 'loading' | 'closed' | 'open';

export type GateInput = {
  /** The saved sign-in has been read. */
  ready: boolean;
  /** A saved sign-in exists (AuthSession.isSignedIn: no network involved). */
  signedIn: boolean;
  /** A sign-in step is still playing its finish: opening waits for it, so the screen is not pulled away. */
  finishing: boolean;
};

export function nextGate(prev: GateState, input: GateInput): GateState {
  if (!input.ready) return prev === 'open' && input.signedIn ? 'open' : 'loading';
  if (!input.signedIn) return 'closed';
  return prev === 'closed' && input.finishing ? 'closed' : 'open';
}

/** Every screen a signed-out person can reach. All other routes need an account. */
export const SIGNED_OUT_ROUTES = ['welcome', 'auth/index', 'auth/password', 'auth/sign-up', 'auth/verify', 'auth/phone', 'auth/forgot', 'auth/callback'] as const;
