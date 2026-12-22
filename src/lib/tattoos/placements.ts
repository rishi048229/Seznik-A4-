/**
 * Where on the body, and how big a piece usually is there. Typical sizes, in cm, from common studio practice;
 * the artist always measures the client. Shared by the phone app and the website.
 */

export type Placement = {
  id: string;
  label: string;
  /** Hindi name, for the client-facing papers. */
  hindi: string;
  /** Usual design width range in cm. */
  min: number;
  max: number;
  /** One-tap size. */
  cm: number;
  note: string;
};

export const PLACEMENTS: Placement[] = [
  { id: 'finger', label: 'Finger', hindi: 'उंगली', min: 1, max: 3, cm: 2, note: 'Keep lines bold and simple: fine detail blurs on fingers.' },
  { id: 'wrist', label: 'Wrist', hindi: 'कलाई', min: 3, max: 7, cm: 5, note: 'Inner wrist pieces sit best under 7 cm wide.' },
  { id: 'ankle', label: 'Ankle', hindi: 'टखना', min: 3, max: 8, cm: 6, note: 'Curves around the bone: test the stencil before you commit.' },
  { id: 'behind-ear', label: 'Behind ear', hindi: 'कान के पीछे', min: 2, max: 5, cm: 3, note: 'Small and simple.' },
  { id: 'hand', label: 'Hand', hindi: 'हाथ', min: 5, max: 10, cm: 8, note: 'Back of the hand; ink fades faster here.' },
  { id: 'neck', label: 'Neck', hindi: 'गर्दन', min: 4, max: 12, cm: 8, note: 'Side or nape.' },
  { id: 'forearm', label: 'Forearm', hindi: 'बांह (कोहनी से नीचे)', min: 6, max: 14, cm: 10, note: 'Most popular spot. Inner forearm takes a stencil cleanly.' },
  { id: 'upper-arm', label: 'Upper arm', hindi: 'ऊपरी बांह', min: 8, max: 16, cm: 12, note: 'Outer arm wraps: measure around, not straight across.' },
  { id: 'shoulder', label: 'Shoulder', hindi: 'कंधा', min: 8, max: 15, cm: 12, note: 'Shoulder cap or blade.' },
  { id: 'calf', label: 'Calf', hindi: 'पिंडली', min: 8, max: 18, cm: 13, note: 'Lots of room; good for vertical pieces.' },
  { id: 'thigh', label: 'Thigh', hindi: 'जांघ', min: 12, max: 25, cm: 18, note: 'Large pieces: split into sheets with tiles.' },
  { id: 'chest', label: 'Chest', hindi: 'छाती', min: 10, max: 30, cm: 20, note: 'Full chest pieces need tiles across sheets.' },
  { id: 'back', label: 'Back', hindi: 'पीठ', min: 15, max: 45, cm: 25, note: 'Upper back to full back: tile it, line up the marks.' },
];

export function placementById(id: string | undefined) {
  return PLACEMENTS.find((item) => item.id === id);
}

/** The placement whose usual range holds this width (closest one when none does). */
export function placementFor(cm: number) {
  return (
    PLACEMENTS.find((item) => cm >= item.min && cm <= item.max) ??
    PLACEMENTS.reduce((best, item) => (Math.abs(item.cm - cm) < Math.abs(best.cm - cm) ? item : best), PLACEMENTS[0])
  );
}

/** "Usual for a forearm" / "Large for a wrist" style hint for the chosen width. */
export function sizeHint(placement: Placement | undefined, cm: number) {
  if (!placement) return null;
  if (cm < placement.min) return `Small for a ${placement.label.toLowerCase()} (usual ${placement.min}–${placement.max} cm)`;
  if (cm > placement.max) return `Large for a ${placement.label.toLowerCase()} (usual ${placement.min}–${placement.max} cm)`;
  return `Usual for a ${placement.label.toLowerCase()} (${placement.min}–${placement.max} cm)`;
}
