import type { CloudConfig } from './core/controller';
import type { GoogleHost } from './core/google';

/**
 * Cloud settings baked in at build time (EXPO_PUBLIC_*). None of it is secret. Without the first one nobody
 * can sign in, and the app says so on its first screen (an account is required).
 *
 *   EXPO_PUBLIC_SYNC_API_URL        https://api.example.com   (the Node backend, backend/README.md)
 *   EXPO_PUBLIC_GOOGLE_CLIENT_ID    optional: Google "Web application" OAuth client id (also in the server's GOOGLE_CLIENT_IDS)
 *   EXPO_PUBLIC_GOOGLE_RETURN_URL   optional: https://<website>/auth/google-return (an authorized redirect URI of that client)
 *   EXPO_PUBLIC_DEV_USER            dev only: with a local http SYNC_API_URL, adds "Developer sign-in" as `dev-<name>`
 *   EXPO_PUBLIC_WEBSITE_URL         optional: https://<website>, for the Privacy / Terms / Delete account links
 *
 * Release builds read these from `.env.production` (copy .env.production.example). Note that Expo also loads
 * `.env.local` in release builds and it wins over `.env.production`: keep dev-server values out of .env.local.
 *
 * Expo replaces `process.env.EXPO_PUBLIC_*` only when written out like this.
 */
export const GOOGLE_CALLBACK = 'a4app://auth/callback';

export function readCloudConfig(): CloudConfig | null {
  const apiUrl = process.env.EXPO_PUBLIC_SYNC_API_URL?.trim().replace(/\/+$/, '');
  const devUser = process.env.EXPO_PUBLIC_DEV_USER?.trim();
  if (!apiUrl) return null;
  // Real accounts and tokens must never travel over plain HTTP. The one exception is a development
  // server on this computer or the local network (http://192.168.x.x:8787), which carries no real accounts.
  const local = /^http:\/\/(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(apiUrl);
  if (!/^https:\/\//i.test(apiUrl) && !local) return null;
  return { apiUrl, devUser: local && devUser && /^[a-z0-9_-]{1,32}$/i.test(devUser) ? devUser : undefined };
}

/** Google sign-in needs both values; without them the button is hidden. */
export function readGoogleHost(): GoogleHost | null {
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  const returnUrl = process.env.EXPO_PUBLIC_GOOGLE_RETURN_URL?.trim();
  if (!clientId || !returnUrl || !/^https:\/\//i.test(returnUrl)) return null;
  return { clientId, returnUrl };
}

/** The API host shown in Storage & sync ("Connected to api.example.in"), or null when cloud is not set up. */
export function cloudHost(): string | null {
  const c = readCloudConfig();
  if (!c) return null;
  try {
    return new URL(c.apiUrl).host;
  } catch {
    return null;
  }
}

/** The public website (https only), for legal pages. Null hides the links. */
export function websiteUrl(): string | null {
  const url = process.env.EXPO_PUBLIC_WEBSITE_URL?.trim().replace(/\/+$/, '');
  return url && /^https:\/\//i.test(url) ? url : null;
}

export const LEGAL_PAGES = [
  { path: '/privacy', label: 'Privacy policy' },
  { path: '/terms', label: 'Terms and conditions' },
  { path: '/user-policy', label: 'User policy' },
  { path: '/refunds', label: 'Refunds and cancellation' },
  { path: '/delete-account', label: 'Delete my account and data' },
] as const;
