/**
 * Studio (signed-in web app) redesign lab: 10 app-shell directions across the four main screens.
 *
 * Each variation lives in `src/pages/studio-lab/S<n>-<Name>/index.tsx`, exports `meta` and a default component
 * taking `StudioVariantProps`. All CSS is scoped under the variation's root class (`.st-s<n>`).
 * These are design mock-ups with realistic sample data, not wired to the real stores.
 */
export type StudioPage = 'home' | 'create' | 'bills' | 'me';

export const STUDIO_PAGES: { id: StudioPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'create', label: 'Create' },
  { id: 'bills', label: 'Bills' },
  { id: 'me', label: 'Me' },
];

export interface StudioVariantProps {
  page: StudioPage;
  /** Move between the four lab screens (use for the app's own navigation). */
  onNavigate: (page: StudioPage) => void;
}

export interface StudioVariantMeta {
  id: string; // "s1" ... "s10"
  name: string;
  idea: string;
}
