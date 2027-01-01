import type { DialogRequest, DialogTone } from './dialog-types';

/**
 * How our popups look, shared by the phone and the website: a flat card in one strong colour with very large words.
 * Green is done, red is a problem, black is a question or a note. Messages about a print also show the printer.
 */
export type PosterColor = 'green' | 'red' | 'black';
/** What the printer does on the card: the page comes out, it stops half way, or pages keep coming. */
export type PosterScene = 'printed' | 'stuck' | 'printing';
export type Poster = { color: PosterColor; scene: PosterScene | null; test: boolean };

const STUCK = /^(could not|couldn['’]t|unable to) print\b|^printing (failed|stopped)|out of paper/i;
const PRINTED = /\bprinted\b/i;
const PRINTING = /\bstill printing\b|^continue the last print/i;

export function posterFor(request: DialogRequest): Poster {
  const title = request.title ?? '';
  const test = /\btest page\b/i.test(title);
  if (request.kind !== 'alert') return { color: 'black', scene: null, test };
  if (request.failure) return { color: 'red', scene: STUCK.test(title) ? 'stuck' : null, test };
  // "3 of 5 pages printed" asks something, but the news is that pages are out.
  if (PRINTED.test(title) && !title.trim().endsWith('?')) return { color: 'green', scene: 'printed', test };
  return { color: request.tone === 'success' ? 'green' : 'black', scene: PRINTING.test(title) ? 'printing' : null, test };
}

/** The busy card shows the printer only when pages are really on their way to it. */
export function busyScene(message: string): PosterScene | null {
  return /\bprinting\b|put in (a|the next) sheet|preparing (the |your )?(pages?|print)\b/i.test(message) ? 'printing' : null;
}

/** Large words, but a long title still fits on a small phone. */
export function titleSize(title: string): number {
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
  const size = title.length <= 16 ? 40 : title.length <= 28 ? 34 : title.length <= 48 ? 28 : 23;
  return longest > 15 ? Math.min(size, 24) : longest > 11 ? Math.min(size, 32) : size;
}

/** The paper slot on the front of each product photo, as parts of the photo, and the photo's width / height. */
export const PRINT_SCENE = {
  height: 196,
  top: 18,
  printer: 264,
  models: {
    'a4-lite': { aspect: 1200 / 275, y: 0.81, x0: 0.145, x1: 0.855 },
    'a4-hd': { aspect: 1200 / 393, y: 0.765, x0: 0.117, x1: 0.883 },
  },
} as const;

/** Milliseconds: the card opens from the top, the words follow, then the page is fed out. */
export const POSTER = { openMs: 340, wordsDelay: 100, wordsMs: 380, feedDelay: 320, feedMs: 2100, loopMs: 3400 } as const;

/** The small drawings on the toasts. Each stroke draws itself once; `len` is a little more than its real length. */
export type ArtStroke = { d: string; len: number; accent?: boolean };
export type ArtName = 'done' | 'question' | 'info';

const RING: ArtStroke = { d: 'M24 5a19 19 0 1 1 0 38 19 19 0 0 1 0-38', len: 122 };

export const ART: Record<ArtName, ArtStroke[]> = {
  done: [RING, { d: 'M15.5 24.5l6 6L33 18.5', len: 27, accent: true }],
  question: [RING, { d: 'M18.5 19a5.5 5.5 0 1 1 8 4.9c-1.8 1-2.5 2-2.5 4', len: 30, accent: true }, { d: 'M24 34v.1', len: 1, accent: true }],
  info: [RING, { d: 'M24 22v11', len: 12, accent: true }, { d: 'M24 15.5v.1', len: 1, accent: true }],
};

export const ART_MS = 460;

export const TOAST_ART: Record<DialogTone, ArtName> = { success: 'done', danger: 'info', warning: 'info', info: 'info', question: 'question' };
