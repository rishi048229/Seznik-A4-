import type { DocOptions } from './doc-html';
import type { DocxResult } from './docx';
import { enhancedPath, geometry, pictureSize, plainPath, shapeName, transformBox } from './odt-shapes';
import { PAGE_BREAK_RUN, WordFile, anchorXml, inlineXml, paraXml, rawRun, runXml, tableXml, type BorderLine, type Graphic, type ParaStyle, type Place, type RunStyle, type WordCell, type WordLevel, type WordRow, type WordSection, type Wrap } from './odt-word';
import { child, children, descendants, elements, parseXml, textOf, type XmlElement } from './xml';
import { openZip, type ZipFiles } from './zip';

/**
 * OpenDocument text (.odt) → pages. The document is rewritten as Word's building blocks (odt-word.ts) and drawn
 * by the Word engine: styles with their parents, lists, merged cells, page size and margins, headers and footers,
 * and pictures, text boxes and shapes at their own size and place.
 */

type Attrs = Record<string, string>;
type Style = { parent?: string; master?: string; list?: string; props: Record<string, Attrs>; own: Attrs; tabs?: XmlElement };
type ListState = { style: string | undefined; numbering: number; num: number; level: number; levels: Map<number, WordLevel> };
type Area = { width: number; body: boolean; band?: boolean; list?: ListState & { first: boolean } };

const UNIT: Record<string, number> = { cm: 72 / 2.54, mm: 72 / 25.4, in: 72, pt: 1, pc: 12, px: 0.75 };

/** A length in points; undefined for percentages and words. */
function length(v: string | undefined): number | undefined {
  const m = /^\s*(-?\d*\.?\d+)\s*(cm|mm|in|pt|pc|px)?\s*$/i.exec(v ?? '');
  return m ? Number(m[1]) * (UNIT[(m[2] ?? 'pt').toLowerCase()] ?? 1) : undefined;
}
const len = (v: string | undefined, d = 0) => length(v) ?? d;

const color = (v: string | undefined) => (v && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined);

function borderLine(v: string | undefined): BorderLine | null | undefined {
  if (!v) return undefined;
  if (/\b(none|hidden)\b/.test(v)) return null;
  const parts = v.trim().split(/\s+/);
  const style = parts.find((p) => /^(solid|double|dotted|dashed|dash|dot)/.test(p)) ?? (/double/.test(v) ? 'double' : 'solid');
  return { width: parts.map(length).find((n) => n !== undefined) ?? 0.5, style: /^double/.test(style) ? 'double' : /^dot/.test(style) ? 'dotted' : /^dash/.test(style) ? 'dashed' : 'single', color: parts.map(color).find(Boolean) };
}

/** fo:border, fo:padding and fo:margin stand for four sides; written out, a child style overrides its parent side by side. */
function expand(attrs: Attrs): Attrs {
  const out: Attrs = {};
  for (const [k, v] of Object.entries(attrs)) if (/^fo:(border|padding|margin)$/.test(k)) for (const s of ['top', 'right', 'bottom', 'left']) out[`${k}-${s}`] = v;
  for (const [k, v] of Object.entries(attrs)) if (!/^fo:(border|padding|margin)$/.test(k)) out[k] = v;
  return out;
}

const NUMBER: Record<string, string> = { '1': 'decimal', a: 'lowerLetter', A: 'upperLetter', i: 'lowerRoman', I: 'upperRoman', '०, १, २, ३, ...': 'hindiNumbers' };

/** Runs of text with one look are kept whole: letters that join (Hindi, Gujarati…) must not be split. */
class Runs {
  private out: string[] = [];
  private key = '';
  private style: RunStyle = {};
  private text = '';
  filled = false;
  /** The last character was a space (or nothing yet): the next one is dropped, as ODF asks. */
  spaced = true;

  add(text: string, style: RunStyle) {
    if (!text || style.hidden) return;
    const key = JSON.stringify(style);
    if (key !== this.key) this.flush();
    [this.key, this.style] = [key, style];
    this.text += text;
    this.filled = true;
  }
  raw(xml: string) {
    this.flush();
    this.out.push(xml);
    this.filled = true;
  }
  private flush() {
    if (this.text) this.out.push(runXml(this.text, this.style));
    this.text = '';
  }
  xml() {
    this.flush();
    return this.out.join('');
  }
}

export async function odtPages(bytes: Uint8Array, options: DocOptions = {}): Promise<DocxResult & { title: string }> {
  const files = await openZip(bytes, 'This OpenDocument file');
  if (/<manifest:encryption-data|manifest:EncryptedData/i.test((await files.text('META-INF/manifest.xml')) ?? '')) {
    throw new Error('This document is locked with a password. Open it in LibreOffice, save a copy without the password, then pick it again.');
  }
  const content = await files.text('content.xml');
  if (!content) throw new Error('This is not an OpenDocument text (.odt) file.');
  const styles = await files.text('styles.xml');
  const settings = (await files.text('settings.xml')) ?? '';
  const odt = new Odt(parseXml(content), styles ? parseXml(styles) : undefined, !/"TabsRelativeToIndent"[^>]*>false</.test(settings));
  await odt.loadPictures(files);
  const { body, normal } = odt.read();
  const result = await odt.file.pages(body, normal, options);
  const meta = await files.text('meta.xml');
  return { ...result, title: meta ? textOf(descendants(parseXml(meta), 'dc:title')[0]).trim() : '' };
}

class Odt {
  readonly file = new WordFile();
  private styles = new Map<string, Style>();
  private fonts = new Map<string, string>();
  private lists = new Map<string, { numbering: number; levels: Map<number, WordLevel> }>();
  private lastNum = new Map<string, number>();
  private listIds = new Map<string, { style: string; num: number }>();
  private masters = new Map<string, XmlElement>();
  private layouts = new Map<string, XmlElement>();
  private pictures = new Map<string, Uint8Array | null>();
  private usage = new Map<string, number>();
  private body: XmlElement;
  private width = 451;
  /** Frames tied to the page itself, waiting for the first paragraph. */
  private waiting: string[] = [];
  /** LibreOffice noted that a new page began here. */
  private softBreak = false;
  /** Nothing has been put on the current page yet. */
  private pageEmpty = true;
  private breakNext = false;

  constructor(
    private doc: XmlElement,
    private sheet: XmlElement | undefined,
    private tabsFromIndent: boolean
  ) {
    const body = descendants(doc, 'office:text')[0];
    if (!body) throw new Error('This OpenDocument file has no text. Spreadsheets (.ods) go in Excel / CSV to PDF.');
    this.body = body;
    // Automatic styles of styles.xml belong to headers and footers and may share names with those of the body.
    if (sheet) this.readStyles(sheet, true);
    this.readStyles(doc, false);
  }

  /* ---------------------------------------------------------------- styles */

  private readStyles(root: XmlElement, sheet: boolean) {
    for (const f of descendants(root, 'style:font-face')) this.fonts.set(f.attrs['style:name'] ?? '', (f.attrs['svg:font-family'] ?? f.attrs['style:name'] ?? '').replace(/['"]/g, '').split(',')[0].trim());
    const auto = descendants(root, 'office:automatic-styles')[0];
    const visit = (parent: XmlElement | undefined, prefix: string) => {
      for (const s of elements(parent)) {
        if (s.name === 'style:style' || s.name === 'style:default-style') {
          const props: Record<string, Attrs> = {};
          for (const p of elements(s)) if (/^style:.*-properties$/.test(p.name)) props[p.name.slice(6, -11)] = expand(p.attrs);
          const family = s.attrs['style:family'] ?? '';
          const name = s.name === 'style:default-style' ? '' : (s.attrs['style:name'] ?? '');
          this.styles.set(`${prefix}${family}|${name}`, {
            parent: s.attrs['style:parent-style-name'],
            master: s.attrs['style:master-page-name'],
            list: s.attrs['style:list-style-name'],
            props,
            own: props.paragraph ?? {},
            tabs: child(child(s, 'style:paragraph-properties'), 'style:tab-stops'),
          });
        } else if (s.name === 'text:list-style' || s.name === 'text:outline-style') this.readList(s, `${prefix}${s.name === 'text:outline-style' ? '#outline' : (s.attrs['style:name'] ?? '')}`);
        else if (s.name === 'style:page-layout') this.layouts.set(s.attrs['style:name'] ?? '', s);
        else if (s.name === 'style:master-page') this.masters.set(s.attrs['style:name'] ?? '', s);
      }
    };
    visit(descendants(root, 'office:styles')[0], '');
    visit(auto, sheet ? 'sheet:' : '');
    visit(descendants(root, 'office:master-styles')[0], '');
  }

  /** Set while a header or footer is read: its automatic styles come from styles.xml. */
  private inSheet = false;

  private style(family: string, name: string | undefined): Style | undefined {
    return (this.inSheet ? this.styles.get(`sheet:${family}|${name}`) : undefined) ?? this.styles.get(`${family}|${name}`);
  }

  /** A style with its parents and the family's defaults, oldest first. */
  private chain(family: string, name: string | undefined): Style[] {
    const out: Style[] = [];
    for (let cur = name; cur && out.length < 20; ) {
      const s = this.style(family, cur);
      if (!s || out.includes(s)) break;
      out.unshift(s);
      cur = s.parent;
    }
    const base = this.styles.get(`${family}|`);
    if (base && family !== 'text') out.unshift(base);
    return out;
  }

  private props(chain: Style[], kind: string): Attrs {
    const out: Attrs = {};
    for (const s of chain) {
      const p = s.props[kind];
      if (!p) continue;
      const size = out['fo:font-size'];
      // A colour of its own ends an inherited "automatic" one.
      if (p['fo:color']) delete out['style:use-window-font-color'];
      Object.assign(out, p);
      const pct = /^([\d.]+)%$/.exec(p['fo:font-size'] ?? '');
      if (pct) out['fo:font-size'] = `${(len(size, 12) * Number(pct[1])) / 100}pt`;
    }
    return out;
  }

  private run(t: Attrs): RunStyle {
    const r: RunStyle = {};
    const font = this.fonts.get(t['style:font-name'] ?? '') ?? t['fo:font-family']?.replace(/['"]/g, '').split(',')[0].trim() ?? t['style:font-name'];
    if (font) r.font = font;
    const size = length(t['fo:font-size']);
    if (size) r.size = Math.round(size * 2) / 2;
    r.b = /bold|[6-9]00/.test(t['fo:font-weight'] ?? '');
    r.i = /italic|oblique/.test(t['fo:font-style'] ?? '');
    if (!/^(none)?$/.test(t['style:text-underline-style'] ?? '')) r.u = 'single';
    if (!/^(none)?$/.test(t['style:text-line-through-style'] ?? '') || !/^(none)?$/.test(t['style:text-line-through-type'] ?? '')) r.strike = true;
    const c = color(t['fo:color']);
    if (c && t['style:use-window-font-color'] !== 'true' && c !== '#000000') r.color = c;
    r.bg = color(t['fo:background-color']);
    const pos = (t['style:text-position'] ?? '').split(/\s+/)[0];
    if (pos === 'super' || parseFloat(pos) > 0) r.va = 'superscript';
    else if (pos === 'sub' || parseFloat(pos) < 0) r.va = 'subscript';
    if (t['fo:text-transform'] === 'uppercase') r.caps = true;
    if (t['fo:font-variant'] === 'small-caps') r.smallCaps = true;
    if (t['text:display'] === 'none') r.hidden = true;
    r.spacing = length(t['fo:letter-spacing']) || undefined;
    return r;
  }

  private para(p: Attrs, chain: Style[]): ParaStyle {
    const align = p['fo:text-align'];
    const out: ParaStyle = {
      align: align === 'center' ? 'center' : align === 'justify' ? 'both' : align === 'end' || align === 'right' ? 'right' : align === 'left' ? 'left' : undefined,
      left: len(p['fo:margin-left']),
      right: len(p['fo:margin-right']),
      first: len(p['fo:text-indent']),
      before: len(p['fo:margin-top']),
      after: len(p['fo:margin-bottom']),
      contextual: (p['style:contextual-spacing'] ?? p['loext:contextual-spacing']) === 'true' || undefined,
      keepNext: p['fo:keep-with-next'] === 'always' || undefined,
      bg: color(p['fo:background-color']),
      rtl: p['style:writing-mode'] === 'rl-tb' || undefined,
    };
    const line = p['fo:line-height'];
    if (line?.endsWith('%')) out.line = { rule: 'auto', value: parseFloat(line) / 100 };
    else if (length(line)) out.line = { rule: 'exact', value: len(line) };
    if (length(p['style:line-height-at-least'])) out.line = { rule: 'atLeast', value: len(p['style:line-height-at-least']) };
    const borders: Record<string, BorderLine> = {};
    for (const side of ['top', 'left', 'bottom', 'right']) {
      const b = borderLine(p[`fo:border-${side}`]);
      if (b) borders[side] = { ...b, space: len(p[`fo:padding-${side}`]) };
    }
    if (Object.keys(borders).length) out.borders = borders;
    const tabs = [...chain].reverse().find((s) => s.tabs)?.tabs;
    if (tabs) {
      out.tabs = children(tabs, 'style:tab-stop').map((t) => ({
        pos: len(t.attrs['style:position']) + (this.tabsFromIndent ? (out.left ?? 0) : 0),
        type: { center: 'center', right: 'right', char: 'decimal' }[t.attrs['style:type'] ?? ''] ?? 'left',
        leader: /^(none)?$/.test(t.attrs['style:leader-style'] ?? '') ? undefined : t.attrs['style:leader-text'] === '_' || t.attrs['style:leader-style'] === 'solid' ? 'underscore' : t.attrs['style:leader-text'] === '-' || t.attrs['style:leader-style'] === 'dash' ? 'hyphen' : 'dot',
      }));
    }
    return out;
  }

  /* ---------------------------------------------------------------- lists */

  private readList(el: XmlElement, name: string) {
    const levels = new Map<number, WordLevel>();
    let shown = false;
    for (const l of elements(el)) {
      const level = Number(l.attrs['text:level'] ?? 1) - 1;
      if (level < 0 || level > 9) continue;
      const pr = child(l, 'style:list-level-properties');
      const place = child(pr, 'style:list-level-label-alignment');
      const width = len(pr?.attrs['text:min-label-width']);
      const text = child(l, 'style:text-properties');
      const run = this.run(expand({ ...(this.props(this.chain('text', l.attrs['text:style-name']), 'text') ?? {}), ...text?.attrs }));
      const bullet = l.name === 'text:list-level-style-bullet' || l.name === 'text:list-level-style-image';
      const fmt = l.attrs['style:num-format'] ?? '';
      const [before, after] = [l.attrs['style:num-prefix'] ?? '', l.attrs['style:num-suffix'] ?? ''];
      const depth = Math.min(level + 1, Math.max(1, Number(l.attrs['text:display-levels'] ?? 1)));
      const chain = Array.from({ length: depth }, (_, i) => `%${level - depth + 2 + i}`).join('.');
      if (bullet || fmt) shown = true;
      const follow = place?.attrs['text:label-followed-by'];
      levels.set(level, {
        fmt: bullet ? 'bullet' : fmt ? (NUMBER[fmt] ?? 'decimal') : 'none',
        text: bullet ? `${before}${l.attrs['text:bullet-char'] ?? '•'}${after}` : l.attrs['loext:num-list-format'] ? l.attrs['loext:num-list-format'].replace(/%(\d+)%/g, '%$1') : fmt ? `${before}${chain}${after}` : '',
        start: Number(l.attrs['text:start-value'] ?? 1),
        left: place && length(place.attrs['fo:margin-left']) !== undefined ? len(place.attrs['fo:margin-left']) : len(pr?.attrs['text:space-before']) + width,
        first: place && length(place.attrs['fo:text-indent']) !== undefined ? len(place.attrs['fo:text-indent']) : -width,
        suff: follow === 'space' ? 'space' : follow === 'nothing' ? 'nothing' : 'tab',
        // A bullet keeps its own letter size, not the font that only that computer has.
        run: { b: run.b || undefined, i: run.i || undefined, color: run.color, size: /%$/.test(text?.attrs['fo:font-size'] ?? '') ? undefined : length(text?.attrs['fo:font-size']), font: bullet ? undefined : run.font },
      });
    }
    if (levels.size && (shown || !name.endsWith('#outline'))) this.lists.set(name, { numbering: this.file.numbering(levels), levels });
  }

  private listOf(name: string | undefined) {
    return (this.inSheet ? this.lists.get(`sheet:${name}`) : undefined) ?? this.lists.get(name ?? '');
  }

  private list(el: XmlElement, area: Area): string[] {
    const outer = area.list;
    const name = el.attrs['text:style-name'] ?? outer?.style;
    const def = this.listOf(name);
    const level = outer ? outer.level + 1 : 0;
    const levels = def?.levels ?? new Map<number, WordLevel>();
    const restart = () => this.file.list(def!.numbering, new Map(Array.from(levels, ([i, l]) => [i, l.start])));
    let num = 0;
    if (def && name) {
      const from = this.listIds.get(el.attrs['text:continue-list'] ?? '');
      if (outer && outer.style === name) num = outer.num;
      else if (from && from.style === name) num = from.num;
      else if (el.attrs['text:continue-numbering'] === 'true' && this.lastNum.has(name)) num = this.lastNum.get(name)!;
      else num = restart();
      this.lastNum.set(name, num);
      const id = el.attrs['xml:id'] ?? el.attrs['text:id'];
      if (id) this.listIds.set(id, { style: name, num });
    }
    const out: string[] = [];
    for (const item of elements(el)) {
      if (item.name !== 'text:list-item' && item.name !== 'text:list-header') continue;
      const start = item.attrs['text:start-value'];
      if (start !== undefined && def && name) {
        num = this.file.list(def.numbering, new Map([[level, Number(start)]]));
        this.lastNum.set(name, num);
      }
      const state = { style: name, numbering: def?.numbering ?? 0, num, level, levels, first: item.name === 'text:list-item' };
      out.push(...this.blocks(elements(item), { ...area, list: state }));
    }
    return out;
  }

  /* ---------------------------------------------------------------- pictures and shapes */

  async loadPictures(files: ZipFiles) {
    for (const root of [this.doc, this.sheet]) {
      for (const img of descendants(root, 'draw:image')) {
        const href = img.attrs['xlink:href'];
        if (!href || this.pictures.has(href)) continue;
        const path = href.replace(/^\.\//, '');
        this.pictures.set(href, /^(https?|file):/i.test(href) ? null : await files.bytes(path).catch(() => null));
        if (/^(https?|file):|^\.\.\//i.test(href)) this.file.notes.add('Pictures linked from the internet or another computer are not inside the file and were left out.');
      }
    }
  }

  /** Drawn shapes have an outline and a fill unless told otherwise; frames have neither. */
  private outline(g: Attrs, shape: boolean): (Graphic & { kind: 'picture' })['line'] {
    const b = borderLine(g['fo:border-top']) ?? borderLine(g['fo:border-left']);
    if (b) return { color: b.color ?? '#000000', width: b.width, dash: b.style === 'dashed' || b.style === 'dotted' };
    if (/^(none)?$/.test(g['draw:stroke'] ?? (shape ? 'solid' : ''))) return undefined;
    return { color: color(g['svg:stroke-color']) ?? '#000000', width: Math.max(0.5, len(g['svg:stroke-width'], 0.5)), dash: g['draw:stroke'] === 'dash', head: !!g['draw:marker-start'], tail: !!g['draw:marker-end'] };
  }

  private fill(g: Attrs, shape: boolean) {
    if (g['draw:fill'] === 'none') return undefined;
    if (g['draw:fill'] || (shape && !color(g['fo:background-color']))) return color(g['draw:fill-color']) ?? color(g['draw:start-color']) ?? (shape ? '#729fcf' : undefined);
    return color(g['fo:background-color']);
  }

  private graphicStyle(el: XmlElement) {
    const own = this.chain('graphic', el.attrs['draw:style-name']);
    // The family's defaults colour drawn shapes, not frames.
    return this.props(el.name === 'draw:frame' && own[0] === this.styles.get('graphic|') ? own.slice(1) : own, 'graphic');
  }

  /** The object and its box, measured from its anchor. */
  private graphic(el: XmlElement, area: Area): Graphic | null {
    const a = el.attrs;
    const g = this.graphicStyle(el);
    const paras = elements(el).filter((c) => /^text:(p|h|list)$/.test(c.name));
    if (el.name === 'draw:g') {
      const items = elements(el).map((c) => this.graphic(c, area)).filter((c): c is Graphic => !!c);
      if (!items.length) return null;
      const x = Math.min(...items.map((i) => i.x ?? 0));
      const y = Math.min(...items.map((i) => i.y ?? 0));
      const w = Math.max(...items.map((i) => (i.x ?? 0) + i.w)) - x;
      const h = Math.max(...items.map((i) => (i.y ?? 0) + i.h)) - y;
      return { kind: 'group', x, y, w: Math.max(w, 0.1), h: Math.max(h, 0.1), items, cx: x, cy: y, cw: Math.max(w, 0.1), ch: Math.max(h, 0.1) };
    }
    if (el.name === 'draw:a') return elements(el).map((c) => this.graphic(c, area)).find(Boolean) ?? null;
    if (el.name === 'draw:line' || (el.name === 'draw:connector' && a['svg:x1'])) {
      const [x1, y1, x2, y2] = ['svg:x1', 'svg:y1', 'svg:x2', 'svg:y2'].map((k) => len(a[k]));
      return { kind: 'shape', prst: 'line', x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipH: x2 < x1, flipV: y2 < y1, line: this.outline(g, true) ?? { color: '#000000', width: 0.5 } };
    }
    if (!/^draw:(frame|rect|ellipse|circle|custom-shape|polygon|polyline|path|regular-polygon|caption)$/.test(el.name)) return null;

    const boxEl = child(el, 'draw:text-box');
    const size = (key: string, rel: string, whole: number) => {
      const pct = /^([\d.]+)%$/.exec(a[rel] ?? '');
      return pct ? (whole * Number(pct[1])) / 100 : (length(a[key]) ?? length(boxEl?.attrs[`fo:min-${key.slice(4)}`]) ?? 0);
    };
    let w = size('svg:width', 'style:rel-width', area.width);
    let h = size('svg:height', 'style:rel-height', 700);
    let [x, y, rot] = [len(a['svg:x']), len(a['svg:y']), 0];
    const turn = a['draw:transform'];
    if (turn) {
      const t = transformBox(turn, w, h, (v) => len(v));
      [x, y, rot] = [x + t.cx - w / 2, y + t.cy - h / 2, t.rot];
    }
    const drawn = el.name !== 'draw:frame';
    const line = this.outline(g, drawn);
    const common = { x, y, rot: Math.abs(rot) > 0.05 ? rot : undefined };

    if (el.name === 'draw:frame' && !boxEl) {
      const images = children(el, 'draw:image').map((i) => i.attrs['xlink:href'] ?? '').filter((href) => this.pictures.get(href));
      const href = images.find((i) => /\.(png|jpe?g|gif|svg|webp|bmp)$/i.test(i)) ?? images[0];
      const bytes = href ? this.pictures.get(href) : null;
      if (!bytes) {
        if (!child(el, 'draw:object') && !child(el, 'draw:object-ole')) return null;
        this.file.notes.add('Charts and formulas without a saved picture show as an empty box.');
        return { kind: 'shape', prst: 'rect', ...common, w: w || 72, h: h || 24, line: { color: '#aaaaaa', width: 0.75, dash: true } };
      }
      const natural = pictureSize(bytes);
      if (!w && !h && natural) [w, h] = [natural.w, natural.h];
      else if (!h && natural) h = (w * natural.h) / natural.w;
      else if (!w && natural) w = (h * natural.w) / natural.h;
      const clip = /rect\(([^)]*)\)/.exec(g['fo:clip'] ?? '')?.[1].split(/[\s,]+/).filter(Boolean).map((v) => len(v));
      const crop = clip && clip.length === 4 && natural ? { t: clip[0] / natural.h, r: clip[1] / natural.w, b: clip[2] / natural.h, l: clip[3] / natural.w } : undefined;
      return { kind: 'picture', ...common, w, h, rid: this.file.picture(bytes, href), crop, line, flipH: /horizontal/.test(g['style:mirror'] ?? '') || undefined, flipV: /vertical/.test(g['style:mirror'] ?? '') || undefined };
    }

    const geo = geometry(el);
    const type = geo?.attrs['draw:type'] ?? '';
    const pad = (side: string, d: number) => len(g[`fo:padding-${side}`], d);
    const content = boxEl ? elements(boxEl) : paras;
    const inner = content.length && descendants({ name: '', attrs: {}, children: content }, 'text').length + textOf({ name: '', attrs: {}, children: content }).length + descendants({ name: '', attrs: {}, children: content }, 'draw:frame').length > 0;
    const text = inner ? this.blocks(content, { width: Math.max(8, w - pad('left', 0) - pad('right', 0)), body: false }).join('') : undefined;
    const valign = g['draw:textarea-vertical-align'] ?? (boxEl ? 'top' : 'middle');
    const pathOf = geo ? (NAMED.test(type) ? undefined : enhancedPath(geo)) : /poly|path/.test(el.name) ? plainPath(el) : undefined;
    return {
      kind: 'shape',
      ...common,
      w,
      h,
      prst: geo ? shapeName(type) : /ellipse|circle/.test(el.name) ? 'ellipse' : 'rect',
      path: pathOf,
      fill: el.name === 'draw:polyline' ? undefined : this.fill(g, drawn),
      line,
      text,
      insets: ['top', 'right', 'bottom', 'left'].map((s) => pad(s, 0)),
      anchor: valign === 'middle' ? 'ctr' : valign === 'bottom' ? 'b' : 't',
      flipH: geo?.attrs['draw:mirror-horizontal'] === 'true' || undefined,
      flipV: geo?.attrs['draw:mirror-vertical'] === 'true' || undefined,
    };
  }

  private drawing(el: XmlElement, area: Area): string {
    const shape = el.name === 'draw:a' ? (elements(el)[0] ?? el) : el;
    const graphic = this.graphic(shape, area);
    if (!graphic) return '';
    const how = shape.attrs['text:anchor-type'] ?? 'paragraph';
    const g = this.graphicStyle(shape);
    if (how === 'as-char') {
      const quarter = Math.abs(graphic.rot ?? 0) % 180;
      return rawRun(inlineXml({ ...(quarter > 45 && quarter < 135 ? { ...graphic, w: graphic.w, h: graphic.h } : graphic), x: 0, y: 0 }));
    }
    const frame = shape.name === 'draw:frame';
    const flow = g['style:wrap'] ?? (frame ? 'none' : 'run-through');
    const wrap: Wrap = flow === 'none' ? 'TopAndBottom' : flow === 'run-through' ? 'None' : 'Square';
    const hr = g['style:horizontal-rel'] ?? (how === 'page' ? 'page' : 'paragraph');
    const vr = g['style:vertical-rel'] ?? (how === 'page' ? 'page' : 'paragraph');
    const hp = g['style:horizontal-pos'] ?? 'from-left';
    const vp = g['style:vertical-pos'] ?? 'from-top';
    const h: Place = {
      rel: /^page(-end-margin|-start-margin)?$/.test(hr) ? (hr === 'page' ? 'page' : hr === 'page-start-margin' ? 'leftMargin' : 'rightMargin') : hr === 'page-content' ? 'margin' : hr === 'char' ? 'character' : 'column',
      at: /^(left|inside)$/.test(hp) ? 'left' : hp === 'center' ? 'center' : /^(right|outside)$/.test(hp) ? 'right' : (graphic.x ?? 0),
    };
    const v: Place = {
      rel: vr === 'page' ? 'page' : vr === 'page-content' ? 'margin' : vr === 'char' || vr === 'line' ? 'line' : 'paragraph',
      at: vp === 'top' ? 'top' : vp === 'middle' ? 'center' : vp === 'bottom' ? 'bottom' : (graphic.y ?? 0),
    };
    // "Top" of a paragraph is where the object starts, whatever its height.
    if (v.rel === 'paragraph' || v.rel === 'line') v.at = vp === 'top' ? 0 : vp === 'bottom' || vp === 'middle' ? 0 : v.at;
    return rawRun(anchorXml({ ...graphic, x: 0, y: 0 }, h, v, wrap, g['style:run-through'] === 'background' && wrap === 'None', wrap === 'TopAndBottom' ? len(g['fo:margin-bottom']) : 0));
  }

  /* ---------------------------------------------------------------- text */

  private inline(el: XmlElement, base: Attrs, runs: Runs, area: Area) {
    const style = this.run(base);
    const put = (text: string) => {
      runs.add(text, style);
      if (area.body) {
        const use = `${style.font ?? ''}|${style.size ?? 12}`;
        this.usage.set(use, (this.usage.get(use) ?? 0) + text.trim().length);
      }
    };
    for (const c of el.children) {
      if (typeof c === 'string') {
        let text = c.replace(/[ \t\r\n]+/g, ' ');
        if (runs.spaced && text[0] === ' ') text = text.slice(1);
        if (!text) continue;
        runs.spaced = text.endsWith(' ');
        put(text);
        continue;
      }
      switch (c.name) {
        case 'text:s':
          // The first space of a row of spaces may wrap; the others must stay.
          put(' '.repeat(Math.max(1, Number(c.attrs['text:c'] ?? 1))));
          runs.spaced = false;
          break;
        case 'text:tab':
          put('\t');
          runs.spaced = true;
          break;
        case 'text:line-break':
          put('\n');
          runs.spaced = true;
          break;
        case 'text:span': {
          const chain = this.chain('text', c.attrs['text:style-name']);
          this.inline(c, this.props([{ props: { text: base }, own: {} }, ...chain], 'text'), runs, area);
          break;
        }
        case 'text:note': {
          const body = child(c, 'text:note-body');
          runs.raw(rawRun(this.file.footnote(this.blocks(elements(body), { width: area.width, body: false }).join('')), style));
          break;
        }
        case 'text:page-number':
        case 'text:page-count':
          if (area.band) runs.raw(rawRun(`<w:instrText>${c.name === 'text:page-number' ? 'PAGE' : 'NUMPAGES'}</w:instrText>`));
          else put(textOf(c));
          break;
        case 'text:soft-page-break':
          if (area.body) runs.raw(rawRun('<w:lastRenderedPageBreak/>'));
          break;
        case 'text:ruby':
          this.inline(child(c, 'text:ruby-base') ?? c, base, runs, area);
          break;
        case 'office:annotation':
        case 'office:annotation-end':
        case 'text:tracked-changes':
        case 'text:sequence-decls':
        case 'office:event-listeners':
        case 'svg:title':
        case 'svg:desc':
          break;
        default:
          if (c.name.startsWith('draw:')) {
            const xml = this.drawing(c, area);
            if (xml) runs.raw(xml);
            runs.spaced = false;
          } else this.inline(c, base, runs, area);
      }
    }
  }

  private paragraph(el: XmlElement, area: Area, first: boolean): string {
    const name = el.attrs['text:style-name'];
    const chain = this.chain('paragraph', name);
    const pa = this.props(chain, 'paragraph');
    const base = this.props(chain, 'text');
    const p = this.para(pa, chain);
    // The paragraph's own letters set the look of its number and its line height. Neighbours count as one style
    // when the named style behind their automatic ones is the same.
    const named = this.style('paragraph', name)?.parent && /^(P|a)\d+$/.test(name ?? '') ? this.style('paragraph', name)!.parent : name;
    const look = this.run(base);
    p.style = this.file.style(named ?? '', { font: look.font, size: look.size, b: look.b, i: look.i });
    if ((pa['fo:break-before'] === 'page' && !first) || this.breakNext) p.pageBreak = true;
    this.breakNext = false;
    if (pa['fo:break-after'] === 'page' && area.body) this.breakNext = true;
    if (el.name === 'text:h') p.outline = Math.min(8, Math.max(0, Number(el.attrs['text:outline-level'] ?? 1) - 1));

    const own = this.style('paragraph', name)?.own ?? {};
    const list = area.list;
    if (list && list.levels.size) {
      const level = list.levels.get(list.level);
      // The list places its paragraphs, unless this very paragraph was moved by hand.
      const moved = own['fo:margin-left'] !== undefined || own['fo:text-indent'] !== undefined;
      if (list.first && list.num) p.num = { id: list.num, level: list.level };
      if (!moved) {
        if (p.num) {
          delete p.left;
          delete p.first;
        } else [p.left, p.first] = [level?.left ?? 0, 0];
      } else if (!p.num) p.first = 0;
      list.first = false;
    } else if (el.name === 'text:h' && p.outline !== undefined && el.attrs['text:is-list-header'] !== 'true') {
      const def = this.lists.get('#outline');
      const level = def?.levels.get(p.outline);
      if (def && level && level.fmt !== 'none' && this.style('paragraph', name)?.list !== '') {
        if (!this.lastNum.has('#outline')) this.lastNum.set('#outline', this.file.list(def.numbering));
        p.num = { id: this.lastNum.get('#outline')!, level: p.outline };
        if (own['fo:margin-left'] === undefined) {
          delete p.left;
          delete p.first;
        }
      }
    }

    const runs = new Runs();
    if (area.body) {
      // A page the document starts itself is counted already.
      if (p.pageBreak) this.pageEmpty = true;
      if (this.softBreak && !this.pageEmpty) runs.raw(rawRun('<w:lastRenderedPageBreak/>'));
      this.softBreak = false;
      for (const w of this.waiting.splice(0)) runs.raw(w);
    }
    runs.filled = false;
    this.inline(el, base, runs, area);
    if (runs.filled) this.pageEmpty = false;
    // An empty line is as tall as the letters it was typed in.
    if (!runs.filled && !p.num && (!p.line || p.line.rule === 'auto')) p.line = { rule: 'exact', value: len(base['fo:font-size'], 12) * 1.2 * (p.line?.value ?? 1) };
    return paraXml(p, runs.xml());
  }

  /* ---------------------------------------------------------------- tables */

  private table(el: XmlElement, area: Area): string {
    const t = this.props(this.chain('table', el.attrs['table:style-name']), 'table');
    const widths: number[] = [];
    let relative = 0;
    const columns = (parent: XmlElement) => {
      for (const c of elements(parent)) {
        if (/^table:table-(columns|column-group|header-columns)$/.test(c.name)) columns(c);
        if (c.name !== 'table:table-column') continue;
        const p = this.props(this.chain('table-column', c.attrs['table:style-name']), 'table-column');
        const rel = parseFloat(p['style:rel-column-width'] ?? '');
        const w = length(p['style:column-width']) ?? 0;
        if (!w && rel) relative += 1;
        for (let i = 0; i < Math.min(100, Number(c.attrs['table:number-columns-repeated'] ?? 1)); i += 1) widths.push(w || rel || 0);
      }
    };
    columns(el);
    const margins = [len(t['fo:margin-left']), len(t['fo:margin-right'])];
    const pct = /^([\d.]+)%$/.exec(t['style:rel-width'] ?? '');
    const full = pct ? (area.width * Number(pct[1])) / 100 : t['table:align'] === 'margins' || !length(t['style:width']) ? area.width - margins[0] - margins[1] : len(t['style:width']);

    const rows: WordRow[] = [];
    /** Cells that run down: rows left and columns covered, by first column. */
    const open = new Map<number, { rows: number; span: number; cell: WordCell }>();
    const cellsOf = (tr: XmlElement, rowProps: Attrs): WordCell[] => {
      const out: WordCell[] = [];
      let col = 0;
      for (const c of elements(tr)) {
        if (!/^table:(covered-)?table-cell$/.test(c.name)) continue;
        const span = Math.max(1, Number(c.attrs['table:number-columns-spanned'] ?? 1));
        for (let n = Math.min(100, Number(c.attrs['table:number-columns-repeated'] ?? 1)); n > 0; n -= 1) {
          if (c.name === 'table:covered-table-cell') {
            const above = open.get(col);
            if (above && above.rows > 0) {
              out.push({ xml: '', col, span: above.span, merge: 'continue', borders: above.cell.borders });
              above.rows -= 1;
            }
            col += 1;
            continue;
          }
          const p = this.props(this.chain('table-cell', c.attrs['table:style-name'] ?? tr.attrs['table:default-cell-style-name']), 'table-cell');
          const down = Math.max(1, Number(c.attrs['table:number-rows-spanned'] ?? 1));
          const pad = { top: len(p['fo:padding-top']), left: len(p['fo:padding-left']), bottom: len(p['fo:padding-bottom']), right: len(p['fo:padding-right']) };
          const w = widths.slice(col, col + span).reduce((a, b) => a + b, 0);
          const cell: WordCell = {
            xml: this.blocks(elements(c), { width: Math.max(8, (relative ? full / Math.max(1, widths.length) : w || full) - pad.left - pad.right), body: false }).join(''),
            col,
            span,
            merge: down > 1 ? 'restart' : undefined,
            borders: { top: borderLine(p['fo:border-top']), left: borderLine(p['fo:border-left']), bottom: borderLine(p['fo:border-bottom']), right: borderLine(p['fo:border-right']) },
            bg: color(p['fo:background-color']) ?? color(rowProps['fo:background-color']) ?? color(t['fo:background-color']),
            pad,
            valign: p['style:vertical-align'] === 'middle' ? 'center' : p['style:vertical-align'] === 'bottom' ? 'bottom' : undefined,
          };
          out.push(cell);
          if (down > 1) open.set(col, { rows: down - 1, span, cell });
          else open.delete(col);
          // The columns it spans follow as covered cells.
          col += 1;
        }
      }
      return out;
    };
    const walk = (parent: XmlElement, head: boolean) => {
      for (const c of elements(parent)) {
        if (c.name === 'table:table-header-rows') walk(c, true);
        else if (c.name === 'table:table-rows' || c.name === 'table:table-row-group') walk(c, head);
        else if (c.name === 'table:table-row') {
          const p = this.props(this.chain('table-row', c.attrs['table:style-name']), 'table-row');
          for (let n = Math.min(100, Number(c.attrs['table:number-rows-repeated'] ?? 1)); n > 0; n -= 1) rows.push({ cells: cellsOf(c, p), head, height: length(p['style:row-height']) ?? length(p['style:min-row-height']) });
        }
      }
    };
    walk(el, false);
    const count = Math.max(1, widths.length, ...rows.map((r) => r.cells.reduce((m, c) => Math.max(m, c.col + c.span), 0)));
    while (widths.length < count) widths.push(0);
    const total = widths.reduce((a, b) => a + b, 0);
    const blank = widths.filter((w) => !w).length;
    const grid = !total ? widths.map(() => full / count) : relative ? widths.map((w) => (w * full) / total) : widths.map((w) => w || Math.max(20, (full - total) / blank));
    const align = t['table:align'];
    return tableXml({ grid, rows, align: align === 'center' ? 'center' : align === 'right' ? 'right' : undefined, indent: margins[0] });
  }

  /* ---------------------------------------------------------------- blocks, pages, sections */

  private blocks(list: XmlElement[], area: Area): string[] {
    const out: string[] = [];
    for (const el of list) this.block(el, area, out, false);
    return out;
  }

  private block(el: XmlElement, area: Area, out: string[], first: boolean) {
    switch (el.name) {
      case 'text:p':
      case 'text:h':
        out.push(this.paragraph(el, area, first));
        return;
      case 'text:list':
        out.push(...this.list(el, area));
        return;
      case 'table:table': {
        const t = this.props(this.chain('table', el.attrs['table:style-name']), 'table');
        if (area.body && ((t['fo:break-before'] === 'page' && !first) || this.breakNext)) out.push(`<w:p>${PAGE_BREAK_RUN}</w:p>`);
        else if (this.softBreak && area.body && !this.pageEmpty) out.push(paraXml({ line: { rule: 'exact', value: 0.05 } }, rawRun('<w:lastRenderedPageBreak/>')));
        if (area.body) this.softBreak = false;
        this.breakNext = t['fo:break-after'] === 'page' && area.body;
        out.push(this.table(el, area));
        if (area.body) this.pageEmpty = false;
        return;
      }
      case 'text:soft-page-break':
        this.softBreak = area.body;
        return;
      case 'text:sequence-decls':
      case 'text:variable-decls':
      case 'text:user-field-decls':
      case 'text:tracked-changes':
      case 'office:forms':
      case 'text:alphabetical-index-auto-mark-file':
        return;
      default:
        if (el.name.startsWith('draw:')) {
          const xml = this.drawing({ ...el, attrs: { 'text:anchor-type': 'page', ...el.attrs } }, area);
          if (xml && area.body) this.waiting.push(xml);
          else if (xml) out.push(`<w:p>${xml}</w:p>`);
        } else if (/^text:/.test(el.name) && el.attrs['text:display'] !== 'none') {
          // Sections, tables of contents, indexes: their contents, in place.
          if (!/-source$/.test(el.name)) for (const c of elements(el)) this.block(c, area, out, false);
        }
    }
  }

  private band(master: XmlElement | undefined, kind: 'header' | 'footer', width: number): string | undefined {
    const el = child(master, `style:${kind}`);
    if (!el || el.attrs['style:display'] === 'false') return undefined;
    this.inSheet = true;
    const xml = this.blocks(elements(el), { width, body: false, band: true }).join('');
    this.inSheet = false;
    return xml ? this.file.band(kind, xml) : undefined;
  }

  private section(name: string | undefined): WordSection {
    const master = this.masters.get(name ?? '') ?? this.masters.get('Standard') ?? Array.from(this.masters.values())[0];
    const layout = this.layouts.get(master?.attrs['style:page-layout-name'] ?? '');
    const p = expand(child(layout, 'style:page-layout-properties')?.attrs ?? {});
    let [width, height] = [len(p['fo:page-width'], 595.3), len(p['fo:page-height'], 841.9)];
    if (p['style:print-orientation'] === 'landscape' && width < height) [width, height] = [height, width];
    const m = { top: len(p['fo:margin-top'], 56.7), right: len(p['fo:margin-right'], 56.7), bottom: len(p['fo:margin-bottom'], 56.7), left: len(p['fo:margin-left'], 56.7) };
    const inner = width - m.left - m.right;
    // Headers sit under the page margin and push the text down; Word counts both as the margin.
    const room = (kind: 'header' | 'footer') => {
      const h = child(child(layout, `style:${kind}-style`), 'style:header-footer-properties')?.attrs ?? {};
      return Math.max(len(h['svg:height']) || len(h['fo:min-height']), 14);
    };
    const s: WordSection = { width, height, ...m, header: m.top, footer: m.bottom };
    const next = this.masters.get(master?.attrs['style:next-style-name'] ?? '');
    const lasting = next && next !== master ? next : master;
    const head = this.band(lasting, 'header', inner);
    const foot = this.band(lasting, 'footer', inner);
    if (head) s.headers = { default: head };
    if (foot) s.footers = { default: foot };
    if (lasting !== master) {
      s.titlePage = true;
      const firstHead = this.band(master, 'header', inner);
      const firstFoot = this.band(master, 'footer', inner);
      if (firstHead) s.headers = { ...s.headers, first: firstHead };
      if (firstFoot) s.footers = { ...s.footers, first: firstFoot };
    }
    if (head || s.headers) s.top += room('header');
    if (foot || s.footers) s.bottom += room('footer');
    const cols = child(child(layout, 'style:page-layout-properties'), 'style:columns');
    s.columns = Number(cols?.attrs['fo:column-count'] ?? 1);
    return s;
  }

  read(): { body: string; normal: RunStyle } {
    const masterOf = (el: XmlElement): string | undefined => {
      if (el.name === 'text:p' || el.name === 'text:h') return this.style('paragraph', el.attrs['text:style-name'])?.master || undefined;
      if (el.name === 'table:table') return this.style('table', el.attrs['table:style-name'])?.master || undefined;
      if (/^text:(section|list|list-item|table-of-content|index-body)$/.test(el.name)) {
        const inner = elements(el).find((c) => /^(text:(p|h|list|list-item|section|index-body)|table:table)$/.test(c.name));
        return inner ? masterOf(inner) : undefined;
      }
      return undefined;
    };
    const done: string[] = [];
    let out: string[] = [];
    let master: string | undefined;
    let sect: WordSection | null = null;
    let started = false;
    for (const el of elements(this.body)) {
      const content = /^(text:(p|h|list|section|table-of-content)|table:table)$/.test(el.name);
      const wants = masterOf(el);
      const fresh = content && (!started || (wants !== undefined && wants !== master));
      if (fresh) {
        if (sect && out.length) done.push(this.close(out, sect));
        out = [];
        master = wants ?? 'Standard';
        sect = this.section(master);
        this.width = sect.width - sect.left - sect.right;
        this.breakNext = false;
        started = true;
      }
      this.block(el, { width: this.width, body: true }, out, fresh);
    }
    sect ??= this.section(undefined);
    if (this.waiting.length) out.push(`<w:p>${this.waiting.splice(0).join('')}</w:p>`);
    const [font, size] = (Array.from(this.usage).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '|12').split('|');
    return { body: done.join('') + out.join('') + this.file.section(sect), normal: { font: font || 'Liberation Serif', size: Number(size) || 12 } };
  }

  /** Ends a section: its page set-up goes on its last paragraph. */
  private close(blocks: string[], sect: WordSection): string {
    const last = blocks[blocks.length - 1];
    const pr = this.file.section(sect);
    if (!last.startsWith('<w:p>')) return `${blocks.join('')}${paraXml({ line: { rule: 'exact', value: 1 } }, '', pr)}`;
    const end = last.startsWith('<w:p><w:pPr>') ? last.indexOf('</w:pPr>') : -1;
    blocks[blocks.length - 1] = end > 0 ? `${last.slice(0, end)}${pr}${last.slice(end)}` : `<w:p><w:pPr>${pr}</w:pPr>${last.slice(5)}`;
    return blocks.join('');
  }
}

/** Shapes the engine draws well by name; the others use the outline written in the file. */
const NAMED = /^(rectangle|round-rectangle|ellipse|circle|flowchart-(terminator|connector|alternate-process))$/;
