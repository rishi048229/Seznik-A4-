import type { PDFPageProxy } from 'pdfjs-dist';

import type { BBox } from '@/lib/ocr';

/**
 * What a PDF page draws besides its words: the lines of its tables, its pictures and its bullet dots, from
 * pdf.js's list of drawing commands. All places are in shown coordinates (points from the top-left).
 */

/** A straight line: `at` is its height (across) or x (down), `from`–`to` where it runs. */
export type Rule = { at: number; from: number; to: number };
export type PageShapes = { across: Rule[]; down: Rule[]; dots: BBox[]; pictures: BBox[]; fonts: string[] };
/** A ruled table: its column and row edges, and for each cell the cell its text belongs to (merged cells share one). */
export type Grid = { xs: number[]; ys: number[]; home: [number, number][][]; box: BBox };

type M = [number, number, number, number, number, number];
const mul = (a: ArrayLike<number>, b: M): M => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];

const boxOf = (points: [number, number][]): BBox => {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};

export async function readShapes(page: PDFPageProxy): Promise<PageShapes> {
  const { OPS } = await import('pdfjs-dist');
  const list = await page.getOperatorList();
  const out: PageShapes = { across: [], down: [], dots: [], pictures: [], fonts: [] };
  const fonts = new Set<string>();
  const stack: M[] = [];
  let m = page.getViewport({ scale: 1 }).transform as M;
  let inAnnotation = 0;
  const FILLS = new Set<number>([OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
  const STROKES = new Set<number>([OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
  const PICTURES = new Set<number>([OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageMaskXObject]);
  const line = (a: [number, number], b: [number, number]) => {
    const dx = Math.abs(a[0] - b[0]);
    const dy = Math.abs(a[1] - b[1]);
    if (dy < 0.8 && dx > 5) out.across.push({ at: (a[1] + b[1]) / 2, from: Math.min(a[0], b[0]), to: Math.max(a[0], b[0]) });
    else if (dx < 0.8 && dy > 5) out.down.push({ at: (a[0] + b[0]) / 2, from: Math.min(a[1], b[1]), to: Math.max(a[1], b[1]) });
  };
  for (const [i, op] of list.fnArray.entries()) {
    const args = list.argsArray[i];
    if (op === OPS.save) stack.push(m);
    else if (op === OPS.restore) m = stack.pop() ?? m;
    else if (op === OPS.transform) m = mul(args, m);
    else if (op === OPS.paintFormXObjectBegin) {
      stack.push(m);
      if (args[0]) m = mul(args[0], m);
    } else if (op === OPS.paintFormXObjectEnd) m = stack.pop() ?? m;
    else if (op === OPS.beginAnnotation) inAnnotation += 1;
    else if (op === OPS.endAnnotation) inAnnotation -= 1;
    else if (op === OPS.setFont) fonts.add(args[0]);
    else if (inAnnotation > 0) continue;
    else if (PICTURES.has(op)) {
      const at = (x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
      out.pictures.push(boxOf([at(0, 0), at(1, 0), at(0, 1), at(1, 1)]));
    } else if (op === OPS.constructPath) {
      const [paint, [path]] = args as [number, [ArrayLike<number> | null]];
      const fill = FILLS.has(paint);
      const stroke = STROKES.has(paint);
      if (!path || typeof path.length !== 'number' || (!fill && !stroke)) continue;
      const at = (k: number): [number, number] => [m[0] * path[k] + m[2] * path[k + 1] + m[4], m[1] * path[k] + m[3] * path[k + 1] + m[5]];
      let points: [number, number][] = [];
      let curved = false;
      const end = () => {
        if (points.length > 1) {
          const box = boxOf(points);
          if (curved && box.w > 1.5 && box.w < 8 && Math.abs(box.w - box.h) < 1) out.dots.push(box);
          else if (fill && !curved && Math.min(box.w, box.h) < 2.6) {
            if (box.w > box.h) line([box.x, box.y + box.h / 2], [box.x + box.w, box.y + box.h / 2]);
            else line([box.x + box.w / 2, box.y], [box.x + box.w / 2, box.y + box.h]);
          }
          if (stroke && !curved) for (let k = 1; k < points.length; k += 1) line(points[k - 1], points[k]);
        }
        points = [];
        curved = false;
      };
      // moveTo 0, lineTo 1, curveTo 2, quadraticCurveTo 3, closePath 4
      for (let k = 0; k < path.length; ) {
        const step = path[k];
        if (step === 0) {
          end();
          points = [at(k + 1)];
          k += 3;
        } else if (step === 1) {
          points.push(at(k + 1));
          k += 3;
        } else if (step === 2 || step === 3) {
          curved = true;
          points.push(at(k + (step === 2 ? 5 : 3)));
          k += step === 2 ? 7 : 5;
        } else {
          if (points.length) points.push(points[0]);
          k += 1;
        }
      }
      end();
    }
  }
  for (const id of fonts) {
    try {
      out.fonts.push(String((page.commonObjs.get(id) as { name?: string } | null)?.name ?? ''));
    } catch {
      // Not loaded: its name is not needed.
    }
  }
  out.pictures = joinStrips(out.pictures);
  return out;
}

/** Scanners and Word cut big pictures into strips; together they are one picture. */
function joinStrips(boxes: BBox[]): BBox[] {
  const out: BBox[] = [];
  for (const box of boxes) {
    const near = out.find((o) => (Math.abs(o.x - box.x) < 1 && Math.abs(o.w - box.w) < 1 && box.y < o.y + o.h + 1.5 && box.y + box.h > o.y - 1.5) || (Math.abs(o.y - box.y) < 1 && Math.abs(o.h - box.h) < 1 && box.x < o.x + o.w + 1.5 && box.x + box.w > o.x - 1.5));
    if (!near) {
      out.push({ ...box });
      continue;
    }
    const right = Math.max(near.x + near.w, box.x + box.w);
    const bottom = Math.max(near.y + near.h, box.y + box.h);
    near.x = Math.min(near.x, box.x);
    near.y = Math.min(near.y, box.y);
    near.w = right - near.x;
    near.h = bottom - near.y;
  }
  return out;
}

const NEAR = 3;

/** Pieces of one line (cell by cell, dashes) joined end to end. */
function joinRules(rules: Rule[]): Rule[] {
  const sorted = [...rules].sort((a, b) => a.at - b.at || a.from - b.from);
  const lanes: Rule[][] = [];
  for (const r of sorted) {
    const lane = lanes[lanes.length - 1];
    if (lane && r.at - lane[0].at < 1.5) lane.push(r);
    else lanes.push([r]);
  }
  return lanes.flatMap((lane) => {
    const out: Rule[] = [];
    for (const r of lane.sort((a, b) => a.from - b.from)) {
      const last = out[out.length - 1];
      if (last && r.from <= last.to + NEAR) last.to = Math.max(last.to, r.to);
      else out.push({ ...r });
    }
    return out;
  });
}

const distinct = (values: number[]) => {
  const out: number[] = [];
  for (const v of [...values].sort((a, b) => a - b)) if (!out.length || v - out[out.length - 1] > 4) out.push(v);
  return out;
};

/** The ruled tables of a page: groups of crossing lines with at least two columns and two rows. */
export function findGrids(shapes: PageShapes): Grid[] {
  const across = joinRules(shapes.across).filter((r) => r.to - r.from > 12);
  const down = joinRules(shapes.down).filter((r) => r.to - r.from > 6);
  if (across.length + down.length > 4000) return [];
  const group = Array.from({ length: across.length + down.length }, (_, i) => i);
  const root = (i: number): number => {
    let at = i;
    while (group[at] !== at) {
      group[at] = group[group[at]];
      at = group[at];
    }
    return at;
  };
  across.forEach((a, i) =>
    down.forEach((d, k) => {
      if (d.at >= a.from - NEAR && d.at <= a.to + NEAR && a.at >= d.from - NEAR && a.at <= d.to + NEAR) group[root(i)] = root(across.length + k);
    })
  );
  const sets = new Map<number, { across: Rule[]; down: Rule[] }>();
  for (let i = 0; i < group.length; i += 1) {
    const set = sets.get(root(i)) ?? { across: [], down: [] };
    if (i < across.length) set.across.push(across[i]);
    else set.down.push(down[i - across.length]);
    sets.set(root(i), set);
  }
  const grids: Grid[] = [];
  for (const set of sets.values()) {
    const xs = distinct(set.down.map((r) => r.at));
    const ys = distinct(set.across.map((r) => r.at));
    if (xs.length < 3 || ys.length < 3 || xs.length > 40) continue;
    const wall = (rules: Rule[], at: number, mid: number) => rules.some((r) => Math.abs(r.at - at) <= 4 && r.from <= mid && r.to >= mid);
    const home: [number, number][][] = [];
    for (let r = 0; r + 1 < ys.length; r += 1) {
      home.push([]);
      for (let c = 0; c + 1 < xs.length; c += 1) {
        const midY = (ys[r] + ys[r + 1]) / 2;
        const midX = (xs[c] + xs[c + 1]) / 2;
        if (c > 0 && !wall(set.down, xs[c], midY)) home[r].push(home[r][c - 1]);
        else if (r > 0 && !wall(set.across, ys[r], midX)) home[r].push(home[r - 1][c]);
        else home[r].push([r, c]);
      }
    }
    grids.push({ xs, ys, home, box: { x: xs[0], y: ys[0], w: xs[xs.length - 1] - xs[0], h: ys[ys.length - 1] - ys[0] } });
  }
  return grids;
}
