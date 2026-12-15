import { Skia, type Transforms3d } from '@shopify/react-native-skia';

import { degToRad, handleWorld, type Box, type Geo, type HandleKind } from '@/lib/canvas/geometry';

/** Screen sizes, in px: they are divided by the zoom to get mm. */
export const HANDLE_PX = 7;
export const HIT_PX = 24;
export const KNOB_PX = 30;
/** A finger is ~40 px wide: touches this close to an element still count as on it. */
export const SLOP_PX = 14;
export const SNAP_PX = 7;

export const MODE_NONE = 0;
export const MODE_MOVE = 1;
export const MODE_RESIZE = 2;
export const MODE_ROTATE = 3;
export const MODE_VIEW = 4;
export const MODE_DRAW = 5;

export function boxOf(el: { x: number; y: number; w: number; h: number; rot: number }): Box {
  return { x: el.x, y: el.y, w: el.w, h: el.h, rot: el.rot };
}

export function toGeo(el: { id: string; x: number; y: number; w: number; h: number; rot: number; locked?: boolean }): Geo {
  return { id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, rot: el.rot, locked: !!el.locked };
}

/** The element's own transform: its box's centre, turned, with the origin at its top-left. */
export function staticTransform(b: Box): Transforms3d {
  return [
    { translateX: b.x + b.w / 2 },
    { translateY: b.y + b.h / 2 },
    { rotate: (b.rot * Math.PI) / 180 },
    { translateX: -b.w / 2 },
    { translateY: -b.h / 2 },
  ];
}

/** While a gesture is running: stretch the element (laid out at w × h) into the live box. */
export function previewTransform(w: number, h: number, b: Box): Transforms3d {
  'worklet';
  return [
    { translateX: b.x + b.w / 2 },
    { translateY: b.y + b.h / 2 },
    { rotate: degToRad(b.rot) },
    { translateX: -b.w / 2 },
    { translateY: -b.h / 2 },
    { scaleX: w > 0 ? b.w / w : 1 },
    { scaleY: h > 0 ? b.h / h : 1 },
  ];
}

export function viewTransform(x: number, y: number, s: number): Transforms3d {
  'worklet';
  return [{ translateX: x }, { translateY: y }, { scale: s }];
}

const KNOBS: HandleKind[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

/** The selection frame (a path to stroke) and its handles (circles to fill). */
export function outlinePath(b: Box, vs: number, on: boolean) {
  'worklet';
  const path = Skia.PathBuilder.Make();
  if (!on) return path.detach();
  const nw = handleWorld(b, 'nw', 0);
  const ne = handleWorld(b, 'ne', 0);
  const se = handleWorld(b, 'se', 0);
  const sw = handleWorld(b, 'sw', 0);
  path.moveTo(nw.x, nw.y);
  path.lineTo(ne.x, ne.y);
  path.lineTo(se.x, se.y);
  path.lineTo(sw.x, sw.y);
  path.close();
  const n = handleWorld(b, 'n', 0);
  const knob = handleWorld(b, 'rot', KNOB_PX / vs);
  path.moveTo(n.x, n.y);
  path.lineTo(knob.x, knob.y);
  return path.detach();
}

export function knobsPath(b: Box, vs: number, on: boolean, sides = true) {
  'worklet';
  const path = Skia.PathBuilder.Make();
  if (!on) return path.detach();
  const r = HANDLE_PX / vs;
  const reach = (HIT_PX / vs) * 3;
  for (let i = 0; i < KNOBS.length; i += 1) {
    const kind = KNOBS[i];
    if (!sides && (kind === 'n' || kind === 's' || kind === 'e' || kind === 'w')) continue;
    // Matches hitHandle: thin boxes have no side handles (they would cover the body).
    if ((kind === 'n' || kind === 's') && b.h < reach) continue;
    if ((kind === 'e' || kind === 'w') && b.w < reach) continue;
    const p = handleWorld(b, kind, 0);
    path.addCircle(p.x, p.y, r);
  }
  const knob = handleWorld(b, 'rot', KNOB_PX / vs);
  path.addCircle(knob.x, knob.y, r * 1.25);
  return path.detach();
}

export function guidesPath(vx: number[], hy: number[], w: number, h: number) {
  'worklet';
  const path = Skia.PathBuilder.Make();
  for (let i = 0; i < vx.length; i += 1) {
    path.moveTo(vx[i], -4);
    path.lineTo(vx[i], h + 4);
  }
  for (let i = 0; i < hy.length; i += 1) {
    path.moveTo(-4, hy[i]);
    path.lineTo(w + 4, hy[i]);
  }
  return path.detach();
}

/** The stroke being drawn, smoothed through the midpoints of its samples. */
export function livePenPath(points: number[]) {
  'worklet';
  const path = Skia.PathBuilder.Make();
  if (points.length < 2) return path.detach();
  path.moveTo(points[0], points[1]);
  if (points.length < 4) {
    path.lineTo(points[0] + 0.01, points[1] + 0.01);
    return path.detach();
  }
  for (let i = 2; i < points.length - 2; i += 2) {
    path.quadTo(points[i], points[i + 1], (points[i] + points[i + 2]) / 2, (points[i + 1] + points[i + 3]) / 2);
  }
  path.lineTo(points[points.length - 2], points[points.length - 1]);
  return path.detach();
}

export function geoById(geos: Geo[], id: string): Geo | null {
  'worklet';
  for (let i = 0; i < geos.length; i += 1) if (geos[i].id === id) return geos[i];
  return null;
}
