/*
 * Seznik story icons: the feature icons of the app and the website, drawn without any box behind them.
 * 96 x 96 grid, dark green outline, mint fill, one Seznik green accent. Each acts out its job once when it
 * appears and again when it is tapped or pointed at, then rests. Small controls keep the line glyphs (glyphs.ts).
 *
 * A drawing is a list of nodes. A string is `paint shapes` or `paint*motion shapes` (a line that draws itself);
 * shapes are SVG paths, `O cx cy r` or `R x y w h r`, joined by ";". An object is a group that moves.
 */
import * as g from './glyphs';
import { shapePath } from './parse';
import { wordPath } from './letters';

/** d outline · m mint · g green · w paper · k dark fill; two letters = fill + outline; ml/gl/wl/dk coloured lines. */
export type StoryPaint = /** Name band of a file, and the letters on it. */ 't' | 'tl' | 'd' | 'm' | 'g' | 'w' | 'k' | 'md' | 'gd' | 'wd' | 'ml' | 'gl' | 'wl' | 'dk' | 'glow';
export type StoryPath = { paint: StoryPaint; d: string; motion?: StoryMotion };
export type StoryGroup = { motion?: StoryMotion; origin: [number, number]; /** Only what is below this line shows. */ below?: number; kids: StoryNode[] };
export type StoryNode = StoryPath | StoryGroup;

/** Pose at a moment: x/y in grid units, r degrees, sx/sy scale, o opacity, dash 1 = line not drawn yet. */
export type StoryFrame = { at: number; x?: number; y?: number; r?: number; sx?: number; sy?: number; o?: number; dash?: number };

export const STORY_MS = 1900;

/** Every motion ends at rest, so a finished icon is the plain drawing. */
export const STORY_MOTIONS = {
  feed: [{ at: 0, y: -34 }, { at: 0.65, y: 0 }],
  blink: [{ at: 0 }, { at: 0.15, o: 0.2 }, { at: 0.3 }, { at: 0.45, o: 0.2 }, { at: 0.6 }],
  write: [{ at: 0.05, dash: 1 }, { at: 0.6, dash: 0 }],
  line1: [{ at: 0.2, dash: 1 }, { at: 0.42, dash: 0 }],
  line2: [{ at: 0.38, dash: 1 }, { at: 0.6, dash: 0 }],
  line3: [{ at: 0.55, dash: 1 }, { at: 0.75, dash: 0 }],
  check: [{ at: 0.5, dash: 1 }, { at: 0.8, dash: 0 }],
  pen: [{ at: 0.05, x: -32 }, { at: 0.2, x: -23, y: -2 }, { at: 0.35, x: -13, y: 1 }, { at: 0.5, x: -5, y: -2 }, { at: 0.6 }],
  paint: [{ at: 0.05, x: -45, y: 23 }, { at: 0.25, x: -25, y: 2 }, { at: 0.42, x: -12, y: 15 }, { at: 0.6 }],
  rise: [{ at: 0.2, y: 22, o: 0 }, { at: 0.65 }],
  give: [{ at: 0 }, { at: 0.25, x: 4, y: 4 }, { at: 0.55 }],
  take: [{ at: 0, sx: 0.8, sy: 0.8 }, { at: 0.4, sx: 1.06, sy: 1.06 }, { at: 0.55 }],
  nudge: [{ at: 0 }, { at: 0.25, y: 4 }, { at: 0.5 }, { at: 0.72, y: 3 }, { at: 0.95 }],
  lift: [{ at: 0 }, { at: 0.25, y: -5 }, { at: 0.5 }, { at: 0.72, y: -3 }, { at: 0.95 }],
  scan: [{ at: 0 }, { at: 0.25, y: -24 }, { at: 0.7, y: 27 }, { at: 1 }],
  pop1: [{ at: 0, y: -14, o: 0 }, { at: 0.2, y: 2 }, { at: 0.28 }],
  pop2: [{ at: 0.14, y: -14, o: 0 }, { at: 0.36, y: 2 }, { at: 0.44 }],
  pop3: [{ at: 0.28, y: -14, o: 0 }, { at: 0.52, y: 2 }, { at: 0.6 }],
  pop4: [{ at: 0.42, y: -10, o: 0 }, { at: 0.7 }],
  grow: [{ at: 0.1, sx: 0.4, sy: 0.4, o: 0 }, { at: 0.45, sx: 1.1, sy: 1.1 }, { at: 0.6 }],
  grow2: [{ at: 0.35, sx: 0.4, sy: 0.4, o: 0 }, { at: 0.7, sx: 1.1, sy: 1.1 }, { at: 0.85 }],
  beat: [{ at: 0, sx: 0.85, sy: 0.85 }, { at: 0.3, sx: 1.08, sy: 1.08 }, { at: 0.45 }, { at: 0.6, sx: 1.05, sy: 1.05 }, { at: 0.75 }],
  flash: [{ at: 0.1, o: 0, sx: 0.7, sy: 0.7 }, { at: 0.35 }, { at: 0.5, o: 0.2 }, { at: 0.65 }],
  out: [{ at: 0, x: -14, y: -12, o: 0 }, { at: 0.3 }],
  coin: [{ at: 0.15 }, { at: 0.38, y: -8, sx: 0.12 }, { at: 0.6 }, { at: 0.7, y: -2 }, { at: 0.8 }],
  hop: [{ at: 0 }, { at: 0.28, y: -8, r: -3 }, { at: 0.55 }],
  swing: [{ at: 0 }, { at: 0.2, r: 14 }, { at: 0.42, r: -12 }, { at: 0.62, r: 7 }, { at: 0.8, r: -3 }, { at: 1 }],
  tip: [{ at: 0 }, { at: 0.2, r: 9 }, { at: 0.45, r: -7 }, { at: 0.65, r: 4 }, { at: 0.82, r: -2 }, { at: 1 }],
  float: [{ at: 0 }, { at: 0.3, r: -5, y: -2 }, { at: 0.65, r: 4 }, { at: 1 }],
  wink: [{ at: 0.3 }, { at: 0.38, sy: 0.1 }, { at: 0.46 }, { at: 0.6 }, { at: 0.68, sy: 0.1 }, { at: 0.76 }],
  wave1: [{ at: 0, o: 0.1 }, { at: 0.25 }],
  wave2: [{ at: 0.2, o: 0.1 }, { at: 0.45 }],
  wave3: [{ at: 0.4, o: 0.1 }, { at: 0.65 }],
  drift: [{ at: 0 }, { at: 0.5, x: -5 }, { at: 1 }],
  look: [{ at: 0 }, { at: 0.35, x: -15, y: -19 }, { at: 0.65, x: 2, y: -20 }, { at: 1 }],
  spin: [{ at: 0.05, r: -180 }, { at: 0.7, r: 0 }],
  shake: [{ at: 0.1 }, { at: 0.2, r: -10 }, { at: 0.32, r: 9 }, { at: 0.44, r: -7 }, { at: 0.56, r: 5 }, { at: 0.7 }],
  fromLeft: [{ at: 0.05, x: -16, o: 0 }, { at: 0.5 }],
  fromRight: [{ at: 0.05, x: 16, o: 0 }, { at: 0.5 }],
  apart: [{ at: 0.05, x: 10 }, { at: 0.55 }],
  apart2: [{ at: 0.05, x: -10 }, { at: 0.55 }],
  drive: [{ at: 0, x: -14, o: 0 }, { at: 0.5, x: 3 }, { at: 0.7 }],
  fly: [{ at: 0, x: -20, y: 20, o: 0 }, { at: 0.55, x: 2, y: -2 }, { at: 0.75 }],
} satisfies Record<string, StoryFrame[]>;
export type StoryMotion = keyof typeof STORY_MOTIONS;

type Raw = string | { mo?: StoryMotion; at?: [number, number]; below?: number; of: Raw[] };
const move = (mo: StoryMotion, at: [number, number], ...of: Raw[]): Raw => ({ mo, at, of });

const pen = (x: number, y: number): Raw[] => [`wd M${x} ${y}l3-11 19-19 8 8-19 19z`, `gd M${x + 17} ${y - 25}l5-5 8 8-5 5z`];
const rupee = (x: number, y: number, paint = 'd') => `${paint} M${x - 5} ${y - 7}h10M${x - 5} ${y - 2.5}h10M${x - 1.5} ${y - 7}c7 0 7 8.5 0 8.5h-3.5l8 6.5`;
const oval = (x: number, y: number, a: number, b: number) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;
const DOC = 'wd M54 9H23a6 6 0 0 0-6 6v66a6 6 0 0 0 6 6h44a6 6 0 0 0 6-6V28z';
const FOLD = 'md M54 9v13a6 6 0 0 0 6 6h13z';
const STAR = (x: number, y: number, k: number) => `M${x} ${y - 10 * k}l${3 * k} ${6.5 * k} ${7 * k} ${0.9 * k} ${-5.1 * k} ${4.9 * k} ${1.3 * k} ${7 * k} ${-6.2 * k} ${-3.4 * k} ${-6.2 * k} ${3.4 * k} ${1.3 * k} ${-7 * k} ${-5.1 * k} ${-4.9 * k} ${7 * k} ${-0.9 * k}z`;
const disc = (x: number, y: number, r = 14): Raw => `gd O${x} ${y} ${r}`;

const ART = {
  print: [
    'm M30 14h36v24H30z', 'd M30 36V17a4 4 0 0 1 4-4h28a4 4 0 0 1 4 4v19', 'wd R12 36 72 34 9', { mo: 'blink', of: ['g O71 47 3.5'] },
    { below: 57, of: [move('feed', [48, 57], 'm M28 54h40v28a4 4 0 0 1-4 4H32a4 4 0 0 1-4-4z', 'd M28 54v28a4 4 0 0 0 4 4h32a4 4 0 0 0 4-4V54', 'wl M37 68h22M37 77h12')] },
    'd M22 57h52',
  ],
  edit: [DOC, FOLD, 'ml M28 34h18M28 44h32M28 70h24', 'gl*write M28 57h30', move('pen', [60, 57], ...pen(60, 57))],
  convert: [
    move('give', [30, 32], 'gd M14 10h25l11 11v29a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z', 'd M20 25h16M20 34h20M20 43h12'),
    move('take', [65, 63], 'wd M49 40h22l14 14v28a4 4 0 0 1-4 4H49a4 4 0 0 1-4-4V44a4 4 0 0 1 4-4z', 'g O65 67 11', 'd*check M60 67l4 4 7-8'),
    move('nudge', [70, 22], 'd M61 14c10 0 16 5 16 14M71 23l6 6 6-6'), move('lift', [26, 76], 'd M35 82c-10 0-16-5-16-14M25 73l-6-6-6 6'),
  ],
  scan: [
    'd M10 28V16a6 6 0 0 1 6-6h12M68 10h12a6 6 0 0 1 6 6v12M86 68v12a6 6 0 0 1-6 6H68M28 86H16a6 6 0 0 1-6-6V68', 'wd M28 20h40v56H28z', 'd M37 32h14M37 41h22M37 66h14',
    move('scan', [48, 49], 'gl M14 49h68'),
  ],
  eraser: [DOC, FOLD, 'd M28 34h18M28 44h32', 'ml M28 56h18M28 68h10', move('drift', [66, 68], 'wd M47 71l20-20 20 20-16 16H60z', 'gd M57 61l10-10 20 20-10 10z')],
  canvas: ['wd R10 16 76 60 7', move('rise', [33, 35], 'g O33 35 8'), 'm M16 70l20-22 13 13 13-17 18 21v2a3 3 0 0 1-3 3H19a3 3 0 0 1-3-2z', 'd*write M16 68l20-21 13 13 12-15', move('paint', [61, 45], ...pen(61, 45))],
  templates: ['wd R16 9 64 78 7', move('pop1', [48, 27], 'm R25 18 46 17 3'), move('pop2', [36, 60], 'g R25 42 21 36 3'), move('pop3', [62, 50], 'd R53.5 43.5 16 13 3'), move('pop4', [62, 71], 'ml M54 67h16M54 76h10')],
  idPhoto: ['wd R14 16 56 70 7', 'md M24 76c0-15 7-22 18-22s18 7 18 22z', move('beat', [42, 39], 'gd O42 39 10.5'), move('flash', [72, 28], 'd M76 12l-3 9M88 20l-9 5M88 34l-9-2')],
  extract: [
    'wd R8 12 56 46 7', 'm M13 52l14-17 9 9 9-12 14 17a4 4 0 0 1-4 4H16a3 3 0 0 1-3-1z', 'm O24 26 5',
    move('out', [64, 64], 'wd R40 42 48 44 7', 'gl*line1 M50 54h28', 'd*line2 M50 64h28', 'd*line3 M50 74h16'),
  ],
  bill: ['wd M16 14a5 5 0 0 1 5-5h42a5 5 0 0 1 5 5v72l-8.7-6-8.7 6-8.6-6-8.6 6-8.7-6-8.7 6z', 'ml M27 24h18M27 36h30M27 48h30', 'd*line2 M27 63h13M50 63h7', move('coin', [72, 28], disc(72, 28, 15), rupee(72, 28))],
  study: [
    move('hop', [48, 60], 'm M24 40v20c0 7 11 12 24 12s24-5 24-12V40z', 'd M24 44v16c0 7 11 12 24 12s24-5 24-12V44', 'wd M48 15l41 18-41 18L7 33z', move('swing', [84, 35], 'd M84 35v20', 'gd O84 61 5.5')),
    'ml M30 86h36',
  ],
  kids: [
    move('float', [70, 66], 'd M76 34c-4 12 4 18-6 32', 'gd M76 34c-8-3-13-9-13-16a12.5 12.5 0 0 1 25 0c0 7-4 13-12 16z', 'wl M70 16c1-3 3-4 5-4'),
    'md O18 42 9;O56 42 9', 'wd O37 61 26', `m ${oval(37, 70, 12, 9.5)}`, move('wink', [37, 57], 'k O27 57 2.8;O47 57 2.8'), 'g M33 65h8l-4 5z', 'd M37 70c0 4-4 5-6 3M37 70c0 4 4 5 6 3',
  ],
  legal: [
    'd M48 24v56M32 84h32',
    move('tip', [48, 26], 'd M16 26h64M20 26L9 54M20 26l11 28M76 26L65 54M76 26l11 28', 'md M7 54h26c0 7-6 12-13 12S7 61 7 54z;M63 54h26c0 7-6 12-13 12s-13-5-13-12z'),
    'gd O48 20 8',
  ],
  connect: [
    'wd R10 12 38 72 8', 'm R17 22 24 46 2', 'd M26 76h6', move('beat', [29, 45], 'g O29 45 11', 'd M25 41l8 8-4 4V37l4 4-8 8'),
    { mo: 'wave1', of: ['ml M57 36a14 14 0 0 1 0 20'] }, { mo: 'wave2', of: ['gl M66 28a26 26 0 0 1 0 36'] }, { mo: 'wave3', of: ['d M75 20a38 38 0 0 1 0 52'] },
  ],
  cloud: [move('drift', [66, 30], 'gd M52 20a16 16 0 0 1 31 5 12 12 0 0 1-1 23H52z'), 'wd M25 74a17 17 0 0 1-2-34 23 23 0 0 1 44-4 19 19 0 0 1-1 38z', move('lift', [45, 54], 'g O45 54 12', 'd M45 61V48M39.5 53l5.5-5.5 5.5 5.5')],
  search: ['wd R12 10 54 68 7', 'd M22 24h26M22 35h34M22 46h18M22 57h12', move('look', [58, 57], 'd M71 71l15 15', 'wd O58 57 18', 'g O58 57 9', 'wl M54 55a4.5 4.5 0 0 1 4-3.5')],
  done: [move('flash', [48, 48], 'd M48 4v7M14 18l5 5M82 18l-5 5M4 50h6M86 50h6'), 'm O48 52 33', 'wd O48 52 26', move('beat', [48, 52], 'g O48 52 19'), 'dk*check M39 53l7 7 12-14'],
  // ---- papers
  doc: [DOC, FOLD, 'gl*line1 M28 36h16', 'd*line2 M28 48h34M28 59h34', 'd*line3 M28 70h20'],
  docs: [move('apart2', [60, 50], 'md R30 8 50 62 6'), 'wd R14 22 50 65 6', 'gl*line1 M25 38h18', 'd*line2 M25 50h28M25 61h28', 'd*line3 M25 72h16'],
  image: ['wd R10 16 76 64 8', move('rise', [32, 36], 'gd O32 36 8'), 'm M15 70l20-20 13 13 13-15 20 22v0a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5z', 'd*write M12 70l23-22 13 13 13-15 23 24'],
  images: [move('apart2', [56, 40], 'md R24 9 63 52 7'), 'wd R9 25 63 60 7', move('grow', [27, 43], 'g O27 43 6.5'), 'm M14 74l16-16 11 11 10-12 16 18a5 5 0 0 1-5 4H18a4 4 0 0 1-4-5z', 'd*write M11 75l19-18 11 11 10-12 19 21'],
  camera: ['md M34 24l6-10h16l6 10z', 'wd R9 24 78 56 10', move('beat', [48, 52], 'md O48 52 18', 'g O48 52 9', 'wl M44 50a4.5 4.5 0 0 1 4-3.5'), move('flash', [75, 36], 'gl M73 36h4')],
  merge: [move('fromLeft', [26, 34], 'md R9 10 32 42 5', 'd M17 24h14M17 34h10'), move('fromRight', [70, 34], 'md R55 10 32 42 5', 'd M63 24h14M63 34h10'), move('nudge', [48, 50], 'gl M48 34v18M41 46l7 7 7-7'), 'wd R28 58 40 29 5', 'd M37 68h22M37 77h14'],
  split: ['wd R28 9 40 29 5', 'd M37 19h22M37 28h14', move('nudge', [48, 50], 'gl M42 44L31 53M54 44l11 9'), move('apart', [26, 66], 'md R9 48 32 39 5', 'd M17 60h14M17 70h10'), move('apart2', [70, 66], 'md R55 48 32 39 5', 'd M63 60h14M63 70h10')],
  compress: [DOC, FOLD, move('nudge', [45, 38], 'gl M45 30v17M38 40l7 7 7-7'), 'd M28 56h34', move('lift', [45, 74], 'gl M45 81V65M38 72l7-7 7 7')],
  rotate: [move('spin', [48, 52], 'wd R29 28 38 50 6', 'd M38 42h20', 'gl M38 53h20', 'd M38 64h11'), move('shake', [48, 50], 'd M18 40a34 34 0 0 1 58-13M78 12v16H62')],
  lock: ['d M31 42V29a17 17 0 0 1 34 0v13', 'wd R17 42 62 45 9', 'm R24 49 48 31 4', move('beat', [48, 62], 'gd O48 60 7', 'dk M48 67v8')],
  key: [move('shake', [30, 40], 'md O30 40 21', 'w O24 34 6.5', 'd O24 34 6.5', 'gl M45 55l31 30', 'd M62 71l8-8M72 81l7-7')],
  pages: ['wd R10 12 32 40 5', 'md R54 12 32 40 5', 'gd R10 62 32 24 5', 'wd R54 62 32 24 5', move('pop1', [26, 30], 'd M18 26h16M18 36h10'), move('pop2', [70, 30], 'd M62 26h16M62 36h10')],
  stamp: [move('nudge', [48, 50], 'gd M38 14a10 10 0 0 1 20 0c0 9-5 14-4 24h-12c1-10-4-15-4-24z', 'wd R20 38 56 20 6'), 'd M22 72h52', 'ml M30 84h36'],
  signature: [DOC, FOLD, 'ml M28 36h20M28 47h32', 'gl*write M27 72c6-14 11-14 10-5s5 6 8 1 5-4 7 1', move('pen', [58, 70], ...pen(58, 70))],
  shield: ['wd M48 8l34 12v25c0 22-14 35-34 43-20-8-34-21-34-43V20z', 'm M48 18l25 9v18c0 16-10 26-25 33z', move('beat', [48, 47], 'g O48 47 15'), 'dk*check M41 48l5 5 10-11'],
  ruled: ['wd R18 9 60 78 6', 'gl M31 9v78', 'd*line1 M40 26h28', 'd*line2 M40 40h28M40 54h28', 'd*line3 M40 68h28'],
  roll: [`md ${oval(48, 24, 32, 14)}`, 'wd M16 24v36c0 8 14 14 32 14h30V60a2 2 0 0 0 2-2V24c0 8-14 14-32 14S16 32 16 24z', `gd ${oval(48, 24, 11, 5)}`, move('fromLeft', [70, 70], 'wd M52 74h28v14H52z', 'd M60 81h12')],
  table: ['wd R10 14 76 68 7', 'm M13 34V20a3 3 0 0 1 3-3h64a3 3 0 0 1 3 3v14z', 'd M10 34h76M10 50h76M10 66h76M36 34v48M61 34v48', move('grow', [48, 58], 'g R38.5 52.5 20 11 1')],
  textIcon: ['wd R12 12 72 72 9', move('pop1', [48, 40], 'dk M30 34v-7h36v7M48 27v42M40 69h16'), 'gl*line2 M24 77h48'],
  map: ['md M10 22l24-10v62L10 84z', 'wd M34 12l28 10v62L34 74z', 'md M62 22l24-10v62L62 84z', move('pop2', [50, 40], 'gd M50 58c-9-10-13-15-13-22a13 13 0 0 1 26 0c0 7-4 12-13 22z', 'w O50 36 4.5')],
  // ---- shop and money
  label: [move('swing', [28, 28], 'wd M12 18a6 6 0 0 1 6-6h30l37 37a6 6 0 0 1 0 9L58 85a6 6 0 0 1-9 0L12 48z', 'm M22 46l4-20 18-4 32 32-22 22z', 'gd O28 28 6.5', 'd*line2 M44 60l16-16M54 66l9-9')],
  store: ['wd M16 42h64v39a5 5 0 0 1-5 5H21a5 5 0 0 1-5-5z', 'm R24 54 22 20 2', 'd R24 54 22 20 2', 'gd M56 86V58a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v28z', move('pop1', [48, 28], 'md M16 12h64l8 22a10 10 0 0 1-20 0 10 10 0 0 1-20 0 10 10 0 0 1-20 0 10 10 0 0 1-20 0z', 'd M32 12l-4 22M48 12v22M64 12l4 22')],
  bag: ['wd M20 32h56l6 49a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z', 'm M17 66h62l2 14a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4z', 'd M34 42V25a14 14 0 0 1 28 0v17', move('beat', [48, 58], 'g M48 71c-9-6-13-10-13-16a7 7 0 0 1 13-4 7 7 0 0 1 13 4c0 6-4 10-13 16z')],
  cart: [move('drive', [48, 50], 'md M24 28h60l-7 34H31z', 'd M8 14h11l12 48h46', 'd M44 28l3 34M64 28l-3 34M27 45h54', 'gd O38 77 7;O70 77 7')],
  qr: ['wd R12 12 28 28 5', 'wd R56 12 28 28 5', 'wd R12 56 28 28 5', 'g R21 21 10 10 2;R65 21 10 10 2;R21 65 10 10 2', move('flash', [70, 70], 'dk M58 58h6M76 58h6M67 67v6M58 80h4M80 70v12M70 83h2', 'ml M48 14v14M48 40h12M14 48h14M40 48h8M48 58v12M48 82h2')],
  barcode: ['wd R8 20 80 56 7', 'dk M20 32v32M32 32v32M50 32v32M68 32v32M76 32v32', 'gl M26 32v32M41 32v32M59 32v32', move('scan', [48, 48], 'gl M4 48h88')],
  salary: [DOC, FOLD, 'ml M28 34h16M28 44h30', 'd*line2 M28 58h12M28 70h12', move('coin', [62, 64], disc(62, 64, 17), rupee(62, 64))],
  cash: [move('lift', [48, 34], 'md R16 14 64 38 6'), 'wd R8 32 80 46 7', move('coin', [48, 55], disc(48, 55, 14), rupee(48, 55))],
  rent: ['md M12 46L48 14l36 32v35a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5z', 'wd M6 48L48 10l42 38-5 5-37-33-37 33z', move('coin', [48, 62], disc(48, 62, 15), rupee(48, 62))],
  home: ['md M16 44v37a5 5 0 0 0 5 5h54a5 5 0 0 0 5-5V44L48 16z', 'wd M6 47L48 9l42 38-5 6-37-33-37 33z', move('grow', [48, 71], 'gd M38 86V61a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v25z')],
  wallet: ['md M18 26l46-15a4 4 0 0 1 5 3v12z', 'wd R10 26 74 58 8', 'd M20 38h32', move('fromRight', [74, 55], 'gd M86 46H66a9 9 0 0 0 0 18h20a2 2 0 0 0 2-2V48a2 2 0 0 0-2-2z', 'k O67 55 2.6')],
  calculator: ['wd R18 8 60 80 8', 'm R27 18 42 16 3', 'd*line2 M52 26h10', move('pop2', [48, 60], 'd O32 47 4;O48 47 4;O32 61 4;O48 61 4;O32 75 4;O48 75 4'), 'gd R59 43 10 36 4'],
  chart: ['d M12 10v70a5 5 0 0 0 5 5h70', move('pop1', [30, 66], 'md R23 52 14 24 3'), move('pop2', [51, 56], 'wd R44 38 14 38 3'), move('pop3', [72, 46], 'gd R65 20 14 56 3')],
  // ---- people and office
  user: ['wd O48 48 38', move('hop', [48, 38], 'gd O48 38 12.5'), 'gd M24 77.5c2-14.5 11-21 24-21s22 6.5 24 21a38 38 0 0 1-48 0z'],
  users: [move('fromRight', [68, 40], 'md M58 80c0-17 4-24 14-24 11 0 18 8 18 24z', 'gd O70 38 12'), 'md M6 86c0-19 11-29 30-29s30 10 30 29z', move('hop', [36, 34], 'wd O36 34 17', 'k O30 33 2.3;O42 33 2.3', 'd M31 40c3 3 7 3 10 0')],
  office: ['d M34 26v-8a5 5 0 0 1 5-5h18a5 5 0 0 1 5 5v8', 'wd R8 26 80 58 8', 'm M12 30h72v16c-10 7-22 11-36 11S22 53 12 46z', 'd M8 45c12 9 25 13 40 13s28-4 40-13', move('beat', [48, 57], 'gd R41 50 14 14 4')],
  card: ['wd R7 18 82 58 8', 'md M17 65c0-9 5-14 13-14s13 5 13 14z', move('beat', [30, 40], 'gd O30 40 8'), 'd*line1 M53 36h24', 'gl*line2 M53 48h24', 'd*line3 M53 60h14'],
  mail: ['md R8 22 80 56 8', move('hop', [48, 40], 'wd M22 50V14a4 4 0 0 1 4-4h44a4 4 0 0 1 4 4v36L48 66z', 'gl M33 24h30', 'd M33 35h30'), 'wd M8 34l40 28 40-28v36a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z'],
  chat: [move('fromRight', [64, 36], 'md M44 12h36a8 8 0 0 1 8 8v22a8 8 0 0 1-8 8h-2v10l-11-10H44a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z'), move('fromLeft', [32, 56], 'wd M16 34h40a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8H36L22 86V74h-6a8 8 0 0 1-8-8V42a8 8 0 0 1 8-8z'), move('blink', [36, 54], 'g O24 54 4;O36 54 4;O48 54 4')],
  megaphone: [move('shake', [30, 50], 'd M26 60l6 22h12l-5-22', 'md M10 38h22v24H10a4 4 0 0 1-4-4V42a4 4 0 0 1 4-4z', 'wd M32 38l36-20v64L32 62z', 'gd M68 40a10 10 0 0 1 0 20z'), move('flash', [84, 50], 'd M80 28l8-6M84 50h9M80 72l8 6')],
  certificate: ['wd R8 12 80 56 7', 'ml M22 26h30', 'd*line1 M22 38h36', 'd*line2 M22 50h22', 'gd M60 62l-5 25 13-7 13 7-5-25z', move('beat', [68, 54], 'gd O68 54 13', 'w O68 54 5')],
  calendar: ['wd R11 16 74 70 8', 'g M13 35V24a6 6 0 0 1 6-6h58a6 6 0 0 1 6 6v11z', 'd M11 37h74M30 9v14M66 9v14', move('pop2', [48, 60], 'd M25 52h6M45 52h6M65 52h6M25 70h6', 'g O56 68 12'), 'dk*check M50 68l4 4 8-8'],
  clock: ['wd O48 48 38', 'm M48 48V18a30 30 0 0 1 26 45z', move('spin', [48, 48], 'dk M48 48V24'), 'dk M48 48l16 10', 'gd O48 48 5'],
  book: ['md M8 20c14-6 28-5 40 3v61c-12-8-26-9-40-3z', 'wd M88 20c-14-6-28-5-40 3v61c12-8 26-9 40-3z', 'd M17 34c8-2 15-2 22 1M17 48c8-2 15-2 22 1', 'd*line2 M57 35c7-3 14-3 22-1', 'd*line3 M57 49c7-3 14-3 22-1', move('nudge', [70, 22], 'gd M66 15h12v16l-6-5-6 5z')],
  clipboard: ['wd R16 16 64 72 7', 'md R33 8 30 16 5', 'gl*line1 M26 40l5 5 8-9', 'gl*line2 M26 60l5 5 8-9', 'd M48 41h22M48 61h22', 'ml M48 75h14'],
  notebook: ['md R20 9 58 78 7', 'wd R30 9 48 78 7', 'd M13 24h14M13 40h14M13 56h14M13 72h14', 'gl*line1 M42 28h24', 'd*line2 M42 42h24', 'd*line3 M42 56h16'],
  award: ['d M26 18H12c0 16 5 24 17 26M70 18h14c0 16-5 24-17 26', 'md M26 10h44v26c0 15-9 24-22 24S26 51 26 36z', 'd M48 60v14', 'wd M30 74h36v12H30z', move('spin', [48, 34], `gd ${STAR(48, 34, 1.15)}`)],
  star: [move('spin', [48, 50], `md ${STAR(48, 51, 3.9)}`), move('grow', [48, 50], `g ${STAR(48, 51, 2)}`), move('flash', [48, 48], 'd M84 10v8M80 14h8M12 80v8M8 84h8')],
  heart: [move('beat', [48, 50], 'md M48 84C22 66 9 53 9 35a20 20 0 0 1 39-7 20 20 0 0 1 39 7c0 18-13 31-39 49z', 'g M48 70C32 59 24 50 24 40a11 11 0 0 1 24-4 11 11 0 0 1 24 4c0 10-8 19-24 30z', 'wl M20 34c1-6 5-9 10-9')],
  gift: ['md R16 44 64 43 5', 'wd R9 29 78 17 5', 'g M43 47h10v39H43z', 'd M43 46v41M53 46v41', move('shake', [48, 29], 'gd M48 29C28 29 26 10 37 10c8 0 11 10 11 19zM48 29c20 0 22-19 11-19-8 0-11 10-11 19z')],
  // ---- making
  palette: ['wd M48 10C26 10 9 26 9 48s17 38 38 38c7 0 9-5 7-10-3-7 1-13 9-13h9c10 0 15-6 15-17C87 25 70 10 48 10z', move('grow', [28, 44], 'g O28 48 7'), move('grow', [38, 28], 'md O37 29 7'), move('grow2', [58, 27], 'g O58 27 7'), move('grow2', [73, 43], 'md O73 43 7')],
  brush: ['ml*write M14 80c18 4 30-6 44-4s18 8 28 4', move('paint', [40, 60], 'wd M42 50l34-36a6 6 0 0 1 9 8L53 60z', 'gd M42 50l11 10c1 13-12 19-29 15 8-4 6-8 7-14 1-6 5-10 11-11z')],
  sparkles: [move('grow', [42, 52], 'md M42 18c4 22 12 30 34 34-22 4-30 12-34 34-4-22-12-30-34-34 22-4 30-12 34-34z', 'g M42 36c2 10 6 14 16 16-10 2-14 6-16 16-2-10-6-14-16-16 10-2 14-6 16-16z'), move('grow2', [76, 20], 'gd M76 6c2 9 5 12 14 14-9 2-12 5-14 14-2-9-5-12-14-14 9-2 12-5 14-14z')],
  poster: ['wd R10 10 76 76 5', 'd M48 10v76M10 48h76', move('grow', [48, 48], 'm R20 20 56 56 28', 'g O48 48 17'), 'd M48 26v44M26 48h44'],
  collage: [move('pop1', [28, 32], 'md R10 10 36 44 5'), move('pop2', [68, 24], 'gd R54 10 32 26 5'), move('pop3', [28, 74], 'wd R10 62 36 24 5'), move('pop4', [68, 64], 'wd R54 44 32 42 5', 'd M58 78l9-11 6 6 4-5 6 8', 'g O65 56 4')],
  tattoo: [
    move('shake', [60, 40], 'wd M50 40l22-24 10 10-24 22z', 'gd M70 8l18 18-6 5-17-17z', 'md M50 40l8 8-10 7-5-5z', 'd M44 53L33 65'),
    'gl*write M12 78c0-12 14-14 14-4s14 8 14-2', 'ml M12 88h50',
  ],
  stencil: ['wd R12 9 58 78 6', 'm R20 17 42 62 3', move('grow', [41, 48], 'd M41 72c-14-10-20-17-20-26a10 10 0 0 1 20-4 10 10 0 0 1 20 4c0 9-6 16-20 26z', 'g O41 50 5.500'), move('fromRight', [78, 30], 'gl M80 22v48', 'd M75 28l5-7 5 7M75 64l5 7 5-7')],
  maze: ['wd R10 10 76 76 7', 'd M26 10v32h16M42 26h28v18M26 56v14h30V56h14M70 58v28M56 42v0', 'gl*write M18 18v32h16v12h13V46h12v-9', move('beat', [59, 37], 'gd O59 37 5')],
  puzzle: ['md M12 34h18a9 9 0 1 1 17 0h15v17a9 9 0 1 1 0 17v18H12z', move('fromRight', [76, 24], 'gd M62 10h24v24h-7a7 7 0 1 0-12 0h-5v-7a7 7 0 1 0 0-10z')],
  atom: [`d ${oval(48, 48, 40, 15)}`, move('spin', [48, 48], 'd M28 82C18 76 25 48 41 29S74 8 77 19 71 50 55 68 35 87 28 82z', 'gd O77 20 5.5'), move('beat', [48, 48], 'md O48 48 9'), 'g O13 53 4.500'],
  flask: ['wd M37 10v24L15 74a8 8 0 0 0 7 12h52a8 8 0 0 0 7-12L59 34V10', 'm M29 56h38l11 19a5 5 0 0 1-4 8H22a5 5 0 0 1-4-8z', 'd M31 10h34', move('lift', [48, 66], 'g O42 72 5;O57 66 4;O49 50 3.500')],
  cards: [move('swing', [30, 84], 'md M16 22l38-11a5 5 0 0 1 6 3l14 50-46 12-15-48a5 5 0 0 1 3-6z'), 'wd R32 26 52 60 7', 'dk*line1 M50 68l8-24 8 24', 'dk*line2 M53 60h10', 'gl M43 36h6'],
  omr: ['wd R16 9 64 78 6', move('pop1', [48, 26], 'gd O31 27 6', 'd O48 27 6;O65 27 6'), move('pop2', [48, 48], 'gd O48 48 6', 'd O31 48 6;O65 48 6'), move('pop3', [48, 69], 'gd O65 69 6', 'd O31 69 6;O48 69 6')],
  // ---- places and things
  build: ['wd M16 62a32 32 0 0 1 64 0z', 'm M56 34a28 28 0 0 1 19 26H58z', move('pop1', [48, 40], 'gd M39 26h18v26H39z'), 'md R7 60 82 14 7', 'ml M26 84h44'],
  plane: [move('fly', [48, 48], 'wd M88 9L8 42l27 13z', 'gd M88 9L35 55v28l14-17z', 'md M88 9L49 66l22 14z'), 'ml M10 68l12-8M12 84l14-10'],
  car: [move('drive', [48, 54], 'wd M8 70V54a8 8 0 0 1 7-8l8-3 9-17a8 8 0 0 1 7-4h20a8 8 0 0 1 7 3l12 17 6 2a7 7 0 0 1 5 7v19z', 'md M31 42l7-12h9v12zM54 30h5l9 12H54z', 'gd O27 71 10;O70 71 10', 'w O27 71 3.500;O70 71 3.500'), 'ml M4 86h88'],
  phone: ['wd R25 7 46 82 9', 'm R32 17 32 54 2', 'd M43 80h10', move('pop2', [48, 44], 'g O48 44 12'), 'dk*check M42 45l4 4 8-9'],
  laptop: ['wd R16 17 64 46 6', 'm R24 25 48 30 2', 'md M6 68h84l-4 10a5 5 0 0 1-5 3H15a5 5 0 0 1-5-3z', move('pop1', [48, 40], 'gd R37 31 22 18 3', 'd M43 40h10')],
  globe: ['wd O48 48 38', 'm M48 10c14 11 19 24 19 38s-5 27-19 38C34 75 29 62 29 48s5-27 19-38z', 'd M10 48h76M16 29h64M16 67h64', move('swing', [48, 48], 'd M48 10c14 11 19 24 19 38s-5 27-19 38C34 75 29 62 29 48s5-27 19-38z'), move('beat', [66, 29], 'gd O66 29 6')],
  bell: [move('swing', [48, 14], 'wd M48 14c17 0 26 12 26 28 0 18 5 23 10 30H12c5-7 10-12 10-30 0-16 9-28 26-28z', 'm M50 20c12 1 18 10 18 22 0 14 3 20 6 24H56z', 'd M48 8v6', 'gd M38 73a10 10 0 0 0 20 0z')],
  warn: ['wd M42 15a7 7 0 0 1 12 0l34 58a7 7 0 0 1-6 11H14a7 7 0 0 1-6-11z', 'm M46 26a2 2 0 0 1 4 0l24 44a3 3 0 0 1-3 5H25a3 3 0 0 1-3-5z', move('hop', [48, 54], 'dk M48 40v16', 'gd O48 67 4')],
  help: ['wd O48 48 38', 'm O48 48 29', 'dk*write M37 39c0-15 22-15 22-1 0 9-11 9-11 18', move('hop', [48, 68], 'gd O48 69 4.500')],
  trash: [move('shake', [70, 24], 'gd M36 20v-5a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v5z', 'wd R12 20 72 12 4'), 'wd M20 32h56l-5 50a6 6 0 0 1-6 5H31a6 6 0 0 1-6-5z', 'm M29 40h38l-4 40H33z', 'd M40 46l2 28M56 46l-2 28'],
  download: ['wd M12 58v20a8 8 0 0 0 8 8h56a8 8 0 0 0 8-8V58H66l-6 11H36l-6-11z', move('nudge', [48, 36], 'gd M38 10h20v24h13L48 58 25 34h13z')],
  share: [move('wave1', [48, 48], 'd M30 42l36-20M30 54l36 20'), 'md O22 48 14', move('grow', [74, 20], 'gd O74 20 11'), move('grow2', [74, 76], 'wd O74 76 11')],
  drops: [move('nudge', [40, 50], 'wd M40 12c16 20 26 32 26 46a26 26 0 0 1-52 0c0-14 10-26 26-46z', 'm M22 60h36a18 18 0 0 1-36 0z'), move('nudge', [74, 28], 'gd M74 12c7 9 12 14 12 21a12 12 0 0 1-24 0c0-7 5-12 12-21z')],
  box: ['wd M48 10l37 18v41L48 87 11 69V28z', 'md M48 46l37-18v41L48 87z', 'd M11 28l37 18M48 46v41', move('nudge', [48, 28], 'gd M23 22l37 18 12-6-37-18z')],
  truck: [move('drive', [48, 50], 'md R6 24 50 44 5', 'wd M56 38h17l15 16v14H56z', 'd M66 38v15h21', 'gl M16 38h20', 'gd O24 71 9;O70 71 9'), 'ml M4 86h88'],
  shapes: [move('pop1', [48, 28], 'gd M48 8l20 34H28z'), move('pop2', [26, 68], 'md R9 52 34 34 5'), move('pop3', [71, 69], 'wd O71 69 18')],
  layers: [move('pop3', [48, 32], 'gd M48 10l38 19-38 19-38-19z'), 'd M10 48l38 19 38-19', 'ml M10 65l38 19 38-19'],
  settings: ['d M12 26h72M12 48h72M12 70h72', move('fromLeft', [62, 26], 'gd O62 26 9'), move('fromRight', [32, 48], 'wd O32 48 9'), move('fromLeft', [58, 70], 'md O58 70 9')],
  ruler: [move('swing', [48, 48], 'wd M8 66L66 8l22 22-58 58z', 'm M16 66l50-50 14 14z', 'gl M24 50l8 8M48 26l8 8', 'd M36 38l5 5M60 14l5 5')],
  crop: ['m R28 28 40 40 2', move('pop1', [48, 48], 'd M26 8v54a8 8 0 0 0 8 8h54'), move('pop2', [48, 48], 'gl M8 26h54a8 8 0 0 1 8 8v54')],
  noInk: [move('nudge', [48, 48], 'wd M48 8c19 24 30 36 30 52a30 30 0 0 1-60 0C18 44 29 32 48 8z', 'm M26 60h44a22 22 0 0 1-44 0z'), 'gl*write M16 16l66 66'],
  fire: [move('beat', [48, 80], 'wd M48 8c4 18 28 26 28 50a28 28 0 0 1-56 0c0-12 6-18 11-24 1 8 4 11 8 12 0-14 1-26 9-38z', 'gd M49 48c2 9 12 12 12 22a13 13 0 0 1-26 0c0-9 11-12 14-22z')],
  smile: [move('hop', [48, 48], 'wd O48 48 38', 'k O36 41 3.500;O60 41 3.500', 'dk*write M33 56c5 13 25 13 30 0', 'g O27 54 4;O69 54 4')],
  markPaper: [
    'wd R20 8 56 80 5', 'gl*line1 M31 21h28', 'gl*line2 M31 32h18', 'gl M31 66h32M31 77h20', 'd M21 52h7M36 52h8M52 52h8M68 52h7', move('blink', [60, 43], 'k R50 38 20 9 1'),
  ],
} satisfies Record<string, Raw[]>;

/** What is written on a file icon. */
export type FileTag = 'PDF' | 'WORD' | 'EXCEL' | 'PPT' | 'JPG' | 'TXT' | 'CSV' | 'HTML' | 'SVG' | 'EPUB' | 'MD' | 'RTF' | 'ODT' | 'ZIP' | 'A4';
type ArtName = keyof typeof ART;
/** `file-PDF` is a file with its name on it. */
export type FolderTag = 'PHOTO' | 'PDF' | 'WORD' | 'EXCEL' | 'PPT' | 'OTHER';
export type StoryName = ArtName | `file-${FileTag}` | `folder-${FolderTag}`;
export const STORY_NAMES = Object.keys(ART) as ArtName[];

/** One file, one name across it: big enough to read in a list. */
const fileArt = (tag: string): Raw[] => [
  DOC, 'gd M54 9v13a6 6 0 0 0 6 6h13z', 'gl*line1 M28 22h15', 'gl*line2 M28 34h24',
  move('beat', [48, 61], 't R6 44 84 34 7', `tl ${wordPath(tag, 48, 61, 67, 18)}`),
];
/** The white sign on a folder: a photo, a page, lines of text, a sheet of cells, a chart, or "anything else". */
const FOLDER_SIGN: Record<FolderTag, string> = {
  PHOTO: 'R34 48 28 23 4.500;O42.500 55.500 1;M35.500 68.500l8-6.500 4.500 3.500 6-6.500 7 7',
  PDF: 'M50 46H40.500a3 3 0 0 0-3 3v21a3 3 0 0 0 3 3h15a3 3 0 0 0 3-3V54.500z;M50 46v8.500h8.500;M44 64.500h8',
  WORD: 'M35 50h26;M35 59.500h26;M35 69h15',
  EXCEL: 'R34 47.500 28 24 4;M34 57h28;M45 57v14.500',
  PPT: 'M38 70v-8;M48 70V49;M58 70V56',
  OTHER: 'O37 59.500 1;O48 59.500 1;O59 59.500 1',
};
/** A plain modern folder: dark back with its tab, a sheet inside, green front. No outline and no words. */
const folderArt = (tag: string): Raw[] => [
  't M8 62V26a9 9 0 0 1 9-9h17.500a9 9 0 0 1 6.400 2.700l3.900 4a9 9 0 0 0 6.400 2.700H79a9 9 0 0 1 9 9V62z',
  move('rise', [48, 44], 'tl M20 34.500h56'),
  'g R6 39 84 43 10', `tl ${FOLDER_SIGN[tag as FolderTag]}`,
];
const rawArt = (name: StoryName): Raw[] =>
  name.startsWith('file-') ? fileArt(name.slice(5)) : name.startsWith('folder-') ? folderArt(name.slice(7)) : (ART[name as ArtName] as Raw[]);

const cache = new Map<StoryName, StoryNode[]>();

/**
 * Two colours only: a deep green line and solid Seznik green, no pale tint. The drawings mark their secondary
 * areas as "m" (and "md" with an outline). Here they become solid green, or stay white where the icon already has
 * a green shape on top of them that would disappear.
 */
const FILLED = new Set<string>([
  'print', 'canvas', 'templates', 'idPhoto', 'extract', 'study', 'legal', 'docs', 'image', 'images', 'merge', 'split', 'key', 'pages', 'table', 'store', 'cart', 'cash',
  'wallet', 'calculator', 'user', 'users', 'mail', 'chat', 'book', 'clipboard', 'notebook', 'palette', 'collage', 'tattoo', 'puzzle', 'atom', 'cards', 'build', 'car',
  'share', 'drops', 'box', 'truck', 'shapes', 'crop', 'chart',
]);

function read(raw: Raw, filled: boolean): StoryNode[] {
  if (typeof raw !== 'string') return [{ motion: raw.mo, origin: raw.at ?? [48, 48], below: raw.below, kids: raw.of.flatMap((kid) => read(kid, filled)) }];
  const gap = raw.indexOf(' ');
  let [paint, motion] = raw.slice(0, gap).split('*') as [StoryPaint, StoryMotion | undefined];
  if (paint === 'm') {
    if (!filled) return [];
    paint = 'g';
  } else if (paint === 'md') paint = filled ? 'gd' : 'wd';
  else if (paint === 'ml') paint = 'gl';
  // White only for ticks, which stand on green.
  else if (paint === 'dk' && motion !== 'check') paint = 'd';
  return [{ paint, motion, d: raw.slice(gap + 1).split(';').map(shapePath).join('') }];
}

export function storyArt(name: StoryName): StoryNode[] {
  let art = cache.get(name);
  if (!art) cache.set(name, (art = rawArt(name).flatMap((raw) => read(raw, FILLED.has(name)))));
  return art;
}

/** The real edges of each drawing [left, top, right, bottom] on its 96 grid. Measure again after changing a drawing. */
const BOUNDS: Record<ArtName, [number, number, number, number]> = {
  print: [12, 13, 84, 86],
  edit: [17, 9, 90, 87],
  convert: [10, 10, 85, 86],
  scan: [10, 10, 86, 86],
  eraser: [17, 9, 87, 87],
  canvas: [10, 15, 91, 76],
  templates: [16, 9, 80, 87],
  idPhoto: [14, 12, 88, 86],
  extract: [8, 12, 88, 86],
  bill: [16, 9, 87, 86],
  study: [7, 15, 89.5, 86],
  kids: [9, 5.5, 88, 87],
  legal: [7, 12, 89, 84],
  connect: [10, 12, 85.3, 84],
  cloud: [7, 9.5, 91.1, 74],
  search: [12, 10, 86, 86],
  done: [4, 4, 92, 85],
  doc: [17, 9, 73, 87],
  docs: [14, 8, 80, 87],
  image: [10, 16, 86, 80],
  images: [9, 9, 87, 85],
  camera: [9, 14, 87, 80],
  merge: [9, 10, 87, 87],
  split: [9, 9, 87, 87],
  compress: [17, 9, 73, 87],
  rotate: [18, 12, 78, 78],
  lock: [17, 12, 79, 87],
  key: [9, 19, 79, 85],
  pages: [10, 12, 86, 86],
  stamp: [20, 4, 76, 84],
  signature: [17, 9, 88, 87],
  shield: [14, 8, 82, 88],
  ruled: [18, 9, 78, 87],
  roll: [16, 10, 80, 88],
  table: [10, 14, 86, 82],
  textIcon: [12, 12, 84, 84],
  map: [10, 12, 86, 84],
  label: [12, 12, 87, 87],
  store: [8, 12, 88, 86],
  bag: [14, 11, 82, 87],
  cart: [8, 14, 84, 84],
  qr: [12, 12, 84, 84],
  barcode: [4, 20, 92, 76],
  salary: [17, 9, 79, 87],
  cash: [8, 14, 88, 78],
  rent: [6, 10, 90, 86],
  home: [6, 9, 90, 86],
  wallet: [10, 10.8, 88, 84],
  calculator: [18, 8, 78, 88],
  chart: [12, 10, 87, 85],
  user: [10, 10, 86, 86],
  users: [6, 17, 90, 86],
  office: [8, 13, 88, 84],
  card: [7, 18, 89, 76],
  mail: [8, 10, 88, 78],
  chat: [8, 12, 88, 86],
  megaphone: [6, 18, 93, 82],
  certificate: [8, 12, 88, 87],
  calendar: [11, 9, 85, 86],
  clock: [10, 10, 86, 86],
  book: [8, 15, 88, 84],
  clipboard: [16, 8, 80, 88],
  notebook: [13, 9, 78, 87],
  award: [12, 10, 84, 86],
  star: [8, 10, 88, 88],
  heart: [9, 14.2, 87, 84],
  gift: [9, 10, 87, 87],
  palette: [9, 10, 87, 86],
  brush: [14, 12, 86.5, 81.3],
  sparkles: [8, 6, 90, 86],
  poster: [10, 10, 86, 86],
  collage: [10, 10, 86, 86],
  tattoo: [12, 8, 88, 88],
  stencil: [12, 9, 85, 87],
  maze: [10, 10, 86, 86],
  puzzle: [12, 10, 86, 86],
  atom: [8, 12.3, 88, 84.6],
  flask: [13.9, 10, 82.1, 86],
  cards: [12.8, 10.8, 84, 86],
  omr: [16, 9, 80, 87],
  build: [7, 26, 89, 84],
  plane: [8, 9, 88, 84],
  car: [4, 22, 92, 86],
  phone: [25, 7, 71, 89],
  laptop: [6, 17, 90, 81],
  globe: [10, 10, 86, 86],
  bell: [12, 8, 84, 83],
  warn: [6.7, 11.6, 89.3, 84],
  help: [10, 10, 86, 86],
  trash: [12, 10, 84, 87],
  download: [12, 10, 84, 86],
  share: [8, 9, 85, 87],
  drops: [14, 12, 86, 84],
  box: [11, 10, 85, 87],
  truck: [4, 24, 92, 86],
  shapes: [9, 8, 89, 87],
  layers: [10, 10, 86, 84],
  settings: [12, 17, 84, 79],
  ruler: [8, 8, 88, 88],
  crop: [8, 8, 88, 88],
  noInk: [16, 8, 82, 90],
  fire: [20, 8, 76, 86],
  smile: [10, 10, 86, 86],
  markPaper: [20, 8, 76, 88],
};
const FILE_BOUNDS: [number, number, number, number] = [6, 9, 90, 87];
const FOLDER_BOUNDS: [number, number, number, number] = [6, 17, 90, 82];

/**
 * The square to show, so every icon has the same visual size and sits exactly in the middle of its place.
 * `start` puts its left edge on the left edge of the place instead, for icons above left-aligned text.
 */
export function storyFrame(name: StoryName, align: 'center' | 'start' = 'center'): { x: number; y: number; side: number } {
  const [x0, y0, x1, y1] = BOUNDS[name as ArtName] ?? (name.startsWith('folder-') ? FOLDER_BOUNDS : FILE_BOUNDS);
  const w = x1 - x0 + 3.6;
  const h = y1 - y0 + 3.6;
  // A full square looks bigger than a slim shape of the same height: give it a little room.
  const side = Math.max(w, h) * (1 + Math.max(0, Math.min(w, h) / Math.max(w, h) - 0.8) * 0.25);
  return { x: align === 'start' ? x0 - 1.8 : (x0 + x1 - side) / 2, y: (y0 + y1 - side) / 2, side };
}

/** The colours. "Paper" is the card colour, so icons sit straight on the page. */
export const StoryColors = {
  light: { line: '#00592B', green: '#00B451', paper: '#FFFFFF', check: '#FFFFFF', tag: '#00B451', tagInk: '#04140A' },
  dark: { line: '#F2F2F2', green: '#00B451', paper: '#1C1C1C', check: '#FFFFFF', tag: '#00B451', tagInk: '#04140A' },
};

/** Glyph -> its story drawing. A glyph that is not here is drawn in the same colours from its line art. */
const PAIRS: [StoryName, ...string[]][] = [
  ['print', g.printer, g.printerLite], ['edit', g.docPen, g.edit, g.create, g.penLine], ['convert', g.convert, g.swapH, g.swapV, g.compare, g.matching, g.repeat],
  ['scan', g.scan, g.scanText], ['canvas', g.canvas], ['eraser', g.eraser], ['templates', g.tiles, g.grid], ['idPhoto', g.idPhoto], ['extract', g.extractText, g.extractImage], ['bill', g.receipt],
  ['study', g.gradCap, g.school], ['kids', g.kids, g.baby], ['legal', g.scales, g.landmark], ['connect', g.bluetooth, g.devices, g.plug], ['cloud', g.cloud, g.drive], ['search', g.search, g.docSearch],
  ['done', g.circle, g.check, g.checks, g.docCheck], ['doc', g.doc, g.page, g.a4, g.docType, g.docWord, g.docInfo, g.heading, g.docDown], ['docs', g.docs, g.docPlus, g.copy],
  ['image', g.photo, g.docImage, g.photoPlus], ['images', g.photos], ['camera', g.camera], ['merge', g.merge, g.joinPaths], ['split', g.split, g.scissors], ['compress', g.compress, g.docZip],
  ['rotate', g.rotatePage, g.rotate, g.sync], ['lock', g.lock, g.docLock], ['key', g.key], ['pages', g.nUp, g.organize, g.booklet], ['stamp', g.stamp],
  ['signature', g.docSign, g.signature, g.clipboardSign], ['shield', g.shield, g.shieldCheck], ['ruled', g.ruled, g.pageNumber, g.headFoot], ['roll', g.paperRoll], ['table', g.table, g.docSheet],
  ['textIcon', g.text], ['map', g.blueprint, g.mapPin, g.compass], ['label', g.tag, g.tags], ['store', g.store], ['bag', g.bag], ['cart', g.cart], ['qr', g.qr], ['barcode', g.barcode],
  ['salary', g.docRupee], ['cash', g.cash, g.rupee], ['rent', g.rent], ['home', g.home], ['wallet', g.wallet, g.creditCard], ['calculator', g.calculator], ['chart', g.barChart, g.pieChart, g.gauge],
  ['user', g.user, g.userCircle], ['users', g.users, g.userPlus], ['office', g.briefcase, g.building], ['card', g.visitingCard, g.idCard], ['mail', g.mail, g.invite], ['chat', g.chat, g.chats, g.chatText, g.whatsapp],
  ['megaphone', g.megaphone], ['certificate', g.certificate], ['calendar', g.calendar, g.calendarDay, g.calendarClock, g.calendarToday, g.calendarCheck], ['clock', g.clock, g.history, g.alarm],
  ['book', g.book, g.bookOpen, g.library], ['clipboard', g.clipboard, g.list], ['notebook', g.notebook, g.notebookPen], ['award', g.trophy, g.medal], ['star', g.star, g.crown], ['heart', g.heart, g.heartCare],
  ['gift', g.gift], ['palette', g.palette], ['brush', g.brush, g.pencil], ['sparkles', g.sparkles, g.wand], ['poster', g.poster], ['collage', g.collage], ['tattoo', g.tattoo], ['stencil', g.stencil], ['maze', g.maze],
  ['puzzle', g.puzzle], ['atom', g.atom], ['flask', g.flask], ['cards', g.flashcards], ['omr', g.bubbles], ['build', g.hardHat], ['plane', g.plane, g.send], ['car', g.car], ['phone', g.phone, g.phoneCall],
  ['laptop', g.laptop, g.monitor], ['globe', g.globe, g.language], ['bell', g.bell], ['warn', g.warning, g.alert, g.shieldAlert], ['help', g.help, g.docHelp, g.info], ['trash', g.trash], ['download', g.download],
  ['share', g.share, g.mindmap], ['drops', g.drops, g.drop], ['box', g.box, g.folder], ['truck', g.truck], ['shapes', g.shapes], ['layers', g.layers, g.flatten], ['settings', g.sliders], ['ruler', g.ruler, g.calibrate],
  ['crop', g.crop, g.fitPage, g.expand], ['noInk', g.noInk], ['markPaper', g.blackMark], ['fire', g.flame], ['smile', g.smile, g.laugh],
  ['file-PDF', g.filePdf], ['file-HTML', g.fileHtml, g.htmlToPdf], ['file-CSV', g.fileCsv], ['file-ZIP', g.fileZip], ['file-A4', g.sheetA4],
  // A conversion shows the other kind: "Word to PDF" and "PDF to Word" are both about a WORD file.
  ['file-WORD', g.fileWord, g.wordToPdf, g.pdfToWord], ['file-EXCEL', g.fileExcel, g.excelToPdf], ['file-PPT', g.filePpt, g.pptToPdf, g.pdfToPpt], ['file-JPG', g.fileJpg, g.jpgToPdf, g.pdfToJpg],
  ['file-TXT', g.fileTxt, g.txtToPdf, g.pdfToTxt], ['file-SVG', g.svgToPdf], ['file-EPUB', g.epubToPdf], ['file-MD', g.mdToPdf], ['file-RTF', g.rtfToPdf], ['file-ODT', g.odtToPdf],
];

let bySource: Map<string, StoryName> | undefined;
/** The story drawing for a glyph string, if it has one. */
export function storyOf(source: string): StoryName | undefined {
  bySource ??= new Map(PAIRS.flatMap(([name, ...sources]) => sources.map((s) => [s, name] as [string, StoryName])));
  return bySource.get(source);
}

export const isGroup = (node: StoryNode): node is StoryGroup => 'kids' in node;
