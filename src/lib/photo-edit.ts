/**
 * Editing a photo before it prints (phone and website). An edit is only a list of choices: the original picture is
 * never changed, so every step can be undone and the editor can be opened again later.
 *
 * Marks and the crop are kept in the "frame": the picture after turning, before cropping, in its own pixels.
 */
export type TextMark = { kind: 'text'; id: string; x: number; y: number; size: number; text: string; color: string; bold: boolean };
export type PenMark = { kind: 'pen'; id: string; points: number[]; width: number; color: string };
export type PhotoMark = TextMark | PenMark;
export type Look = 'color' | 'gray' | 'document' | 'bw' | 'negative';
export type Rect = { x: number; y: number; w: number; h: number };
export type PhotoEdit = {
  /** Quarter turns to the right. */
  turn: 0 | 1 | 2 | 3;
  flipX: boolean;
  flipY: boolean;
  /** Straighten, in degrees. */
  tilt: number;
  /** Parts (0 to 1) of the frame. */
  crop: Rect;
  brightness: number;
  contrast: number;
  /** Makes greyish paper white, 0 to 1. */
  whiten: number;
  sharpen: number;
  look: Look;
  /** Phone only: the background is taken away. */
  cut?: boolean;
  marks: PhotoMark[];
};

export const FULL: Rect = { x: 0, y: 0, w: 1, h: 1 };
export const NO_EDIT: PhotoEdit = { turn: 0, flipX: false, flipY: false, tilt: 0, crop: FULL, brightness: 0, contrast: 0, whiten: 0, sharpen: 0, look: 'color', marks: [] };
/** Longest side of an edited photo: the printer has about 1700 dots across A4. */
export const EDIT_MAX_PX = 2000;
export const MAX_TILT = 15;

export const LOOKS: { value: Look; label: string }[] = [
  { value: 'color', label: 'Original' },
  { value: 'gray', label: 'Grey' },
  { value: 'document', label: 'Document' },
  { value: 'bw', label: 'Black & white' },
  { value: 'negative', label: 'Negative' },
];
/** Width / height; 0 = free, -1 = the picture's own. */
export const RATIOS: { label: string; ratio: number }[] = [
  { label: 'Free', ratio: 0 },
  { label: 'Original', ratio: -1 },
  { label: 'A4', ratio: 210 / 297 },
  { label: 'A4 wide', ratio: 297 / 210 },
  { label: 'Square', ratio: 1 },
  { label: '4:3', ratio: 4 / 3 },
  { label: '3:4', ratio: 3 / 4 },
  { label: '16:9', ratio: 16 / 9 },
];
export const INKS = ['#000000', '#FFFFFF', '#7A7A7A', '#D32F2F', '#1A56DB'];

export type Size = { w: number; h: number };
export const isEdited = (e: PhotoEdit) => JSON.stringify(e) !== JSON.stringify(NO_EDIT);

/** Size of the turned picture. */
export const frameOf = (source: Size, turn: number): Size => (turn % 2 ? { w: source.h, h: source.w } : { w: source.w, h: source.h });
export const cropPx = (e: PhotoEdit, source: Size): Rect => {
  const f = frameOf(source, e.turn);
  return { x: e.crop.x * f.w, y: e.crop.y * f.h, w: e.crop.w * f.w, h: e.crop.h * f.h };
};

function moveMarks(marks: PhotoMark[], to: (x: number, y: number) => [number, number]): PhotoMark[] {
  return marks.map((m) => {
    if (m.kind === 'text') {
      const [x, y] = to(m.x, m.y);
      return { ...m, x, y };
    }
    const points: number[] = [];
    for (let i = 0; i < m.points.length; i += 2) points.push(...to(m.points[i], m.points[i + 1]));
    return { ...m, points };
  });
}

/** A quarter turn to the right. What was drawn stays on its place in the picture; words stay upright. */
export function turnRight(e: PhotoEdit, source: Size): PhotoEdit {
  const f = frameOf(source, e.turn);
  const c = e.crop;
  return {
    ...e,
    turn: ((e.turn + 1) % 4) as PhotoEdit['turn'],
    // Turning a mirrored picture swaps the direction of the mirror.
    flipX: e.flipY,
    flipY: e.flipX,
    crop: { x: 1 - c.y - c.h, y: c.x, w: c.h, h: c.w },
    marks: moveMarks(e.marks, (x, y) => [f.h - y, x]),
  };
}

export function flip(e: PhotoEdit, source: Size, way: 'x' | 'y'): PhotoEdit {
  const f = frameOf(source, e.turn);
  const c = e.crop;
  return way === 'x'
    ? { ...e, flipX: !e.flipX, tilt: -e.tilt || 0, crop: { ...c, x: 1 - c.x - c.w }, marks: moveMarks(e.marks, (x, y) => [f.w - x, y]) }
    : { ...e, flipY: !e.flipY, tilt: -e.tilt || 0, crop: { ...c, y: 1 - c.y - c.h }, marks: moveMarks(e.marks, (x, y) => [x, f.h - y]) };
}

/** How much a straightened picture must grow so its corners stay outside the frame. */
export function tiltScale(f: Size, tilt: number): number {
  const a = (Math.abs(tilt) * Math.PI) / 180;
  return Math.cos(a) + Math.sin(a) * Math.max(f.w / f.h, f.h / f.w);
}

/** The largest crop of this shape, in the middle. */
export function cropTo(ratio: number, f: Size): Rect {
  if (ratio <= 0) return FULL;
  const own = f.w / f.h;
  const w = ratio < own ? ratio / own : 1;
  const h = ratio < own ? 1 : own / ratio;
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

export type Grip = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';
const SMALLEST = 0.06;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The crop after dragging one of its grips by dx, dy (parts of the frame). `ratio` keeps its shape. */
export function dragCrop(c: Rect, grip: Grip, dx: number, dy: number, f: Size, ratio = 0): Rect {
  if (grip === 'move') return { ...c, x: clamp(c.x + dx, 0, 1 - c.w), y: clamp(c.y + dy, 0, 1 - c.h) };
  let [x0, y0, x1, y1] = [c.x, c.y, c.x + c.w, c.y + c.h];
  if (grip.includes('w')) x0 = clamp(x0 + dx, 0, x1 - SMALLEST);
  if (grip.includes('e')) x1 = clamp(x1 + dx, x0 + SMALLEST, 1);
  if (grip.includes('n')) y0 = clamp(y0 + dy, 0, y1 - SMALLEST);
  if (grip.includes('s')) y1 = clamp(y1 + dy, y0 + SMALLEST, 1);
  const shape = ratio === -1 ? f.w / f.h : ratio;
  if (shape <= 0) return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  // Height that goes with a width of 1 (in parts of the frame).
  const k = f.w / f.h / shape;
  const roomW = grip.includes('w') ? c.x + c.w : 1 - c.x;
  const roomH = grip.includes('n') ? c.y + c.h : 1 - c.y;
  const wanted = grip === 'n' || grip === 's' ? (y1 - y0) / k : x1 - x0;
  const w = Math.min(wanted, roomW, roomH / k);
  const h = w * k;
  return { x: grip.includes('w') ? c.x + c.w - w : c.x, y: grip.includes('n') ? c.y + c.h - h : c.y, w, h };
}

/** One 4 x 5 colour matrix for the look, brightness, contrast and paper; offsets count 0 to 1. */
export function photoMatrix(e: Pick<PhotoEdit, 'look' | 'brightness' | 'contrast' | 'whiten'>): number[] {
  const doc = e.look === 'document';
  const gain = (1 + e.whiten * 0.8) * (doc ? 1.25 : 1);
  const c = e.look === 'bw' ? 40 : (e.contrast >= 0 ? 1 + e.contrast * 1.5 : 1 + e.contrast * 0.7) * (doc ? 1.6 : 1);
  let k = gain * c;
  // Brightness moves the cut-off between black and white, so it counts before the contrast there.
  let o = e.look === 'bw' ? 0.5 + (e.brightness * 0.5 + e.contrast * 0.1 - 0.5) * c : 0.5 - 0.5 * c + e.brightness * 0.5;
  if (e.look === 'negative') [k, o] = [-k, 1 - o];
  if (e.look === 'color') return [k, 0, 0, 0, o, 0, k, 0, 0, o, 0, 0, k, 0, o, 0, 0, 0, 1, 0];
  const row = [0.299 * k, 0.587 * k, 0.114 * k, 0, o];
  return [...row, ...row, ...row, 0, 0, 0, 1, 0];
}

export const sharpKernel = (amount: number) => [0, -amount, 0, -amount, 1 + 4 * amount, -amount, 0, -amount, 0];

/** The straight-line distance from a point to a stroke, for the eraser and for tapping it. */
export function nearPen(m: PenMark, x: number, y: number): number {
  let best = Infinity;
  for (let i = 0; i < m.points.length; i += 2) {
    const [ax, ay] = [m.points[i], m.points[i + 1]];
    const [bx, by] = i + 3 < m.points.length ? [m.points[i + 2], m.points[i + 3]] : [ax, ay];
    const len = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = len ? clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / len, 0, 1) : 0;
    best = Math.min(best, Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y));
  }
  return best - m.width / 2;
}

/** The file name of an edited photo: always a JPG. */
export const editedName = (name: string) => `${name.replace(/\.(jpe?g|png|webp|gif|heic|heif|bmp|avif)$/i, '') || 'Photo'}.jpg`;
