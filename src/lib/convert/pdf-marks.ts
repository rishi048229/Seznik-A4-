import type { Annotation, EditPage, EditState, FontFamily } from './pdf-edit';

/**
 * What the PDF editors do with marks, shared by the website and the phone: measuring text, handles, landing a new
 * item on the page, marking whole lines of text, copying to every page. No drawing library is needed here.
 */

export type Box = { x: number; y: number; w: number; h: number };
export type TextMark = Extract<Annotation, { type: 'text' }>;

/** Glyph widths (per 1000) of the PDF's built-in fonts for the characters from space to ~. */
const WIDTHS: Record<string, string> = {
  sans: '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584',
  sansB: '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584',
  serif: '250 333 408 500 500 833 778 180 333 333 500 564 250 333 250 278 500 500 500 500 500 500 500 500 500 500 278 278 564 564 564 444 921 722 667 667 722 611 556 722 722 333 389 722 611 889 722 722 556 722 667 556 611 722 722 944 722 722 611 333 278 333 469 500 333 444 500 444 500 444 333 500 500 278 278 500 278 778 500 500 500 500 333 389 278 500 500 722 500 500 444 480 200 480 541',
  serifB: '250 333 555 500 500 1000 833 278 333 333 500 570 250 333 250 278 500 500 500 500 500 500 500 500 500 500 333 333 570 570 570 500 930 722 667 722 722 667 611 778 778 389 500 778 667 944 722 778 611 778 722 556 667 722 722 1000 722 722 667 333 278 333 581 500 333 500 556 444 556 444 333 500 556 278 333 556 278 833 556 500 556 556 444 389 333 556 500 722 500 500 444 394 220 394 520',
  serifI: '250 333 420 500 500 833 778 214 333 333 500 675 250 333 250 278 500 500 500 500 500 500 500 500 500 500 333 333 675 675 675 500 920 611 611 667 722 611 611 722 722 333 444 667 556 833 667 722 611 722 611 500 556 722 611 833 611 556 556 389 278 389 422 500 333 500 500 444 500 444 278 500 500 278 278 444 278 722 500 500 500 500 389 389 278 500 444 667 444 444 389 400 275 400 541',
  serifBI: '250 389 555 500 500 833 778 278 333 333 500 570 250 333 250 278 500 500 500 500 500 500 500 500 500 500 333 333 570 570 570 500 832 667 667 667 722 667 667 722 778 389 500 667 611 889 722 722 611 722 667 556 611 722 667 889 667 611 611 333 278 333 570 500 333 500 500 444 500 444 333 500 556 278 278 500 278 778 556 500 500 500 389 389 278 556 444 667 500 444 389 348 220 348 570',
};
const tables = new Map<string, number[]>();

function table(font: FontFamily, bold?: boolean, italic?: boolean) {
  const key = font === 'sans' ? (bold ? 'sansB' : 'sans') : `serif${bold ? 'B' : ''}${italic ? 'I' : ''}`;
  let t = tables.get(key);
  if (!t) tables.set(key, (t = WIDTHS[key].split(' ').map(Number)));
  return t;
}

export const LINE_HEIGHT = 1.25;

type TextStyle = Pick<TextMark, 'font' | 'bold' | 'italic' | 'sizePt'>;

/** How wide one line prints. Letters outside the built-in fonts (Hindi, ₹) are an estimate. */
export function lineWidth(line: string, s: TextStyle) {
  let w = 0;
  for (const ch of line) {
    const code = ch.codePointAt(0)!;
    if (s.font === 'mono') w += 600;
    // Hindi vowel signs sit on the letter before them.
    else if (/\p{Mn}/u.test(ch)) w += 0;
    else w += code >= 32 && code < 127 ? table(s.font, s.bold, s.italic)[code - 32] : 600;
  }
  return (w * s.sizePt) / 1000;
}

/** Only plain letters: these can be drawn at exactly the printed width on screen. */
export const isPlain = (line: string) => /^[ -~]*$/.test(line);

/** Every line of a text mark with where it starts, from the box's top-left corner. */
export function layoutText(a: TextMark) {
  const lines = a.text.split('\n').map((text) => ({ text, w: lineWidth(text, a) }));
  const w = Math.max(a.sizePt * 0.6, ...lines.map((l) => l.w));
  const f = a.align === 'center' ? 0.5 : a.align === 'right' ? 1 : 0;
  return {
    w,
    h: lines.length * a.sizePt * LINE_HEIGHT,
    lines: lines.map((l, i) => ({ text: l.text, w: l.w, x: a.x + (w - l.w) * f, baseline: a.y + a.sizePt * (0.95 + i * LINE_HEIGHT) })),
  };
}

/** The coloured area behind a note. */
export function noteBox(a: TextMark): Box {
  const { w, h } = layoutText(a);
  const pad = a.sizePt * 0.5;
  return { x: a.x - pad, y: a.y - pad, w: w + pad * 2, h: h + pad * 2 };
}

/** The strokes of a tick or cross in its box. A dot is a filled circle. */
export function symbolPath(kind: 'tick' | 'cross', b: Box): [number, number][][] {
  const at = (x: number, y: number): [number, number] => [b.x + b.w * x, b.y + b.h * y];
  return kind === 'tick' ? [[at(0.1, 0.55), at(0.4, 0.86), at(0.92, 0.14)]] : [[at(0.12, 0.12), at(0.88, 0.88)], [at(0.88, 0.12), at(0.12, 0.88)]];
}

/** What is painted first: cover-ups, then highlighter, then the rest in the order it was added. The same on screen and in the saved file. */
export function paintOrder(marks: Annotation[]): Annotation[] {
  const rank = (a: Annotation) => (a.type === 'whiteout' || a.type === 'redact' ? 0 : a.type === 'highlight' ? 1 : 2);
  return [...marks].sort((a, b) => rank(a) - rank(b));
}

/* ------------------------------------------------------------------ handles */

export type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'p1' | 'p2';

/** Things that must keep their shape have corner handles only. */
export const keepsShape = (a: Annotation) => a.type === 'text' || a.type === 'image' || a.type === 'symbol';

export function handlesOf(a: Annotation, box: Box): { id: Handle; x: number; y: number }[] {
  if (a.type === 'line' || a.type === 'arrow') return [{ id: 'p1', x: a.x1, y: a.y1 }, { id: 'p2', x: a.x2, y: a.y2 }];
  const { x, y, w, h } = box;
  const corners: { id: Handle; x: number; y: number }[] = [
    { id: 'nw', x, y },
    { id: 'ne', x: x + w, y },
    { id: 'se', x: x + w, y: y + h },
    { id: 'sw', x, y: y + h },
  ];
  if (keepsShape(a)) return corners;
  return [...corners, { id: 'n', x: x + w / 2, y }, { id: 'e', x: x + w, y: y + h / 2 }, { id: 's', x: x + w / 2, y: y + h }, { id: 'w', x, y: y + h / 2 }];
}

/** The box after dragging a handle to (px, py); the opposite side stays where it is, and it stops at the page edge. */
export function dragHandle(box: Box, id: Handle, px: number, py: number, keep: boolean, page: { width: number; height: number }): Box {
  const min = 6;
  const left = id.includes('w');
  const top = id.includes('n');
  const sideways = left || id.includes('e');
  const upright = top || id.includes('s');
  let w = sideways ? Math.max(min, left ? box.x + box.w - px : px - box.x) : box.w;
  let h = upright ? Math.max(min, top ? box.y + box.h - py : py - box.y) : box.h;
  // An item that already hangs over the edge may keep its size, but not grow further.
  const roomW = Math.max(box.w, left ? box.x + box.w : page.width - box.x);
  const roomH = Math.max(box.h, top ? box.y + box.h : page.height - box.y);
  w = Math.min(w, roomW);
  h = Math.min(h, roomH);
  if (keep) {
    const k = Math.min(Math.max(w / Math.max(1, box.w), h / Math.max(1, box.h)), roomW / Math.max(1, box.w), roomH / Math.max(1, box.h));
    w = box.w * k;
    h = box.h * k;
  }
  return { x: left ? box.x + box.w - w : box.x, y: top ? box.y + box.h - h : box.y, w, h };
}

/* ------------------------------------------------------------------ putting things on the page */

/**
 * Where a new item goes: as near as possible to `at` (the middle of what you see), on free paper. If there is no
 * free paper near, it may cover printed words, but never sits exactly on another item.
 */
export function landingSpot(w: number, h: number, at: { x: number; y: number }, page: Pick<EditPage, 'width' | 'height'>, items: Box[], printed: Box[] = []) {
  const inside = (x: number, y: number) => ({ x: Math.max(8, Math.min(page.width - w - 8, x)), y: Math.max(8, Math.min(page.height - h - 8, y)) });
  const free = (p: { x: number; y: number }, boxes: Box[]) => !boxes.some((b) => p.x < b.x + b.w + 6 && p.x + w + 6 > b.x && p.y < b.y + b.h + 6 && p.y + h + 6 > b.y);
  const x = at.x - w / 2;
  const y = at.y - h / 2;
  const tries: { x: number; y: number; far: number }[] = [];
  for (let dy = -180; dy <= 180; dy += 12) for (const dx of [0, -60, 60, -130, 130]) tries.push({ ...inside(x + dx, y + dy), far: Math.hypot(dx, dy) });
  tries.sort((a, b) => a.far - b.far);
  const found = tries.find((t) => free(t, items) && free(t, printed)) ?? tries.find((t) => free(t, items));
  if (found) return { x: found.x, y: found.y };
  let step = 0;
  while (items.some((b) => Math.abs(b.x - x - step) < 6 && Math.abs(b.y - y - step) < 6)) step += 14;
  return inside(x + step, y + step);
}

type Line = Box & { text: string };

/** A drag across words: one tidy box per line of text it touched, or the dragged box where there is no text. */
export function markLines(drag: Box, lines: Line[]): Box[] {
  const hit = lines.filter((l) => {
    const mid = l.y + l.h / 2;
    const tall = drag.h > 4 ? drag.y <= mid && drag.y + drag.h >= mid : drag.y >= l.y - 2 && drag.y <= l.y + l.h + 2;
    return tall && drag.x < l.x + l.w && drag.x + drag.w > l.x;
  });
  if (!hit.length) return drag.h < 3 ? [{ ...drag, y: drag.y - 6, h: 12 }] : [drag];
  return hit.map((l) => {
    const x = Math.max(l.x - 1, drag.x);
    return { x, y: l.y, w: Math.min(l.x + l.w + 1, drag.x + drag.w) - x, h: l.h };
  });
}

/** The same mark on every page, at the same place from the top-left (kept inside smaller pages). */
export function copyToEveryPage(state: EditState, from: string, mark: Annotation, box: Box, move: (a: Annotation, dx: number, dy: number) => Annotation, newId: () => string): EditState {
  const marks = { ...state.marks };
  for (const p of state.pages) {
    if (p.id === from) continue;
    const dx = Math.min(0, p.width - 8 - box.x - box.w);
    const dy = Math.min(0, p.height - 8 - box.y - box.h);
    marks[p.id] = [...(marks[p.id] ?? []), { ...move(mark, dx, dy), id: newId() }];
  }
  return { ...state, marks };
}

/** "1 / 5" at the bottom of every page; each stays an ordinary text that can be moved or removed. */
export function addPageNumbers(state: EditState, newId: () => string): EditState {
  const marks = { ...state.marks };
  state.pages.forEach((p, i) => {
    const mark: TextMark = { id: newId(), type: 'text', text: `${i + 1} / ${state.pages.length}`, x: 0, y: p.height - 30, sizePt: 10, color: '#111111', font: 'sans' };
    marks[p.id] = [...(marks[p.id] ?? []), { ...mark, x: (p.width - layoutText(mark).w) / 2 }];
  });
  return { ...state, marks };
}

export function restack(marks: Annotation[], id: string, to: 'front' | 'back') {
  const mark = marks.find((m) => m.id === id);
  if (!mark) return marks;
  const rest = marks.filter((m) => m.id !== id);
  return to === 'front' ? [...rest, mark] : [mark, ...rest];
}

/** Where a box lands when the page is turned in the editor (degrees clockwise, on a page w × h before turning). */
export function turnBox(b: Box, w: number, h: number, rotate: number): Box {
  switch (((rotate % 360) + 360) % 360) {
    case 90:
      return { x: h - b.y - b.h, y: b.x, w: b.h, h: b.w };
    case 180:
      return { x: w - b.x - b.w, y: h - b.y - b.h, w: b.w, h: b.h };
    case 270:
      return { x: b.y, y: w - b.x - b.w, w: b.h, h: b.w };
    default:
      return b;
  }
}

export const STAMPS: { text: string; color: string }[] = [
  { text: 'APPROVED', color: '#00a14b' },
  { text: 'PAID', color: '#00a14b' },
  { text: 'RECEIVED', color: '#1a56db' },
  { text: 'VERIFIED', color: '#1a56db' },
  { text: 'ORIGINAL', color: '#1a56db' },
  { text: 'COPY', color: '#666666' },
  { text: 'REJECTED', color: '#d32f2f' },
  { text: 'CONFIDENTIAL', color: '#d32f2f' },
];
export const stampWidth = (text: string) => Math.max(90, text.length * 13 + 26);
