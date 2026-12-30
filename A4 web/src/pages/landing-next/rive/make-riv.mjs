/**
 * Writes print-flow.riv, the signal, printer light and tick of the three steps. Run: node src/pages/landing-next/rive/make-riv.mjs
 * The file is plain Rive (format 7), so a designer can replace it with one made in the Rive editor: keep the
 * artboard at 1000 x 640 and the three animations named "pair", "print" and "done".
 * Numbers are Rive's own type and property keys (rive-runtime, include/rive/generated).
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const bytes = [];
const uint = (v) => { do { let b = v & 127; v = Math.floor(v / 128); if (v) b |= 128; bytes.push(b); } while (v); };
const raw = (n, fn) => { const d = new DataView(new ArrayBuffer(n)); fn(d); for (let i = 0; i < n; i++) bytes.push(d.getUint8(i)); };
const f32 = (v) => raw(4, (d) => d.setFloat32(0, v, true));
const u32 = (v) => raw(4, (d) => d.setUint32(0, v >>> 0, true));
const str = (s) => { const b = Buffer.from(s); uint(b.length); bytes.push(...b); };

const P = {
  name: [4, str], parent: [5, uint], w: [7, f32], h: [8, f32], x: [13, f32], y: [14, f32], rot: [15, f32], sx: [16, f32], sy: [17, f32], o: [18, f32],
  pw: [20, f32], ph: [21, f32], ox: [123, f32], oy: [124, f32], r: [31, f32], vx: [24, f32], vy: [25, f32], closed: [32, uint], color: [37, u32],
  thick: [47, f32], cap: [48, uint], join: [49, uint], start: [114, f32], end: [115, f32], mode: [117, uint], source: [92, uint],
  aname: [55, str], fps: [56, uint], dur: [57, uint], loop: [59, uint], obj: [51, uint], prop: [53, uint], frame: [67, uint], itype: [68, uint], interp: [69, uint], val: [70, f32],
  x1: [63, f32], y1: [64, f32], x2: [65, f32], y2: [66, f32],
};
const write = (type, props) => { uint(type); for (const [k, v] of Object.entries(props)) { uint(P[k][0]); P[k][1](v); } uint(0); };

const objects = [];
const add = (type, props) => objects.push([type, props]) - 1;
const root = add(1, { name: 'PrintFlow', w: 1000, h: 640 });
const group = (parent, x = 0, y = 0, more = {}) => add(2, { parent, x, y, ...more });
const fill = (shape, color) => { const f = add(20, { parent: shape }); add(18, { parent: f, color }); };
const stroke = (shape, color, thick) => { const s = add(24, { parent: shape, thick, cap: 1, join: 1 }); add(18, { parent: s, color }); return s; };
const oval = (parent, x, y, d, color, more = {}) => { const s = add(3, { parent, x, y, ...more }); add(4, { parent: s, pw: d, ph: d }); if (color) fill(s, color); return s; };

const GREEN = 0xff00b451;
const ease = add(28, { x1: 0.22, y1: 0.8, x2: 0.24, y2: 1 });
const both = add(28, { x1: 0.65, y1: 0, x2: 0.35, y2: 1 });

/* Listed front to back. */
const tick = group(root, 890, 540, { sx: 0, sy: 0 });
const tickLine = add(3, { parent: tick });
const path = add(16, { parent: tickLine, closed: 0 });
[[-17, 1], [-5, 13], [18, -12]].forEach(([vx, vy]) => add(5, { parent: path, vx, vy }));
const tickTrim = add(47, { parent: stroke(tickLine, 0xff04140a, 8), start: 0, end: 0, mode: 1 });
oval(tick, 0, 0, 78, GREEN);

const dots = [0, 1, 2, 3, 4].map((i) => oval(root, 392 + i * 28, 150 - Math.sin((i / 4) * Math.PI) * 24, 12, GREEN, { o: 0.18 }));
/* The light on the printer photo (its place comes from the photo, see .ln-flow-printer). */
const ring = add(3, { parent: root, x: 579, y: 116, o: 0 });
add(4, { parent: ring, pw: 26, ph: 20 });
stroke(ring, 0xff6dff5a, 4);

/* tracks: [object, property key, value at rest, { pair, print, done } as [frame, value, easing] lists] */
const T = [
  ...dots.map((d, i) => [d, 18, 0.18, { pair: [[0, 0.18], [i * 7, 0.18], [i * 7 + 12, 1], [i * 7 + 30, 0.18], [50 + i * 7, 0.18], [62 + i * 7, 1]], print: [[0, 1], [60 + i * 7, 0.2], [74 + i * 7, 1], [240, 1]] }]),
  [ring, 18, 0, { pair: [[0, 0], [86, 0], [96, 1], [120, 0.9]], print: [[0, 0.9], [90, 0.9], [115, 0.2], [140, 0.9], [165, 0.2], [190, 0.9], [215, 0.2], [240, 0.9]] }],
  [ring, 16, 1, { pair: [[0, 1], [86, 1], [98, 1.5], [116, 1]] }],
  [ring, 17, 1, { pair: [[0, 1], [86, 1], [98, 1.5], [116, 1]] }],
  [tick, 16, 0, { done: [[0, 0], [20, 0], [40, 1.15], [54, 1]] }],
  [tick, 17, 0, { done: [[0, 0], [20, 0], [40, 1.15], [54, 1]] }],
  [tickTrim, 115, 0, { done: [[0, 0], [38, 0], [66, 1]] }],
];

bytes.push(...Buffer.from('RIVE')); uint(7); uint(0); uint(4021); uint(0);
write(23, {});
objects.forEach(([t, p]) => write(t, p));
const NAMES = ['pair', 'print', 'done'];
const LENGTH = { pair: 120, print: 250, done: 80 };
NAMES.forEach((name, n) => {
  write(31, { aname: name, fps: 60, dur: LENGTH[name], loop: 0 });
  const byObject = new Map();
  for (const [obj, key, rest, by] of T) {
    // A part this animation does not move holds the pose the earlier ones left it in, so any step can be opened directly.
    const before = NAMES.slice(0, n).reverse().map((x) => by[x]).find(Boolean);
    const keys = by[name] ?? [[0, before ? before.at(-1)[1] : rest]];
    byObject.set(obj, [...(byObject.get(obj) ?? []), [key, keys.filter((k, i) => i === 0 || k[0] !== keys[i - 1][0])]]);
  }
  for (const [obj, props] of byObject) {
    write(25, { obj });
    for (const [key, keys] of props) {
      write(26, { prop: key });
      for (const [frame, val] of keys) write(30, { frame, itype: 2, interp: key === 14 ? both : ease, val });
    }
  }
});
const out = fileURLToPath(new URL('./print-flow.riv', import.meta.url));
writeFileSync(out, Uint8Array.from(bytes));
console.log(`${out}: ${bytes.length} bytes`);
