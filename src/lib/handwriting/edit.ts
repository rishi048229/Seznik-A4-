import { KINDS, MIDDLE } from './clean-page';

/** What someone does by hand to a cleaned worksheet. The same on the phone and the website. */

/** A brush stroke in page dots: "rub" paints paper, "bring" paints back what was on the page. */
export type Stroke = { id: string; kind: 'rub' | 'bring'; width: number; points: number[] };
export type HandEdit = {
  /** 0 takes nothing away, 100 the most. */
  strength: number;
  /** Ink numbers (KINDS) that are kept. */
  off: number[];
  strokes: Stroke[];
};
export type Brush = Stroke['kind'];

export const NO_EDIT: HandEdit = { strength: MIDDLE, off: [], strokes: [] };
export const isEdited = (e: HandEdit) => e.strength !== MIDDLE || e.off.length > 0 || e.strokes.length > 0;

/** The one line on screen about pens. */
export const INK_HINT = 'Works best with blue, red or green pen and pencil. For black pen, use Rub out.';

export const INKS: { kind: number; label: string; color: string }[] = [
  { kind: KINDS.blue, label: 'Blue', color: '#2B4FC4' },
  { kind: KINDS.red, label: 'Red', color: '#D02B36' },
  { kind: KINDS.green, label: 'Green', color: '#1E7A4B' },
  { kind: KINDS.pencil, label: 'Pencil', color: '#8A8F8C' },
];

/** The inks worth a switch: more than a few mm² of it, and not just stray dots beside a page full of another. */
export function inksOn(found: readonly number[], width: number): typeof INKS {
  const all = found.reduce((sum, n) => sum + n, 0);
  const least = Math.max((width / 210) * (width / 210) * 4, all * 0.03);
  return INKS.filter((ink) => (found[ink.kind] ?? 0) > least);
}

export const toggleInk = (e: HandEdit, kind: number): HandEdit => ({ ...e, off: e.off.includes(kind) ? e.off.filter((k) => k !== kind) : [...e.off, kind] });

/** Brush sizes in mm on an A4 page. */
export const BRUSH = { min: 1, max: 20, start: 6 };

/** Finished pages as an A4 print document, one picture a page. */
export const PAGES_CSS = `
@page { size: A4; margin: 0; }
body { padding: 0; margin: 0; }
.page { height: 296mm; page-break-after: always; break-after: page; display: flex; align-items: flex-start; justify-content: center; overflow: hidden; }
.page:last-child { page-break-after: auto; break-after: auto; }
.page img { max-width: 100%; max-height: 100%; object-fit: contain; }
`;
export const pagesBody = (sources: readonly string[]) => sources.map((src) => `<div class="page"><img src="${src}" alt="" /></div>`).join('');

/** Pages another screen (Scan) sends here. */
let waiting: string[] = [];
export function sendPages(uris: string[]) {
  waiting = uris;
}
/** Read once per visit: call clearPages() after it. */
export const waitingPages = () => waiting;
export function clearPages() {
  waiting = [];
}
