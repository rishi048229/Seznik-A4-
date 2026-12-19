import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { E } from '../errors';
import type { GoogleProfile, GoogleVerifier } from '../ports';

const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

/**
 * Verifies a Google ID token: signature (Google's JWKS), issuer, audience (our client ids), expiry.
 * `keyResolver` is injectable so tests use their own key pair and never touch the network.
 */
export function createGoogleVerifier(clientIds: string[], keyResolver?: JWTVerifyGetKey, now: () => number = Date.now): GoogleVerifier {
  const keys = keyResolver ?? createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
  return {
    async verify(idToken: string): Promise<GoogleProfile> {
      if (!clientIds.length) throw E.forbidden('Google sign-in is not set up', 'google_not_configured');
      try {
        const { payload } = await jwtVerify(idToken, keys, {
          issuer: ISSUERS,
          audience: clientIds,
          algorithms: ['RS256'],
          currentDate: new Date(now()),
          clockTolerance: 5,
        });
        if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('no subject');
        const ev = (payload as any).email_verified;
        return {
          sub: payload.sub,
          email: typeof payload.email === 'string' ? payload.email : undefined,
          emailVerified: ev === true || ev === 'true',
          name: typeof (payload as any).name === 'string' ? (payload as any).name : undefined,
        };
      } catch {
        throw E.unauthorized('Google sign-in failed');
      }
    },
  };
}
