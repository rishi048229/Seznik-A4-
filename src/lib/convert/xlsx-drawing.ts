import { escapeHtml } from '@/lib/documents/html';

import { colorOf } from './pptx';

import { croppedImage, shapeSvg, xfrmTransform, type Stroke } from './shapes';
import { readRels, type Rels } from './xlsx-parts';
import { chartSvg } from './xlsx-chart';
import { fontStack } from './xlsx-html';
import type { Drawing } from './xlsx-model';
import { attr, child, children, descendants, elements, local, parseXml, path, textOf, type XmlElement } from './xml';
import { imageDataUri, type ZipFiles } from './zip';

/** Pictures, text boxes and shapes lying over a sheet, and pictures placed inside cells. */

const EMU = 12700;
const n2 = (v: number) => String(Math.round(v * 100) / 100);

export type DrawingContext = {
  files: ZipFiles;
  notes: Set<string>;
  theme: Record<string, string>;
  font: string;
  /** Points from the sheet's edge to a column or row, plus an offset inside it. */
  x: (col: number, off: number) => number;
  y: (row: number, off: number) => number;
  /** Values of a range, for charts saved without their numbers; null when it is on another sheet. */
  values: (ref: string) => (string | number)[] | null;
  label: (v: number, code: string) => string;
};

type Box = { x: number; y: number; w: number; h: number };

const emu = (el: XmlElement | undefined, name: string) => (Number(textOf(child(el, name))) || 0) / EMU;
const idx = (el: XmlElement | undefined, name: string) => Number(textOf(child(el, name))) || 0;
/** Modern files wrap newer drawings in a choice with an older version beside it. */
const plainElements = (el: XmlElement | undefined): XmlElement[] =>
  elements(el).flatMap((e) => (local(e.name) === 'AlternateContent' ? plainElements(child(e, 'Fallback') && elements(child(e, 'Fallback')).length ? child(e, 'Fallback') : child(e, 'Choice')) : [e]));

export async function readDrawings(part: string, rels: Rels, ctx: DrawingContext): Promise<Drawing[]> {
  const text = await ctx.files.text(part);
  if (!text) return [];
  const out: Drawing[] = [];
  for (const anchor of plainElements(child(parseXml(text), 'wsDr'))) {
    const kind = local(anchor.name);
    if (!/^(two|one)CellAnchor$|^absoluteAnchor$/.test(kind)) continue;
    const from = child(anchor, 'from');
    const ext = child(anchor, 'ext');
    let col = idx(from, 'col');
    let row = idx(from, 'row');
    let dx = emu(from, 'colOff');
    let dy = emu(from, 'rowOff');
    let w = Number(ext?.attrs.cx ?? 0) / EMU;
    let h = Number(ext?.attrs.cy ?? 0) / EMU;
    if (kind === 'absoluteAnchor') {
      const pos = child(anchor, 'pos');
      col = 0;
      row = 0;
      dx = Number(pos?.attrs.x ?? 0) / EMU;
      dy = Number(pos?.attrs.y ?? 0) / EMU;
      while (col < 200 && ctx.x(col + 1, 0) <= dx) col += 1;
      dx -= ctx.x(col, 0);
      while (row < 5000 && ctx.y(row + 1, 0) <= dy) row += 1;
      dy -= ctx.y(row, 0);
    }
    const to = child(anchor, 'to');
    if (kind === 'twoCellAnchor' && to) {
      w = ctx.x(idx(to, 'col'), emu(to, 'colOff')) - ctx.x(col, dx);
      h = ctx.y(idx(to, 'row'), emu(to, 'rowOff')) - ctx.y(row, dy);
    }
    const shape = plainElements(anchor).find((e) => /^(pic|sp|grpSp|cxnSp|graphicFrame)$/.test(local(e.name)));
    if (!shape || (w < 1 && h < 1)) continue;
    const html = await draw(shape, { x: 0, y: 0, w: Math.max(w, 0), h: Math.max(h, 0) }, rels, ctx);
    if (html) out.push({ row, col, dx, dy, w: Math.max(w, 1), h: Math.max(h, 1), html });
  }
  return out;
}

const hidden = (shape: XmlElement) => elements(shape).some((e) => /^nv/.test(local(e.name)) && /^(1|true)$/.test(child(e, 'cNvPr')?.attrs.hidden ?? ''));

async function draw(shape: XmlElement, box: Box, rels: Rels, ctx: DrawingContext): Promise<((k: number) => string) | null> {
  if (hidden(shape)) return null;
  const kind = local(shape.name);
  const place = (k: number, b: Box, inside: string, extra = '') => `<div style="position:absolute;left:${n2(b.x * k)}pt;top:${n2(b.y * k)}pt;width:${n2(b.w * k)}pt;height:${n2(b.h * k)}pt;${extra}">${inside}</div>`;
  const spPr = child(shape, 'spPr') ?? child(shape, 'grpSpPr');
  const xfrm = child(spPr, 'xfrm');
  // A quarter-turned picture is stored upright, around the same centre.
  const turned = Math.abs((((Number(xfrm?.attrs.rot ?? 0) / 60000) % 180) + 180) % 180 - 90) < 45;
  const b = turned && kind !== 'grpSp' ? { x: box.x + (box.w - box.h) / 2, y: box.y + (box.h - box.w) / 2, w: box.h, h: box.w } : box;

  if (kind === 'grpSp') {
    const off = child(xfrm, 'chOff')?.attrs;
    const ext = child(xfrm, 'chExt')?.attrs;
    const kx = box.w / (Number(ext?.cx) / EMU || box.w || 1);
    const ky = box.h / (Number(ext?.cy) / EMU || box.h || 1);
    const parts: ((k: number) => string)[] = [];
    for (const c of plainElements(shape)) {
      if (!/^(pic|sp|grpSp|cxnSp|graphicFrame)$/.test(local(c.name))) continue;
      const cx = path(c, local(c.name) === 'grpSp' ? 'grpSpPr' : 'spPr', 'xfrm') ?? child(c, 'xfrm');
      const v = (el: string, k: string) => Number(child(cx, el)?.attrs[k] ?? 0);
      const part = await draw(c, { x: box.x + ((v('off', 'x') - Number(off?.x ?? 0)) / EMU) * kx, y: box.y + ((v('off', 'y') - Number(off?.y ?? 0)) / EMU) * ky, w: (v('ext', 'cx') / EMU) * kx, h: (v('ext', 'cy') / EMU) * ky }, rels, ctx);
      if (part) parts.push(part);
    }
    return parts.length ? (k) => parts.map((p) => p(k)).join('') : null;
  }

  if (kind === 'graphicFrame') {
    const chart = descendants(shape, 'chart')[0];
    const target = rels[attr(chart, 'r:id') ?? attr(chart, 'id') ?? '']?.target;
    const xml = target ? await ctx.files.text(target) : null;
    const root = xml ? parseXml(xml) : undefined;
    const svg = root && chartSvg(root, ctx.theme, ctx.values, ctx.label);
    if (svg) {
      ctx.notes.add('Charts are redrawn in a simple form from their numbers. For the exact look, copy the chart in Excel and paste it as a picture.');
      return (k) => place(k, box, svg(box.w * k, box.h * k, k));
    }
    const title = descendants(descendants(root, 'title')[0], 't').map(textOf).join('').trim();
    ctx.notes.add(`${chart ? 'Some charts' : 'Some drawings'} could not be drawn: a labelled box marks their place. In Excel, copy it and paste it as a picture to print it.`);
    return (k) => place(k, box, `<span style="font:${n2(9 * k)}pt sans-serif;color:#555">${chart ? 'Chart' : 'Drawing'}${title ? `: ${escapeHtml(title)}` : ''}</span>`, 'border:0.75pt dashed #999;background:#fff;text-align:center;overflow:hidden;padding-top:6pt;');
  }

  const colors = { theme: ctx.theme, clrMap: {} };
  const style = child(shape, 'style');
  const ln = child(spPr, 'ln');
  const pick = (own: XmlElement | undefined, ref: string) => {
    if (child(own, 'noFill')) return null;
    const solid = child(own, 'solidFill') ?? path(own, 'gradFill', 'gsLst', 'gs');
    if (solid) return colorOf(solid, colors);
    const r = child(style, ref);
    return Number(r?.attrs.idx ?? 0) > 0 ? colorOf(r, colors) : null;
  };
  const line = pick(ln, 'lnRef');
  const dash = child(ln, 'prstDash')?.attrs.val;
  const end = (name: string) => !!child(ln, name) && child(ln, name)?.attrs.type !== 'none';
  const stroke: Stroke = line ? { color: line, width: Number(ln?.attrs.w ?? 9525) / EMU, dash: !!dash && dash !== 'solid', head: end('headEnd'), tail: end('tailEnd') } : null;
  const turn = xfrmTransform(xfrm);

  if (kind === 'pic') {
    const fill = child(shape, 'blipFill');
    const blip = child(fill, 'blip');
    // Newer pictures keep a sharp SVG beside a PNG copy of it.
    const svg = descendants(blip, 'svgBlip')[0];
    const target = rels[attr(svg, 'r:embed') ?? '']?.target ?? rels[attr(blip, 'r:embed') ?? attr(blip, 'embed') ?? '']?.target;
    const uri = target ? await imageDataUri(ctx.files, target) : null;
    if (!uri) {
      ctx.notes.add('Some pictures are linked, or in a format that cannot be shown (EMF/WMF/TIFF), and were left out.');
      return null;
    }
    const round = /^(ellipse|flowChartConnector)$/.test(child(spPr, 'prstGeom')?.attrs.prst ?? '') ? 'border-radius:50%;' : '';
    return (k) => place(k, b, croppedImage(uri, b.w * k, b.h * k, child(fill, 'srcRect'), round) + (stroke ? shapeSvg(spPr, b.w * k, b.h * k, null, { ...stroke, width: stroke.width * k }) : ''), turn);
  }

  const fill = kind === 'cxnSp' ? null : pick(spPr, 'fillRef');
  const body = child(shape, 'txBody');
  const bodyPr = child(body, 'bodyPr');
  const fontColor = colorOf(child(style, 'fontRef'), colors) ?? '#000000';
  const inset = (key: string, d: number) => (bodyPr?.attrs[key] !== undefined ? Number(bodyPr.attrs[key]) / EMU : d);
  const text = (k: number) =>
    children(body, 'p')
      .map((p) => {
        const align = { ctr: 'center', r: 'right', just: 'justify' }[child(p, 'pPr')?.attrs.algn ?? ''] ?? 'left';
        const runs = elements(p)
          .map((r) => {
            if (local(r.name) === 'br') return '<br>';
            if (!/^(r|fld)$/.test(local(r.name))) return '';
            const pr = child(r, 'rPr');
            const on = (key: string) => /^(1|true)$/.test(pr?.attrs[key] ?? '');
            const latin = child(pr, 'latin')?.attrs.typeface;
            const deco = [pr?.attrs.u && pr.attrs.u !== 'none' ? 'underline' : '', pr?.attrs.strike && pr.attrs.strike !== 'noStrike' ? 'line-through' : ''].filter(Boolean).join(' ');
            return `<span style="font-size:${n2((Number(pr?.attrs.sz ?? 1100) / 100) * k)}pt;color:${colorOf(child(pr, 'solidFill'), colors) ?? fontColor};${on('b') ? 'font-weight:700;' : ''}${on('i') ? 'font-style:italic;' : ''}${deco ? `text-decoration:${deco};` : ''}${latin && !latin.startsWith('+') ? `font-family:${fontStack(latin)};` : ''}">${escapeHtml(textOf(child(r, 't')))}</span>`;
          })
          .join('');
        return `<p style="margin:0;text-align:${align};line-height:1.2">${runs || `<span style="font-size:${n2(11 * k)}pt">&nbsp;</span>`}</p>`;
      })
      .join('');
  const hasText = descendants(body, 't').some((t) => textOf(t).trim());
  if (!fill && !stroke && !hasText) return null;
  const justify = { ctr: 'center', b: 'flex-end' }[bodyPr?.attrs.anchor ?? ''] ?? 'flex-start';
  return (k) => {
    const w = b.w * k;
    const h = b.h * k;
    const words = hasText
      ? `<div style="position:absolute;left:0;top:0;width:${n2(w)}pt;height:${n2(h)}pt;display:flex;flex-direction:column;justify-content:${justify};padding:${n2(inset('tIns', 3.6) * k)}pt ${n2(inset('rIns', 7.2) * k)}pt ${n2(inset('bIns', 3.6) * k)}pt ${n2(inset('lIns', 7.2) * k)}pt;font-family:${fontStack(ctx.font)};white-space:${bodyPr?.attrs.wrap === 'none' ? 'pre' : 'pre-wrap'}">${text(k)}</div>`
      : '';
    return place(k, b, shapeSvg(spPr, w, h, fill, stroke && { ...stroke, width: stroke.width * k }) + words, turn);
  };
}

/** Pictures placed in cells (Excel 365): the value number on the cell (`vm`) → picture. */
export async function richValueImages(files: ZipFiles, book: Rels): Promise<Map<number, string>> {
  const out = new Map<number, string>();
  const find = (type: RegExp) => Object.values(book).find((r) => type.test(r.type))?.target;
  const read = async (target: string | undefined) => {
    const text = target ? await files.text(target) : null;
    return text ? parseXml(text) : undefined;
  };
  const metadata = await read(find(/^sheetMetadata$/));
  const values = await read(find(/^rdRichValue$/));
  const relPart = find(/^richValueRel$/);
  const list = await read(relPart);
  if (!metadata || !values || !list || !relPart) return out;
  const rels = await readRels(files, relPart);
  const pictures = descendants(list, 'rel').map((r) => rels[attr(r, 'r:id') ?? '']?.target);
  const rich = descendants(values, 'rv');
  const future = children(descendants(metadata, 'futureMetadata').find((f) => /RICHVALUE/i.test(f.attrs.name ?? '')), 'bk').map((k) => Number(descendants(k, 'rvb')[0]?.attrs.i ?? -1));
  const blocks = children(descendants(metadata, 'valueMetadata')[0], 'bk');
  for (let i = 0; i < blocks.length; i += 1) {
    const rv = rich[future[Number(child(blocks[i], 'rc')?.attrs.v ?? -1)] ?? -1];
    const target = rv ? pictures[Number(textOf(child(rv, 'v')))] : undefined;
    const uri = target ? await imageDataUri(files, target) : null;
    if (uri) out.set(i + 1, uri);
  }
  return out;
}
