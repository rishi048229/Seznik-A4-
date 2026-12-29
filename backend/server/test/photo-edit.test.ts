// The photo editor's rules (src/lib/photo-edit.ts) and the dots a dark photo prints (A4 web/src/lib/printer/encode.ts).
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, test } from 'vitest';

const root = join(__dirname, '..', '..', '..');
const load = (...path: string[]) => import(/* @vite-ignore */ pathToFileURL(join(root, ...path)).href);
const source = { w: 400, h: 300 };

describe('photo editor', async () => {
  const p = await load('src', 'lib', 'photo-edit.ts');
  const marked = {
    ...p.NO_EDIT,
    crop: { x: 0.1, y: 0.2, w: 0.5, h: 0.4 },
    marks: [
      { kind: 'pen', id: 'a', points: [10, 20, 60, 70], width: 4, color: '#000000' },
      { kind: 'text', id: 'b', x: 30, y: 40, size: 20, text: 'Hi', color: '#000000', bold: true },
    ],
  };
  const near = (a: unknown, b: unknown) => expect(JSON.parse(JSON.stringify(a), (_k, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 + 0 : v))).toEqual(b);

  test('four turns, and two flips, give the same photo back', () => {
    let e = marked;
    for (let i = 0; i < 4; i++) e = p.turnRight(e, source);
    near(e, marked);
    near(p.flip(p.flip(marked, source, 'x'), source, 'x'), marked);
    near(p.flip(p.flip(marked, source, 'y'), source, 'y'), marked);
  });

  test('a mark stays on the same spot of the picture', () => {
    // Where the drawing puts a picture point: turn, then mirror, about the middle (photo-draw.ts).
    const place = (e: typeof marked, x: number, y: number) => {
      const f = p.frameOf(source, e.turn);
      let [dx, dy] = [x - source.w / 2, y - source.h / 2];
      for (let i = 0; i < e.turn; i++) [dx, dy] = [-dy, dx];
      return [f.w / 2 + dx * (e.flipX ? -1 : 1), f.h / 2 + dy * (e.flipY ? -1 : 1)];
    };
    let e = marked;
    for (const act of ['t', 'x', 't', 'y', 't', 't', 'x', 't']) {
      e = act === 't' ? p.turnRight(e, source) : p.flip(e, source, act);
      near(e.marks[0].points.slice(0, 2), place(e, 10, 20));
      near([e.marks[1].x, e.marks[1].y], place(e, 30, 40));
    }
  });

  test('the crop keeps its shape and stays on the photo', () => {
    for (const grip of ['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w']) {
      for (const [dx, dy] of [[0.9, 0.9], [-0.9, -0.9], [0.1, -0.2]]) {
        const c = p.dragCrop(p.cropTo(210 / 297, source), grip, dx, dy, source, 210 / 297);
        expect((c.w * 400) / (c.h * 300), grip).toBeCloseTo(210 / 297, 5);
        expect(Math.min(c.x, c.y)).toBeGreaterThanOrEqual(-1e-9);
        expect(Math.max(c.x + c.w, c.y + c.h)).toBeLessThanOrEqual(1 + 1e-9);
        expect(c.w).toBeGreaterThan(0);
      }
    }
  });

  test('looks: untouched is plain, a document gets white paper, black & white has only two shades', () => {
    const shade = (e: object, v: number) => {
      const m = p.photoMatrix({ ...p.NO_EDIT, ...e });
      return Math.round(Math.max(0, Math.min(1, (v / 255) * (m[0] + m[1] + m[2]) + m[4])) * 255);
    };
    expect([0, 77, 255].map((v) => shade({}, v))).toEqual([0, 77, 255]);
    expect(shade({ look: 'document' }, 200)).toBe(255);
    expect(shade({ look: 'document' }, 50)).toBeLessThan(40);
    expect([60, 120, 136, 200].map((v) => shade({ look: 'bw' }, v))).toEqual([0, 0, 255, 255]);
    expect(shade({ look: 'negative' }, 0)).toBe(255);
    expect(shade({ whiten: 1 }, 150)).toBe(255);
  });
});

test('white paper gets no dots in the darkest photo print, and greys still print darker', async () => {
  const { toRaster } = await load('A4 web', 'src', 'lib', 'printer', 'encode.ts');
  const dots = (v: number, threshold: number) => {
    const data = new Uint8ClampedArray(64 * 64 * 4).fill(v);
    for (let i = 3; i < data.length; i += 4) data[i] = 255;
    return toRaster({ width: 64, height: 64, data }, { dither: true, threshold }).bits.reduce((n: number, b: number) => n + b.toString(2).replace(/0/g, '').length, 0) / 4096;
  };
  expect(dots(255, 172)).toBe(0);
  expect(dots(251, 172)).toBe(0);
  expect(dots(128, 128)).toBeCloseTo(0.5, 1);
  expect(dots(128, 172)).toBeGreaterThan(0.6);
  expect(dots(0, 96)).toBeGreaterThan(0.8);
});
