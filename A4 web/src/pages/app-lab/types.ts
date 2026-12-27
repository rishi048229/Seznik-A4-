/**
 * Phone app redesign lab: 10 directions for the Android/iOS app, shown as clickable phone prototypes.
 *
 * Each variation lives in `src/pages/app-lab/A<n>-<Name>/index.tsx`, exports `meta` and a default component
 * taking `AppVariantProps`, and renders ONE phone screen at 390 x 844 CSS px (the frame is drawn by the lab).
 * All CSS is scoped under the variation's root class (`.ap-a<n>`). Realistic sample data, not wired to stores.
 */
export type AppPage = 'home' | 'create' | 'tool' | 'print' | 'me';

export const APP_PAGES: { id: AppPage; label: string; hint: string }[] = [
  { id: 'home', label: 'Home', hint: 'First screen after opening the app' },
  { id: 'create', label: 'Create', hint: 'Every section and tool: how the app is organised' },
  { id: 'tool', label: 'Make a page', hint: 'One tool end to end: fill an affidavit, see the A4 page' },
  { id: 'print', label: 'Print', hint: 'Connect the printer, print, progress and done' },
  { id: 'me', label: 'Me', hint: 'Account, cloud sync, Plus, print inbox, settings' },
];

export interface AppVariantProps {
  page: AppPage;
  /** Move between the five lab screens (use for the app's own navigation). */
  onNavigate: (page: AppPage) => void;
}

export interface AppVariantMeta {
  id: string; // "a1" ... "a10"
  name: string;
  idea: string;
}
