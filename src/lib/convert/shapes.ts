import { child, children, elements, local, path, type XmlElement } from './xml';

/**
 * Drawing shapes shared by the Word and PowerPoint converters: the outline of an Office shape as an SVG path,
 * and a picture cut to its crop. Everything is in points.
 */

const n2 = (v: number) => String(Math.round(v * 100) / 100 || 0);

/* ------------------------------------------------------------------ outlines */

/** One drawing step; arcs are turned into curves as they are added, so every step is only points. */
type Step = { op: 'M' | 'L' | 'C' | 'Q' | 'Z'; pts: number[] };
/** `shade` is how much black (or, below 0, white) goes over the fill: the sides of a cube, the lid of a can. */
type Part = { steps: Step[]; fill: boolean; stroke: boolean; shade: number };
export type TextRect = { l: number; t: number; r: number; b: number };
type Geometry = { parts: Part[]; rect?: TextRect };

const DEG = Math.PI / 180;

class Pen {
  steps: Step[] = [];
  private x = 0;
  private y = 0;

  private add(op: Step['op'], pts: number[]) {
    this.steps.push({ op, pts });
    if (pts.length) [this.x, this.y] = pts.slice(-2);
    return this;
  }
  m(x: number, y: number) {
    return this.add('M', [x, y]);
  }
  l(...pts: number[]) {
    for (let i = 0; i + 1 < pts.length; i += 2) this.add('L', [pts[i], pts[i + 1]]);
    return this;
  }
  c(...pts: number[]) {
    return this.add('C', pts);
  }
  q(...pts: number[]) {
    return this.add('Q', pts);
  }
  z() {
    return this.add('Z', []);
  }
  poly(...pts: number[]) {
    return this.m(pts[0], pts[1]).l(...pts.slice(2)).z();
  }
  /** Office's arcTo: from the current point along an ellipse, by angles (degrees, clockwise) as seen on the page. */
  a(rx: number, ry: number, start: number, sweep: number) {
    if (!rx || !ry) {
      const end = (start + sweep) * DEG;
      return this.l(this.x + rx * (Math.cos(end) - Math.cos(start * DEG)), this.y + ry * (Math.sin(end) - Math.sin(start * DEG)));
    }
    const from = ellipseAngle(rx, ry, start);
    const by = ellipseAngle(rx, ry, start + sweep) - from;
    const ox = this.x - rx * Math.cos(from);
    const oy = this.y - ry * Math.sin(from);
    const n = Math.max(1, Math.ceil(Math.abs(by) / (Math.PI / 2) - 1e-6));
    const d = by / n;
    const k = (4 / 3) * Math.tan(d / 4);
    for (let i = 0; i < n; i += 1) {
      const p = from + d * i;
      const e = p + d;
      this.c(
        ox + rx * (Math.cos(p) - k * Math.sin(p)), oy + ry * (Math.sin(p) + k * Math.cos(p)),
        ox + rx * (Math.cos(e) + k * Math.sin(e)), oy + ry * (Math.sin(e) - k * Math.cos(e)),
        ox + rx * Math.cos(e), oy + ry * Math.sin(e)
      );
    }
    return this;
  }
  stretch(kx: number, ky: number) {
    this.steps = this.steps.map((s) => ({ ...s, pts: s.pts.map((v, i) => v * (i % 2 ? ky : kx)) }));
    return this;
  }
  ellipse(cx: number, cy: number, rx: number, ry: number) {
    return this.m(cx - rx, cy).a(rx, ry, 180, 360).z();
  }
}

/** The angle inside an ellipse's own formula for an angle seen on the page. */
function ellipseAngle(rx: number, ry: number, deg: number) {
  const a = deg * DEG;
  const t = Math.atan2(rx * Math.sin(a), ry * Math.cos(a));
  return t + Math.round((a - t) / (2 * Math.PI)) * 2 * Math.PI;
}

/** The point of an ellipse at an angle seen on the page. */
const onEllipse = (cx: number, cy: number, rx: number, ry: number, deg: number): [number, number] => {
  const t = ellipseAngle(rx, ry, deg);
  return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)];
};

const pen = () => new Pen();
const part = (p: Pen, shade = 0): Part => ({ steps: p.steps, fill: true, stroke: true, shade });
const filled = (p: Pen, shade = 0): Part => ({ steps: p.steps, fill: true, stroke: false, shade });
const stroked = (p: Pen): Part => ({ steps: p.steps, fill: false, stroke: true, shade: 0 });
const one = (p: Pen, rect?: TextRect): Geometry => ({ parts: [part(p)], rect });
const box = (l: number, t: number, r: number, b: number): TextRect => ({ l, t, r, b });

/** A geometry mirrored or with x and y swapped: a left, up or down arrow is a right arrow turned. */
function turn(g: Geometry, w: number, h: number, how: 'x' | 'y' | 'swap'): Geometry {
  const f = (x: number, y: number) => (how === 'x' ? [w - x, y] : how === 'y' ? [x, h - y] : [y, x]);
  const parts = g.parts.map((p) => ({
    ...p,
    steps: p.steps.map((s) => {
      const pts: number[] = [];
      for (let i = 0; i + 1 < s.pts.length; i += 2) pts.push(...f(s.pts[i], s.pts[i + 1]));
      return { ...s, pts };
    }),
  }));
  const r = g.rect;
  if (!r) return { parts };
  const [x1, y1] = f(r.l, r.t);
  const [x2, y2] = f(r.r, r.b);
  return { parts, rect: box(Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)) };
}

/** A box whose corners (from the top left, clockwise) are rounded (> 0), cut off (< 0) or square. */
function corners(w: number, h: number, r: number[]) {
  const [tl, tr, br, bl] = r.map(Math.abs);
  const p = pen().m(0, tl);
  const turnAt = (v: number, start: number, x: number, y: number) => (v > 0 ? p.a(v, v, start, 90) : v < 0 ? p.l(x, y) : p);
  turnAt(r[0], 180, tl, 0).l(w - tr, 0);
  turnAt(r[1], 270, w, tr).l(w, h - br);
  turnAt(r[2], 0, w - br, h).l(bl, h);
  turnAt(r[3], 90, 0, h - bl);
  return p.z();
}

/** `a(i, d)` reads adjustment i (1 = adj or adj1) as a fraction, d in 1/100000; `raw` leaves it as written. */
type In = { w: number; h: number; ss: number; a: (i: number, d: number, max?: number) => number; raw: (i: number, d: number) => number };
type Draw = (g: In) => Geometry;

const regular = (points: number[]): Draw => ({ w, h }) => one(pen().poly(...points.map((v, i) => v * (i % 2 ? h : w))));

const star = (n: number, inner: number, hf = 1, vf = 1): Draw => ({ w, h, a }) => {
  const k = a(1, inner, 0.5) * 2;
  const pts: number[] = [];
  for (let i = 0; i < n * 2; i += 1) {
    const at = (-90 + (i * 180) / n) * DEG;
    const r = i % 2 ? k : 1;
    pts.push(w / 2 + (w / 2) * hf * r * Math.cos(at), (h / 2) * vf + (h / 2) * vf * r * Math.sin(at));
  }
  const c = k * 0.7;
  return one(pen().poly(...pts), box((w / 2) * (1 - c), (h / 2) * (1 - c), (w / 2) * (1 + c), (h / 2) * (1 + c)));
};

const ellipseRect = (w: number, h: number) => box(w * 0.14645, h * 0.14645, w * 0.85355, h * 0.85355);

const rightArrow: Draw = ({ w, h, ss, a }) => {
  const dy = (h * a(1, 50000, 1)) / 2;
  const dx = ss * a(2, 50000, w / ss);
  const c = h / 2;
  return one(pen().poly(0, c - dy, w - dx, c - dy, w - dx, 0, w, c, w - dx, h, w - dx, c + dy, 0, c + dy), box(0, c - dy, w - dx + (dy * dx) / c, c + dy));
};
const leftRightArrow: Draw = ({ w, h, ss, a }) => {
  const dy = (h * a(1, 50000, 1)) / 2;
  const dx = ss * a(2, 50000, w / ss / 2);
  const c = h / 2;
  return one(pen().poly(0, c, dx, 0, dx, c - dy, w - dx, c - dy, w - dx, 0, w, c, w - dx, h, w - dx, c + dy, dx, c + dy, dx, h), box(dx - (dy * dx) / c, c - dy, w - dx + (dy * dx) / c, c + dy));
};
const rightArrowCallout: Draw = ({ w, h, ss, a }) => {
  const a2 = a(2, 25000, h / ss / 2);
  const dy2 = (ss * a(1, 25000, a2 * 2)) / 2;
  const x3 = w - ss * a(3, 25000, w / ss);
  const x2 = Math.min(x3, w * a(4, 64977, 1));
  const c = h / 2;
  return one(pen().poly(0, 0, x2, 0, x2, c - dy2, x3, c - dy2, x3, c - ss * a2, w, c, x3, c + ss * a2, x3, c + dy2, x2, c + dy2, x2, h, 0, h), box(0, 0, x2, h));
};
const leftRightArrowCallout: Draw = ({ w, h, ss, a }) => {
  const dy1 = ss * a(2, 25000, h / ss / 2);
  const dy2 = Math.min(dy1, (ss * a(1, 25000)) / 2);
  const x1 = ss * a(3, 25000, w / ss / 2);
  const x2 = Math.max(x1, (w - w * a(4, 48123, 1)) / 2);
  const c = h / 2;
  const half = [0, c, x1, c - dy1, x1, c - dy2, x2, c - dy2, x2, 0];
  const other = [w - x2, 0, w - x2, c - dy2, w - x1, c - dy2, w - x1, c - dy1, w, c, w - x1, c + dy1, w - x1, c + dy2, w - x2, c + dy2, w - x2, h, x2, h, x2, c + dy2, x1, c + dy2, x1, c + dy1];
  return one(pen().poly(...half, ...other), box(x2, 0, w - x2, h));
};
const curvedRightArrow: Draw = ({ w, h, ss, a }) => {
  const a2 = a(2, 50000, h / ss / 2);
  const th = ss * a(1, 25000, a2);
  const aw = ss * a2;
  const hR = h / 2 - (th + aw) / 4;
  const idx = (Math.sqrt(Math.max(0, 4 * hR * hR - th * th)) * w) / (2 * hR || 1);
  const ah = Math.min(ss * a(3, 25000), idx);
  const dy = (Math.sqrt(Math.max(0, w * w - ah * ah)) * hR) / w;
  const y7 = hR + th + dy;
  const dh = (aw - th) / 2;
  const x1 = w - ah;
  const sw = Math.atan2(ah, dy) / DEG;
  const front = pen().m(0, hR).a(w, hR, 180, -(90 - sw)).l(x1, hR + dy).l(x1, hR + dy - dh, w, h - aw / 2, x1, y7 + dh, x1, y7);
  // The band's outer edge runs back up from the arrow head to the left side.
  const at = ellipseAngle(w, hR, 180) - Math.asin(Math.min(1, dy / (hR || 1)));
  const curve = 6;
  for (let i = 1; i <= curve; i += 1) {
    const t = at + ((Math.PI - at) * i) / curve;
    front.l(w + w * Math.cos(t), hR + th + hR * Math.sin(t));
  }
  front.z();
  const back = pen().m(w, th).a(w, hR, 270, -90).l(0, hR);
  back.a(w, hR, 180, 90).z();
  return { parts: [part(back, 0.2), part(front)] };
};

/** The speech bubble's tail leaves from the side of the box that faces its tip. */
function wedgeBox({ w, h, raw }: In, r: number): Geometry {
  const dx = (w * raw(1, -20833)) / 100000;
  const dy = (h * raw(2, 62500)) / 100000;
  const tip: [number, number] = [w / 2 + dx, h / 2 + dy];
  const vertical = Math.abs(dy) > Math.abs((dx * h) / w);
  const [x1, x2] = dx > 0 ? [(w * 7) / 12, (w * 10) / 12] : [(w * 2) / 12, (w * 5) / 12];
  const [y1, y2] = dy > 0 ? [(h * 7) / 12, (h * 10) / 12] : [(h * 2) / 12, (h * 5) / 12];
  const p = pen().m(0, r);
  if (r) p.a(r, r, 180, 90);
  if (vertical && dy <= 0) p.l(x1, 0, ...tip, x2, 0);
  p.l(w - r, 0);
  if (r) p.a(r, r, 270, 90);
  if (!vertical && dx > 0) p.l(w, y1, ...tip, w, y2);
  p.l(w, h - r);
  if (r) p.a(r, r, 0, 90);
  if (vertical && dy > 0) p.l(x2, h, ...tip, x1, h);
  p.l(r, h);
  if (r) p.a(r, r, 90, 90);
  if (!vertical && dx <= 0) p.l(0, y2, ...tip, 0, y1);
  return one(p.z(), box(r * 0.29289, r * 0.29289, w - r * 0.29289, h - r * 0.29289));
}

/** Boxes with a leader line: `line` points, an optional frame and an optional bar at the line's start. */
const lineCallout = (points: number, frame: boolean, bar: boolean): Draw => ({ w, h, raw }) => {
  const defaults = [18750, -8333, points > 2 ? 18750 : 112500, points > 2 ? -16667 : -38333, points > 3 ? 100000 : 112500, points > 3 ? -16667 : -46667, 112963, -8333];
  const at = (i: number): [number, number] => [(w * raw(i * 2 + 2, defaults[i * 2 + 1])) / 100000, (h * raw(i * 2 + 1, defaults[i * 2])) / 100000];
  const line = pen().m(...at(0));
  for (let i = 1; i < points; i += 1) line.l(...at(i));
  const parts = [{ ...part(pen().poly(0, 0, w, 0, w, h, 0, h)), stroke: frame }, stroked(line)];
  if (bar) parts.push(stroked(pen().m(at(0)[0], 0).l(at(0)[0], h)));
  return { parts };
};

function cloud(w: number, h: number) {
  const arcs = [
    [6753, 9190, -11429249, 7426832], [5333, 7267, -8646143, 5396714], [4365, 5945, -8748475, 5983381], [4857, 6595, -7859164, 7034504],
    [5333, 7273, -4722533, 6541615], [6775, 9220, -2776035, 7816140], [5785, 7867, 37501, 6842000], [6752, 9215, 1347096, 6910353],
    [7720, 10543, 3974558, 4542661], [4360, 5918, -16496525, 8804134], [4345, 5945, -14809710, 9151131],
  ];
  // The angles belong to the cloud's own 43200 grid, so the bumps are drawn there and stretched.
  const own = pen().m(3900, 14370);
  for (const [rx, ry, st, sw] of arcs) own.a(rx, ry, st / 60000, sw / 60000);
  return own.z().stretch(w / 43200, h / 43200);
}

/** Toothed wheel with `n` teeth. */
const gear = (n: number): Draw => ({ w, h, a, ss }) => {
  const th = ss * a(1, n === 6 ? 15000 : 10000, 0.2);
  const rx = w / 2 - th;
  const ry = h / 2 - th;
  const half = 180 / n;
  const pts: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const at = -90 + (i * 360) / n;
    for (const [off, out] of [[-0.52, 0], [-0.33, 1], [0.33, 1], [0.52, 0]]) {
      const [x, y] = [Math.cos((at + off * half) * DEG), Math.sin((at + off * half) * DEG)];
      pts.push(w / 2 + x * (rx + out * th), h / 2 + y * (ry + out * th));
    }
  }
  return one(pen().poly(...pts), box(w * 0.22, h * 0.22, w * 0.78, h * 0.78));
};

const circularArrow = (dir: 1 | -1): Draw => ({ w, h, ss, a, raw }) => {
  const th = ss * a(1, 12500, 0.25);
  const wide = ss * a(5, 12500, 0.25);
  const tip = raw(2, dir > 0 ? 1142319 : -1142319) / 60000;
  const end = raw(3, dir > 0 ? 20457681 : 1142319) / 60000;
  const start = raw(4, 10800000) / 60000;
  const rx = w / 2 - wide;
  const ry = h / 2 - wide;
  let sweep = (((end - start) * dir) % 360 + 360) % 360;
  if (!sweep) sweep = 360;
  sweep *= dir;
  const at = (dr: number, deg: number) => onEllipse(w / 2, h / 2, rx + dr, ry + dr, deg);
  const p = pen().m(...at(th / 2, start)).a(rx + th / 2, ry + th / 2, start, sweep);
  p.l(...at(wide, end), ...at(0, end + tip), ...at(-wide, end), ...at(-th / 2, end)).a(rx - th / 2, ry - th / 2, end, -sweep).z();
  return one(p);
};

const brace = ({ w, h, ss, a }: In): Geometry => {
  const y3 = h * a(2, 50000, 1);
  const y1 = Math.min(ss * a(1, 8333), y3 / 2, (h - y3) / 2);
  const draw = () => pen().m(w, h).a(w / 2, y1, 90, 90).l(w / 2, y3 + y1).a(w / 2, y1, 0, -90).a(w / 2, y1, 90, -90).l(w / 2, y1).a(w / 2, y1, 180, 90);
  return { parts: [filled(draw().z()), stroked(draw())], rect: box(w * 0.65, y1 * 0.3, w, h - y1 * 0.3) };
};
const bracket = ({ w, h, ss, a }: In): Geometry => {
  const y1 = ss * a(1, 8333, h / ss / 2);
  const draw = () => pen().m(w, h).a(w, y1, 90, 90).l(0, y1).a(w, y1, 180, 90);
  return { parts: [filled(draw().z()), stroked(draw())], rect: box(w * 0.29, y1 * 0.29, w, h - y1 * 0.29) };
};

/** Two mirrored brackets or braces with the area between them filled. */
const pair = (g: Geometry, w: number, h: number, size: number): Geometry => {
  const right = turn(g, w, h, 'x');
  return { parts: [filled(corners(w, h, [size, size, size, size])), ...g.parts.filter((p) => !p.fill), ...right.parts.filter((p) => !p.fill)], rect: box(size, size * 0.3, w - size, h - size * 0.3) };
};

const ribbon: Draw = ({ w, h, a }) => {
  // The band sits in front, lower than its two tails.
  const dy = h * a(1, 16667, 0.33333);
  const x1 = w / 2 - (w * a(2, 50000, 0.75)) / 2;
  const x2 = w - x1;
  const e = w / 8;
  const parts = [
    part(pen().poly(0, 0, x1 + e, 0, x1 + e, h - dy, 0, h - dy, e, (h - dy) / 2)),
    part(pen().poly(w, 0, x2 - e, 0, x2 - e, h - dy, w, h - dy, w - e, (h - dy) / 2)),
    part(pen().poly(x1, dy, x1 + e, dy / 2, x1 + e, dy), 0.2),
    part(pen().poly(x2, dy, x2 - e, dy / 2, x2 - e, dy), 0.2),
    part(pen().poly(x1, dy, x2, dy, x2, h, x1, h)),
  ];
  return { parts, rect: box(x1, dy, x2, h) };
};

const verticalScroll: Draw = ({ w, h, ss, a }) => {
  const c = ss * a(1, 12500, 0.25);
  const r = c / 2;
  const sheet = pen().m(c, h - c).l(c, r).a(r, r, 180, 90).l(w - r, 0).a(r, r, 270, 180).l(w - c, c).l(w - c, h - r).a(r, r, 0, 90).l(r, h).a(r, r, 90, 180).z();
  const curl = pen().m(c + r, 0).a(r, r, 270, 180).a(r / 2, r / 2, 90, 180).l(c * 2, r);
  const curl2 = pen().m(c, h - r).a(r, r, 0, 90).m(c + r, c).l(w - r, c);
  return { parts: [part(sheet), stroked(curl), stroked(curl2)], rect: box(c, c, w - c, h - c) };
};

const wave = (n: number, d: number): Draw => ({ w, h, a, raw }) => {
  const y = h * a(1, d, n === 1 ? 0.2 : 0.125);
  const dy = (y * 10) / 3;
  const off = (w * Math.max(-10000, Math.min(10000, raw(2, 0)))) / 100000;
  const l = Math.max(0, off);
  const width = w - Math.abs(off);
  const step = width / n;
  const p = pen().m(l, y);
  for (let i = 0; i < n; i += 1) p.c(l + step * (i + 1 / 3), y - dy, l + step * (i + 2 / 3), y + dy, l + step * (i + 1), y);
  p.l(l - off + width, h - y);
  for (let i = n; i > 0; i -= 1) p.c(l - off + step * (i - 1 / 3), h - y + dy, l - off + step * (i - 2 / 3), h - y - dy, l - off + step * (i - 1), h - y);
  return one(p.z(), box(Math.abs(off), y * 2, w - Math.abs(off), h - y * 2));
};

/** Action buttons: a box with a darker sign, given on a -1 to 1 grid in the middle of the button. */
const button = (...signs: number[][]): Draw => ({ w, h, ss }) => {
  const r = (ss * 3) / 8;
  const parts = [part(pen().poly(0, 0, w, 0, w, h, 0, h))];
  for (const sign of signs) parts.push(part(pen().poly(...sign.map((v, i) => (i % 2 ? h : w) / 2 + v * r)), 0.4));
  return { parts };
};

const flow = (grid: number, ...pts: number[]): Draw => regular(pts.map((v) => v / grid));
const swap = (draw: Draw): Draw => (g) => turn(draw({ ...g, w: g.h, h: g.w }), g.h, g.w, 'swap');
const mirror = (draw: Draw, how: 'x' | 'y'): Draw => (g) => turn(draw(g), g.w, g.h, how);

/** Office's preset shapes. Anything missing is drawn as its box. */
const PRESETS: Record<string, Draw> = {
  ellipse: ({ w, h }) => one(pen().ellipse(w / 2, h / 2, w / 2, h / 2), ellipseRect(w, h)),
  roundRect: ({ w, h, ss, a }) => {
    const r = ss * a(1, 16667, 0.5);
    const i = r * 0.29289;
    return one(corners(w, h, [r, r, r, r]), box(i, i, w - i, h - i));
  },
  round1Rect: ({ w, h, ss, a }) => one(corners(w, h, [0, ss * a(1, 16667, 0.5), 0, 0])),
  round2SameRect: ({ w, h, ss, a }) => {
    const [t, b] = [ss * a(1, 16667, 0.5), ss * a(2, 0, 0.5)];
    const i = Math.max(t, b) * 0.29289;
    return one(corners(w, h, [t, t, b, b]), box(i, t * 0.29289, w - i, h - b * 0.29289));
  },
  round2DiagRect: ({ w, h, ss, a }) => one(corners(w, h, [ss * a(1, 16667, 0.5), ss * a(2, 0, 0.5), ss * a(1, 16667, 0.5), ss * a(2, 0, 0.5)])),
  snip1Rect: ({ w, h, ss, a }) => one(corners(w, h, [0, -ss * a(1, 16667, 0.5), 0, 0])),
  snip2SameRect: ({ w, h, ss, a }) => one(corners(w, h, [-ss * a(1, 16667, 0.5), -ss * a(1, 16667, 0.5), -ss * a(2, 0, 0.5), -ss * a(2, 0, 0.5)])),
  snip2DiagRect: ({ w, h, ss, a }) => one(corners(w, h, [-ss * a(1, 0, 0.5), -ss * a(2, 16667, 0.5), -ss * a(1, 0, 0.5), -ss * a(2, 16667, 0.5)])),
  snipRoundRect: ({ w, h, ss, a }) => one(corners(w, h, [ss * a(1, 16667, 0.5), -ss * a(2, 16667, 0.5), 0, 0])),
  plaque: ({ w, h, ss, a }) => {
    const r = ss * a(1, 16667, 0.5);
    const p = pen().m(0, r).a(r, r, 90, -90).l(w - r, 0).a(r, r, 180, -90).l(w, h - r).a(r, r, 270, -90).l(r, h).a(r, r, 0, -90).z();
    return one(p, box(r * 0.707, r * 0.707, w - r * 0.707, h - r * 0.707));
  },
  triangle: ({ w, h, a }) => {
    const x = w * a(1, 50000, 1);
    return one(pen().poly(0, h, x, 0, w, h), box(x / 2, h / 2, x / 2 + w / 2, h));
  },
  rtTriangle: ({ w, h }) => one(pen().poly(0, h, 0, 0, w, h), box(w / 12, (h * 7) / 12, (w * 7) / 12, (h * 11) / 12)),
  diamond: ({ w, h }) => one(pen().poly(0, h / 2, w / 2, 0, w, h / 2, w / 2, h), box(w / 4, h / 4, (w * 3) / 4, (h * 3) / 4)),
  parallelogram: ({ w, h, ss, a }) => {
    const x = ss * a(1, 25000, w / ss);
    const k = (5 * (x / w) + 1) / 12;
    return one(pen().poly(0, h, x, 0, w, 0, w - x, h), box(w * k, h * k, w - w * k, h - h * k));
  },
  trapezoid: ({ w, h, ss, a }) => {
    const x = ss * a(1, 25000, w / ss / 2);
    const k = (x / w) * 2 / 3;
    return one(pen().poly(0, h, x, 0, w - x, 0, w, h), box(w * k, h * k, w - w * k, h));
  },
  pentagon: regular([0, 0.38196, 0.5, 0, 1, 0.38196, 0.80902, 1, 0.19098, 1]),
  hexagon: ({ w, h, ss, a }) => {
    const x = ss * a(1, 25000, w / ss / 2);
    const i = 0.0833 + (x / w) * 0.42;
    return one(pen().poly(0, h / 2, x, 0, w - x, 0, w, h / 2, w - x, h, x, h), box(w * i, h * i, w - w * i, h - h * i));
  },
  heptagon: regular([0, 0.6431, 0.09903, 0.19806, 0.5, 0, 0.90097, 0.19806, 1, 0.6431, 0.72252, 1, 0.27748, 1]),
  octagon: ({ w, h, ss, a }) => {
    const x = -ss * a(1, 29289, 0.5);
    return one(corners(w, h, [x, x, x, x]), box(-x / 2, -x / 2, w + x / 2, h + x / 2));
  },
  decagon: regular([0, 0.5, 0.0955, 0.19098, 0.34549, 0, 0.65451, 0, 0.9045, 0.19098, 1, 0.5, 0.9045, 0.80902, 0.65451, 1, 0.34549, 1, 0.0955, 0.80902]),
  dodecagon: regular([0, 0.366, 0.134, 0.134, 0.366, 0, 0.634, 0, 0.866, 0.134, 1, 0.366, 1, 0.634, 0.866, 0.866, 0.634, 1, 0.366, 1, 0.134, 0.866, 0, 0.634]),
  pie: ({ w, h, raw }) => {
    const [s, e] = [raw(1, 0) / 60000, raw(2, 16200000) / 60000];
    return one(pen().m(...onEllipse(w / 2, h / 2, w / 2, h / 2, s)).a(w / 2, h / 2, s, (e - s + 360) % 360 || 360).l(w / 2, h / 2).z(), ellipseRect(w, h));
  },
  chord: ({ w, h, raw }) => {
    const [s, e] = [raw(1, 2700000) / 60000, raw(2, 16200000) / 60000];
    return one(pen().m(...onEllipse(w / 2, h / 2, w / 2, h / 2, s)).a(w / 2, h / 2, s, (e - s + 360) % 360 || 360).z(), ellipseRect(w, h));
  },
  arc: ({ w, h, raw }) => {
    const [s, e] = [raw(1, 16200000) / 60000, raw(2, 0) / 60000];
    const draw = () => pen().m(...onEllipse(w / 2, h / 2, w / 2, h / 2, s)).a(w / 2, h / 2, s, (e - s + 360) % 360 || 360);
    const line = draw();
    const pts = line.steps.map((p) => p.pts.slice(-2));
    const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
    // Its text sits in the box around the drawn piece only.
    return { parts: [filled(draw().l(w / 2, h / 2).z()), stroked(line)], rect: box(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)) };
  },
  blockArc: ({ w, h, ss, a, raw }) => {
    const [s, e] = [raw(1, 10800000) / 60000, raw(2, 0) / 60000];
    const d = ss * a(3, 25000, 0.5);
    const sweep = (e - s + 360) % 360 || 360;
    const inner = [w / 2 - d, h / 2 - d] as const;
    return one(pen().m(...onEllipse(w / 2, h / 2, w / 2, h / 2, s)).a(w / 2, h / 2, s, sweep).l(...onEllipse(w / 2, h / 2, ...inner, e)).a(...inner, e, -sweep).z());
  },
  teardrop: ({ w, h, a }) => {
    const k = a(1, 100000, 2);
    const [x, y] = [w / 2 + (w / 2) * k, h / 2 - (h / 2) * k];
    return one(pen().m(0, h / 2).a(w / 2, h / 2, 180, 90).q((w / 2 + x) / 2, 0, x, y).q(w, (h / 2 + y) / 2, w, h / 2).a(w / 2, h / 2, 0, 180).z(), ellipseRect(w, h));
  },
  donut: ({ w, h, ss, a }) => {
    const d = ss * a(1, 25000, 0.5);
    return one(pen().ellipse(w / 2, h / 2, w / 2, h / 2).ellipse(w / 2, h / 2, w / 2 - d, h / 2 - d), ellipseRect(w, h));
  },
  noSmoking: ({ w, h, ss, a }) => {
    const d = ss * a(1, 18750, 0.5);
    const [rx, ry] = [w / 2 - d, h / 2 - d];
    const ang = Math.atan2(h, w) / DEG;
    const half = Math.asin(Math.min(0.99, d / 2 / Math.min(rx, ry))) / DEG;
    const p = pen().ellipse(w / 2, h / 2, w / 2, h / 2);
    for (const s of [ang + half, ang + 180 + half]) p.m(...onEllipse(w / 2, h / 2, rx, ry, s)).a(rx, ry, s, 180 - half * 2).z();
    return one(p, ellipseRect(w, h));
  },
  frame: ({ w, h, ss, a }) => {
    const x = ss * a(1, 12500, 0.5);
    return one(pen().poly(0, 0, w, 0, w, h, 0, h).poly(x, x, x, h - x, w - x, h - x, w - x, x), box(x, x, w - x, h - x));
  },
  halfFrame: ({ w, h, ss, a }) => {
    const x = ss * a(2, 33333, w / ss);
    const y = ss * a(1, 33333, h / ss);
    return one(pen().poly(0, 0, w, 0, w - (y * w) / h, y, x, y, x, h - (x * h) / w, 0, h));
  },
  corner: ({ w, h, ss, a }) => {
    const x = ss * a(2, 50000, w / ss);
    const y = h - ss * a(1, 50000, h / ss);
    return one(pen().poly(0, 0, x, 0, x, y, w, y, w, h, 0, h), box(0, y, w, h));
  },
  diagStripe: ({ w, h, a }) => one(pen().poly(0, h * a(1, 50000, 1), w * a(1, 50000, 1), 0, w, 0, 0, h)),
  plus: ({ w, h, ss, a }) => {
    const x = ss * a(1, 25000, 0.5);
    return one(pen().poly(0, x, x, x, x, 0, w - x, 0, w - x, x, w, x, w, h - x, w - x, h - x, w - x, h, x, h, x, h - x, 0, h - x), box(0, x, w, h - x));
  },
  can: ({ w, h, ss, a }) => {
    const y = (ss * a(1, 25000, h / ss / 2)) / 2;
    const body = () => pen().m(0, y).a(w / 2, y, 180, -180).l(w, h - y).a(w / 2, y, 0, 180).z();
    return { parts: [part(body()), part(pen().ellipse(w / 2, y, w / 2, y), -0.4)], rect: box(0, y * 2, w, h - y) };
  },
  cube: ({ w, h, ss, a }) => {
    const y = ss * a(1, 25000, 1);
    return {
      parts: [part(pen().poly(0, y, w - y, y, w - y, h, 0, h)), part(pen().poly(0, y, y, 0, w, 0, w - y, y), -0.2), part(pen().poly(w - y, y, w, 0, w, h - y, w - y, h), 0.2)],
      rect: box(0, y, w - y, h),
    };
  },
  bevel: ({ w, h, ss, a }) => {
    const x = ss * a(1, 12500, 0.5);
    const [r, b] = [w - x, h - x];
    return {
      parts: [
        part(pen().poly(x, x, r, x, r, b, x, b)), part(pen().poly(0, 0, w, 0, r, x, x, x), -0.2), part(pen().poly(0, h, x, b, r, b, w, h), 0.2),
        part(pen().poly(0, 0, x, x, x, b, 0, h), -0.4), part(pen().poly(w, 0, w, h, r, b, r, x), 0.4),
      ],
      rect: box(x, x, r, b),
    };
  },
  foldedCorner: ({ w, h, ss, a }) => {
    const d = ss * a(1, 16667, 0.5);
    const [x, y] = [w - d, h - d];
    return { parts: [part(pen().poly(0, 0, w, 0, w, y, x, h, 0, h)), part(pen().poly(x, h, x + d / 5, y + d / 5, w, y), 0.2)], rect: box(0, 0, w, y) };
  },
  smileyFace: ({ w, h, raw }) => {
    const d = (h * raw(1, 4653)) / 100000;
    const y = (h * 16515) / 21600;
    const [ex, ey] = [(w * 1125) / 21600, (h * 1125) / 21600];
    return {
      parts: [
        part(pen().ellipse(w / 2, h / 2, w / 2, h / 2)),
        part(pen().ellipse((w * 7340) / 21600, (h * 7570) / 21600, ex, ey).ellipse((w * 14260) / 21600, (h * 7570) / 21600, ex, ey), 0.2),
        stroked(pen().m((w * 4969) / 21600, y - d).q(w / 2, y + d * 3, (w * 16640) / 21600, y - d)),
      ],
      rect: ellipseRect(w, h),
    };
  },
  heart: ({ w, h }) => one(pen().m(w / 2, h / 4).c(w * 0.70833, -h / 3, w * 1.52083, h / 4, w / 2, h).c(-w * 0.52083, h / 4, w * 0.29167, -h / 3, w / 2, h / 4).z(), box(w / 6, h / 4, (w * 5) / 6, (h * 2) / 3)),
  lightningBolt: flow(21600, 8472, 0, 12860, 6080, 11050, 6797, 16577, 12007, 14767, 12877, 21600, 21600, 10012, 14915, 12222, 13987, 5022, 9705, 7602, 8382, 0, 3890),
  sun: ({ w, h, a }) => {
    const g0 = 0.5 - Math.max(0.125, a(1, 25000, 0.46875));
    const x = [0.5 - g0 * 0.92389, 0.5 - g0 * 0.38269].map((v) => v * 0.75);
    const [g10, g11] = x;
    const [g12, g13, g14] = [g10 + 0.03662, g11 + 0.03662, g11 + 0.125];
    const p = pen();
    const ray = (...v: number[]) => p.poly(...v.map((k, i) => k * (i % 2 ? h : w)));
    const [o1, o2] = [18436 / 21600, 3163 / 21600];
    ray(1, 0.5, 1 - g10, 1 - g14, 1 - g10, g14);
    ray(o1, o2, 1 - g12, g13, 1 - g13, g12);
    ray(0.5, 0, 1 - g14, g10, g14, g10);
    ray(o2, o2, g13, g12, g12, g13);
    ray(0, 0.5, g10, g14, g10, 1 - g14);
    ray(o2, o1, g12, 1 - g13, g13, 1 - g12);
    ray(0.5, 1, g14, 1 - g10, 1 - g14, 1 - g10);
    ray(o1, o1, 1 - g13, 1 - g12, 1 - g12, 1 - g13);
    return one(p.ellipse(w / 2, h / 2, w * g0, h * g0));
  },
  moon: ({ w, h, a }) => {
    const x = a(1, 50000, 0.875);
    // The inner edge is the circle through both tips and the thickest point, drawn square and then stretched.
    const r = ((1 - x) ** 2 + 0.25) / (2 * (1 - x));
    const ang = Math.asin(Math.min(1, 0.5 / r)) / DEG;
    const half = 1 - x > r ? 180 - ang : ang;
    return one(pen().m(1, 1).a(1, 0.5, 90, 180).a(r, r, 180 + half, -half * 2).z().stretch(w, h), box(w * x * 0.4, h * 0.2, w * x, h * 0.8));
  },
  cloud: ({ w, h }) => one(cloud(w, h), box(w * 0.138, h * 0.151, w * 0.793, h * 0.835)),
  cloudCallout: ({ w, h, ss, raw }) => {
    const [dx, dy] = [(w * raw(1, -20833)) / 100000, (h * raw(2, 62500)) / 100000];
    const len = Math.hypot(dx, dy) || 1;
    const p = [part(cloud(w, h))];
    // Three bubbles from the cloud's edge to the tip.
    const edge = 1 / Math.max(0.01, Math.hypot(dx / (w / 2), dy / (h / 2)));
    const gap = Math.max(0, 1 - edge);
    for (const [at, r] of [[0.28, 1800], [0.68, 1200], [1, 600]]) {
      const k = edge + gap * at;
      const rad = (ss * r) / 21600;
      const back = at === 1 ? rad / len : 0;
      p.push(part(pen().ellipse(w / 2 + dx * (k - back), h / 2 + dy * (k - back), rad, rad)));
    }
    return { parts: p, rect: box(w * 0.138, h * 0.151, w * 0.793, h * 0.835) };
  },
  leftBracket: bracket,
  rightBracket: mirror(bracket, 'x'),
  leftBrace: brace,
  rightBrace: mirror(brace, 'x'),
  bracketPair: ({ w, h, ss, a, raw }) => {
    const r = ss * a(1, 16667, 0.5);
    return pair({ parts: [stroked(pen().m(r, h).a(r, r, 90, 90).l(0, r).a(r, r, 180, 90))] }, w, h, raw(1, 16667) ? r : 0);
  },
  bracePair: ({ w, h, ss, a }) => {
    const r = ss * a(1, 8333, 0.25);
    return pair({ parts: [stroked(pen().m(r * 2, h).a(r, r, 90, 90).l(r, h / 2 + r).a(r, r, 0, -90).a(r, r, 90, -90).l(r, r).a(r, r, 180, 90))] }, w, h, r);
  },

  rightArrow,
  leftArrow: mirror(rightArrow, 'x'),
  downArrow: swap(rightArrow),
  upArrow: mirror(swap(rightArrow), 'y'),
  leftRightArrow,
  upDownArrow: swap(leftRightArrow),
  notchedRightArrow: ({ w, h, ss, a }) => {
    const dy = (h * a(1, 50000, 1)) / 2;
    const dx = ss * a(2, 50000, w / ss);
    const c = h / 2;
    const x = (dy * dx) / c;
    return one(pen().poly(0, c - dy, w - dx, c - dy, w - dx, 0, w, c, w - dx, h, w - dx, c + dy, 0, c + dy, x, c), box(x, c - dy, w - dx + x, c + dy));
  },
  stripedRightArrow: ({ w, h, ss, a }) => {
    const dy = (h * a(1, 50000, 1)) / 2;
    const dx = ss * a(2, 50000, w / ss);
    const c = h / 2;
    const p = pen();
    for (const [l, r] of [[0, 1 / 32], [1 / 16, 1 / 8]]) p.poly(ss * l, c - dy, ss * r, c - dy, ss * r, c + dy, ss * l, c + dy);
    const x = (ss * 5) / 32;
    return one(p.poly(x, c - dy, w - dx, c - dy, w - dx, 0, w, c, w - dx, h, w - dx, c + dy, x, c + dy), box(x, c - dy, w - dx + (dy * dx) / c, c + dy));
  },
  homePlate: ({ w, h, ss, a }) => {
    const x = w - ss * a(1, 50000, w / ss);
    return one(pen().poly(0, 0, x, 0, w, h / 2, x, h, 0, h), box(0, 0, (x + w) / 2, h));
  },
  chevron: ({ w, h, ss, a }) => {
    const x = ss * a(1, 50000, w / ss);
    return one(pen().poly(0, 0, w - x, 0, w, h / 2, w - x, h, 0, h, x, h / 2), w - x > x ? box(x, 0, w - x, h) : box(0, 0, w, h));
  },
  rightArrowCallout,
  leftArrowCallout: mirror(rightArrowCallout, 'x'),
  downArrowCallout: swap(rightArrowCallout),
  upArrowCallout: mirror(swap(rightArrowCallout), 'y'),
  leftRightArrowCallout,
  upDownArrowCallout: swap(leftRightArrowCallout),
  curvedRightArrow,
  curvedLeftArrow: mirror(curvedRightArrow, 'x'),
  curvedDownArrow: swap(curvedRightArrow),
  curvedUpArrow: mirror(swap(curvedRightArrow), 'y'),
  circularArrow: circularArrow(1),
  leftRightCircularArrow: circularArrow(1),
  leftCircularArrow: circularArrow(-1),
  bentArrow: ({ w, h, ss, a }) => {
    const aw = ss * a(2, 25000, 0.5);
    const th = Math.min(aw * 2, ss * a(1, 25000));
    const x4 = w - ss * a(3, 25000, 0.5);
    const d = aw - th / 2;
    const r = Math.min(ss * a(4, 43750), x4, h - d);
    const r2 = Math.max(0, r - th);
    return one(pen().m(0, h).l(0, d + r).a(r, r, 180, 90).l(x4, d, x4, 0, w, aw, x4, aw * 2, x4, d + th, th + r2, d + th).a(r2, r2, 270, -90).l(th, h).z());
  },
  uturnArrow: ({ w, h, ss, a }) => {
    const aw = ss * a(2, 25000, 0.25);
    const th = Math.min(aw * 2, ss * a(1, 25000));
    const y5 = h * a(5, 75000, 1);
    const y4 = Math.max(0, y5 - ss * a(3, 25000));
    const d = aw - th / 2;
    const x9 = w - d;
    const r = Math.min(ss * a(4, 43750), x9 / 2, y4);
    const r2 = Math.max(0, r - th);
    const x7 = x9 - th;
    return one(pen().m(0, h).l(0, r).a(r, r, 180, 90).l(x9 - r, 0).a(r, r, 270, 90).l(x9, y4, w, y4, w - aw, y5, w - aw * 2, y4, x7, y4, x7, th + r2).a(r2, r2, 0, -90).l(th + r2, th).a(r2, r2, 270, -90).l(th, h).z());
  },
  leftUpArrow: ({ w, h, ss, a }) => {
    const aw = ss * a(2, 25000, 0.5);
    const d = Math.min(aw, (ss * a(1, 25000)) / 2);
    const x1 = Math.min(ss * a(3, 25000), ss - aw * 2);
    const [x, y] = [w - aw, h - aw];
    return one(pen().poly(0, y, x1, y - aw, x1, y - d, x - d, y - d, x - d, x1, x - aw, x1, x, 0, w, x1, x + d, x1, x + d, y + d, x1, y + d, x1, h), box(x1 / 2, y - d, x + d, y + d));
  },
  bentUpArrow: ({ w, h, ss, a }) => {
    const aw = ss * a(2, 25000, 0.5);
    const th = ss * a(1, 25000, 0.5);
    const y1 = ss * a(3, 25000, 0.5);
    const x = w - aw;
    return one(pen().poly(0, h - th, x - th / 2, h - th, x - th / 2, y1, x - aw, y1, x, 0, w, y1, x + th / 2, y1, x + th / 2, h, 0, h), box(0, h - th, x + th / 2, h));
  },
  leftRightUpArrow: ({ w, h, ss, a }) => {
    const aw = ss * a(2, 25000, 0.5);
    const d = Math.min(aw, (ss * a(1, 25000)) / 2);
    const x1 = ss * a(3, 25000, 0.5);
    const [c, y] = [w / 2, h - aw];
    return one(pen().poly(0, y, x1, y - aw, x1, y - d, c - d, y - d, c - d, x1, c - aw, x1, c, 0, c + aw, x1, c + d, x1, c + d, y - d, w - x1, y - d, w - x1, y - aw, w, y, w - x1, h, w - x1, y + d, x1, y + d, x1, h), box(x1 / 2, y - d, w - x1 / 2, y + d));
  },
  quadArrow: ({ w, h, ss, a }) => {
    const aw = ss * a(2, 22500, 0.5);
    const d = Math.min(aw, (ss * a(1, 22500)) / 2);
    const x = ss * a(3, 22500, 0.5);
    const [cx, cy] = [w / 2, h / 2];
    return one(
      pen().poly(
        0, cy, x, cy - aw, x, cy - d, cx - d, cy - d, cx - d, x, cx - aw, x, cx, 0, cx + aw, x, cx + d, x, cx + d, cy - d, w - x, cy - d, w - x, cy - aw,
        w, cy, w - x, cy + aw, w - x, cy + d, cx + d, cy + d, cx + d, h - x, cx + aw, h - x, cx, h, cx - aw, h - x, cx - d, h - x, cx - d, cy + d, x, cy + d, x, cy + aw
      ),
      box(0, cy - d, w, cy + d)
    );
  },

  mathPlus: ({ w, h, ss, a }) => {
    const d = (ss * a(1, 23520, 0.7349)) / 2;
    const [x, y, cx, cy] = [w * 0.36745, h * 0.36745, w / 2, h / 2];
    return one(pen().poly(cx - x, cy - d, cx - d, cy - d, cx - d, cy - y, cx + d, cy - y, cx + d, cy - d, cx + x, cy - d, cx + x, cy + d, cx + d, cy + d, cx + d, cy + y, cx - d, cy + y, cx - d, cy + d, cx - x, cy + d));
  },
  mathMinus: ({ w, h, a }) => {
    const [x, d] = [w * 0.13255, (h * a(1, 23520, 1)) / 2];
    return one(pen().poly(x, h / 2 - d, w - x, h / 2 - d, w - x, h / 2 + d, x, h / 2 + d));
  },
  mathEqual: ({ w, h, a }) => {
    const [x, d, g] = [w * 0.13255, h * a(1, 23520, 0.36745), (h * a(2, 11760)) / 2];
    const bar = (y: number) => [x, y, w - x, y, w - x, y + d, x, y + d];
    return one(pen().poly(...bar(h / 2 - g - d)).poly(...bar(h / 2 + g)));
  },
  mathNotEqual: ({ w, h, a, raw }) => {
    const [x, d, g] = [w * 0.13255, h * a(1, 23520, 0.36745), (h * a(3, 11760)) / 2];
    const bar = (y: number) => [x, y, w - x, y, w - x, y + d, x, y + d];
    const lean = (h / 2) / Math.tan((raw(2, 6600000) / 60000) * DEG);
    const slash = pen().poly(w / 2 + lean - d / 2, h, w / 2 - lean - d / 2, 0, w / 2 - lean + d / 2, 0, w / 2 + lean + d / 2, h);
    return { parts: [part(pen().poly(...bar(h / 2 - g - d)).poly(...bar(h / 2 + g))), part(slash)] };
  },
  mathDivide: ({ w, h, a }) => {
    const [x, d, g, r] = [w * 0.13255, (h * a(1, 23520)) / 2, h * a(2, 5880), h * a(3, 11760)];
    const p = pen().poly(x, h / 2 - d, w - x, h / 2 - d, w - x, h / 2 + d, x, h / 2 + d);
    return one(p.ellipse(w / 2, h / 2 - d - g - r, r, r).ellipse(w / 2, h / 2 + d + g + r, r, r));
  },
  mathMultiply: ({ w, h, ss, a }) => {
    const t = (ss * a(1, 23520, 0.51965)) / 2;
    const ang = Math.atan2(h, w);
    const len = Math.hypot(w, h) * 0.259825;
    const [c, s] = [Math.cos(ang), Math.sin(ang)];
    const [cx, cy] = [w / 2, h / 2];
    // Each arm's end corners, then the notch where it meets the next arm.
    const arm = (ux: number, uy: number, side: number) => [cx + ux * len - uy * t * side, cy + uy * len + ux * t * side];
    return one(
      pen().poly(
        ...arm(c, -s, -1), ...arm(c, -s, 1), cx + t / s, cy, ...arm(c, s, -1), ...arm(c, s, 1), cx, cy + t / c,
        ...arm(-c, s, -1), ...arm(-c, s, 1), cx - t / s, cy, ...arm(-c, -s, -1), ...arm(-c, -s, 1), cx, cy - t / c
      )
    );
  },

  flowChartAlternateProcess: ({ w, h, ss }) => one(corners(w, h, [ss / 6, ss / 6, ss / 6, ss / 6])),
  flowChartTerminator: ({ w, h }) => one(pen().m((w * 3475) / 21600, 0).l((w * 18125) / 21600, 0).a((w * 3475) / 21600, h / 2, 270, 180).l((w * 3475) / 21600, h).a((w * 3475) / 21600, h / 2, 90, 180).z(), box(w * 0.047, h * 0.146, w * 0.953, h * 0.854)),
  flowChartInputOutput: ({ w, h }) => one(pen().poly(0, h, w / 5, 0, w, 0, (w * 4) / 5, h), box(w / 5, 0, (w * 4) / 5, h)),
  flowChartPredefinedProcess: ({ w, h }) => ({ parts: [part(pen().poly(0, 0, w, 0, w, h, 0, h)), stroked(pen().m(w / 8, 0).l(w / 8, h).m((w * 7) / 8, 0).l((w * 7) / 8, h))], rect: box(w / 8, 0, (w * 7) / 8, h) }),
  flowChartInternalStorage: ({ w, h }) => ({ parts: [part(pen().poly(0, 0, w, 0, w, h, 0, h)), stroked(pen().m(w / 8, 0).l(w / 8, h).m(0, h / 8).l(w, h / 8))], rect: box(w / 8, h / 8, w, h) }),
  flowChartDocument: ({ w, h }) => one(pen().m(0, 0).l(w, 0, w, h * 0.80194).c(w / 2, h * 0.80194, w / 2, h * 1.1075, 0, h * 0.93389).z(), box(0, 0, w, h * 0.80194)),
  flowChartMultidocument: ({ w, h }) => {
    const [x, y] = [w / 21600, h / 21600];
    return {
      parts: [
        part(pen().poly(2972 * x, 0, 21600 * x, 0, 21600 * x, 14392 * y, 20000 * x, 14467 * y, 20000 * x, 1815 * y, 2972 * x, 1815 * y)),
        part(pen().poly(1532 * x, 1815 * y, 20000 * x, 1815 * y, 20000 * x, 16252 * y, 18595 * x, 16352 * y, 18595 * x, 3675 * y, 1532 * x, 3675 * y)),
        part(pen().m(0, 3675 * y).l(18595 * x, 3675 * y, 18595 * x, 18022 * y).c(9298 * x, 18022 * y, 9298 * x, 23542 * y, 0, 20782 * y).z()),
      ],
      rect: box(0, 3675 * y, 18595 * x, 18022 * y),
    };
  },
  flowChartPreparation: ({ w, h }) => one(pen().poly(0, h / 2, w / 5, 0, (w * 4) / 5, 0, w, h / 2, (w * 4) / 5, h, w / 5, h), box(w / 5, 0, (w * 4) / 5, h)),
  flowChartManualInput: ({ w, h }) => one(pen().poly(0, h / 5, w, 0, w, h, 0, h), box(0, h / 5, w, h)),
  flowChartManualOperation: ({ w, h }) => one(pen().poly(0, 0, w, 0, (w * 4) / 5, h, w / 5, h), box(w / 5, 0, (w * 4) / 5, h)),
  flowChartOffpageConnector: ({ w, h }) => one(pen().poly(0, 0, w, 0, w, h * 0.8, w / 2, h, 0, h * 0.8), box(0, 0, w, h * 0.8)),
  flowChartPunchedCard: ({ w, h }) => one(pen().poly(0, h / 5, w / 5, 0, w, 0, w, h, 0, h), box(0, h / 5, w, h)),
  flowChartPunchedTape: ({ w, h }) => one(pen().m(0, h / 10).a(w / 4, h / 10, 180, -180).a(w / 4, h / 10, 180, 180).l(w, h * 0.9).a(w / 4, h / 10, 0, -180).a(w / 4, h / 10, 0, 180).z(), box(0, h / 5, w, h * 0.8)),
  flowChartSummingJunction: ({ w, h }) => ({ parts: [part(pen().ellipse(w / 2, h / 2, w / 2, h / 2)), stroked(pen().m(w * 0.14645, h * 0.14645).l(w * 0.85355, h * 0.85355).m(w * 0.85355, h * 0.14645).l(w * 0.14645, h * 0.85355))], rect: ellipseRect(w, h) }),
  flowChartOr: ({ w, h }) => ({ parts: [part(pen().ellipse(w / 2, h / 2, w / 2, h / 2)), stroked(pen().m(w / 2, 0).l(w / 2, h).m(0, h / 2).l(w, h / 2))], rect: ellipseRect(w, h) }),
  flowChartCollate: ({ w, h }) => one(pen().poly(0, 0, w, 0, w / 2, h / 2, w, h, 0, h, w / 2, h / 2), box(w / 4, h / 4, (w * 3) / 4, (h * 3) / 4)),
  flowChartSort: ({ w, h }) => ({ parts: [part(pen().poly(0, h / 2, w / 2, 0, w, h / 2, w / 2, h)), stroked(pen().m(0, h / 2).l(w, h / 2))], rect: box(w / 4, h / 4, (w * 3) / 4, (h * 3) / 4) }),
  flowChartExtract: ({ w, h }) => one(pen().poly(0, h, w / 2, 0, w, h), box(w / 4, h / 2, (w * 3) / 4, h)),
  flowChartMerge: ({ w, h }) => one(pen().poly(0, 0, w, 0, w / 2, h), box(w / 4, 0, (w * 3) / 4, h / 2)),
  flowChartOnlineStorage: ({ w, h }) => one(pen().m(w / 6, 0).l(w, 0).a(w / 6, h / 2, 270, -180).l(w / 6, h).a(w / 6, h / 2, 90, 180).z(), box(w / 6, 0, (w * 5) / 6, h)),
  flowChartDelay: ({ w, h }) => one(pen().m(0, 0).l(w / 2, 0).a(w / 2, h / 2, 270, 180).l(0, h).z(), box(0, h * 0.146, w * 0.854, h * 0.854)),
  flowChartMagneticTape: ({ w, h }) => one(pen().m(w / 2, h).a(w / 2, h / 2, 90, 315).l(w, h * 0.854, w, h).z(), ellipseRect(w, h)),
  flowChartMagneticDisk: ({ w, h }) => ({
    parts: [part(pen().m(0, h / 6).a(w / 2, h / 6, 180, 180).l(w, (h * 5) / 6).a(w / 2, h / 6, 0, 180).z()), stroked(pen().m(w, h / 6).a(w / 2, h / 6, 0, 180))],
    rect: box(0, h / 3, w, (h * 5) / 6),
  }),
  flowChartMagneticDrum: ({ w, h }) => ({
    parts: [part(pen().m(w / 6, 0).l((w * 5) / 6, 0).a(w / 6, h / 2, 270, 180).l(w / 6, h).a(w / 6, h / 2, 90, 180).z()), stroked(pen().m((w * 5) / 6, h).a(w / 6, h / 2, 90, 180))],
    rect: box(w / 6, 0, (w * 2) / 3, h),
  }),
  flowChartDisplay: ({ w, h }) => one(pen().m(0, h / 2).l(w / 6, 0, (w * 5) / 6, 0).a(w / 6, h / 2, 270, 180).l(w / 6, h).z(), box(w / 6, 0, (w * 5) / 6, h)),
  flowChartOfflineStorage: ({ w, h }) => ({ parts: [part(pen().poly(0, 0, w, 0, w / 2, h)), stroked(pen().m(w * 0.4, h * 0.8).l(w * 0.6, h * 0.8))], rect: box(w / 4, 0, (w * 3) / 4, h / 2) }),

  star4: star(4, 12500),
  star5: star(5, 19098, 1.05146, 1.10557),
  star6: star(6, 28868, 1.1547),
  star7: star(7, 34601, 1.02572, 1.0521),
  star8: star(8, 37500),
  star10: star(10, 42533, 1.05146),
  star12: star(12, 37500),
  star16: star(16, 37500),
  star24: star(24, 37500),
  star32: star(32, 37500),
  irregularSeal1: flow(21600, 10800, 5800, 14522, 0, 14155, 5325, 18380, 4457, 16702, 7315, 21097, 8137, 17607, 10475, 21600, 13290, 16837, 12942, 18145, 18095, 14020, 14457, 13247, 19737, 10532, 14935, 8485, 21600, 7715, 15627, 4762, 17617, 5667, 13937, 135, 14587, 3722, 11775, 0, 8615, 4627, 7617, 370, 2295, 7312, 6320, 8352, 2295),
  irregularSeal2: flow(21600, 11462, 4342, 14790, 0, 14525, 5777, 18007, 3172, 16380, 6532, 21600, 6645, 16985, 9402, 18270, 11290, 16380, 12310, 18877, 15632, 14640, 14350, 14942, 17370, 12180, 15935, 11612, 18842, 9872, 17370, 8700, 19712, 7527, 18125, 4917, 21600, 4805, 18240, 1285, 17825, 3330, 15370, 0, 12877, 3935, 11592, 1172, 8270, 5372, 7817, 4502, 3625, 8550, 6382, 9722, 1887),
  ribbon,
  ribbon2: mirror(ribbon, 'y'),
  ellipseRibbon: ribbon,
  ellipseRibbon2: mirror(ribbon, 'y'),
  verticalScroll,
  horizontalScroll: swap(verticalScroll),
  wave: wave(1, 12500),
  doubleWave: wave(2, 6250),
  leftRightRibbon: ({ w, h, ss, a }) => {
    const y = (h * a(3, 16667, 0.33333)) / 2;
    const half = (h * a(1, 50000, 1)) / 2;
    const x = ss * a(2, 50000, w / ss / 2);
    // Two arrow halves, the right one lower, joined by the fold in the middle.
    const c = (h - y) / 2;
    const [t, b] = [c - half * 0.7, c + half * 0.7];
    return {
      parts: [part(pen().poly(0, c, x, 0, x, t, w / 2 + w / 32, t, w / 2 + w / 32, b, x, b, x, h - y)), part(pen().poly(w, c + y, w - x, y, w - x, t + y, w / 2 - w / 32, t + y, w / 2 - w / 32, b + y, w - x, b + y, w - x, h))],
      rect: box(x / 2, t, w - x / 2, b + y),
    };
  },
  nonIsoscelesTrapezoid: ({ w, h, ss, a }) => one(pen().poly(0, h, ss * a(1, 25000, w / ss / 2), 0, w - ss * a(2, 25000, w / ss / 2), 0, w, h)),
  pieWedge: ({ w, h }) => one(pen().m(0, h).a(w, h, 180, 90).l(w, h).z(), box(w * 0.29289, h * 0.29289, w, h)),
  funnel: ({ w, h }) => {
    const [rx, ry] = [w / 2, h / 4];
    const m = Math.min(w, h) / 20;
    return one(pen().m(0, ry).a(rx, ry, 180, 180).l(w * 0.625, h * 0.93).a(w / 8, h / 16, 0, 180).z().ellipse(rx, ry, rx - m, ry - m));
  },
  swooshArrow: ({ w, h, a, ss }) => {
    const [th, ah] = [h * a(1, 25000, 0.75), ss * a(2, 16667)];
    const top = h * 0.1;
    return one(pen().m(0, h).q(w * 0.25, h * 0.35, w - ah, top).l(w - ah * 1.15, 0, w, top + th * 0.6, w - ah * 0.75, th + top * 2.2, w - ah * 0.85, th + top).q(w * 0.3, h * 0.5, 0, h).z());
  },
  quadArrowCallout: ({ w, h, ss, a }) => {
    const d1 = ss * a(2, 18515, 0.5);
    const d2 = Math.min(d1, (ss * a(1, 18515)) / 2);
    const ah = ss * a(3, 18515, 0.5);
    const [cx, cy] = [w / 2, h / 2];
    const [bx, by] = [(w * a(4, 48123, 1)) / 2, (h * a(4, 48123, 1)) / 2];
    const quarter = (sx: number, sy: number): number[][] => [[cx + sx * bx, cy + sy * d2], [cx + sx * bx, cy + sy * by], [cx + sx * d2, cy + sy * by], [cx + sx * d2, cy + sy * (cy - ah)], [cx + sx * d1, cy + sy * (cy - ah)]];
    const side = (sx: number, sy: number): number[][] => [[cx + sx * (cx - ah), cy + sy * d1], [cx + sx * (cx - ah), cy + sy * d2]];
    const pts = [
      [0, cy], ...side(-1, -1), ...quarter(-1, -1), [cx, 0], ...quarter(1, -1).reverse(), ...side(1, -1).reverse(),
      [w, cy], ...side(1, 1), ...quarter(1, 1), [cx, h], ...quarter(-1, 1).reverse(), ...side(-1, 1).reverse(),
    ];
    return one(pen().poly(...pts.flat()), box(cx - bx, cy - by, cx + bx, cy + by));
  },
  cornerTabs: ({ w, h }) => {
    const d = Math.hypot(w, h) / 20;
    return one(pen().poly(0, 0, d, 0, 0, d).poly(w - d, 0, w, 0, w, d).poly(0, h - d, d, h, 0, h).poly(w, h - d, w, h, w - d, h));
  },
  squareTabs: ({ w, h }) => {
    const d = Math.hypot(w, h) / 20;
    const p = pen();
    for (const [x, y] of [[0, 0], [w - d, 0], [0, h - d], [w - d, h - d]]) p.poly(x, y, x + d, y, x + d, y + d, x, y + d);
    return one(p);
  },
  plaqueTabs: ({ w, h }) => {
    const d = Math.hypot(w, h) / 20;
    return one(pen().m(0, 0).l(d, 0).a(d, d, 0, 90).z().m(w, 0).l(w, d).a(d, d, 90, 90).z().m(0, h).l(0, h - d).a(d, d, 270, 90).z().m(w, h).l(w - d, h).a(d, d, 180, 90).z());
  },
  chartX: ({ w, h }) => ({ parts: [filled(pen().poly(0, 0, w, 0, w, h, 0, h)), stroked(pen().m(0, 0).l(w, h).m(w, 0).l(0, h))] }),
  chartStar: ({ w, h }) => ({ parts: [filled(pen().poly(0, 0, w, 0, w, h, 0, h)), stroked(pen().m(0, 0).l(w, h).m(w, 0).l(0, h).m(w / 2, 0).l(w / 2, h))] }),
  chartPlus: ({ w, h }) => ({ parts: [filled(pen().poly(0, 0, w, 0, w, h, 0, h)), stroked(pen().m(w / 2, 0).l(w / 2, h).m(0, h / 2).l(w, h / 2))] }),
  gear6: gear(6),
  gear9: gear(9),

  wedgeRectCallout: (g) => wedgeBox(g, 0),
  wedgeRoundRectCallout: (g) => wedgeBox(g, g.ss * g.a(3, 16667, 0.5)),
  wedgeEllipseCallout: ({ w, h, raw }) => {
    const [dx, dy] = [(w * raw(1, -20833)) / 100000, (h * raw(2, 62500)) / 100000];
    const ang = Math.atan2(dy * w, dx * h) / DEG;
    const r = [w / 2, h / 2] as const;
    // The gap is 11 degrees each side of the tail, in the ellipse's own angles.
    const at = (deg: number): [number, number] => [w / 2 + r[0] * Math.cos(deg * DEG), h / 2 + r[1] * Math.sin(deg * DEG)];
    const seen = (deg: number) => Math.atan2(r[1] * Math.sin(deg * DEG), r[0] * Math.cos(deg * DEG)) / DEG;
    const from = seen(ang + 11);
    const sweep = (((seen(ang - 11) - from) % 360) + 360) % 360;
    return one(pen().m(w / 2 + dx, h / 2 + dy).l(...at(ang + 11)).a(...r, from, sweep).z(), ellipseRect(w, h));
  },
  borderCallout1: lineCallout(2, true, false),
  borderCallout2: lineCallout(3, true, false),
  borderCallout3: lineCallout(4, true, false),
  callout1: lineCallout(2, false, false),
  callout2: lineCallout(3, false, false),
  callout3: lineCallout(4, false, false),
  accentCallout1: lineCallout(2, false, true),
  accentCallout2: lineCallout(3, false, true),
  accentCallout3: lineCallout(4, false, true),
  accentBorderCallout1: lineCallout(2, true, true),
  accentBorderCallout2: lineCallout(3, true, true),
  accentBorderCallout3: lineCallout(4, true, true),
};
Object.assign(PRESETS, {
  actionButtonBackPrevious: button([-1, 0, 1, -1, 1, 1]),
  actionButtonForwardNext: button([1, 0, -1, -1, -1, 1]),
  actionButtonBeginning: button([-0.5, 0, 1, -1, 1, 1], [-1, -1, -0.75, -1, -0.75, 1, -1, 1]),
  actionButtonEnd: button([0.5, 0, -1, -1, -1, 1], [1, -1, 0.75, -1, 0.75, 1, 1, 1]),
  actionButtonHome: button([-1, 0, 0, -1, 1, 0], [-0.75, 0, 0.75, 0, 0.75, 1, -0.75, 1]),
  actionButtonDocument: button([-0.75, -1, 0.25, -1, 0.75, -0.5, 0.75, 1, -0.75, 1]),
  actionButtonReturn: button([-1, -0.5, -0.5, -0.5, -0.5, 0.5, 0, 0.5, 0, -0.5, -0.25, -0.5, 0.375, -1, 1, -0.5, 0.75, -0.5, 0.75, 0.6, 0.4, 1, -0.6, 1, -1, 0.6]),
  actionButtonSound: button([-1, -0.4, -0.5, -0.4, 0.1, -1, 0.1, 1, -0.5, 0.4, -1, 0.4]),
  actionButtonMovie: button([-1, -0.45, 0.45, -0.45, 0.45, -0.2, 1, -0.45, 1, 0.45, 0.45, 0.2, 0.45, 0.45, -1, 0.45]),
});
PRESETS.flowChartConnector = PRESETS.ellipse;
PRESETS.flowChartDecision = PRESETS.diamond;

/** Lines and connectors: never filled, and the only presets that take arrow heads. */
const LINES: Record<string, (g: In) => Pen> = {
  line: ({ w, h }) => pen().m(0, 0).l(w, h),
  lineInv: ({ w, h }) => pen().m(0, h).l(w, 0),
  bentConnector2: ({ w, h }) => pen().m(0, 0).l(w, 0, w, h),
  bentConnector3: ({ w, h, raw }) => {
    const x = (w * raw(1, 50000)) / 100000;
    return pen().m(0, 0).l(x, 0, x, h, w, h);
  },
  bentConnector4: ({ w, h, raw }) => {
    const [x, y] = [(w * raw(1, 50000)) / 100000, (h * raw(2, 50000)) / 100000];
    return pen().m(0, 0).l(x, 0, x, y, w, y, w, h);
  },
  bentConnector5: ({ w, h, raw }) => {
    const [x, y, x3] = [(w * raw(1, 50000)) / 100000, (h * raw(2, 50000)) / 100000, (w * raw(3, 50000)) / 100000];
    return pen().m(0, 0).l(x, 0, x, y, x3, y, x3, h, w, h);
  },
  curvedConnector2: ({ w, h }) => pen().m(0, 0).c(w / 2, 0, w, h / 2, w, h),
  curvedConnector3: ({ w, h, raw }) => {
    const x = (w * raw(1, 50000)) / 100000;
    return pen().m(0, 0).c(x / 2, 0, x, h / 4, x, h / 2).c(x, (h * 3) / 4, (w + x) / 2, h, w, h);
  },
  curvedConnector4: ({ w, h, raw }) => {
    const [x, y] = [(w * raw(1, 50000)) / 100000, (h * raw(2, 50000)) / 100000];
    const x3 = (w + x) / 2;
    return pen().m(0, 0).c(x / 2, 0, x, y / 4, x, y / 2).c(x, (y * 3) / 4, (x + x3) / 2, y, x3, y).c((x3 + w) / 2, y, w, (h + y) / 2, w, h);
  },
  curvedConnector5: ({ w, h, raw }) => {
    const [x, y, x3] = [(w * raw(1, 50000)) / 100000, (h * raw(2, 50000)) / 100000, (w * raw(3, 50000)) / 100000];
    const m = (x + x3) / 2;
    return pen().m(0, 0).c(x / 2, 0, x, y / 4, x, y / 2).c(x, (y * 3) / 4, (x + m) / 2, y, m, y).c((m + x3) / 2, y, x3, (y * 3 + h) / 4, x3, (h + y) / 2).c(x3, (h * 3 + y) / 4, (x3 + w) / 2, h, w, h);
  },
};
LINES.straightConnector1 = LINES.line;

/* ------------------------------------------------------------------ custom shapes */

/** The value of a custom shape's formula (half the width: multiply w by 1, divide by 2); angles are in 1/60000 degree. */
function formula(text: string, num: (v: string) => number): number {
  const [op, ...args] = text.trim().split(/\s+/);
  const [x, y, z] = args.map(num);
  const rad = (v: number) => (v / 60000) * DEG;
  switch (op) {
    case '*/': return z ? (x * y) / z : 0;
    case '+-': return x + y - z;
    case '+/': return z ? (x + y) / z : 0;
    case '?:': return x > 0 ? y : z;
    case 'abs': return Math.abs(x);
    case 'at2': return (Math.atan2(y, x) / DEG) * 60000;
    case 'cat2': return x * Math.cos(Math.atan2(z, y));
    case 'sat2': return x * Math.sin(Math.atan2(z, y));
    case 'cos': return x * Math.cos(rad(y));
    case 'sin': return x * Math.sin(rad(y));
    case 'tan': return x * Math.tan(rad(y));
    case 'max': return Math.max(x, y);
    case 'min': return Math.min(x, y);
    case 'mod': return Math.hypot(x, y, z);
    case 'pin': return Math.max(x, Math.min(z, y));
    case 'sqrt': return Math.sqrt(Math.max(0, x));
    default: return x;
  }
}

const SHADES: Record<string, number> = { darken: 0.4, darkenLess: 0.2, lighten: -0.4, lightenLess: -0.2 };

function customGeometry(cust: XmlElement, w: number, h: number, ext: XmlElement | undefined): Geometry | null {
  // Formulas are in the shape's own size, which a group may have stretched since.
  const W = Number(ext?.attrs.cx) || w * 12700;
  const H = Number(ext?.attrs.cy) || h * 12700;
  const ss = Math.min(W, H);
  const names: Record<string, number> = { l: 0, t: 0, r: W, b: H, w: W, h: H, hc: W / 2, vc: H / 2, ss, ls: Math.max(W, H), cd2: 10800000, cd4: 5400000, cd8: 2700000, '3cd4': 16200000, '3cd8': 8100000, '5cd8': 13500000, '7cd8': 18900000 };
  for (const n of [2, 3, 4, 5, 6, 8, 10, 12, 16, 32]) {
    names[`wd${n}`] = W / n;
    names[`hd${n}`] = H / n;
    names[`ssd${n}`] = ss / n;
  }
  const num = (v: string | undefined) => {
    if (v === undefined) return 0;
    const own = names[v];
    return own !== undefined ? own : Number(v) || 0;
  };
  for (const list of ['avLst', 'gdLst']) for (const gd of children(child(cust, list), 'gd')) if (gd.attrs.name) names[gd.attrs.name] = formula(gd.attrs.fmla ?? '', num);
  const parts: Part[] = [];
  for (const p of children(child(cust, 'pathLst'), 'path')) {
    const kx = w / (Number(p.attrs.w) || W);
    const ky = h / (Number(p.attrs.h) || H);
    const own = pen();
    for (const cmd of elements(p)) {
      const pts = children(cmd, 'pt').flatMap((pt) => [num(pt.attrs.x), num(pt.attrs.y)]);
      const kind = local(cmd.name);
      if (kind === 'close') own.z();
      else if (kind === 'arcTo') own.a(num(cmd.attrs.wR), num(cmd.attrs.hR), num(cmd.attrs.stAng) / 60000, num(cmd.attrs.swAng) / 60000);
      else if (!pts.length) continue;
      else if (kind === 'moveTo') own.m(pts[0], pts[1]);
      else if (kind === 'lnTo') own.l(...pts);
      else if (kind === 'cubicBezTo' && pts.length === 6) own.c(...pts);
      else if (kind === 'quadBezTo' && pts.length === 4) own.q(...pts);
    }
    if (!own.steps.length) continue;
    parts.push({
      steps: own.steps.map((s) => ({ ...s, pts: s.pts.map((v, i) => v * (i % 2 ? ky : kx)) })),
      fill: p.attrs.fill !== 'none',
      stroke: !/^(0|false)$/.test(p.attrs.stroke ?? ''),
      shade: SHADES[p.attrs.fill ?? ''] ?? 0,
    });
  }
  if (!parts.length) return null;
  const r = child(cust, 'rect');
  const rect = r ? box((num(r.attrs.l) * w) / W, (num(r.attrs.t) * h) / H, (num(r.attrs.r) * w) / W, (num(r.attrs.b) * h) / H) : undefined;
  return { parts, rect: rect && rect.r > rect.l && rect.b > rect.t ? rect : undefined };
}

/* ------------------------------------------------------------------ what the converters use */

const presetOf = (spPr: XmlElement | undefined) => path(spPr, 'prstGeom')?.attrs.prst ?? 'rect';

const isLine = (spPr: XmlElement | undefined) => !child(spPr, 'custGeom') && presetOf(spPr) in LINES;

function geometryOf(spPr: XmlElement | undefined, w: number, h: number): Geometry | null {
  const cust = child(spPr, 'custGeom');
  if (cust) return customGeometry(cust, w, h, path(spPr, 'xfrm', 'ext'));
  const name = presetOf(spPr);
  const guides = children(path(spPr, 'prstGeom', 'avLst'), 'gd');
  const raw = (i: number, d: number) => {
    const gd = guides.find((g) => g.attrs.name === `adj${i}` || (i === 1 && g.attrs.name === 'adj'));
    const v = Number(/val\s+(-?[\d.]+)/.exec(gd?.attrs.fmla ?? '')?.[1]);
    return Number.isFinite(v) ? v : d;
  };
  const input: In = { w, h, ss: Math.max(0.01, Math.min(w, h)), raw, a: (i, d, max = Infinity) => Math.max(0, Math.min(max, raw(i, d) / 100000)) };
  if (name in LINES) return { parts: [stroked(LINES[name](input))] };
  return w > 0 && h > 0 ? (PRESETS[name]?.(input) ?? null) : null;
}

const toPath = (steps: Step[], k = 1) => steps.map((s) => `${s.op}${s.pts.map((v) => n2(v * k)).join(' ')}`).join('');

/** The outline of a shape as an SVG path (`k` scales it, for CSS that only takes pixels), or null for a plain rectangle. */
export function shapePath(spPr: XmlElement | undefined, w: number, h: number, k = 1): string | null {
  const g = geometryOf(spPr, w, h);
  if (!g) return null;
  const outline = g.parts.filter((p) => p.fill);
  return (outline.length ? outline : g.parts).map((p) => toPath(p.steps, k)).join('');
}

/** Where a shape's text goes, before its margins: the square inside a circle, the shaft of an arrow. */
export function shapeTextRect(spPr: XmlElement | undefined, w: number, h: number): TextRect {
  return geometryOf(spPr, w, h)?.rect ?? box(0, 0, w, h);
}

/** An arrow head: its kind, and its width and length in line widths. */
export type LineEnd = { type: string; w: number; len: number };
/** `dash` is Office's name for the pattern, or true for plain dashes. `color` may be any SVG paint. */
export type Stroke = { color: string; width: number; dash?: boolean | string; head?: boolean | LineEnd; tail?: boolean | LineEnd; cap?: string; join?: string } | null;

const DASHES: Record<string, number[]> = {
  dot: [1, 3], dash: [4, 3], lgDash: [8, 3], dashDot: [4, 3, 1, 3], lgDashDot: [8, 3, 1, 3], lgDashDotDot: [8, 3, 1, 3, 1, 3],
  sysDash: [3, 1], sysDot: [1, 1], sysDashDot: [3, 1, 1, 1], sysDashDotDot: [3, 1, 1, 1, 1, 1],
};

/** Round and square ends stick out of a dash in a browser; Office counts them in its length. */
function strokeAttrs(s: NonNullable<Stroke>) {
  const dash = s.dash && s.dash !== 'solid' ? (DASHES[String(s.dash)] ?? DASHES.dash) : null;
  return ` stroke="${s.color}" stroke-width="${n2(s.width)}"${dash ? ` stroke-dasharray="${dash.map((v, i) => n2((v + (!s.cap ? 0 : i % 2 ? 1 : -0.98)) * s.width)).join(' ')}"` : ''}${s.cap ? ` stroke-linecap="${s.cap}"` : ''} stroke-linejoin="${s.join ?? 'round'}"`;
}

/** Draws the arrow head at one end of an open path and pulls the line back so it does not poke through the tip. */
function arrowHead(steps: Step[], end: 'head' | 'tail', kind: boolean | LineEnd, stroke: NonNullable<Stroke>): string {
  const e: LineEnd = kind === true || !kind ? { type: 'triangle', w: 3, len: 3 } : kind;
  const at = end === 'head' ? 0 : steps.length - 1;
  const tipAt = steps[at].pts;
  const near = end === 'head' ? steps[1] : steps[at];
  if (!near || near.op === 'Z' || steps[at].op === 'Z') return '';
  const [x, y] = tipAt.slice(-2);
  // The point the line comes from: the nearest control point of a curve, or the other end of a straight line.
  const before = end === 'head' ? near.pts : [...steps[at - 1].pts.slice(-2), ...near.pts.slice(0, -2)];
  let from: number[] = [];
  const order = [];
  for (let i = 0; i + 1 < before.length; i += 2) order.push([before[i], before[i + 1]]);
  if (end === 'tail') order.reverse();
  for (const p of order) if (!from.length && Math.hypot(p[0] - x, p[1] - y) > 0.01) from = p;
  if (!from.length) return '';
  const d = Math.hypot(x - from[0], y - from[1]);
  const [ux, uy] = [(x - from[0]) / d, (y - from[1]) / d];
  // Heads of thin lines keep a readable size, as in Office.
  const base = Math.max(stroke.width, 2 * Math.min(1, stroke.width / 0.75));
  const len = base * e.len;
  const half = (base * e.w) / 2;
  const p = (along: number, side: number) => `${n2(x - ux * along - uy * side)} ${n2(y - uy * along + ux * side)}`;
  const pull = (by: number) => {
    const room = Math.min(by, d * 0.98);
    const moved = [x - ux * room, y - uy * room];
    tipAt.splice(-2, 2, ...moved);
  };
  const solid = (shape: string) => `<path d="${shape}" fill="${stroke.color}"/>`;
  switch (e.type) {
    case 'oval': return solid(`M${p(0, half)}A${n2(half)} ${n2(half)} 0 1 1 ${p(0, -half)}A${n2(half)} ${n2(half)} 0 1 1 ${p(0, half)}Z`);
    case 'diamond': return solid(`M${p(-len / 2, 0)}L${p(0, half)}L${p(len / 2, 0)}L${p(0, -half)}Z`);
    case 'arrow':
      return `<path d="M${p(len, half)}L${p(0, 0)}L${p(len, -half)}" fill="none" stroke="${stroke.color}" stroke-width="${n2(stroke.width)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'stealth':
      pull(len * 0.6);
      return solid(`M${p(0, 0)}L${p(len, half)}L${p(len * 0.6, 0)}L${p(len, -half)}Z`);
    default:
      pull(len * 0.9);
      return solid(`M${p(0, 0)}L${p(len, half)}L${p(len, -half)}Z`);
  }
}

/**
 * A shape's fill and outline as an SVG that fills its box. Empty when there is nothing to draw. `defs` holds the
 * gradients or patterns that `fill` or the outline's colour point to.
 */
export function shapeSvg(spPr: XmlElement | undefined, w: number, h: number, fill: string | null, stroke: Stroke, defs = ''): string {
  const line = isLine(spPr);
  if ((!fill || line) && !stroke) return '';
  const g = geometryOf(spPr, w, h) ?? { parts: [part(pen().poly(0, 0, w, 0, w, h, 0, h))] };
  const out: string[] = [];
  for (const p of g.parts) {
    const paint = p.fill && !line ? fill : null;
    const edge = p.stroke ? stroke : null;
    if (!paint && !edge) continue;
    const open = p.steps.length > 1 && p.steps[p.steps.length - 1].op !== 'Z';
    const steps = open ? p.steps.map((s) => ({ ...s, pts: [...s.pts] })) : p.steps;
    let ends = '';
    if (edge && open && edge.head) ends += arrowHead(steps, 'head', edge.head, edge);
    if (edge && open && edge.tail) ends += arrowHead(steps, 'tail', edge.tail, edge);
    const d = toPath(steps);
    if (paint) {
      const shape = open && edge ? toPath(p.steps) : d;
      out.push(`<path d="${shape}" fill="${paint}" fill-rule="evenodd"${edge && !p.shade && !ends ? strokeAttrs(edge) : ''}/>`);
      if (p.shade) out.push(`<path d="${shape}" fill="${p.shade > 0 ? '#000' : '#fff'}" fill-opacity="${Math.abs(p.shade)}" fill-rule="evenodd"${edge && !ends ? strokeAttrs(edge) : ''}/>`);
    }
    if (edge && (!paint || ends)) out.push(`<path d="${d}" fill="none"${strokeAttrs(edge)}/>${ends}`);
  }
  if (!out.length) return '';
  const W = Math.max(w, 0.1);
  const H = Math.max(h, 0.1);
  return `<svg viewBox="0 0 ${n2(W)} ${n2(H)}" preserveAspectRatio="none" style="position:absolute;left:0;top:0;width:${n2(W)}pt;height:${n2(H)}pt;max-width:none;overflow:visible">${defs ? `<defs>${defs}</defs>` : ''}${out.join('')}</svg>`;
}

/**
 * A picture filling a w × h box, showing only the part inside its crop (`a:srcRect`, in 1/1000 %; negative
 * values add empty space).
 */
export function croppedImage(uri: string, w: number, h: number, srcRect: XmlElement | undefined, radius = ''): string {
  return cropBox(uri, w, h, { l: fraction(srcRect, 'l'), t: fraction(srcRect, 't'), r: fraction(srcRect, 'r'), b: fraction(srcRect, 'b') }, radius);
}

/** A side of a:srcRect or a:fillRect as a fraction of the picture or box. */
export function fraction(rect: XmlElement | undefined, side: string) {
  const v = rect?.attrs[side];
  return v ? (v.endsWith('%') ? parseFloat(v) / 100 : Number(v) / 100000) || 0 : 0;
}

export function cropBox(uri: string, w: number, h: number, c: { l: number; t: number; r: number; b: number }, radius = ''): string {
  const vw = 1 - c.l - c.r;
  const vh = 1 - c.t - c.b;
  const img = (iw: number, ih: number, x: number, y: number) =>
    `<img src="${uri}" alt="" style="position:absolute;left:${n2(x)}pt;top:${n2(y)}pt;width:${n2(iw)}pt;height:${n2(ih)}pt;max-width:none;max-height:none;margin:0">`;
  if (vw <= 0.001 || vh <= 0.001) return img(w, h, 0, 0);
  if (!c.l && !c.t && !c.r && !c.b && !radius) return img(w, h, 0, 0);
  const iw = w / vw;
  const ih = h / vh;
  return `<span style="position:absolute;left:0;top:0;width:${n2(w)}pt;height:${n2(h)}pt;overflow:hidden;${radius}">${img(iw, ih, -c.l * iw, -c.t * ih)}</span>`;
}

/** Rotation and mirroring of an `a:xfrm`. */
export function xfrmTransform(x: XmlElement | undefined) {
  if (!x) return '';
  const rot = Number(x.attrs.rot ?? 0) / 60000;
  const flips = `${/^(1|true)$/.test(x.attrs.flipH ?? '') ? ' scaleX(-1)' : ''}${/^(1|true)$/.test(x.attrs.flipV ?? '') ? ' scaleY(-1)' : ''}`;
  return rot || flips ? `transform:${rot ? `rotate(${n2(rot)}deg)` : ''}${flips};` : '';
}
