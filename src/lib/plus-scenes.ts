import type { PlanFeature } from '@/lib/plan';
import type { FolderColor } from '@/lib/cloud-folders';

/**
 * The moving scenes that show what each Plus feature is for. They are only data: the website plays them with
 * `motion` (A4 web/src/components/PlusScene.tsx), the app with Reanimated (src/components/plus-scene.tsx).
 * Everything is placed on a stage 360 wide and 210 high; x and y are the middle of a thing.
 */
export const STAGE = { width: 360, height: 210 } as const;

export type PlusPicture = 'phone-files' | 'phone-home' | 'laptop' | 'rent' | 'resume' | 'legal' | 'price' | 'project';
export type FileKindMark = 'PDF' | 'WORD' | 'PHOTO' | 'EXCEL';
export const FILE_COLORS: Record<FileKindMark, string> = { PDF: '#D13B2A', WORD: '#2B62B8', PHOTO: '#C2475C', EXCEL: '#0B7A3B' };

/** Second, x, y, scale, turn in degrees, how visible. Between two of them it moves softly. */
export type Frame = readonly [t: number, x: number, y: number, scale: number, turn: number, opacity: number];

export type Actor = { w: number; frames: readonly Frame[] } & (
  | { kind: 'phone' | 'laptop' | 'page'; picture: PlusPicture }
  | { kind: 'printer' | 'swap' | 'path' }
  /** The page coming out of the printer below it, from the first second to the second. */
  | { kind: 'print'; picture: PlusPicture; out: readonly [number, number] }
  /** Open between each pair of seconds. */
  | { kind: 'folder'; color: FolderColor; label: string; note: string; open: readonly (readonly [number, number])[] }
  | { kind: 'file'; mark: FileKindMark }
  | { kind: 'bubble'; text: string; mine: boolean }
  | { kind: 'tag'; text: string; strong?: boolean }
);
export type Scene = {
  seconds: number;
  /** The moment shown when moving pictures are turned off. */
  still: number;
  /** What is said from each second on. */
  steps: readonly { at: number; title: string; text: string }[];
  actors: readonly Actor[];
};

/** Width to height of each thing. */
export const RATIO = { phone: 576 / 1248, laptop: 118 / 82, page: 1 / 1.414, print: 1 / 1.414, printer: 1200 / 275, file: 34 / 42, folder: 180 / 175, swap: 1 } as const;

const stay = (x: number, y: number, from = 0, scale = 1, turn = 0): Frame[] => (from ? [[0, x, y + 10, scale * 0.9, turn, 0], [from, x, y + 10, scale * 0.9, turn, 0], [from + 0.5, x, y, scale, turn, 1]] : [[0, x, y, scale, turn, 1]]);

/** Files go through the converter one after another and pile up on the right. */
function stream(count: number, start: number, gap: number, pile: number): Actor[] {
  return Array.from({ length: count }, (_, i): Actor[] => {
    const t = start + i * gap;
    const n = pile + i;
    const move = Math.min(0.75, gap * 2.4);
    return [
      { kind: 'file', mark: i % 3 === 1 ? 'EXCEL' : i % 3 === 2 ? 'PHOTO' : 'WORD', w: 34, frames: [[0, 20, 112, 0.8, -8, 0], [t, 20, 112, 0.8, -8, 0], [t + 0.2, 48, 112, 1, -4, 1], [t + move, 168, 112, 0.7, 0, 1], [t + move + 0.08, 176, 112, 0.6, 0, 0]] },
      { kind: 'file', mark: 'PDF', w: 34, frames: [[0, 184, 112, 0.6, 0, 0], [t + move, 184, 112, 0.6, 0, 0], [t + move + 0.1, 194, 112, 0.7, 0, 1], [t + move * 1.9, 268 + n * 4.6, 118 - n * 3.4, 1, (n % 2 ? 5 : -4) + n * 0.6, 1]] },
    ];
  }).flat();
}

export const PLUS_SCENES: Record<PlanFeature, Scene> = {
  cloud_sync: {
    seconds: 10.5,
    still: 6.2,
    steps: [
      { at: 0, title: 'Add a file once', text: 'From your phone or computer. It goes into the right folder.' },
      { at: 3.6, title: 'Open it anywhere', text: 'The same folders show on every phone and computer you sign in on.' },
      { at: 7, title: 'Print it there', text: 'Open the file next to the printer and print. No pen drive, no sending it to yourself.' },
    ],
    actors: [
      { kind: 'path', w: 230, frames: stay(180, 122) },
      { kind: 'phone', picture: 'phone-files', w: 66, frames: stay(52, 106) },
      { kind: 'laptop', picture: 'laptop', w: 116, frames: [[0, 296, 106, 1, 0, 1], [7, 296, 106, 1, 0, 1], [7.5, 296, 96, 0.8, 0, 0]] },
      { kind: 'page', picture: 'rent', w: 42, frames: [[0, 296, 98, 0.6, 0, 0], [5, 296, 98, 0.6, 0, 0], [5.5, 296, 98, 1, 0, 1], [7, 296, 98, 1, 0, 1], [7.4, 296, 90, 0.8, 0, 0]] },
      { kind: 'print', picture: 'rent', w: 74, out: [8.3, 9.8], frames: [[0, 296, 97, 1, 0, 0], [7.3, 296, 97, 1, 0, 0], [7.4, 296, 97, 1, 0, 1]] },
      { kind: 'printer', w: 118, frames: [[0, 296, 176, 0.9, 0, 0], [7.1, 296, 176, 0.9, 0, 0], [7.7, 296, 158, 1, 0, 1]] },
      { kind: 'folder', color: 'red', label: 'PDF', note: 'PDF', w: 84, open: [[0.7, 2.7], [3.7, 4.7], [7.2, 8.2]], frames: stay(174, 112) },
      ...(['PHOTO', 'WORD', 'PDF'] as const).map((mark, i): Actor => ({
        kind: 'file', mark, w: 34,
        frames: [[0, 52, 104, 0.5, 0, 0], [0.3 + i * 0.5, 52, 104, 0.5, 0, 0], [0.6 + i * 0.5, 56, 92, 1, -6, 1], [1.4 + i * 0.5, 166 + i * 8, 40, 1.05, 8, 1], [1.9 + i * 0.5, 174, 104, 0.8, 0, 0]],
      })),
      { kind: 'file', mark: 'PDF', w: 34, frames: [[0, 174, 104, 0.8, 0, 0], [3.8, 174, 104, 0.8, 0, 0], [4.2, 184, 42, 1.05, -6, 1], [5.1, 292, 96, 0.8, 0, 0]] },
      { kind: 'file', mark: 'PDF', w: 34, frames: [[0, 174, 104, 0.8, 0, 0], [7.3, 174, 104, 0.8, 0, 0], [7.6, 184, 42, 1.05, -6, 1], [8.4, 292, 150, 0.7, 0, 0]] },
    ],
  },
  print_anywhere: {
    seconds: 8,
    still: 7.4,
    steps: [
      { at: 0, title: 'Send it from home', text: 'From your computer or phone. The printer can be in another city.' },
      { at: 2.2, title: 'It finds the printer', text: 'It goes to the phone or computer the printer is connected to.' },
      { at: 4.4, title: 'It prints there', text: 'You can watch it on your screen until the page is out.' },
    ],
    actors: [
      { kind: 'path', w: 150, frames: stay(152, 122) },
      { kind: 'tag', text: 'Home', w: 60, frames: stay(76, 28) },
      { kind: 'tag', text: 'Office', w: 60, frames: stay(270, 28) },
      { kind: 'laptop', picture: 'laptop', w: 124, frames: stay(76, 104) },
      { kind: 'phone', picture: 'phone-home', w: 60, frames: stay(218, 112) },
      { kind: 'print', picture: 'rent', w: 66, out: [4.9, 6.8], frames: stay(304, 102) },
      { kind: 'printer', w: 104, frames: stay(304, 158) },
      { kind: 'page', picture: 'rent', w: 34, frames: [[0, 76, 98, 0.6, 0, 0], [0.7, 76, 98, 0.6, 0, 0], [1.2, 80, 88, 1.1, -5, 1], [2.3, 146, 52, 1, 6, 1], [3.3, 218, 104, 0.8, 0, 1], [3.7, 218, 104, 0.5, 0, 0]] },
      { kind: 'tag', text: 'Printing', strong: true, w: 74, frames: [[0, 218, 120, 0.7, 0, 0], [3.7, 218, 120, 0.7, 0, 0], [4.1, 218, 112, 1, 0, 1], [6.9, 218, 112, 1, 0, 1], [7.2, 218, 104, 0.8, 0, 0]] },
      { kind: 'tag', text: 'Printed', strong: true, w: 70, frames: [[0, 218, 120, 0.7, 0, 0], [7, 218, 120, 0.7, 0, 0], [7.4, 218, 112, 1, 0, 1]] },
    ],
  },
  high_limits: {
    seconds: 8,
    still: 7.6,
    steps: [
      { at: 0, title: 'Starter: 5 a day', text: 'Five conversions and five edited PDF saves. Then you wait for tomorrow.' },
      { at: 3.7, title: 'Professional: 500 a day each', text: 'Word, Excel, photos and PDF. Every converter has its own 500.' },
    ],
    actors: [
      { kind: 'path', w: 240, frames: stay(176, 112) },
      ...stream(5, 0.2, 0.42, 0),
      ...stream(11, 4.1, 0.24, 5),
      { kind: 'swap', w: 52, frames: stay(176, 112) },
      { kind: 'tag', text: 'Starter: 5 used today', w: 136, frames: [[0, 176, 40, 0.7, 0, 0], [2.9, 176, 40, 0.7, 0, 0], [3.2, 176, 34, 1, 0, 1], [3.8, 176, 34, 1, 0, 1], [4, 176, 28, 0.8, 0, 0]] },
      { kind: 'tag', text: 'Professional: 500 a day', strong: true, w: 150, frames: [[0, 176, 40, 0.7, 0, 0], [3.9, 176, 40, 0.7, 0, 0], [4.3, 176, 34, 1, 0, 1]] },
    ],
  },
  premium_templates: {
    seconds: 8,
    still: 2.4,
    steps: [
      { at: 0, title: 'Designs for real work', text: 'Resumes, notices, price lists, project covers and more.' },
      { at: 3.2, title: 'Change the words and print', text: 'Pick one, put in your own details, and it is ready.' },
    ],
    actors: [
      ...(['legal', 'price', 'project', 'rent'] as const).map((picture, i): Actor => {
        const side = [-2, 2, -1, 1][i];
        return {
          kind: 'page', picture, w: 84,
          frames: [[0, 180, 120, 0.8, 0, 0], [0.3, 180, 116, 0.9, 0, 1], [1.5, 180 + side * 56, 110 + Math.abs(side) * 9, 0.95, side * 9, 1], [3.2, 180 + side * 56, 110 + Math.abs(side) * 9, 0.95, side * 9, 1], [4, 180 + side * 74, 120 + Math.abs(side) * 9, 0.8, side * 13, 0.35]],
        };
      }),
      { kind: 'print', picture: 'resume', w: 84, out: [5.4, 7.1], frames: [[0, 180, 92, 1, 0, 0], [5.2, 180, 92, 1, 0, 0], [5.3, 180, 92, 1, 0, 1]] },
      { kind: 'page', picture: 'resume', w: 88, frames: [[0, 180, 120, 0.8, 0, 0], [0.3, 180, 112, 0.9, 0, 1], [1.5, 180, 104, 1, 0, 1], [3.2, 180, 104, 1, 0, 1], [3.9, 180, 98, 1.22, 0, 1], [4.6, 180, 98, 1.22, 0, 1], [5.3, 180, 150, 0.6, 0, 0]] },
      { kind: 'printer', w: 138, frames: [[0, 180, 200, 0.9, 0, 0], [4.6, 180, 200, 0.9, 0, 0], [5.2, 180, 170, 1, 0, 1]] },
    ],
  },
  connect_ai: {
    seconds: 8.4,
    still: 5,
    steps: [
      { at: 0, title: 'Say it in your own words', text: 'Connect the Claude or ChatGPT account you already have.' },
      { at: 2.6, title: 'The page is made', text: 'It is saved in your account, ready to check and change.' },
      { at: 5.4, title: 'Then print it', text: 'On your own Seznik printer, like any other page.' },
    ],
    actors: [
      { kind: 'bubble', mine: true, text: 'Make a rent agreement for my shop', w: 168, frames: [[0, 116, 74, 0.8, 0, 0], [0.2, 116, 74, 0.8, 0, 0], [0.6, 116, 62, 1, 0, 1]] },
      { kind: 'bubble', mine: false, text: 'Done. Your page is ready.', w: 150, frames: [[0, 100, 138, 0.8, 0, 0], [2.3, 100, 138, 0.8, 0, 0], [2.7, 100, 126, 1, 0, 1]] },
      { kind: 'print', picture: 'rent', w: 84, out: [6.1, 7.8], frames: [[0, 284, 92, 1, 0, 0], [5.7, 284, 92, 1, 0, 0], [5.8, 284, 92, 1, 0, 1]] },
      { kind: 'page', picture: 'rent', w: 106, frames: [[0, 160, 126, 0.2, -12, 0], [2.8, 160, 126, 0.2, -12, 0], [3.7, 284, 102, 1, 3, 1], [5.3, 284, 102, 1, 3, 1], [5.9, 284, 150, 0.5, 0, 0]] },
      { kind: 'printer', w: 134, frames: [[0, 284, 200, 0.9, 0, 0], [5.2, 284, 200, 0.9, 0, 0], [5.8, 284, 170, 1, 0, 1]] },
    ],
  },
};

/** Where a thing is at second `t`: [x, y, scale, turn, opacity]. */
export function poseAt(frames: readonly Frame[], t: number): [number, number, number, number, number] {
  'worklet';
  let i = frames.length - 1;
  while (i > 0 && frames[i][0] > t) i--;
  const a = frames[i];
  const b = frames[i + 1];
  if (!b || t <= a[0]) return [a[1], a[2], a[3], a[4], a[5]];
  const p = (t - a[0]) / (b[0] - a[0]);
  const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e, a[4] + (b[4] - a[4]) * e, a[5] + (b[5] - a[5]) * e];
}

/** How much of the page is out of the printer at second `t`, 0 to 1. */
export function printedAt(out: readonly [number, number], t: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (t - out[0]) / (out[1] - out[0])));
}

/** Which step is being said at second `t`. */
export function stepAt(scene: Scene, t: number): number {
  let i = scene.steps.length - 1;
  while (i > 0 && scene.steps[i].at > t + 0.001) i--;
  return i;
}
