/**
 * Hit-testing, handles, resizing and snapping, in mm. Every function here is a top-level worklet:
 * the gestures run them on the UI thread. (Helpers declared inside a worklet get hoisted by the
 * React Compiler and crash, so keep it this way.)
 */
export type Geo = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  locked: boolean;
  /** Hollow element: only this many mm either side of its outline count as a hit (0 or missing = solid). */
  band?: number;
  /** The outline is an ellipse, not the box. */
  oval?: boolean;
};
export type Box = { x: number; y: number; w: number; h: number; rot: number };
export type HandleKind = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rot' | '';

export const MIN_SIZE_MM = 3;
export const ROT_HANDLE_PX = 26;

export function degToRad(deg: number) {
  'worklet';
  return (deg * Math.PI) / 180;
}

/** A world point expressed in the box's own unrotated frame, relative to its centre. */
export function toBoxFrame(box: Box, px: number, py: number) {
  'worklet';
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const a = degToRad(-box.rot);
  const dx = px - cx;
  const dy = py - cy;
  return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
}

/** A point given relative to the box centre, rotated into the world. */
export function fromBoxFrame(box: Box, lx: number, ly: number) {
  'worklet';
  const a = degToRad(box.rot);
  return {
    x: box.x + box.w / 2 + lx * Math.cos(a) - ly * Math.sin(a),
    y: box.y + box.h / 2 + lx * Math.sin(a) + ly * Math.cos(a),
  };
}

/**
 * How well the point hits one element: 0 not at all, 1 only within `slop`, 2 squarely.
 * A hollow element (a frame, an outlined box, a table's outer box) is hit only on its outline,
 * so whatever sits inside it stays clickable.
 */
export function geoHit(g: Geo, px: number, py: number, slop: number) {
  'worklet';
  const p = toBoxFrame(g, px, py);
  const hw = g.w / 2;
  const hh = g.h / 2;
  const ax = Math.abs(p.x);
  const ay = Math.abs(p.y);
  if (ax > hw + slop || ay > hh + slop) return 0;
  const band = g.band ?? 0;
  if (band > 0) {
    let inset = 0;
    if (g.oval) {
      const nx = p.x / Math.max(0.001, hw);
      const ny = p.y / Math.max(0.001, hh);
      inset = (1 - Math.sqrt(nx * nx + ny * ny)) * Math.min(hw, hh);
    } else {
      inset = Math.min(hw - ax, hh - ay);
    }
    if (Math.abs(inset) <= band) return 2;
    return Math.abs(inset) <= band + slop ? 1 : 0;
  }
  return ax <= hw && ay <= hh ? 2 : 1;
}

/**
 * The unlocked element under the point. Squarely-hit elements beat ones only within `slop`
 * (slop widens thin things such as lines), and among those the smallest wins, so a small
 * element on a large one is always reachable; equal sizes go to the top-most.
 */
export function hitTest(geos: Geo[], px: number, py: number, slop: number) {
  'worklet';
  let best = '';
  let bestRank = 0;
  let bestArea = 0;
  for (let i = geos.length - 1; i >= 0; i -= 1) {
    const g = geos[i];
    if (g.locked) continue;
    const rank = geoHit(g, px, py, slop);
    if (rank === 0) continue;
    // A hollow frame's "area" is its outline, so the band makes it small enough to compete fairly.
    const area = (g.band ?? 0) > 0 ? (g.w + g.h) * 2 * Math.max(0.5, g.band ?? 0) : Math.max(0.01, g.w * g.h);
    if (rank > bestRank || (rank === bestRank && area < bestArea - 1e-6)) {
      best = g.id;
      bestRank = rank;
      bestArea = area;
    }
  }
  return best;
}

/**
 * Like hitTest, but the selected element wins whenever the touch is on it (or within `slop`):
 * dragging a selected element must never grab whatever is stacked above it.
 */
export function hitTestPrefer(geos: Geo[], selId: string, px: number, py: number, slop: number) {
  'worklet';
  if (selId !== '') {
    for (let i = 0; i < geos.length; i += 1) {
      const g = geos[i];
      if (g.id !== selId || g.locked) continue;
      if (geoHit(g, px, py, slop) > 0) {
        // A large selected element gives way to a smaller one squarely under the point (text on a card).
        const other = hitTest(geos, px, py, 0);
        if (other !== '' && other !== selId) {
          for (let j = 0; j < geos.length; j += 1) {
            const o = geos[j];
            if (o.id === other && o.w * o.h < g.w * g.h * 0.5 && (g.band ?? 0) === 0) return other;
          }
        }
        return g.id;
      }
    }
  }
  return hitTest(geos, px, py, slop);
}

/** Handle positions in the world, plus the rotate knob above the top edge. */
export function handleWorld(box: Box, kind: HandleKind, knobOffset: number) {
  'worklet';
  const hw = box.w / 2;
  const hh = box.h / 2;
  let lx = 0;
  let ly = 0;
  if (kind === 'nw') { lx = -hw; ly = -hh; }
  else if (kind === 'n') { ly = -hh; }
  else if (kind === 'ne') { lx = hw; ly = -hh; }
  else if (kind === 'e') { lx = hw; }
  else if (kind === 'se') { lx = hw; ly = hh; }
  else if (kind === 's') { ly = hh; }
  else if (kind === 'sw') { lx = -hw; ly = hh; }
  else if (kind === 'w') { lx = -hw; }
  else if (kind === 'rot') { ly = -hh - knobOffset; }
  return fromBoxFrame(box, lx, ly);
}

/** Which handle the touch is on (within `radius` mm), if any. Corners win over sides. */
export function hitHandle(box: Box, px: number, py: number, radius: number, knobOffset: number, sides: boolean): HandleKind {
  'worklet';
  const order: HandleKind[] = ['rot', 'nw', 'ne', 'se', 'sw', 'n', 's', 'e', 'w'];
  for (let i = 0; i < order.length; i += 1) {
    const kind = order[i];
    if (!sides && (kind === 'n' || kind === 's' || kind === 'e' || kind === 'w')) continue;
    // On a thin box (one line of text) the side handles would cover the whole body and make it
    // impossible to drag, so they only exist on axes at least three handle-radii long.
    if ((kind === 'n' || kind === 's') && box.h < radius * 3) continue;
    if ((kind === 'e' || kind === 'w') && box.w < radius * 3) continue;
    const p = handleWorld(box, kind, knobOffset);
    const dx = p.x - px;
    const dy = p.y - py;
    if (dx * dx + dy * dy <= radius * radius) return kind;
  }
  return '';
}

/**
 * New box when a handle is dragged to the world point. Corners scale the box evenly about the
 * opposite corner (so text, photos and shapes keep their proportions); sides stretch one axis.
 */
export function resizeBox(box: Box, kind: HandleKind, px: number, py: number): Box {
  'worklet';
  const p = toBoxFrame(box, px, py);
  const hw = box.w / 2;
  const hh = box.h / 2;
  const corner = kind === 'nw' || kind === 'ne' || kind === 'se' || kind === 'sw';
  let nw = box.w;
  let nh = box.h;
  let ccx = 0;
  let ccy = 0;
  if (corner) {
    const sx = kind === 'ne' || kind === 'se' ? 1 : -1;
    const sy = kind === 'sw' || kind === 'se' ? 1 : -1;
    const ax = -sx * hw;
    const ay = -sy * hh;
    const dx = sx * box.w;
    const dy = sy * box.h;
    const dot = (p.x - ax) * dx + (p.y - ay) * dy;
    let s = dot / (dx * dx + dy * dy);
    const minS = MIN_SIZE_MM / Math.max(0.001, Math.min(box.w, box.h));
    if (s < minS) s = minS;
    nw = box.w * s;
    nh = box.h * s;
    ccx = ax + (dx * s) / 2;
    ccy = ay + (dy * s) / 2;
  } else if (kind === 'e' || kind === 'w') {
    const edge = kind === 'e' ? -hw : hw;
    const raw = kind === 'e' ? p.x - edge : edge - p.x;
    nw = Math.max(MIN_SIZE_MM, raw);
    ccx = kind === 'e' ? edge + nw / 2 : edge - nw / 2;
  } else if (kind === 'n' || kind === 's') {
    const edge = kind === 's' ? -hh : hh;
    const raw = kind === 's' ? p.y - edge : edge - p.y;
    nh = Math.max(MIN_SIZE_MM, raw);
    ccy = kind === 's' ? edge + nh / 2 : edge - nh / 2;
  }
  const c = fromBoxFrame(box, ccx, ccy);
  return { x: c.x - nw / 2, y: c.y - nh / 2, w: nw, h: nh, rot: box.rot };
}

/** The same box scaled evenly about its centre (pinch). */
export function scaleBox(box: Box, factor: number): Box {
  'worklet';
  const minF = MIN_SIZE_MM / Math.max(0.001, Math.min(box.w, box.h));
  const s = factor < minF ? minF : factor;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const nw = box.w * s;
  const nh = box.h * s;
  return { x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh, rot: box.rot };
}

/** Rotation: snaps to every 15° when within 3° of it. */
export function snapAngle(deg: number) {
  'worklet';
  let a = deg % 360;
  if (a < 0) a += 360;
  const nearest = Math.round(a / 15) * 15;
  if (Math.abs(a - nearest) <= 3) a = nearest;
  return a % 360;
}

/** Bounding box of a rotated box. */
export function aabb(box: Box) {
  'worklet';
  const a = degToRad(box.rot);
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  const w = box.w * c + box.h * s;
  const h = box.w * s + box.h * c;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

export type SnapResult = { dx: number; dy: number; vx: number[]; hy: number[] };

/**
 * Snap a moving box to the page edges and centre, to the "keep inside" line (`inset` mm in from the edges, 0 for
 * none) and to the other elements' edges and centres.
 * Returns the correction to apply and the guide lines to draw (x positions of vertical guides,
 * y positions of horizontal ones).
 */
export function snapMove(geos: Geo[], skipId: string, box: Box, pageW: number, pageH: number, threshold: number, inset = 0): SnapResult {
  'worklet';
  const b = aabb(box);
  const xs = [b.x, b.x + b.w / 2, b.x + b.w];
  const ys = [b.y, b.y + b.h / 2, b.y + b.h];
  const tx: number[] = [0, pageW / 2, pageW];
  const ty: number[] = [0, pageH / 2, pageH];
  if (inset > 0) {
    tx.push(inset, pageW - inset);
    ty.push(inset, pageH - inset);
  }
  for (let i = 0; i < geos.length; i += 1) {
    const g = geos[i];
    if (g.id === skipId) continue;
    const o = aabb(g);
    tx.push(o.x, o.x + o.w / 2, o.x + o.w);
    ty.push(o.y, o.y + o.h / 2, o.y + o.h);
  }
  let bestX = threshold + 1;
  let dx = 0;
  let bestY = threshold + 1;
  let dy = 0;
  for (let i = 0; i < xs.length; i += 1) {
    for (let j = 0; j < tx.length; j += 1) {
      const d = tx[j] - xs[i];
      if (Math.abs(d) < Math.abs(bestX)) {
        bestX = d;
        dx = d;
      }
    }
  }
  for (let i = 0; i < ys.length; i += 1) {
    for (let j = 0; j < ty.length; j += 1) {
      const d = ty[j] - ys[i];
      if (Math.abs(d) < Math.abs(bestY)) {
        bestY = d;
        dy = d;
      }
    }
  }
  const vx: number[] = [];
  const hy: number[] = [];
  if (Math.abs(bestX) <= threshold) {
    for (let i = 0; i < xs.length; i += 1) {
      for (let j = 0; j < tx.length; j += 1) {
        if (Math.abs(tx[j] - (xs[i] + dx)) < 0.01 && vx.indexOf(tx[j]) < 0) vx.push(tx[j]);
      }
    }
  } else {
    dx = 0;
  }
  if (Math.abs(bestY) <= threshold) {
    for (let i = 0; i < ys.length; i += 1) {
      for (let j = 0; j < ty.length; j += 1) {
        if (Math.abs(ty[j] - (ys[i] + dy)) < 0.01 && hy.indexOf(ty[j]) < 0) hy.push(ty[j]);
      }
    }
  } else {
    dy = 0;
  }
  return { dx, dy, vx, hy };
}

/** Fit a page into a viewport: scale (px per mm) and the offset that centres it. */
export function fitView(viewW: number, viewH: number, pageW: number, pageH: number, pad: number) {
  'worklet';
  const s = Math.max(0.05, Math.min((viewW - pad * 2) / pageW, (viewH - pad * 2) / pageH));
  return { s, x: (viewW - pageW * s) / 2, y: (viewH - pageH * s) / 2 };
}

/** Shapes drawn as outlines only (no fill) are hit on the outline; a few mm either side counts. */
const HOLLOW_MIN_MM = 12;

/** Hit-test data for an element. */
export function geoOf(el: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  locked?: boolean;
  type: string;
  kind?: string;
  fill?: string;
  strokeW?: number;
}): Geo {
  const geo: Geo = { id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, rot: el.rot, locked: !!el.locked };
  const outlineKind = el.kind === 'rect' || el.kind === 'round' || el.kind === 'ellipse';
  if (el.type === 'shape' && outlineKind && !el.fill && Math.min(el.w, el.h) >= HOLLOW_MIN_MM) {
    geo.band = Math.max(1.5, (el.strokeW ?? 0.5) / 2 + 1);
    if (el.kind === 'ellipse') geo.oval = true;
  }
  return geo;
}
