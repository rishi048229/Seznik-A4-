import { escapeHtml } from '@/lib/documents/html';

import { colorOf } from './pptx';
import { attr, child, children, descendants, elements, local, path, textOf, type XmlElement } from './xml';

/**
 * Everyday Excel charts (columns, bars, lines, areas, scatter, pies) drawn as a simple SVG from the numbers saved
 * with the chart. A plain drawing, not Excel's: no 3-D, effects, trend lines or second axes.
 */

type Series = { name: string; values: (number | null)[]; labels: string[]; xs?: (number | null)[]; color: string; points: Map<number, string>; kind: string };
type Lookup = (ref: string) => (string | number)[] | null;

const n1 = (v: number) => String(Math.round(v * 10) / 10);

function cached(holder: XmlElement | undefined, look: Lookup): (string | number)[] {
  const cache = descendants(holder, 'numCache')[0] ?? descendants(holder, 'strCache')[0] ?? descendants(holder, 'numLit')[0] ?? descendants(holder, 'strLit')[0] ?? descendants(holder, 'lvl')[0];
  const points = children(cache, 'pt');
  if (!points.length) return look(textOf(descendants(holder, 'f')[0]).trim()) ?? [];
  const numeric = /^num/.test(local(cache.name));
  const out: (string | number)[] = [];
  for (const p of points) {
    const v = textOf(child(p, 'v'));
    out[Number(p.attrs.idx ?? 0)] = numeric ? Number(v) : v;
  }
  return Array.from(out, (v) => v ?? '');
}

function ticks(min: number, max: number) {
  const span = max - min || 1;
  const raw = span / 5;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  const list: number[] = [];
  for (let v = Math.floor(min / step) * step; v <= max + step * 0.999; v += step) list.push(Number(v.toPrecision(12)));
  return list;
}

/** null when the chart is of another kind, or its numbers are not in the file. */
export function chartSvg(root: XmlElement, theme: Record<string, string>, look: Lookup, label: (v: number, code: string) => string): ((w: number, h: number, k: number) => string) | null {
  const chart = descendants(root, 'chart')[0];
  const plot = child(chart, 'plotArea');
  const colors = { theme, clrMap: {} };
  const series: Series[] = [];
  let stacked = '';
  let across = false;
  let hole = false;
  let format = 'General';
  for (const group of elements(plot)) {
    const kind = local(group.name).replace(/3D/, '').replace(/Chart$/, '');
    if (!/Chart$/.test(local(group.name))) continue;
    if (!/^(bar|line|area|pie|doughnut|scatter)$/.test(kind)) return null;
    if (kind === 'bar' && attr(child(group, 'barDir'), 'val') === 'bar') across = true;
    if (kind === 'doughnut') hole = true;
    const grouping = attr(child(group, 'grouping'), 'val') ?? '';
    if (/tacked/.test(grouping)) stacked = grouping;
    for (const s of children(group, 'ser')) {
      const n = series.length;
      const auto = `#${theme[`accent${(n % 6) + 1}`] ?? '4472C4'}`;
      const sp = child(s, 'spPr');
      const own = colorOf(child(sp, 'solidFill'), colors) ?? colorOf(path(sp, 'ln', 'solidFill'), colors);
      const points = new Map<number, string>();
      for (const d of children(s, 'dPt')) {
        const c = colorOf(path(d, 'spPr', 'solidFill'), colors);
        if (c) points.set(Number(attr(child(d, 'idx'), 'val') ?? 0), c);
      }
      const num = (v: string | number) => (v === '' || Number.isNaN(Number(v)) ? null : Number(v));
      const values = cached(child(s, 'val') ?? child(s, 'yVal'), look).map(num);
      if (!values.length) return null;
      const code = textOf(descendants(child(s, 'val') ?? child(s, 'yVal'), 'formatCode')[0]);
      if (code) format = code;
      const names = cached(child(s, 'tx'), look);
      const cat = cached(child(s, 'cat') ?? child(s, 'xVal'), look);
      const dates = textOf(descendants(child(s, 'cat'), 'formatCode')[0]);
      series.push({ name: String(names[0] ?? textOf(path(s, 'tx', 'v')) ?? '') || `Series ${n + 1}`, values, labels: values.map((_, i) => (typeof cat[i] === 'number' && dates ? label(cat[i] as number, dates) : String(cat[i] ?? i + 1))), xs: kind === 'scatter' ? cat.map(num) : undefined, color: own ?? auto, points, kind });
    }
  }
  if (!series.length) return null;
  const round = series[0].kind === 'pie' || series[0].kind === 'doughnut';
  const titleText = descendants(child(chart, 'title'), 't').map(textOf).join('').trim();
  const title = titleText || (child(chart, 'title') && series.length === 1 ? series[0].name : '');
  const legend = !!child(chart, 'legend');

  return (w, h, k) => {
    const size = Math.max(5, 9 * k);
    const text = (x: number, y: number, s: string, anchor = 'middle', scale = 1, bold = false) => `<text x="${n1(x)}" y="${n1(y)}" font-size="${n1(size * scale)}" text-anchor="${anchor}"${bold ? ' font-weight="700"' : ''} fill="#333">${escapeHtml(s)}</text>`;
    const wide = (s: string) => s.length * size * 0.52;
    const clip = (s: string, room: number) => (wide(s) > room ? `${s.slice(0, Math.max(1, Math.floor(room / (size * 0.52)) - 1))}…` : s);
    let out = `<rect x="0.5" y="0.5" width="${n1(w - 1)}" height="${n1(h - 1)}" fill="#fff" stroke="#bbb" stroke-width="0.75"/>`;
    let top = size;
    if (title) {
      out += text(w / 2, size * 1.9, clip(title, w * 0.85), 'middle', 1.3, true);
      top = size * 2.9;
    }
    const sliceColor = (i: number) => series[0].points.get(i) ?? `#${theme[`accent${(i % 6) + 1}`] ?? '4472C4'}`;
    const keys = legend ? (round ? series[0].labels.map((l, i) => ({ l, c: sliceColor(i) })) : series.map((s) => ({ l: s.name, c: s.color }))) : [];
    let bottom = h - size * 0.8;
    if (keys.length) {
      // Legend under the plot, in as many lines as it needs.
      const lines: { l: string; c: string }[][] = [[]];
      let x = 0;
      for (const key of keys.slice(0, 24)) {
        const need = wide(clip(key.l, w * 0.4)) + size * 2.2;
        if (x + need > w * 0.94 && lines[lines.length - 1].length) {
          lines.push([]);
          x = 0;
        }
        lines[lines.length - 1].push(key);
        x += need;
      }
      lines.reverse().forEach((items) => {
        let at = (w - items.reduce((s, key) => s + wide(clip(key.l, w * 0.4)) + size * 2.2, 0)) / 2;
        for (const key of items) {
          const l = clip(key.l, w * 0.4);
          out += `<rect x="${n1(at)}" y="${n1(bottom - size * 0.7)}" width="${n1(size * 0.7)}" height="${n1(size * 0.7)}" fill="${key.c}"/>${text(at + size, bottom, l, 'start')}`;
          at += wide(l) + size * 2.2;
        }
        bottom -= size * 1.4;
      });
      bottom -= size * 0.3;
    }
    const svg = (inside: string) => `<svg viewBox="0 0 ${n1(w)} ${n1(h)}" style="position:absolute;left:0;top:0;width:${n1(w)}pt;height:${n1(h)}pt;max-width:none;font-family:Calibri,Carlito,'Segoe UI',Roboto,sans-serif">${inside}</svg>`;

    if (round) {
      const values = series[0].values.map((v) => Math.max(0, v ?? 0));
      const total = values.reduce((s, v) => s + v, 0) || 1;
      const r = Math.max(4, Math.min(w * 0.42, (bottom - top) / 2 - size * 0.4));
      const cx = w / 2;
      const cy = (top + bottom) / 2;
      let a = -Math.PI / 2;
      values.forEach((v, i) => {
        const b = a + (v / total) * Math.PI * 2;
        const p = (t: number) => `${n1(cx + r * Math.cos(t))} ${n1(cy + r * Math.sin(t))}`;
        const m = (a + b) / 2;
        // Two arcs, so one slice of 100 % still draws.
        if (v) out += `<path d="M${n1(cx)} ${n1(cy)}L${p(a)}A${n1(r)} ${n1(r)} 0 0 1 ${p(m)}A${n1(r)} ${n1(r)} 0 0 1 ${p(b)}Z" fill="${sliceColor(i)}" stroke="#fff" stroke-width="0.75"/>`;
        a = b;
      });
      if (hole) out += `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(r * 0.5)}" fill="#fff"/>`;
      return svg(out);
    }

    const count = Math.max(...series.map((s) => s.values.length));
    const percent = stacked === 'percentStacked';
    const totals = Array.from({ length: count }, (_, i) => series.reduce((s, x) => s + Math.abs(x.values[i] ?? 0), 0) || 1);
    const value = (s: Series, i: number) => (percent ? (s.values[i] ?? 0) / totals[i] : (s.values[i] ?? 0));
    let min = 0;
    let max = 0;
    if (stacked) {
      for (let i = 0; i < count; i += 1) {
        max = Math.max(max, series.reduce((s, x) => s + Math.max(0, value(x, i)), 0));
        min = Math.min(min, series.reduce((s, x) => s + Math.min(0, value(x, i)), 0));
      }
    } else for (const s of series) for (const v of s.values) if (v !== null) [min, max] = [Math.min(min, v), Math.max(max, v)];
    const marks = ticks(min, percent ? 0.999 : max);
    const names = marks.map((v) => (percent ? `${Math.round(v * 100)}%` : label(v, format)));
    const lo = marks[0];
    const hi = marks[marks.length - 1] || 1;
    const labels = series.find((s) => s.values.length === count)!.labels;
    const side = Math.min(w * 0.3, (across ? Math.max(...labels.map(wide)) : Math.max(...names.map(wide))) + size);
    const box = { l: side + size * 0.3, r: w - size * 1.2, t: top + size * 0.3, b: bottom - size * 1.7 };
    /** Along the values, and along the categories. */
    const vPos = (v: number) => (across ? box.l + ((v - lo) / (hi - lo)) * (box.r - box.l) : box.b - ((v - lo) / (hi - lo)) * (box.b - box.t));
    const slot = (across ? box.b - box.t : box.r - box.l) / count;
    // Excel counts the bars of a sideways chart from the bottom.
    const cPos = (i: number) => (across ? box.b - slot * (i + 0.5) : box.l + slot * (i + 0.5));
    marks.forEach((v, i) => {
      const p = n1(vPos(v));
      out += across ? `<path d="M${p} ${n1(box.t)}V${n1(box.b)}" stroke="#d9d9d9" stroke-width="0.6"/>${text(vPos(v), box.b + size * 1.2, names[i])}` : `<path d="M${n1(box.l)} ${p}H${n1(box.r)}" stroke="#d9d9d9" stroke-width="0.6"/>${text(box.l - size * 0.4, vPos(v) + size * 0.35, names[i], 'end')}`;
    });
    const scatter = series.some((s) => s.xs);
    const xs = scatter ? series.flatMap((s) => s.xs ?? []).filter((v): v is number => v !== null) : [];
    const xMarks = xs.length ? ticks(Math.min(0, ...xs), Math.max(...xs)) : [];
    const xPos = (v: number) => box.l + ((v - xMarks[0]) / (xMarks[xMarks.length - 1] - xMarks[0] || 1)) * (box.r - box.l);
    if (xMarks.length) for (const v of xMarks) out += text(xPos(v), box.b + size * 1.2, label(v, 'General'));
    else {
      const every = across ? Math.ceil((size * 1.1) / slot) : Math.ceil(Math.min(Math.max(...labels.map(wide)) + size * 0.5, size * 9) / slot);
      labels.forEach((l, i) => {
        if (i % every) return;
        out += across ? text(box.l - size * 0.4, cPos(i) + size * 0.35, clip(l, side), 'end') : text(cPos(i), box.b + size * 1.2, clip(l, slot * every));
      });
    }
    const bars = series.filter((s) => s.kind === 'bar');
    const up = Array(count).fill(0) as number[];
    const down = Array(count).fill(0) as number[];
    for (const s of series) {
      if (s.kind === 'bar') {
        const lane = stacked ? 0 : bars.indexOf(s);
        const thick = (slot * 0.68) / (stacked ? 1 : bars.length);
        s.values.forEach((v, i) => {
          if (v === null) return;
          const x = value(s, i);
          const base = stacked ? (x < 0 ? down[i] : up[i]) : 0;
          if (stacked) (x < 0 ? down : up)[i] += x;
          const [a, b] = [vPos(base), vPos(base + x)].sort((p, q) => p - q);
          const c = across ? cPos(i) + slot * 0.34 - thick * (lane + 1) : cPos(i) - slot * 0.34 + thick * lane;
          const fill = s.points.get(i) ?? s.color;
          out += across ? `<rect x="${n1(a)}" y="${n1(c)}" width="${n1(b - a)}" height="${n1(thick)}" fill="${fill}"/>` : `<rect x="${n1(c)}" y="${n1(a)}" width="${n1(thick)}" height="${n1(b - a)}" fill="${fill}"/>`;
        });
        continue;
      }
      const dots: [number, number][] = [];
      const floor: string[] = [];
      s.values.forEach((v, i) => {
        if (v === null) return;
        const x = s.xs ? s.xs[i] : null;
        const base = stacked ? up[i] : 0;
        if (stacked) up[i] += value(s, i);
        floor.unshift(`${n1(cPos(i))} ${n1(vPos(base))}`);
        dots.push([s.xs ? xPos(x ?? i + 1) : cPos(i), vPos(base + value(s, i))]);
      });
      const line = dots.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L');
      if (s.kind === 'area' && dots.length) out += `<path d="M${line}L${floor.join('L')}Z" fill="${s.color}"${stacked ? '' : ' fill-opacity="0.75"'}/>`;
      else if (s.kind === 'line') out += `<path d="M${line}" fill="none" stroke="${s.color}" stroke-width="${n1(2 * k)}"/>`;
      if (s.kind === 'scatter' || (s.kind === 'line' && dots.length < 25)) out += dots.map(([x, y]) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(2.4 * k)}" fill="${s.color}"/>`).join('');
    }
    out += across ? `<path d="M${n1(vPos(0))} ${n1(box.t)}V${n1(box.b)}" stroke="#888" stroke-width="0.75"/>` : `<path d="M${n1(box.l)} ${n1(vPos(0))}H${n1(box.r)}" stroke="#888" stroke-width="0.75"/>`;
    return svg(out);
  };
}
