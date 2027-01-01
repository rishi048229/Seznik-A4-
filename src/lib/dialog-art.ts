import type { DialogRequest, DialogTone } from './dialog-types';

/**
 * The ink drawings on our popups, shared by the phone and the website. Each is a few strokes in a 48 x 48 box that
 * draw themselves once. `len` is a little more than the real length of the stroke (used to hide it before it is drawn).
 */
export type ArtStroke = { d: string; len: number; accent?: boolean };
export type ArtName = 'bluetooth' | 'internet' | 'lock' | 'page' | 'trash' | 'done' | 'printer' | 'photo' | 'person' | 'pencil' | 'question' | 'info' | 'cloud' | 'star';

const RING: ArtStroke = { d: 'M24 5a19 19 0 1 1 0 38 19 19 0 0 1 0-38', len: 122 };

export const ART: Record<ArtName, ArtStroke[]> = {
  bluetooth: [{ d: 'M9 15l20 17-10 9V7l10 9L9 33', len: 116, accent: true }],
  internet: [
    { d: 'M19 33a7 7 0 0 1 10 0', len: 13, accent: true },
    { d: 'M13 26a16 16 0 0 1 22 0', len: 26 },
    { d: 'M7 19a25 25 0 0 1 34 0', len: 40 },
    { d: 'M24 39.5v.1', len: 1, accent: true },
  ],
  lock: [
    { d: 'M11 22h26v19H11z', len: 92 },
    { d: 'M17 22v-6a7 7 0 0 1 14 0v6', len: 36 },
    { d: 'M24 29v5', len: 6, accent: true },
  ],
  page: [
    { d: 'M12 6h16l8 8v28H12z', len: 128 },
    { d: 'M28 6v8h8', len: 17 },
    { d: 'M18 24h12', len: 13, accent: true },
    { d: 'M18 31h8', len: 9, accent: true },
  ],
  trash: [
    { d: 'M8 14h32', len: 33 },
    { d: 'M19 14V8h10v6', len: 23 },
    { d: 'M12.5 14L15 42h18l2.5-28', len: 76 },
    { d: 'M21 22v12', len: 13, accent: true },
    { d: 'M27 22v12', len: 13, accent: true },
  ],
  done: [RING, { d: 'M15.5 24.5l6 6L33 18.5', len: 27, accent: true }],
  printer: [
    { d: 'M14 18V7h20v11', len: 43 },
    { d: 'M14 34H8V18h32v16h-6', len: 78 },
    { d: 'M14 28h20v14H14z', len: 70, accent: true },
  ],
  photo: [
    { d: 'M7 10h34v28H7z', len: 126 },
    { d: 'M7 33l10-10 8 8 6-6 10 9', len: 52 },
    { d: 'M32 15.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5', len: 17, accent: true },
  ],
  person: [
    { d: 'M24 7a8 8 0 1 1 0 16 8 8 0 0 1 0-16', len: 52, accent: true },
    { d: 'M9 41c1-9 7-13 15-13s14 4 15 13', len: 50 },
  ],
  pencil: [
    { d: 'M9 39l2-9L32 9l7 7-21 21z', len: 90 },
    { d: 'M27 14l7 7', len: 11 },
    { d: 'M27 41h13', len: 14, accent: true },
  ],
  question: [RING, { d: 'M18.5 19a5.5 5.5 0 1 1 8 4.9c-1.8 1-2.5 2-2.5 4', len: 30, accent: true }, { d: 'M24 34v.1', len: 1, accent: true }],
  info: [RING, { d: 'M24 22v11', len: 12, accent: true }, { d: 'M24 15.5v.1', len: 1, accent: true }],
  cloud: [
    { d: 'M14 38a9 9 0 0 1-1-18 12 12 0 0 1 23-2 10 10 0 0 1-1 20z', len: 112 },
    { d: 'M24 33V24', len: 10, accent: true },
    { d: 'M19.5 28l4.5-4.5 4.5 4.5', len: 14, accent: true },
  ],
  star: [{ d: 'M24 6l5.6 11.6 12.6 1.8-9.1 8.9 2.2 12.6L24 34.9l-11.3 6 2.2-12.6-9.1-8.9 12.6-1.8z', len: 132, accent: true }],
};

/** The small red cross in the corner of a drawing when something failed. */
export const ART_CROSS: ArtStroke[] = [
  { d: 'M35 35l8 8', len: 12 },
  { d: 'M43 35l-8 8', len: 12 },
];

/** When each part of a popup moves (milliseconds). The slip comes out in three short pulls, like the real printer. */
export const SLIP = { pulls: [0.36, 0.7, 1], pullMs: [110, 110, 170], drawDelay: 190, drawMs: 460 } as const;

const TOPICS: [RegExp, ArtName][] = [
  [/bluetooth|nearby devices/i, 'bluetooth'],
  [/internet|offline|network|server|wi-?fi/i, 'internet'],
  [/\b(starter|professional|autopay|your plan)\b/i, 'star'],
  [/\ballow\b|permission|password|app lock|locked/i, 'lock'],
  [/sign(ed)? (out|in)|account|devices?\b|customer|client|who is it for/i, 'person'],
  [/\bprint(er|ing|ed)?\b|paper|\brolls?\b|battery|stencil/i, 'printer'],
  [/photo|picture|image|camera|scan|background|gallery|collage/i, 'photo'],
  [/cloud|sync|upload/i, 'cloud'],
  [/file|pdf|page|design|document|svg|bill|folder|poster|card\b|template|session/i, 'page'],
];

/** The title says what it is about; the message is only asked when the title does not. */
function topicOf(title: string, message: string): ArtName | null {
  for (const text of [title, message]) for (const [words, art] of TOPICS) if (words.test(text)) return art;
  return null;
}

const DELETES = /\b(delete|remove|clear|discard|erase|throw away|empty)\b/i;

/** Which drawing a popup gets, and whether the red cross goes on it. */
export function artFor(request: DialogRequest): { art: ArtName; cross: boolean; red: boolean } {
  if (request.kind === 'prompt') return { art: request.secure ? 'lock' : 'pencil', cross: false, red: false };
  if (request.kind === 'sheet') return { art: 'question', cross: false, red: false };
  const title = request.title;
  const topic = topicOf(title, request.message ?? '');
  if (request.failure) return { art: topic ?? 'page', cross: true, red: false };
  if (request.tone === 'success') return { art: 'done', cross: false, red: false };
  if (request.tone === 'danger') return DELETES.test(title) ? { art: 'trash', cross: false, red: true } : { art: topic ?? 'info', cross: false, red: true };
  if (request.tone === 'warning') return { art: 'pencil', cross: false, red: false };
  return { art: topic ?? (request.tone === 'question' ? 'question' : 'info'), cross: false, red: false };
}

export const TOAST_ART: Record<DialogTone, ArtName> = { success: 'done', danger: 'info', warning: 'info', info: 'info', question: 'question' };
