import type { CloudConfig } from './core/controller';

/**
 * Cloud settings baked in at build time (EXPO_PUBLIC_*). None of it is secret. Without them the
 * app has only the "This phone only" option.
 *
 *   EXPO_PUBLIC_SYNC_API_URL           https://xxxx.execute-api.<region>.amazonaws.com
 *   EXPO_PUBLIC_COGNITO_REGION         e.g. ap-south-1
 *   EXPO_PUBLIC_COGNITO_CLIENT_ID      the public app client id
 *   EXPO_PUBLIC_COGNITO_DOMAIN         hosted UI domain, for Google (no https://)
 *   EXPO_PUBLIC_COGNITO_USER_POOL_ID   (optional here; used by tooling)
 *   EXPO_PUBLIC_DEV_USER               dev only: with a local http SYNC_API_URL, signs in as `dev-<name>`
 *
 * Expo replaces `process.env.EXPO_PUBLIC_*` only when written out like this.
 */
export const GOOGLE_REDIRECT_URI = 'a4app://auth/callback';

export function readCloudConfig(): CloudConfig | null {
  const apiUrl = process.env.EXPO_PUBLIC_SYNC_API_URL?.trim();
  const region = process.env.EXPO_PUBLIC_COGNITO_REGION?.trim();
  const clientId = process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID?.trim();
  const domain = process.env.EXPO_PUBLIC_COGNITO_DOMAIN?.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const devUser = process.env.EXPO_PUBLIC_DEV_USER?.trim();
  if (!apiUrl) return null;
  // Real accounts and tokens must never travel over plain HTTP. The one exception is a development
  // server on the local network (http://192.168.x.x:8787), which carries no real accounts.
  const local = /^http:\/\/(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(apiUrl);
  if (!/^https:\/\//i.test(apiUrl) && !local) return null;
  if (local && devUser && /^[a-z0-9_-]{1,32}$/i.test(devUser)) {
    // Local dev server: no Cognito, one fake user.
    return { apiUrl, region: region || 'dev', clientId: clientId || 'dev', domain: undefined, redirectUri: GOOGLE_REDIRECT_URI, devUser };
  }
  if (!region || !clientId) return null;
  return { apiUrl, region, clientId, domain: domain || undefined, redirectUri: GOOGLE_REDIRECT_URI };
}
