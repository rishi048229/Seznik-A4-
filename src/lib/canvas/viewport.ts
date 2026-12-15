/**
 * Keeping the page where the user put it. When the bottom panel changes height (tray ↔ inspector)
 * the canvas gets smaller or bigger; the view must not jump or re-fit, it only moves enough to keep
 * the selected element visible, and goes back to where it was when the space comes back.
 * Pure maths (screen px, mm): no React, no gesture code.
 */
export type View = { s: number; x: number; y: number };
export type Stage = { w: number; h: number };
export type Rect = { x: number; y: number; w: number; h: number; rot: number };

/** The element's bounding box in mm, rotation included. */
export function aabb(box: Rect) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const a = (box.rot * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  const hw = (box.w * c + box.h * s) / 2;
  const hh = (box.w * s + box.h * c) / 2;
  return { x0: cx - hw, y0: cy - hh, x1: cx + hw, y1: cy + hh };
}

/**
 * The smallest move of the view that brings the box fully on screen (keeping `pad` px around it).
 * A box bigger than the stage is aligned to its top-left. Returns the same view when it is visible.
 */
export function revealBox(view: View, stage: Stage, box: Rect, pad = 16): View {
  const b = aabb(box);
  let { x, y } = view;
  const left = b.x0 * view.s + x;
  const right = b.x1 * view.s + x;
  const top = b.y0 * view.s + y;
  const bottom = b.y1 * view.s + y;
  const room = { w: stage.w - pad * 2, h: stage.h - pad * 2 };
  if (right - left > room.w) x += pad - left;
  else if (left < pad) x += pad - left;
  else if (right > stage.w - pad) x += stage.w - pad - right;
  if (bottom - top > room.h) y += pad - top;
  else if (top < pad) y += pad - top;
  else if (bottom > stage.h - pad) y += stage.h - pad - bottom;
  return { s: view.s, x, y };
}

export function sameView(a: View, b: View, eps = 0.75) {
  return Math.abs(a.s - b.s) < 0.002 && Math.abs(a.x - b.x) < eps && Math.abs(a.y - b.y) < eps;
}

/** Keeps the page from being lost: at least a corner's worth of it stays on screen. */
export function clampView(view: View, stage: Stage, page: { w: number; h: number }, keep = 60): View {
  const pw = page.w * view.s;
  const ph = page.h * view.s;
  const x = Math.min(stage.w - keep, Math.max(keep - pw, view.x));
  const y = Math.min(stage.h - keep, Math.max(keep - ph, view.y));
  return { s: view.s, x, y };
}
