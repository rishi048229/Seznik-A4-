/**
 * Website redesign lab: 10 full-site variations (Home, Features, Printers) to compare and pick from.
 *
 * Each variation lives in its own folder `src/pages/site-lab/V<n>-<Name>/` with an `index.tsx` that
 * exports `meta` and a default component taking `VariantProps`. All CSS is scoped under the variation's
 * root class (`.sl-v<n>`), so variations never leak into each other or into the real site.
 */
export type SitePage = 'home' | 'features' | 'printers';

export const SITE_PAGES: { id: SitePage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'printers', label: 'Printers' },
];

export interface VariantProps {
  page: SitePage;
  /** Move between the three lab pages (use for the nav links Home, Features, Printers). */
  onNavigate: (page: SitePage) => void;
}

export interface VariantMeta {
  id: string; // "v1" ... "v10"
  name: string; // short name, e.g. "Paper Editorial"
  idea: string; // one sentence: what makes this direction different
}
