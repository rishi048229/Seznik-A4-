/**
 * Website-wide settings and navigation.
 *
 * EDIT HERE before going live:
 * - ANDROID_APP_URL: Play Store or APK link. While empty, the Download page says the app is "coming soon"
 *   and points people to WhatsApp instead.
 * - SUPPORT_EMAIL: shown on Support and the legal pages. While empty, Support offers a ready-made WhatsApp message instead.
 * WhatsApp number comes from STORE_WHATSAPP in src/constants/store.ts (shared with the phone app).
 */
import { STORE_WHATSAPP } from '@/constants/store';
import { HELP_EMAIL, LEGAL_PAGES } from '@/lib/help';

/** Filled in by vite.config.ts. */
declare const __APP_VERSION__: string;

export { STORE_WHATSAPP };

export function whatsappUrl(text: string) {
  const encoded = encodeURIComponent(text);
  return STORE_WHATSAPP ? `https://wa.me/${STORE_WHATSAPP}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

// Set here, or at build time with VITE_ANDROID_APP_URL / VITE_SUPPORT_EMAIL (Vercel environment variables).
export const ANDROID_APP_URL: string = String(import.meta.env.VITE_ANDROID_APP_URL ?? '').trim();
export const SUPPORT_EMAIL: string = String(import.meta.env.VITE_SUPPORT_EMAIL || HELP_EMAIL).trim();
export const BRAND = 'Seznik';
/** The version in app.json, the same as the phone app's. */
export const APP_VERSION: string = __APP_VERSION__;

export type NavItem = { to: string; label: string };

/** Marketing pages, in header order. */
export const SITE_NAV: NavItem[] = [
  { to: '/features', label: 'Features' },
  { to: '/printers', label: 'Printers' },
  { to: '/use-cases', label: 'Use cases' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/plans', label: 'Plans' },
  { to: '/store', label: 'Shop' },
  { to: '/support', label: 'Support' },
];

export const FOOTER_COLUMNS: { title: string; links: NavItem[] }[] = [
  {
    title: 'Product',
    links: [
      { to: '/features', label: 'Features' },
      { to: '/printers', label: 'Printers' },
      { to: '/how-it-works', label: 'How it works' },
      { to: '/plans', label: 'Plans' },
      { to: '/download', label: 'Get the app' },
      { to: '/printer', label: 'Connect a printer' },
    ],
  },
  {
    title: 'Workspace',
    links: [
      { to: '/workspace', label: 'All tools' },
      { to: '/bills', label: 'GST bills' },
      { to: '/resume', label: 'Resume' },
      { to: '/agreements', label: 'Agreements' },
      { to: '/poster', label: 'Big poster' },
      { to: '/kids', label: 'Kids corner' },
      { to: '/study', label: 'Study sheets' },
    ],
  },
  {
    title: 'Company',
    links: [
      { to: '/about', label: 'About' },
      { to: '/use-cases', label: 'Use cases' },
      { to: '/store', label: 'Shop' },
      { to: '/support', label: 'Support & FAQ' },
      { to: '/contact', label: 'Contact us' },
    ],
  },
  {
    title: 'Legal',
    links: LEGAL_PAGES.filter((p) => p.path !== '/contact').map((p) => ({ to: p.path, label: p.label })),
  },
];

/** Routes that use the full-width marketing frame (everything else is the Studio frame). */
export const MARKETING_PATHS = ['/', '/features', '/printers', '/plans', '/use-cases', '/how-it-works', '/download', '/support', '/about', '/privacy', '/terms', '/user-policy', '/refunds', '/contact', '/delete-account'];
