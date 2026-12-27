/**
 * Phone app design lab, round 2: home screens with a professional header and sections.
 *
 * Every design KEEPS the app's real bottom navigation unchanged: the frosted pill dock
 * (Home, Tattoos, Jobs, Me) with the round + button beside it. Use `<Dock>` from ./shared/Dock.
 *
 * Each design lives in `src/pages/app-lab-2/B<n>-<Name>/index.tsx`, exports a default component
 * taking `LabProps`, and renders ONE phone screen at 390 x 844 CSS px (the frame is drawn by the lab).
 * All CSS is scoped under the design's root class (`.b<n>`).
 */
export type LabPage = 'home' | 'create' | 'tattoos' | 'jobs' | 'me';

export const LAB_PAGES: { id: LabPage; label: string; hint: string }[] = [
  { id: 'home', label: 'Home', hint: 'First screen: the header and every home section' },
  { id: 'create', label: '+ Create', hint: 'What opens from the round + button' },
  { id: 'tattoos', label: 'Tattoos', hint: 'Tattoos tab' },
  { id: 'jobs', label: 'Jobs', hint: 'Jobs tab: prints, drafts and pages sent from the website or an AI' },
  { id: 'me', label: 'Me', hint: 'Me tab: account, cloud, Plus, printer, settings' },
];

export interface LabProps {
  page: LabPage;
  /** Move between the lab screens (wire the dock and in-screen links to this). */
  onNavigate: (page: LabPage) => void;
}
