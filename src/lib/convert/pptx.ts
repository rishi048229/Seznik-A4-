import { escapeHtml } from '@/lib/documents/html';

import { attr, child, children, descendants, elements, local, parseXml, path, textOf, type XmlElement } from './xml';
import { dirOf, imageDataUri, openZip, resolvePath, type ZipFiles } from './zip';

/**
 * PowerPoint (.pptx) → A4 landscape HTML, one slide per page, on the phone and the website. Reads the slide
 * XML directly (no PowerPoint needed): text boxes with their sizes, colours, bullets and alignment, pictures,
 * filled shapes, tables, backgrounds, and the layout's and master's own shapes (logos, bands). Charts,
 * SmartArt, animations, EMF/WMF pictures and exotic shapes are drawn as a plain box or skipped.
 */

export type PptxResult = { html: string; slides: number; title: string; notes: string[]; slideWidthPt: number; slideHeightPt: number };

const EMU_PER_PT = 12700;
const PAGE = { width: 841.89, height: 595.28 };

type Rels = Record<string, { target: string; type: string }>;
type Part = { path: string; xml: XmlElement; rels: Rels };
type Box = { x: number; y: number; w: number; h: number };
type Ctx = {
  files: ZipFiles;
  theme: Record<string, string>;
  fonts: { major: string; minor: string };
  clrMap: Record<string, string>;
  scale: number;
  notes: Set<string>;
  master: Part;
  layout: Part | null;
  images: Map<string, string | null>;
};

async function readPart(files: ZipFiles, partPath: string): Promise<Part | null> {
  const text = await files.text(partPath);
  if (text === null) return null;
  const relsPath = `${dirOf(partPath)}/_rels/${partPath.split('/').pop()}.rels`;
  return { path: partPath, xml: parseXml(text), rels: await readRels(files, relsPath, dirOf(partPath)) };
}

async function readRels(files: ZipFiles, relsPath: string, baseDir: string): Promise<Rels> {
  const text = await files.text(relsPath);
  const rels: Rels = {};
  if (!text) return rels;
  for (const rel of descendants(parseXml(text), 'Relationship')) {
    const id = rel.attrs.Id;
    const target = rel.attrs.Target ?? '';
    if (!id) continue;
    rels[id] = { target: rel.attrs.TargetMode === 'External' ? target : resolvePath(baseDir, target), type: (rel.attrs.Type ?? '').split('/').pop() ?? '' };
  }
  return rels;
}

/** The common slide data of a slide, layout or master part. */
const cSld = (part: Part | null) => (part ? descendants(part.xml, 'cSld')[0] : undefined);

const relOfType = (rels: Rels, type: string) => Object.values(rels).find((r) => r.type === type)?.target;

/* ------------------------------------------------------------------ colours */

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl([r, g, b]: number[]) {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb([h, s, l]: number[]) {
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}

const PRESET: Record<string, string> = { black: '000000', white: 'FFFFFF', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00', gray: '808080', grey: '808080' };

/** A colour element's parent (solidFill, fontRef…) → CSS colour, or null. */
function colorOf(holder: XmlElement | undefined, ctx: Ctx): string | null {
  if (!holder) return null;
  const el = elements(holder).find((c) => /^(srgbClr|schemeClr|sysClr|prstClr|scrgbClr|hslClr)$/.test(local(c.name)));
  if (!el) return null;
  let hex: string | undefined;
  switch (local(el.name)) {
    case 'srgbClr':
      hex = el.attrs.val;
      break;
    case 'sysClr':
      hex = el.attrs.lastClr ?? (el.attrs.val === 'window' ? 'FFFFFF' : '000000');
      break;
    case 'prstClr':
      hex = PRESET[el.attrs.val ?? ''] ?? '000000';
      break;
    case 'schemeClr': {
      const name = el.attrs.val ?? 'tx1';
      const mapped = ctx.clrMap[name] ?? ({ tx1: 'dk1', tx2: 'dk2', bg1: 'lt1', bg2: 'lt2' } as Record<string, string>)[name] ?? name;
      hex = ctx.theme[mapped] ?? ctx.theme[name];
      break;
    }
    default:
      hex = '808080';
  }
  if (!hex || !/^[0-9a-f]{6}/i.test(hex)) return null;
  let rgb = hexToRgb(hex);
  let alpha = 1;
  for (const mod of elements(el)) {
    const v = Number(mod.attrs.val ?? 0) / 100000;
    switch (local(mod.name)) {
      case 'lumMod': {
        const hsl = rgbToHsl(rgb);
        hsl[2] *= v;
        rgb = hslToRgb(hsl);
        break;
      }
      case 'lumOff': {
        const hsl = rgbToHsl(rgb);
        hsl[2] = Math.min(1, hsl[2] + v);
        rgb = hslToRgb(hsl);
        break;
      }
      case 'tint':
        rgb = rgb.map((c) => c + (255 - c) * (1 - v));
        break;
      case 'shade':
        rgb = rgb.map((c) => c * v);
        break;
      case 'alpha':
        alpha = v;
        break;
    }
  }
  const [r, g, b] = rgb.map((c) => Math.max(0, Math.min(255, Math.round(c))));
  return alpha < 1 ? `rgba(${r},${g},${b},${alpha.toFixed(2)})` : `rgb(${r},${g},${b})`;
}

/** Fill of a spPr / bgPr / tcPr: solid colour, first gradient stop, picture, or none. */
async function fillOf(spPr: XmlElement | undefined, part: Part, ctx: Ctx): Promise<{ css: string } | 'none' | null> {
  if (!spPr) return null;
  if (child(spPr, 'noFill')) return 'none';
  const solid = child(spPr, 'solidFill');
  if (solid) {
    const c = colorOf(solid, ctx);
    return c ? { css: `background-color:${c};` } : null;
  }
  const grad = child(spPr, 'gradFill');
  if (grad) {
    const stops = children(path(grad, 'gsLst'), 'gs')
      .map((gs) => ({ pos: Number(gs.attrs.pos ?? 0) / 1000, color: colorOf(gs, ctx) }))
      .filter((s) => s.color);
    if (stops.length >= 2) return { css: `background:linear-gradient(180deg,${stops.map((s) => `${s.color} ${s.pos}%`).join(',')});` };
    if (stops.length === 1) return { css: `background-color:${stops[0].color};` };
  }
  const blip = path(spPr, 'blipFill', 'blip');
  if (blip) {
    const uri = await imageFor(attr(blip, 'r:embed') ?? attr(blip, 'embed'), part, ctx);
    if (uri) return { css: `background-image:url("${uri}");background-size:cover;background-position:center;` };
  }
  return null;
}

async function imageFor(rid: string | undefined, part: Part, ctx: Ctx): Promise<string | null> {
  if (!rid) return null;
  const target = part.rels[rid]?.target;
  if (!target) return null;
  if (!ctx.images.has(target)) {
    const uri = await imageDataUri(ctx.files, target);
    if (!uri) ctx.notes.add('Some pictures are in a format browsers cannot show (EMF/WMF/TIFF) and were left out.');
    ctx.images.set(target, uri);
  }
  return ctx.images.get(target) ?? null;
}

/* ------------------------------------------------------------------ placeholders and text styles */

type Ph = { type: string; idx: string } | null;

function placeholderOf(shape: XmlElement): Ph {
  const nv = elements(shape).find((c) => /^nv(Sp|Pic|GraphicFrame|GrpSp|CxnSp)Pr$/.test(local(c.name)));
  const ph = path(nv, 'nvPr', 'ph');
  if (!ph) return null;
  return { type: ph.attrs.type ?? 'body', idx: ph.attrs.idx ?? '' };
}

function findPlaceholder(part: Part | null, ph: Ph): XmlElement | undefined {
  if (!part || !ph) return undefined;
  const shapes = descendants(path(cSld(part), 'spTree'), 'sp');
  const same = (a: string, b: string) => a === b || (/title/i.test(a) && /title/i.test(b));
  return (ph.idx ? shapes.find((s) => placeholderOf(s)?.idx === ph.idx) : undefined) ?? shapes.find((s) => same(placeholderOf(s)?.type ?? '', ph.type));
}

function xfrmOf(shape: XmlElement | undefined): Box | null {
  const props = shape && elements(shape).find((c) => /^(spPr|grpSpPr)$/.test(local(c.name)));
  const x = path(props, 'xfrm') ?? path(shape, 'xfrm');
  const off = child(x, 'off');
  const ext = child(x, 'ext');
  if (!off || !ext) return null;
  return { x: Number(off.attrs.x ?? 0) / EMU_PER_PT, y: Number(off.attrs.y ?? 0) / EMU_PER_PT, w: Number(ext.attrs.cx ?? 0) / EMU_PER_PT, h: Number(ext.attrs.cy ?? 0) / EMU_PER_PT };
}

type LevelStyle = { sizePt?: number; bold?: boolean; italic?: boolean; color?: string | null; font?: string; align?: string; bullet?: { char?: string; auto?: string } | 'none'; marL?: number; indent?: number; spcBef?: number; spcAft?: number; lnSpc?: number };

function levelStyleOf(lstStyle: XmlElement | undefined, level: number, ctx: Ctx): LevelStyle {
  const lvl = child(lstStyle, `lvl${level + 1}pPr`);
  if (!lvl) return {};
  return pPrStyle(lvl, ctx);
}

function pPrStyle(pPr: XmlElement, ctx: Ctx): LevelStyle {
  const out: LevelStyle = {};
  if (pPr.attrs.algn) out.align = pPr.attrs.algn;
  if (pPr.attrs.marL) out.marL = Number(pPr.attrs.marL) / EMU_PER_PT;
  if (pPr.attrs.indent) out.indent = Number(pPr.attrs.indent) / EMU_PER_PT;
  if (child(pPr, 'buNone')) out.bullet = 'none';
  else if (child(pPr, 'buChar')) out.bullet = { char: child(pPr, 'buChar')!.attrs.char ?? '•' };
  else if (child(pPr, 'buAutoNum')) out.bullet = { auto: child(pPr, 'buAutoNum')!.attrs.type ?? 'arabicPeriod' };
  const pts = (el: XmlElement | undefined) => {
    const p = child(el, 'spcPts');
    return p ? Number(p.attrs.val ?? 0) / 100 : undefined;
  };
  out.spcBef = pts(child(pPr, 'spcBef'));
  out.spcAft = pts(child(pPr, 'spcAft'));
  const pct = path(pPr, 'lnSpc', 'spcPct');
  if (pct) out.lnSpc = Number(pct.attrs.val ?? 100000) / 100000;
  const def = child(pPr, 'defRPr');
  if (def) Object.assign(out, rPrStyle(def, ctx));
  return out;
}

function rPrStyle(rPr: XmlElement, ctx: Ctx): LevelStyle {
  const out: LevelStyle = {};
  if (rPr.attrs.sz) out.sizePt = Number(rPr.attrs.sz) / 100;
  if (rPr.attrs.b !== undefined) out.bold = rPr.attrs.b === '1' || rPr.attrs.b === 'true';
  if (rPr.attrs.i !== undefined) out.italic = rPr.attrs.i === '1' || rPr.attrs.i === 'true';
  const fill = child(rPr, 'solidFill');
  if (fill) out.color = colorOf(fill, ctx);
  const latin = child(rPr, 'latin')?.attrs.typeface;
  if (latin) out.font = latin === '+mj-lt' ? ctx.fonts.major : latin === '+mn-lt' ? ctx.fonts.minor : latin;
  return out;
}

const merge = (...styles: LevelStyle[]): LevelStyle => {
  const out: LevelStyle = {};
  for (const s of styles) for (const [k, v] of Object.entries(s)) if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  return out;
};

/* ------------------------------------------------------------------ shapes → HTML */

const css = (n: number) => `${(Math.round(n * 100) / 100).toString()}pt`;

const AUTO_NUM: Record<string, (n: number) => string> = {
  arabicPeriod: (n) => `${n}.`,
  arabicParenR: (n) => `${n})`,
  alphaLcPeriod: (n) => `${String.fromCharCode(96 + ((n - 1) % 26) + 1)}.`,
  alphaUcPeriod: (n) => `${String.fromCharCode(64 + ((n - 1) % 26) + 1)}.`,
  alphaLcParenR: (n) => `${String.fromCharCode(96 + ((n - 1) % 26) + 1)})`,
  romanLcPeriod: (n) => `${roman(n).toLowerCase()}.`,
  romanUcPeriod: (n) => `${roman(n)}.`,
};

function roman(n: number) {
  const map: [number, string][] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let out = '';
  let left = n;
  for (const [v, s] of map) {
    while (left >= v) {
      out += s;
      left -= v;
    }
  }
  return out;
}

const FONT_FALLBACK = `"Calibri", "Carlito", "Segoe UI", "Noto Sans", "Noto Sans Devanagari", Arial, sans-serif`;

async function textBodyHtml(txBody: XmlElement, ph: Ph, inherited: XmlElement[], ctx: Ctx, isTitle: boolean, isTable = false) {
  const bodyPr = child(txBody, 'bodyPr');
  const autofit = child(bodyPr, 'normAutofit');
  const fontScale = autofit?.attrs.fontScale ? Number(autofit.attrs.fontScale) / 100000 : 1;
  const lnReduce = autofit?.attrs.lnSpcReduction ? Number(autofit.attrs.lnSpcReduction) / 100000 : 0;
  const masterStyles = path(ctx.master.xml, 'sldMaster', 'txStyles');
  const base = isTable ? undefined : ph ? (isTitle ? child(masterStyles, 'titleStyle') : child(masterStyles, 'bodyStyle')) : child(masterStyles, 'otherStyle');
  const counters: number[] = [];
  const parts: string[] = [];
  const paragraphs = children(txBody, 'p');
  for (const p of paragraphs) {
    const pPr = child(p, 'pPr');
    const level = Number(pPr?.attrs.lvl ?? 0);
    const chain = [levelStyleOf(base, level, ctx), ...inherited.map((l) => levelStyleOf(l, level, ctx)), levelStyleOf(child(txBody, 'lstStyle'), level, ctx), pPr ? pPrStyle(pPr, ctx) : {}];
    const style = merge(...chain);
    // Bodies of placeholders without bullets in the master: only bullet when asked.
    const bullet = style.bullet && style.bullet !== 'none' && (ph || pPr?.attrs.lvl !== undefined || child(pPr, 'buChar') || child(pPr, 'buAutoNum')) ? style.bullet : null;
    const runs: string[] = [];
    let firstSize = style.sizePt ?? 18;
    let empty = true;
    for (const node of elements(p)) {
      const name = local(node.name);
      if (name === 'br') {
        runs.push('<br>');
        continue;
      }
      if (name !== 'r' && name !== 'fld') continue;
      const text = textOf(child(node, 't'));
      if (!text) continue;
      const rPr = child(node, 'rPr');
      const r = merge(style, rPr ? rPrStyle(rPr, ctx) : {});
      const size = (r.sizePt ?? 18) * fontScale;
      if (empty) firstSize = size;
      empty = false;
      const deco = [rPr?.attrs.u && rPr.attrs.u !== 'none' ? 'underline' : '', rPr?.attrs.strike && rPr.attrs.strike !== 'noStrike' ? 'line-through' : ''].filter(Boolean).join(' ');
      const baseline = rPr?.attrs.baseline ? Number(rPr.attrs.baseline) : 0;
      runs.push(
        `<span style="font-size:${css(size * ctx.scale)};${r.bold ? 'font-weight:700;' : ''}${r.italic ? 'font-style:italic;' : ''}${r.color ? `color:${r.color};` : ''}${r.font ? `font-family:'${r.font.replace(/'/g, '')}',${FONT_FALLBACK};` : ''}${deco ? `text-decoration:${deco};` : ''}${baseline ? `vertical-align:${baseline > 0 ? 'super' : 'sub'};font-size:${css(size * ctx.scale * 0.7)};` : ''}">${escapeHtml(text)}</span>`
      );
    }
    counters.length = level + 1;
    let marker = '';
    if (bullet && !empty) {
      if (bullet.auto) {
        counters[level] = (counters[level] ?? 0) + 1;
        marker = (AUTO_NUM[bullet.auto] ?? AUTO_NUM.arabicPeriod)(counters[level]);
      } else marker = bullet.char ?? '•';
    } else counters[level] = 0;
    const marL = style.marL ?? (bullet ? 27 * (level + 1) : 0);
    const indent = style.indent ?? (bullet ? -27 : 0);
    const align = { ctr: 'center', r: 'right', just: 'justify', dist: 'justify' }[style.align ?? ''] ?? 'left';
    const line = (style.lnSpc ?? 0.9) * (1 - lnReduce);
    const pStyle = `text-align:${align};margin:${css((style.spcBef ?? (paragraphs.length > 1 && !isTitle ? 4 : 0)) * ctx.scale)} 0 ${css((style.spcAft ?? 0) * ctx.scale)};padding-left:${css(marL * ctx.scale)};text-indent:${css(indent * ctx.scale)};line-height:${Math.max(0.8, line * 1.2).toFixed(2)};${style.color ? `color:${style.color};` : ''}`;
    const mark = marker ? `<span class="bu" style="font-size:${css(firstSize * ctx.scale)};min-width:${css(Math.abs(indent) * ctx.scale)}">${escapeHtml(marker)}</span>` : '';
    parts.push(`<p style="${pStyle}">${mark}${runs.join('') || `<span style="font-size:${css(firstSize * ctx.scale)}">&nbsp;</span>`}</p>`);
  }
  const anchor = bodyPr?.attrs.anchor ?? (isTitle ? 'ctr' : 't');
  const ins = (k: string, d: number) => (bodyPr?.attrs[k] !== undefined ? Number(bodyPr.attrs[k]) / EMU_PER_PT : d);
  const padding = `${css(ins('tIns', 3.6) * ctx.scale)} ${css(ins('rIns', 7.2) * ctx.scale)} ${css(ins('bIns', 3.6) * ctx.scale)} ${css(ins('lIns', 7.2) * ctx.scale)}`;
  return { html: parts.join(''), justify: anchor === 'ctr' ? 'center' : anchor === 'b' ? 'flex-end' : 'flex-start', padding };
}

function geometryCss(spPr: XmlElement | undefined) {
  const prst = path(spPr, 'prstGeom')?.attrs.prst ?? 'rect';
  if (prst === 'ellipse') return 'border-radius:50%;';
  if (prst === 'roundRect') return 'border-radius:12%;';
  return '';
}

function transformCss(spPr: XmlElement | undefined) {
  const x = path(spPr, 'xfrm');
  if (!x) return '';
  const rot = Number(x.attrs.rot ?? 0) / 60000;
  const flips = `${x.attrs.flipH === '1' ? ' scaleX(-1)' : ''}${x.attrs.flipV === '1' ? ' scaleY(-1)' : ''}`;
  return rot || flips ? `transform:${rot ? `rotate(${rot}deg)` : ''}${flips};` : '';
}

async function lineCss(spPr: XmlElement | undefined, style: XmlElement | undefined, ctx: Ctx) {
  const ln = child(spPr, 'ln');
  if (ln && child(ln, 'noFill')) return '';
  const color = ln ? colorOf(child(ln, 'solidFill'), ctx) : null;
  const fromStyle = !ln && style ? colorOf(child(style, 'lnRef'), ctx) : null;
  const c = color ?? fromStyle;
  if (!c) return '';
  const w = ln?.attrs.w ? Math.max(0.5, Number(ln.attrs.w) / EMU_PER_PT) : 1;
  return `border:${css(w * ctx.scale)} solid ${c};`;
}

type Mapper = (b: Box) => Box;

async function shapeHtml(shape: XmlElement, part: Part, ctx: Ctx, map: Mapper, fromMaster: boolean): Promise<string> {
  const name = local(shape.name);
  if (name === 'grpSp') {
    const g = path(shape, 'grpSpPr', 'xfrm');
    const off = child(g, 'off');
    const ext = child(g, 'ext');
    const chOff = child(g, 'chOff');
    const chExt = child(g, 'chExt');
    let inner = map;
    if (off && ext && chOff && chExt) {
      const ox = Number(off.attrs.x) / EMU_PER_PT;
      const oy = Number(off.attrs.y) / EMU_PER_PT;
      const sx = Number(chExt.attrs.cx) ? Number(ext.attrs.cx) / Number(chExt.attrs.cx) : 1;
      const sy = Number(chExt.attrs.cy) ? Number(ext.attrs.cy) / Number(chExt.attrs.cy) : 1;
      const cx = Number(chOff.attrs.x) / EMU_PER_PT;
      const cy = Number(chOff.attrs.y) / EMU_PER_PT;
      inner = (b) => map({ x: ox + (b.x - cx) * sx, y: oy + (b.y - cy) * sy, w: b.w * sx, h: b.h * sy });
    }
    const out: string[] = [];
    for (const c of elements(shape)) out.push(await shapeHtml(c, part, ctx, inner, fromMaster));
    return out.join('');
  }
  if (!/^(sp|pic|graphicFrame|cxnSp)$/.test(name)) return '';
  const ph = placeholderOf(shape);
  // Placeholders on layouts and masters are empty prompts ("Click to add title"); skip them.
  if (fromMaster && ph) return '';
  const layoutPh = !fromMaster ? findPlaceholder(ctx.layout, ph) : undefined;
  const masterPh = !fromMaster ? findPlaceholder(ctx.master, ph) : undefined;
  const raw = xfrmOf(shape) ?? xfrmOf(layoutPh) ?? xfrmOf(masterPh);
  if (!raw) return '';
  const b = map(raw);
  const s = ctx.scale;
  const spPr = child(shape, 'spPr');
  const pos = `left:${css(b.x * s)};top:${css(b.y * s)};width:${css(b.w * s)};height:${css(b.h * s)};${transformCss(spPr)}`;

  if (name === 'pic') {
    const blip = path(shape, 'blipFill', 'blip');
    const uri = await imageFor(attr(blip, 'r:embed') ?? attr(blip, 'embed'), part, ctx);
    if (!uri) return `<div class="sp ph-box" style="${pos}"></div>`;
    return `<img class="sp" alt="" src="${uri}" style="${pos}object-fit:fill;${geometryCss(spPr)}">`;
  }

  if (name === 'graphicFrame') {
    const data = path(shape, 'graphic', 'graphicData');
    const tbl = child(data, 'tbl');
    if (tbl) return `<div class="sp" style="${pos}">${await tableHtml(tbl, part, ctx)}</div>`;
    const uri = data?.attrs.uri ?? '';
    const label = /chart/i.test(uri) ? 'Chart' : /diagram/i.test(uri) ? 'SmartArt' : 'Object';
    ctx.notes.add('Charts and SmartArt show as a labelled box. Copy them in as pictures in PowerPoint to print them.');
    return `<div class="sp ph-box" style="${pos}"><span>${label}</span></div>`;
  }

  const style = child(shape, 'style');
  const fill = await fillOf(spPr, part, ctx);
  const isTextBox = path(shape, 'nvSpPr', 'cNvSpPr')?.attrs.txBox === '1';
  let fillCss = fill && fill !== 'none' ? fill.css : '';
  if (!fill && !isTextBox && !ph && style) {
    const ref = child(style, 'fillRef');
    if (ref && Number(ref.attrs.idx ?? 0) > 0) {
      const c = colorOf(ref, ctx);
      if (c) fillCss = `background-color:${c};`;
    }
  }
  const border = name === 'cxnSp' ? '' : await lineCss(spPr, isTextBox || ph ? undefined : style, ctx);
  if (name === 'cxnSp') {
    const ln = child(spPr, 'ln');
    const c = colorOf(child(ln, 'solidFill'), ctx) ?? colorOf(child(style, 'lnRef'), ctx) ?? '#444';
    const w = ln?.attrs.w ? Math.max(0.5, Number(ln.attrs.w) / EMU_PER_PT) : 1;
    return `<div class="sp" style="${pos}border-top:${css(w * s)} solid ${c};height:0;"></div>`;
  }
  const txBody = child(shape, 'txBody');
  let inner = '';
  let flex = 'justify-content:flex-start;';
  let padding = '';
  if (txBody && descendants(txBody, 't').some((t) => textOf(t).trim())) {
    const isTitle = !!ph && /title/i.test(ph.type);
    // Master placeholder first, then the layout's: later ones win.
    const inherited = [child(child(masterPh, 'txBody'), 'lstStyle'), child(child(layoutPh, 'txBody'), 'lstStyle')].filter((l): l is XmlElement => !!l);
    const fontRefColor = style ? colorOf(child(style, 'fontRef'), ctx) : null;
    const t = await textBodyHtml(txBody, ph, inherited, ctx, isTitle);
    inner = fontRefColor && !ph ? `<div style="color:${fontRefColor}">${t.html}</div>` : t.html;
    // Shapes inherit the anchor from their placeholder when they do not set one.
    const anchor = child(txBody, 'bodyPr')?.attrs.anchor ?? child(child(layoutPh, 'txBody'), 'bodyPr')?.attrs.anchor ?? child(child(masterPh, 'txBody'), 'bodyPr')?.attrs.anchor;
    const justify = anchor ? (anchor === 'ctr' ? 'center' : anchor === 'b' ? 'flex-end' : 'flex-start') : t.justify;
    flex = `justify-content:${justify};`;
    padding = `padding:${t.padding};`;
  }
  if (!inner && !fillCss && !border) return '';
  return `<div class="sp tx" style="${pos}${fillCss}${border}${geometryCss(spPr)}${flex}${padding}">${inner}</div>`;
}

async function tableHtml(tbl: XmlElement, part: Part, ctx: Ctx) {
  const cols = children(child(tbl, 'tblGrid'), 'gridCol').map((c) => Number(c.attrs.w ?? 0) / EMU_PER_PT);
  const rows: string[] = [];
  for (const tr of children(tbl, 'tr')) {
    const cells: string[] = [];
    for (const tc of children(tr, 'tc')) {
      if (tc.attrs.hMerge === '1' || tc.attrs.vMerge === '1') continue;
      const tcPr = child(tc, 'tcPr');
      const fill = await fillOf(tcPr, part, ctx);
      const body = child(tc, 'txBody');
      const t = body ? await textBodyHtml(body, null, [], ctx, false, true) : { html: '' };
      const span = `${tc.attrs.gridSpan ? ` colspan="${tc.attrs.gridSpan}"` : ''}${tc.attrs.rowSpan ? ` rowspan="${tc.attrs.rowSpan}"` : ''}`;
      cells.push(`<td${span} style="${fill && fill !== 'none' ? fill.css : ''}">${t.html}</td>`);
    }
    rows.push(`<tr style="height:${css((Number(tr.attrs.h ?? 0) / EMU_PER_PT) * ctx.scale)}">${cells.join('')}</tr>`);
  }
  const colgroup = `<colgroup>${cols.map((w) => `<col style="width:${css(w * ctx.scale)}">`).join('')}</colgroup>`;
  return `<table class="tbl">${colgroup}${rows.join('')}</table>`;
}

async function backgroundCss(part: Part | null, ctx: Ctx): Promise<string | null> {
  const bg = path(cSld(part), 'bg');
  if (!bg || !part) return null;
  const bgPr = child(bg, 'bgPr');
  if (bgPr) {
    const fill = await fillOf(bgPr, part, ctx);
    if (fill && fill !== 'none') return fill.css;
  }
  const ref = child(bg, 'bgRef');
  if (ref) {
    const c = colorOf(ref, ctx);
    if (c) return `background-color:${c};`;
  }
  return null;
}

/* ------------------------------------------------------------------ the deck */

export async function pptxToHtml(bytes: Uint8Array): Promise<PptxResult> {
  const files = await openZip(bytes, 'This PowerPoint file', '.ppt');
  const pres = await readPart(files, 'ppt/presentation.xml');
  if (!pres) throw new Error('This is not a PowerPoint (.pptx) file. Old .ppt files must be saved as .pptx first.');
  const size = path(pres.xml, 'presentation', 'sldSz');
  const slideW = Number(size?.attrs.cx ?? 12192000) / EMU_PER_PT;
  const slideH = Number(size?.attrs.cy ?? 6858000) / EMU_PER_PT;
  const scale = Math.min(PAGE.width / slideW, PAGE.height / slideH);
  const offX = (PAGE.width - slideW * scale) / 2;
  const offY = (PAGE.height - slideH * scale) / 2;
  const ids = children(path(pres.xml, 'presentation', 'sldIdLst'), 'sldId');
  const slidePaths = ids.map((id) => pres.rels[attr(id, 'r:id') ?? attr(id, 'id') ?? '']?.target).filter((p): p is string => !!p);
  const core = await files.text('docProps/core.xml');
  const title = core ? textOf(descendants(parseXml(core), 'title')[0]).trim() : '';

  const notes = new Set<string>();
  const images = new Map<string, string | null>();
  const themes = new Map<string, { colors: Record<string, string>; fonts: { major: string; minor: string } }>();
  const masters = new Map<string, Part>();
  const sections: string[] = [];

  for (const slidePath of slidePaths) {
    const slide = await readPart(files, slidePath);
    if (!slide) continue;
    if (path(slide.xml, 'sld')?.attrs.show === '0') continue;
    const layoutPath = relOfType(slide.rels, 'slideLayout');
    const layout = layoutPath ? await readPart(files, layoutPath) : null;
    const masterPath = layout ? relOfType(layout.rels, 'slideMaster') : undefined;
    let master = masterPath ? masters.get(masterPath) : undefined;
    if (masterPath && !master) {
      master = (await readPart(files, masterPath)) ?? undefined;
      if (master) masters.set(masterPath, master);
    }
    if (!master) master = { path: '', xml: parseXml('<p:sldMaster/>'), rels: {} };
    const themePath = relOfType(master.rels, 'theme') ?? '';
    let theme = themes.get(themePath);
    if (!theme) {
      theme = { colors: {}, fonts: { major: 'Calibri Light', minor: 'Calibri' } };
      const text = themePath ? await files.text(themePath) : null;
      if (text) {
        const t = parseXml(text);
        const scheme = descendants(t, 'clrScheme')[0];
        for (const c of elements(scheme)) {
          const v = elements(c)[0];
          if (v) theme.colors[local(c.name)] = v.attrs.val && local(v.name) === 'srgbClr' ? v.attrs.val : (v.attrs.lastClr ?? v.attrs.val ?? '000000');
        }
        const major = path(descendants(t, 'majorFont')[0], 'latin')?.attrs.typeface;
        const minor = path(descendants(t, 'minorFont')[0], 'latin')?.attrs.typeface;
        if (major) theme.fonts.major = major;
        if (minor) theme.fonts.minor = minor;
      }
      themes.set(themePath, theme);
    }
    const clrMapEl = path(master.xml, 'sldMaster', 'clrMap') ?? descendants(master.xml, 'clrMap')[0];
    const clrMap: Record<string, string> = { ...(clrMapEl?.attrs ?? {}) };
    const override = descendants(slide.xml, 'overrideClrMapping')[0];
    if (override) Object.assign(clrMap, override.attrs);
    const ctx: Ctx = { files, theme: theme.colors, fonts: theme.fonts, clrMap, scale, notes, master, layout, images };

    const bg = (await backgroundCss(slide, ctx)) ?? (await backgroundCss(layout, ctx)) ?? (await backgroundCss(master, ctx)) ?? 'background-color:#fff;';
    const shapes: string[] = [];
    const id: Mapper = (b) => b;
    const showMaster = path(slide.xml, 'sld')?.attrs.showMasterSp !== '0' && path(layout?.xml, 'sldLayout')?.attrs.showMasterSp !== '0';
    if (showMaster && master.path) for (const s of elements(path(cSld(master), 'spTree'))) shapes.push(await shapeHtml(s, master, ctx, id, true));
    if (layout) for (const s of elements(path(cSld(layout), 'spTree'))) shapes.push(await shapeHtml(s, layout, ctx, id, true));
    for (const s of elements(path(cSld(slide), 'spTree'))) shapes.push(await shapeHtml(s, slide, ctx, id, false));
    sections.push(
      `<section class="slide"><div class="deck" style="left:${css(offX)};top:${css(offY)};width:${css(slideW * scale)};height:${css(slideH * scale)};${bg}">${shapes.join('')}</div></section>`
    );
  }
  if (!sections.length) throw new Error('This presentation has no slides to show.');

  const style = `
    @page { size: A4 landscape; margin: 0; }
    html, body { margin: 0; padding: 0; background: #fff; }
    body { font-family: ${FONT_FALLBACK}; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .slide { position: relative; width: ${css(PAGE.width)}; height: ${css(PAGE.height)}; overflow: hidden; break-after: page; page-break-after: always; }
    .slide:last-child { break-after: auto; page-break-after: auto; }
    .deck { position: absolute; overflow: hidden; background-size: cover; background-position: center; outline: 0.5pt solid #ddd; }
    .sp { position: absolute; box-sizing: border-box; }
    .tx { display: flex; flex-direction: column; overflow: visible; overflow-wrap: break-word; }
    .tx p { margin: 0; white-space: pre-wrap; }
    .bu { display: inline-block; text-indent: 0; }
    .ph-box { background: repeating-linear-gradient(45deg, #f3f3f3 0 6pt, #e9e9e9 6pt 12pt); border: 0.75pt dashed #aaa; display: flex; align-items: center; justify-content: center; color: #777; font-size: 10pt; }
    .tbl { width: 100%; height: 100%; border-collapse: collapse; table-layout: fixed; }
    .tbl td { border: 0.75pt solid #999; padding: 2pt 4pt; vertical-align: top; overflow: hidden; }
    .tbl td p { margin: 0; }
  `;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title || 'Slides')}</title><style>${style}</style></head><body>${sections.join('')}</body></html>`;
  return { html, slides: sections.length, title, notes: Array.from(notes), slideWidthPt: slideW, slideHeightPt: slideH };
}
