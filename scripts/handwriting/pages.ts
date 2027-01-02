/**
 * Makes worksheet "photos" whose truth is known: the printed page, then handwriting, then uneven light, a slight
 * turn, blur, sensor noise and JPEG. Used by check.ts. Drawing is CanvasKit, which comes with react-native-skia.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
/* eslint-disable @typescript-eslint/no-explicit-any */
let CK: any;
const fonts = new Map<string, any>();

/** Call it again now and then: CanvasKit's own memory only grows. */
export async function start() {
  fonts.clear();
  const main = require.resolve('canvaskit-wasm/bin/full/canvaskit.js');
  CK = await require('canvaskit-wasm/bin/full/canvaskit.js')({ locateFile: (file: string) => join(dirname(main), file) });
}

/** A Windows font when it is there, else one of the app's own. */
const FACES: Record<string, string[]> = {
  serif: ['C:/Windows/Fonts/times.ttf', 'assets/fonts/SourceSerif4-Bold.ttf'],
  sans: ['C:/Windows/Fonts/arial.ttf', 'assets/fonts/Switzer-Regular.ttf'],
  bold: ['C:/Windows/Fonts/arialbd.ttf', 'assets/fonts/Switzer-Bold.ttf'],
  kids: ['C:/Windows/Fonts/comic.ttf', 'assets/fonts/Switzer-Medium.ttf'],
  light: ['C:/Windows/Fonts/calibril.ttf', 'assets/fonts/Switzer-Regular.ttf'],
  hindi: ['C:/Windows/Fonts/Nirmala.ttc', 'assets/fonts/Baloo2-SemiBold.ttf'],
  hand1: ['C:/Windows/Fonts/segoepr.ttf', 'assets/fonts/PlaywriteIN-Regular.ttf'],
  hand2: ['C:/Windows/Fonts/segoesc.ttf', 'assets/fonts/PlaywriteIN-Regular.ttf'],
  hand3: ['C:/Windows/Fonts/Inkfree.ttf', 'assets/fonts/PlaywriteIN-Regular.ttf'],
  hand4: ['assets/fonts/PlaywriteIN-Regular.ttf'],
};
function face(name: string) {
  let f = fonts.get(name);
  if (!f) {
    const path = FACES[name].find((p) => existsSync(p))!;
    f = CK.Typeface.MakeFreeTypeFaceFromData(new Uint8Array(readFileSync(path)).buffer);
    fonts.set(name, f);
  }
  return f;
}

export function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How much light each ink lets back from white paper, per channel. */
export const INK = {
  blue: [0.17, 0.25, 0.58],
  darkblue: [0.13, 0.16, 0.36],
  red: [0.8, 0.16, 0.2],
  green: [0.13, 0.47, 0.3],
  pencil: [0.47, 0.47, 0.48],
  darkpencil: [0.36, 0.36, 0.37],
  black: [0.11, 0.11, 0.12],
} as const;
export type InkName = keyof typeof INK;
export type Layout = 'questions' | 'table' | 'ruled' | 'maths';

type Pix = { w: number; h: number; data: Uint8Array };
type Draw = (canvas: any, mm: number) => void;

function layer(w: number, h: number, draw: Draw, turn: number, blur: number): Uint8Array {
  const surface = CK.MakeSurface(w, h);
  const canvas = surface.getCanvas();
  canvas.clear(CK.WHITE);
  canvas.rotate(turn, w / 2, h / 2);
  draw(canvas, h / 297);
  const image = surface.makeImageSnapshot();
  const out = CK.MakeSurface(w, h);
  const paint = new CK.Paint();
  if (blur) paint.setImageFilter(CK.ImageFilter.MakeBlur(blur, blur, CK.TileMode.Clamp, null));
  out.getCanvas().drawImage(image, 0, 0, paint);
  const soft = out.makeImageSnapshot();
  const px = soft.readPixels(0, 0, { width: w, height: h, colorType: CK.ColorType.RGBA_8888, alphaType: CK.AlphaType.Unpremul, colorSpace: CK.ColorSpace.SRGB });
  const one = new Uint8Array(w * h);
  for (let i = 0; i < one.length; i++) one[i] = 255 - px[i * 4];
  for (const used of [image, soft, paint, surface, out]) used.delete();
  return one;
}

function texter(canvas: any, mm: number) {
  return (text: string, x: number, y: number, pt: number, name = 'serif', grey = 0) => {
    const font = new CK.Font(face(name), pt * 0.3528 * mm);
    font.setSubpixel(true);
    font.setEdging(CK.FontEdging.AntiAlias);
    const paint = new CK.Paint();
    paint.setAntiAlias(true);
    paint.setColor(CK.Color(grey * 255, grey * 255, grey * 255, 1));
    canvas.drawText(text, x * mm, y * mm, paint, font);
    const width = font.getGlyphWidths(font.getGlyphIDs(text)).reduce((a: number, b: number) => a + b, 0) / mm;
    font.delete();
    return x + width;
  };
}
function liner(canvas: any, mm: number) {
  return (x0: number, y0: number, x1: number, y1: number, wide = 0.25, grey = 0, dots = false) => {
    const paint = new CK.Paint();
    paint.setAntiAlias(true);
    paint.setColor(CK.Color(grey * 255, grey * 255, grey * 255, 1));
    if (dots) {
      for (let x = x0; x < x1; x += 1.35) canvas.drawCircle(x * mm, y0 * mm, 0.19 * mm, paint);
      return;
    }
    paint.setStyle(CK.PaintStyle.Stroke);
    paint.setStrokeWidth(wide * mm);
    canvas.drawLine(x0 * mm, y0 * mm, x1 * mm, y1 * mm, paint);
  };
}

/** The printed page, and where answers go (mm). */
function printed(layout: Layout): { draw: Draw; answers: [string, number, number, number][] } {
  const answers: [string, number, number, number][] = [];
  const draw: Draw = (canvas, mm) => {
    answers.length = 0;
    const text = texter(canvas, mm);
    const line = liner(canvas, mm);
    text('Sunrise Public School', 62, 20, 20, 'bold');
    text('Name:', 18, 31, 12);
    line(31, 32, 105, 32);
    answers.push(['Aarav Sharma', 34, 31, 20]);
    text('Class:', 112, 31, 12);
    line(125, 32, 150, 32);
    answers.push(['4 B', 128, 31, 20]);
    text('Date:', 154, 31, 12);
    line(165, 32, 194, 32);
    answers.push(['12/8', 168, 31, 20]);
    if (layout === 'questions') {
      const q = ['1. What is the capital of India? Write two lines about it.', '2. Name the largest ocean in the world.', '3. Why do plants need sunlight? Explain in your own words.', '4. Write the opposite of the word “ancient”.', '5. भारत का राष्ट्रीय पक्षी कौन सा है?', '6. Who wrote our national anthem?'];
      const a = ['New Delhi is the capital', 'Pacific Ocean is biggest', 'to make their own food', 'modern', 'mor ( peacock )', 'Rabindranath Tagore'];
      const face2 = ['serif', 'sans', 'light', 'serif', 'hindi', 'kids'];
      q.forEach((s, i) => {
        const y = 48 + i * 38;
        text(s, 18, y, i === 2 ? 10 : 12, face2[i]);
        line(22, y + 12, 190, y + 12, 0.2, i % 2 ? 0.35 : 0, i === 3 || i === 5);
        line(22, y + 23, 190, y + 23, 0.2, i % 2 ? 0.35 : 0, i === 3 || i === 5);
        answers.push([a[i], 26, y + 11.2, 24], [['and a very big city', 'Atlantic is second', 'from light and water', 'not old 7', 'blue and green', '1911'][i], 30, y + 22.4, 22]);
        text('[2]', 190, y, 9, 'sans');
      });
      text('Turn over for section B. Use a dark pen and write neatly inside the lines given above.', 40, 284, 8, 'sans');
    } else if (layout === 'table') {
      text('Fill in the table. Look at the pictures and write the number.', 18, 44, 12, 'sans');
      const cols = [18, 62, 106, 150, 194];
      for (let r = 0; r <= 10; r++) line(18, 52 + r * 20, 194, 52 + r * 20, r ? 0.25 : 0.5);
      cols.forEach((x) => line(x, 52, x, 252, 0.25));
      ['Animal', 'Legs', 'Home', 'Young one'].forEach((s, i) => text(s, cols[i] + 4, 64, 13, 'bold'));
      const rows = [['Dog', '4', 'kennel', 'puppy'], ['Hen', '2', 'coop', 'chick'], ['Cow', '4', 'shed', 'calf'], ['Lion', '4', 'den', 'cub'], ['Spider', '8', 'web', 'baby'], ['Horse', '4', 'stable', 'foal'], ['Bee', '6', 'hive', 'larva'], ['Sheep', '4', 'pen', 'lamb'], ['Owl', '2', 'nest', 'owlet']];
      rows.forEach((row, r) => {
        const y = 84 + r * 20;
        text(row[0], 22, y, 12, r % 2 ? 'serif' : 'kids');
        for (let c = 1; c < 4; c++) answers.push([row[c], cols[c] + 8 + ((r * 7 + c * 5) % 9), y + 1, 26]);
      });
      text('Teacher’s remark:', 18, 266, 10);
      line(52, 267, 194, 267, 0.2, 0, true);
      answers.push(['very good !', 70, 266, 22]);
    } else if (layout === 'ruled') {
      text('Write a paragraph on “My Best Friend”.', 18, 44, 13, 'serif');
      for (let r = 0; r < 22; r++) line(12, 56 + r * 10, 198, 56 + r * 10, 0.2, 0.45);
      line(30, 48, 30, 275, 0.2, 0.4);
      const words = ['My best friend is Rohan. He is', 'nine years old and lives near', 'my house. We go to school in', 'the same bus every day. He is', 'good at maths and I am good at', 'drawing so we help each other.', 'On Sunday we play cricket in', 'the park with our friends and', 'eat ice cream after the game.', 'I like him because he always', 'tells the truth and shares his', 'lunch with me. I hope we will', 'be friends for ever and ever.'];
      words.forEach((s, i) => answers.push([s, 33 + (i % 3), 65.2 + i * 10, 20]));
    } else {
      text('Solve these. Show your working in the box.', 18, 44, 12, 'sans');
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 2; c++) {
          const x = 18 + c * 90;
          const y = 52 + r * 56;
          line(x, y, x + 86, y, 0.35);
          line(x, y + 52, x + 86, y + 52, 0.35);
          line(x, y, x, y + 52, 0.35);
          line(x + 86, y, x + 86, y + 52, 0.35);
          const n = r * 2 + c;
          text(`${n + 1})  ${347 + n * 61} + ${128 + n * 37} = ____`, x + 4, y + 9, 14, 'serif');
          text('marks: 3', x + 70, y + 49, 8, 'light');
          answers.push([`${347 + n * 61}`, x + 20, y + 24, 24], [`+ ${128 + n * 37}`, x + 13, y + 34, 24], [`${475 + n * 98}`, x + 20, y + 46, 24], [`${475 + n * 98}`, x + 50, y + 9, 20]);
        }
      text('Class test  •  Time: 40 minutes  •  Maximum marks: 24', 60, 284, 9, 'serif');
    }
  };
  return { draw, answers };
}

/** Handwriting: script letters, each a little out of line, and free strokes (ticks, a circle, crossings-out). */
function written(answers: [string, number, number, number][], rand: () => number, over: boolean): Draw {
  const hand = `hand${1 + Math.floor(rand() * 4)}`;
  const plan = answers.map(([s, x, y, size]) => ({ s, x, y, size: size * (hand === 'hand4' ? 0.72 : hand === 'hand1' ? 0.82 : 1) * (0.94 + rand() * 0.12), lean: (rand() - 0.5) * 2, jump: [...s].map(() => (rand() - 0.5) * 0.7) }));
  const ticks = Array.from({ length: 5 }, () => [30 + rand() * 145, 60 + rand() * 200, 6 + rand() * 6, rand()]);
  return (canvas, mm) => {
    const text = texter(canvas, mm);
    for (const p of plan) {
      canvas.save();
      canvas.rotate(p.lean, p.x * mm, p.y * mm);
      let x = p.x;
      [...p.s].forEach((ch, i) => (x = text(ch, x, p.y + p.jump[i], p.size, hand)));
      canvas.restore();
    }
    if (!over) return;
    const pen = new CK.Paint();
    pen.setAntiAlias(true);
    pen.setStyle(CK.PaintStyle.Stroke);
    pen.setStrokeCap(CK.StrokeCap.Round);
    pen.setStrokeJoin(CK.StrokeJoin.Round);
    for (const [x, y, s, r] of ticks) {
      const path = new CK.PathBuilder ? new CK.PathBuilder() : new CK.Path();
      pen.setStrokeWidth((0.45 + r * 0.35) * mm);
      if (r < 0.6) {
        path.moveTo(x * mm, y * mm);
        path.quadTo((x + s * 0.25) * mm, (y + s * 0.3) * mm, (x + s * 0.35) * mm, (y + s * 0.55) * mm);
        path.quadTo((x + s * 0.6) * mm, (y - s * 0.2) * mm, (x + s * 1.3) * mm, (y - s * 0.7) * mm);
      } else {
        path.moveTo((x + s) * mm, y * mm);
        for (let a = 0.3; a < 6.7; a += 0.3) path.lineTo((x + Math.cos(a) * s * (1 + r * 0.05 * a)) * mm, (y + Math.sin(a) * s * 0.55) * mm);
      }
      canvas.drawPath(path.detach ? path.detach() : path, pen);
    }
  };
}

export type Photo = {
  w: number;
  h: number;
  /** The photo with handwriting, and the same photo without it. */
  filled: Uint8Array;
  blank: Uint8Array;
  /** Truth, 0 to 255: printed black, and how much handwriting covers each dot. */
  print: Uint8Array;
  ink: Uint8Array;
};

function jpeg(pix: Pix, quality: number): Uint8Array {
  const info = { width: pix.w, height: pix.h, colorType: CK.ColorType.RGBA_8888, alphaType: CK.AlphaType.Unpremul, colorSpace: CK.ColorSpace.SRGB };
  const image = CK.MakeImage(info, pix.data, pix.w * 4);
  const back = CK.MakeImageFromEncoded(image.encodeToBytes(CK.ImageFormat.JPEG, quality));
  const out = back.readPixels(0, 0, info);
  image.delete();
  back.delete();
  return out;
}

export function png(w: number, h: number, data: Uint8Array | Uint8ClampedArray): Uint8Array {
  const info = { width: w, height: h, colorType: CK.ColorType.RGBA_8888, alphaType: CK.AlphaType.Unpremul, colorSpace: CK.ColorSpace.SRGB };
  const image = CK.MakeImage(info, data, w * 4);
  const out = image.encodeToBytes(CK.ImageFormat.PNG, 100);
  image.delete();
  return out;
}

export function photo({ layout, ink, seed, long = 2000, harsh = false, over = true, inks }: { layout: Layout; ink: InkName; seed: number; long?: number; /** Weaker light, more blur and noise. */ harsh?: boolean; over?: boolean; inks?: InkName[] }): Photo {
  const rand = random(seed * 7919 + 13);
  const h = long;
  const w = Math.round((long * 210) / 297);
  const turn = (rand() - 0.5) * 1.6;
  const blur = (harsh ? 1 : 0.65) * (long / 2000);
  const page = printed(layout);
  const print = layer(w, h, page.draw, turn, blur);
  const names = inks ?? [ink];
  const layers = names.map((_, n) => layer(w, h, written(page.answers.filter((__, i) => i % names.length === n), rand, over), turn, blur));
  const cover = new Uint8Array(w * h);
  for (const one of layers) for (let i = 0; i < cover.length; i++) cover[i] = Math.max(cover[i], one[i]);

  // Light: a warm lamp from one corner, darker at the far side, and the soft shadow of a hand or phone.
  const lx = rand() * w;
  const ly = rand() * h * 0.4;
  const sx = w * (0.3 + rand() * 0.6);
  const sy = h * (0.6 + rand() * 0.4);
  const cast = [1, 0.965, 0.9];
  const dim = harsh ? 0.5 : 0.34;
  /** A lens does not land the three colours on quite the same spot: black print gets a thin red and blue edge. */
  const fringe = (harsh ? 0.5 : 0.3) * (long / 2000);
  const at = (one: Uint8Array, i: number, x: number, c: number) => {
    if (c === 1) return one[i];
    const next = c === 0 ? Math.min(w - 1, x + 1) : Math.max(0, x - 1);
    return one[i] * (1 - fringe) + one[i - x + next] * fringe;
  };
  const filled = new Uint8Array(w * h * 4);
  const blank = new Uint8Array(w * h * 4);
  const noise = harsh ? 5 : 2.6;
  const grain = new Float32Array(names.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const far = Math.hypot((x - lx) / h, (y - ly) / h);
      const shade = Math.hypot((x - sx) / (w * 0.35), (y - sy) / (h * 0.2));
      const light = 238 * (1 - dim * Math.min(1, far * 0.85)) * (1 - 0.22 / (1 + Math.exp((shade - 1) * 6)));
      for (let n = 0; n < names.length; n++) grain[n] = (1 / 255) * (names[n].includes('pencil') ? 0.72 + rand() * 0.28 : 0.9 + rand() * 0.1);
      const n1 = (rand() + rand() + rand() - 1.5) * noise;
      for (let c = 0; c < 3; c++) {
        let t = 1 - (at(print, i, x, c) / 255) * 0.88;
        const own = (rand() - 0.5) * noise;
        blank[i * 4 + c] = Math.max(0, Math.min(255, light * cast[c] * t + 6 + n1 + own));
        for (let n = 0; n < names.length; n++) t *= 1 - at(layers[n], i, x, c) * grain[n] * (1 - INK[names[n]][c]);
        filled[i * 4 + c] = Math.max(0, Math.min(255, light * cast[c] * t + 6 + n1 + own));
      }
      filled[i * 4 + 3] = blank[i * 4 + 3] = 255;
    }
  }
  const q = harsh ? 72 : 85;
  return { w, h, filled: jpeg({ w, h, data: filled }, q), blank: jpeg({ w, h, data: blank }, q), print, ink: cover };
}

/** Draws a page and its map with the phone's shader, at the page's own size. */
export function shaded(sksl: string, uniforms: number[], w: number, h: number, layers: Uint8ClampedArray[]): Uint8Array {
  const info = { width: w, height: h, colorType: CK.ColorType.RGBA_8888, alphaType: CK.AlphaType.Unpremul, colorSpace: CK.ColorSpace.SRGB };
  const effect = CK.RuntimeEffect.Make(sksl, (why: string) => console.log(why));
  const images = layers.map((layer) => CK.MakeImage(info, new Uint8Array(layer), w * 4));
  const children = images.map((image) => image.makeShaderOptions(CK.TileMode.Clamp, CK.TileMode.Clamp, CK.FilterMode.Nearest, CK.MipmapMode.None));
  const surface = CK.MakeSurface(w, h);
  const paint = new CK.Paint();
  paint.setShader(effect.makeShaderWithChildren(uniforms, children));
  surface.getCanvas().drawRect(CK.XYWHRect(0, 0, w, h), paint);
  const out = surface.makeImageSnapshot().readPixels(0, 0, info) as Uint8Array;
  surface.delete();
  for (const image of images) image.delete();
  return out;
}
