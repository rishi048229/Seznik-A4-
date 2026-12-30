import { escapeHtml } from '@/lib/documents/html';

import { docHtml, type DocOptions } from './doc-html';
import type { DocxResult } from './docx';
import { metafilePicture, toBase64 } from './metafile';
import {
  PAGE_BREAK_RUN,
  WordFile,
  anchorXml,
  inlineXml,
  paraXml,
  rawRun,
  runXml,
  tableXml,
  type BorderLine,
  type Crop,
  type Graphic,
  type ParaStyle,
  type Place,
  type RunStyle,
  type WordCell,
  type WordLevel,
  type WordSection,
  type Wrap,
} from './odt-word';
import { charsetPage, decodeBytes, destination, groups, isGroup, isSymbolFont, isWord, plainText, readRtf, symbolText, wordOf, type RtfGroup } from './rtf-tokens';
import { attr, child, children, descendants, elements, local, parseXml, path, textOf, type XmlElement } from './xml';
import { imageMime } from './zip';

/**
 * RTF → pages. The file is read into Word's own building blocks (odt-word.ts) and drawn by the Word engine, so
 * fonts, sizes, colours, indents, tabs, tables, headers, pictures and text boxes land where the file puts them.
 */

/** Groups whose text is not part of the document. */
const SKIP = new Set(['fonttbl', 'colortbl', 'stylesheet', 'info', 'listtable', 'listoverridetable', 'rsidtbl', 'generator', 'xmlnstbl', 'themedata', 'colorschememapping', 'datastore', 'latentstyles', 'pgdsctbl', 'bkmkstart', 'bkmkend', 'filetbl', 'revtbl', 'mmathPr', 'shprslt', 'pgptbl', 'template', 'private', 'nonesttables', 'do', 'objdata', 'objclass', 'annotation', 'atnid', 'atnauthor', 'atrfstart', 'atrfend', 'comment', 'xe', 'tc', 'tcn', 'rxe', 'txe', 'fldinst', 'formfield', 'picprop', 'blipuid']);
/** Destinations marked "ignorable" (\*) that this reader does know. */
const STARRED = new Set(['shppict', 'nesttableprops', 'moveto', 'fldrslt', 'footnote', 'shptxt', 'result']);

const HEADERS: Record<string, ['headers' | 'footers', 'default' | 'first' | 'even']> = {
  header: ['headers', 'default'], headerr: ['headers', 'default'], headerl: ['headers', 'even'], headerf: ['headers', 'first'],
  footer: ['footers', 'default'], footerr: ['footers', 'default'], footerl: ['footers', 'even'], footerf: ['footers', 'first'],
};

const CHARS: Record<string, string> = { tab: '\t', line: '\n', emdash: '—', endash: '–', bullet: '•', lquote: '‘', rquote: '’', ldblquote: '“', rdblquote: '”', emspace: '\u2003', enspace: '\u2002', qmspace: '\u2005', zwj: '\u200d', zwnj: '\u200c' };

const FORMATS: Record<number, string> = { 0: 'decimal', 1: 'upperRoman', 2: 'lowerRoman', 3: 'upperLetter', 4: 'lowerLetter', 5: 'ordinal', 22: 'decimalZero', 23: 'bullet', 255: 'none' };

/** Office shape numbers → the outlines the engine draws. */
const SHAPES: Record<number, string> = { 1: 'rect', 2: 'roundRect', 3: 'ellipse', 4: 'diamond', 5: 'triangle', 6: 'rtTriangle', 7: 'parallelogram', 8: 'trapezoid', 9: 'hexagon', 10: 'octagon', 11: 'plus', 12: 'star5', 13: 'rightArrow', 15: 'homePlate', 20: 'line', 32: 'straightConnector1', 33: 'bentConnector2', 34: 'bentConnector3', 55: 'chevron', 56: 'pentagon', 62: 'wedgeRoundRectCallout', 66: 'leftArrow', 67: 'downArrow', 68: 'upArrow', 69: 'leftRightArrow', 109: 'rect', 110: 'flowChartDecision', 111: 'flowChartInputOutput', 116: 'flowChartTerminator', 120: 'flowChartConnector', 176: 'flowChartAlternateProcess' };

type Chr = { font: number; size: number; b?: boolean; i?: boolean; u?: string; strike?: boolean; color?: number; bg?: number; shade?: number; va?: RunStyle['va']; caps?: boolean; smallCaps?: boolean; hidden?: boolean; deleted?: boolean; spacing?: number };
type Para = ParaStyle & { intbl?: boolean; itap?: number; ls?: number; ilvl?: number };
type State = { chr: Chr; para: Para };

type CellDef = { x: number; borders: NonNullable<WordCell['borders']>; bg?: string; pad?: WordCell['pad']; valign?: WordCell['valign']; v?: WordCell['merge']; h?: boolean };
type RowDef = { left: number; gap: number; cells: CellDef[]; next: Omit<CellDef, 'x'>; align?: 'center' | 'right'; height?: number; head?: boolean; pad: Record<string, number> };
type Row = { cells: string[]; def: RowDef };
type Block = string | Row[];

const newRow = (): RowDef => ({ left: 0, gap: 0, cells: [], next: { borders: {} }, pad: {} });
const SIDES: Record<string, 'top' | 'left' | 'bottom' | 'right'> = { t: 'top', l: 'left', b: 'bottom', r: 'right' };

class RtfDoc {
  readonly file = new WordFile();
  readonly fonts = new Map<number, { name: string; page: number }>();
  readonly colors: (string | undefined)[] = [];
  readonly lists = new Map<number, number>();
  /** How much text is set in each font and size: the commonest is the document's body text. */
  readonly usage = new Map<string, number>();
  readonly defaultFont: number;
  readonly page: number;
  section: WordSection;
  readonly paper: WordSection;

  constructor(readonly root: RtfGroup) {
    const flat = (name: string) => wordOf(root, name);
    this.page = flat('ansicpg') || (flat('mac') !== undefined ? 10000 : flat('pc') !== undefined ? 437 : flat('pca') !== undefined ? 850 : 1252);
    this.defaultFont = flat('deff') ?? 0;
    const side = (name: string, d: number) => Math.abs(flat(name) ?? d) / 20;
    this.paper = { width: side('paperw', 12240), height: side('paperh', 15840), top: side('margt', 1440), right: side('margr', 1800), bottom: side('margb', 1440), left: side('margl', 1800) };
    if (flat('landscape') !== undefined && this.paper.width < this.paper.height) [this.paper.width, this.paper.height] = [this.paper.height, this.paper.width];
    this.section = { ...this.paper };
    for (const g of root.items) {
      if (!isGroup(g)) continue;
      const { name } = destination(g);
      if (name === 'fonttbl') this.readFonts(g);
      else if (name === 'colortbl') this.readColors(g);
    }
    this.readLists();
  }

  private readFonts(g: RtfGroup) {
    let id: number | null = null;
    let page = this.page;
    let name = '';
    const end = () => {
      if (id !== null && name.trim()) this.fonts.set(id, { name: decodeBytes(name, page).trim(), page });
      name = '';
    };
    const visit = (group: RtfGroup) => {
      for (const i of group.items) {
        if (isGroup(i)) {
          const d = destination(i);
          if (!d.star && d.name !== 'falt') visit(i);
        } else if (isWord(i)) {
          if (i.w === 'f') {
            end();
            [id, page] = [i.p ?? 0, this.page];
          } else if (i.w === 'fcharset') page = charsetPage(i.p, this.page);
          else if (i.w === 'cpg' && i.p) page = i.p;
        } else if ('t' in i || 'u' in i) {
          const t = 't' in i ? i.t : i.u;
          const semi = t.indexOf(';');
          name += semi < 0 ? t : t.slice(0, semi);
          if (semi >= 0) end();
        }
      }
    };
    visit(g);
    end();
  }

  private readColors(g: RtfGroup) {
    let rgb: (number | null)[] = [null, null, null];
    for (const i of g.items) {
      if (isWord(i)) {
        const k = ['red', 'green', 'blue'].indexOf(i.w);
        if (k >= 0) rgb[k] = i.p ?? 0;
      } else if ('t' in i) {
        for (const c of i.t) {
          if (c !== ';') continue;
          this.colors.push(rgb.every((v) => v === null) ? undefined : `#${rgb.map((v) => Math.min(255, v ?? 0).toString(16).padStart(2, '0')).join('')}`);
          rgb = [null, null, null];
        }
      }
    }
  }

  private readLists() {
    const find = (name: string) => this.root.items.find((i): i is RtfGroup => isGroup(i) && destination(i).name === name);
    const table = find('listtable');
    const overrides = find('listoverridetable');
    if (!table || !overrides) return;
    const numberings = new Map<number, number>();
    for (const list of groups(table, 'list')) {
      const levels = new Map<number, WordLevel>();
      groups(list, 'listlevel').forEach((l, index) => {
        const nfc = wordOf(l, 'levelnfcn') ?? wordOf(l, 'levelnfc') ?? 0;
        const font = this.fonts.get(wordOf(l, 'f') ?? -1)?.name;
        const raw = plainText(groups(l, 'leveltext')[0] ?? { items: [] });
        const chars = Array.from(raw.slice(1).replace(/;$/, ''));
        const text = chars.map((c) => (c.charCodeAt(0) < 9 ? `%${c.charCodeAt(0) + 1}` : c)).join('');
        levels.set(index, {
          fmt: FORMATS[nfc] ?? 'decimal',
          text: isSymbolFont(font) ? symbolText(text, font!) : text,
          start: wordOf(l, 'levelstartat') ?? 1,
          left: (wordOf(l, 'li') ?? 0) / 20,
          first: (wordOf(l, 'fi') ?? 0) / 20,
          suff: (['tab', 'space', 'nothing'] as const)[wordOf(l, 'levelfollow') ?? 0],
        });
      });
      numberings.set(wordOf(list, 'listid') ?? 0, this.file.numbering(levels));
    }
    for (const o of groups(overrides, 'listoverride')) {
      const numbering = numberings.get(wordOf(o, 'listid') ?? 0);
      if (numbering === undefined) continue;
      const start = new Map<number, number>();
      groups(o, 'lfolevel').forEach((l, i) => {
        const at = wordOf(l, 'levelstartat');
        if (typeof at === 'number') start.set(i, at);
      });
      this.lists.set(wordOf(o, 'ls') ?? 0, this.file.list(numbering, start.size ? start : undefined));
    }
  }

  color(index: number | null | undefined) {
    return index ? this.colors[index] : undefined;
  }

  /** The body text's font and size. */
  normal(): RunStyle {
    const [font, size] = (Array.from(this.usage).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '|12').split('|');
    return { font: font || this.fonts.get(this.defaultFont)?.name || 'Times New Roman', size: Number(size) };
  }

  plain(): Chr {
    return { font: this.defaultFont, size: 12 };
  }
}

/** One stream of paragraphs and tables: the body, a header, a footnote or the inside of a text box. */
class Story {
  private runs: string[] = [];
  private pending: { style: RunStyle; key: string; text: string } | null = null;
  private filled = false;
  /** Blocks of the body, then of the open cell at each table depth, and that row's finished cells. */
  private levels: Block[][] = [[]];
  private cells: string[][] = [[]];
  private row = newRow();
  private rowOpen = false;
  private border: BorderLine | null = null;
  private tab: { type: string; leader?: string } = { type: 'left' };
  private marked = false;
  /** The last picture was a drawing no browser can show. */
  private lost = false;
  private inlineShape = false;

  constructor(
    private doc: RtfDoc,
    private main: boolean,
    /** A header or footer, where page numbers are left out. */
    private band = false
  ) {}

  /* ---------------------------------------------------------------- text */

  private style(c: Chr): RunStyle {
    const font = this.doc.fonts.get(c.font)?.name;
    return { font: isSymbolFont(font) ? undefined : font, size: c.size, b: c.b || undefined, i: c.i || undefined, u: c.u, strike: c.strike, color: this.doc.color(c.color), bg: this.doc.color(c.bg) ?? this.doc.color(c.shade), va: c.va, caps: c.caps, smallCaps: c.smallCaps, spacing: c.spacing };
  }

  /** Text in one look is gathered into one run: letters that join (Hindi, Gujarati…) must not be split. */
  private emit(text: string, c: Chr) {
    if (!text || c.hidden || c.deleted) return;
    const style = this.style(c);
    const key = JSON.stringify(style);
    if (this.pending?.key === key) this.pending.text += text;
    else {
      this.flush();
      this.pending = { style, key, text };
    }
    this.filled = true;
    if (this.main) {
      const use = `${style.font ?? ''}|${c.size}`;
      this.doc.usage.set(use, (this.doc.usage.get(use) ?? 0) + text.trim().length);
    }
  }

  private flush() {
    if (this.pending) this.runs.push(runXml(this.pending.text, this.pending.style));
    this.pending = null;
  }

  private raw(xml: string) {
    this.flush();
    this.runs.push(xml);
    this.filled = true;
  }

  private text(bytes: string, c: Chr) {
    const font = this.doc.fonts.get(c.font);
    this.emit(isSymbolFont(font?.name) ? symbolText(bytes, font!.name) : decodeBytes(bytes, font?.page ?? this.doc.page), c);
  }

  /* ---------------------------------------------------------------- paragraphs and tables */

  private depth(p: Para) {
    return Math.max(p.itap ?? (p.intbl ? 1 : 0), p.intbl || this.rowOpen ? 1 : 0);
  }

  private endPara(st: State, depth = this.depth(st.para), sectPr = '') {
    this.flush();
    const { intbl: _i, itap: _t, ls, ilvl, ...p } = st.para;
    const num = ls !== undefined && !this.marked ? this.doc.lists.get(ls) : undefined;
    const props: ParaStyle = { ...p, pageBreak: p.pageBreak || undefined };
    if (num) props.num = { id: num, level: ilvl ?? 0 };
    // Line heights and list numbers follow the letters of the paragraph's own mark.
    const { font, size } = this.style(st.chr);
    props.style = this.doc.file.style(p.style ?? '', { font, size });
    // An empty line is as tall as the letters it was typed in.
    if (!this.filled && !num && (!p.line || p.line.rule === 'auto')) props.line = { rule: 'exact', value: st.chr.size * 1.2 * (p.line?.value ?? 1) };
    while (this.levels.length <= depth) {
      this.levels.push([]);
      this.cells.push([]);
    }
    this.levels[depth].push(paraXml(props, this.runs.join(''), sectPr));
    this.runs = [];
    this.filled = false;
    this.marked = false;
  }

  private endCell(st: State, depth: number) {
    this.endPara(st, depth);
    this.cells[depth].push(this.render(this.levels[depth]));
    this.levels[depth] = [];
  }

  private endRow(depth: number) {
    const cells = this.cells[depth] ?? [];
    this.cells[depth] = [];
    if (this.levels[depth]) this.levels[depth] = [];
    if (!cells.length) return;
    const into = this.levels[depth - 1];
    const last = into[into.length - 1];
    const row = { cells, def: this.row };
    if (last && typeof last !== 'string') last.push(row);
    else into.push([row]);
  }

  private render(blocks: Block[]): string {
    return blocks.map((b) => (typeof b === 'string' ? b : this.table(b))).join('');
  }

  private table(rows: Row[]): string {
    // Rows may have different cell edges: every edge becomes a grid line, and cells span between them.
    const edges: number[] = [];
    const all = rows.flatMap((r) => [r.def.left, ...r.def.cells.map((c) => c.x)]).sort((a, b) => a - b);
    for (const x of all) if (!edges.length || x - edges[edges.length - 1] > 1) edges.push(x);
    const at = (x: number) => edges.reduce((best, e, i) => (Math.abs(e - x) < Math.abs(edges[best] - x) ? i : best), 0);
    const first = rows[0].def;
    return tableXml({
      grid: edges.slice(1).map((x, i) => x - edges[i]),
      align: first.align,
      indent: edges[0],
      pad: { left: first.pad.left ?? first.gap, right: first.pad.right ?? first.gap, top: first.pad.top ?? 0, bottom: first.pad.bottom ?? 0 },
      rows: rows.map(({ cells, def }) => {
        const out: WordCell[] = [];
        let from = at(def.left);
        def.cells.forEach((c, i) => {
          const to = Math.max(from + (c.h ? 0 : 1), at(c.x));
          const prev = out[out.length - 1];
          if (c.h && prev) {
            prev.span += to - from;
            prev.borders = { ...prev.borders, right: c.borders.right };
          } else out.push({ xml: cells[i] ?? '', col: from, span: Math.max(1, to - from), merge: c.v, borders: c.borders, bg: c.bg, pad: c.pad, valign: c.valign });
          from = to;
        });
        return { cells: out, height: def.height, head: def.head };
      }),
    });
  }

  /* ---------------------------------------------------------------- pictures and shapes */

  private pictBytes(g: RtfGroup): Uint8Array {
    const bin = g.items.find((i): i is { bin: string } => 'bin' in i);
    if (bin) return Uint8Array.from(bin.bin, (c) => c.charCodeAt(0));
    const hex = g.items.map((i) => ('t' in i ? i.t : '')).join('').replace(/[^0-9a-f]/gi, '');
    const out = new Uint8Array(hex.length >> 1);
    const nibble = (k: number) => (k < 58 ? k - 48 : (k | 32) - 87);
    for (let i = 0; i < out.length; i += 1) out[i] = (nibble(hex.charCodeAt(i * 2)) << 4) | nibble(hex.charCodeAt(i * 2 + 1));
    return out;
  }

  /** The picture of a \pict group at the size and crop it asks for. */
  private pict(g: RtfGroup): (Graphic & { kind: 'picture' }) | null {
    const bytes = this.pictBytes(g);
    if (bytes.length < 16) return null;
    const v = (name: string) => wordOf(g, name) ?? 0;
    const meta = wordOf(g, 'wmetafile') !== undefined || wordOf(g, 'emfblip') !== undefined;
    this.lost = (meta && !metafilePicture(bytes)) || wordOf(g, 'macpict') !== undefined || wordOf(g, 'wbitmap') !== undefined;
    // Without a size of its own: metafiles count hundredths of a millimetre, bitmaps pixels.
    const unit = meta ? 1440 / 2540 : 15;
    const gw = v('picwgoal') || v('picw') * unit;
    const gh = v('pichgoal') || v('pich') * unit;
    if (gw <= 0 || gh <= 0) return null;
    const crop: Crop = { l: v('piccropl') / gw, t: v('piccropt') / gh, r: v('piccropr') / gw, b: v('piccropb') / gh };
    const w = (gw * Math.max(0.01, 1 - crop.l - crop.r) * (v('picscalex') || 100)) / 100 / 20;
    const h = (gh * Math.max(0.01, 1 - crop.t - crop.b) * (v('picscaley') || 100)) / 100 / 20;
    const props = this.shapeProps(groups(g, 'picprop')[0]);
    return { kind: 'picture', rid: this.doc.file.picture(bytes, `${bytes.length}:${plainText({ items: groups(g, 'blipuid') }) || Math.random()}`), w, h, crop, rot: Number(props.rotation?.text ?? 0) / 65536 || undefined };
  }

  private isLost() {
    return this.lost;
  }

  private shapeProps(g: RtfGroup | undefined): Record<string, { text: string; group: RtfGroup }> {
    const out: Record<string, { text: string; group: RtfGroup }> = {};
    for (const sp of g ? groups(g, 'sp') : []) {
      const name = plainText(groups(sp, 'sn')[0] ?? { items: [] }).trim();
      const value = groups(sp, 'sv')[0];
      if (name && value) out[name] = { text: plainText(value).trim(), group: value };
    }
    return out;
  }

  private freeform(sp: Record<string, { text: string }>): string | undefined {
    const pts = Array.from((sp.pVertices?.text ?? '').matchAll(/\((-?\d+),(-?\d+)\)/g), (m) => `<a:pt x="${m[1]}" y="${m[2]}"/>`);
    if (pts.length < 2) return undefined;
    const codes = (sp.pSegmentInfo?.text ?? '').split(';').slice(2).map(Number);
    const out: string[] = [];
    let k = 0;
    const take = (n: number) => pts.slice(k, (k += n)).join('');
    if (!codes.length) out.push(`<a:moveTo>${take(1)}</a:moveTo>`, ...pts.slice(1).map((p) => `<a:lnTo>${p}</a:lnTo>`));
    for (const c of codes) {
      const kind = c >> 13;
      const count = c & 0x1fff;
      if (kind === 2) out.push(`<a:moveTo>${take(1)}</a:moveTo>`);
      else if (kind === 0) for (let i = 0; i < Math.max(1, count) && k < pts.length; i += 1) out.push(`<a:lnTo>${take(1)}</a:lnTo>`);
      else if (kind === 1) for (let i = 0; i < count && k + 2 < pts.length; i += 1) out.push(`<a:cubicBezTo>${take(3)}</a:cubicBezTo>`);
      else if (kind === 3) out.push('<a:close/>');
      else if (kind === 4) break;
      else return undefined;
    }
    return `<a:custGeom><a:pathLst><a:path w="${sp.geoRight?.text ?? 21600}" h="${sp.geoBottom?.text ?? 21600}">${out.join('')}</a:path></a:pathLst></a:custGeom>`;
  }

  /** What is inside a shape's box; its place comes from the caller. */
  private graphic(inst: RtfGroup, box: { x: number; y: number; w: number; h: number }): Graphic {
    const sp = this.shapeProps(inst);
    const int = (name: string, d: number) => (sp[name] && Number.isFinite(Number(sp[name].text)) ? Number(sp[name].text) : d);
    const type = int('shapeType', groups(inst, 'shpgrp').length || groups(inst, 'shp').length ? -1 : 1);
    const rot = int('rotation', 0) / 65536;
    const turned = Math.abs(rot) % 180;
    const size = { ...box };
    // Between 45° and 135° the file gives the box as it looks after a quarter turn.
    if (turned > 45 && turned < 135) Object.assign(size, { x: box.x + (box.w - box.h) / 2, y: box.y + (box.h - box.w) / 2, w: box.h, h: box.w });
    const common = { ...size, rot: rot || undefined, flipH: int('fFlipH', 0) === 1, flipV: int('fFlipV', 0) === 1 };
    const rgb = (name: string, d: number) => {
      const c = int(name, d);
      return c >= 0 && c < 0x1000000 ? `#${[c & 255, (c >> 8) & 255, (c >> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join('')}` : name === 'lineColor' ? '#000000' : '#ffffff';
    };
    const line = int('fLine', type === 75 ? 0 : 1) ? { color: rgb('lineColor', 0), width: int('lineWidth', 9525) / 12700, dash: int('lineDashing', 0) > 0, head: int('lineStartArrowhead', 0) > 0, tail: int('lineEndArrowhead', 0) > 0 } : undefined;

    const children = inst.items.filter((i): i is RtfGroup => isGroup(i) && /^shp(grp)?$/.test(destination(i).name));
    if (children.length) {
      const items = children.map((c) => {
        const own = groups(c, 'shpinst')[0] ?? c;
        const p = this.shapeProps(own);
        const n = (name: string) => Number(p[name]?.text ?? 0) / 20;
        return this.graphic(own, { x: n('relLeft'), y: n('relTop'), w: n('relRight') - n('relLeft'), h: n('relBottom') - n('relTop') });
      });
      const [gl, gt] = [int('groupLeft', 0) / 20, int('groupTop', 0) / 20];
      return { ...common, kind: 'group', items, cx: gl, cy: gt, cw: int('groupRight', 0) / 20 - gl || box.w, ch: int('groupBottom', 0) / 20 - gt || box.h };
    }
    const pictGroup = sp.pib && groups(sp.pib.group, 'pict')[0];
    const pict = pictGroup ? this.pict(pictGroup) : null;
    if (pict) {
      const cut = (name: string) => int(name, 0) / 65536;
      return { ...common, kind: 'picture', rid: pict.rid, crop: { l: cut('cropFromLeft'), t: cut('cropFromTop'), r: cut('cropFromRight'), b: cut('cropFromBottom') }, line };
    }
    const prst = SHAPES[type] ?? 'rect';
    const inset = (name: string, d: number) => int(name, d) / 12700;
    let text: string | undefined;
    const box2 = groups(inst, 'shptxt')[0];
    if (box2) text = new Story(this.doc, false).read(box2);
    const word = sp.gtextUNICODE?.text;
    if (word) {
      const width = Math.max(1, Array.from(word).length * 0.55);
      text = paraXml({ align: 'center' }, runXml(word, { size: Math.max(6, Math.min(size.h * 0.8, size.w / width)), color: rgb('fillColor', 0xc0c0c0), font: sp.gtextFont?.text }));
    }
    const filled = !word && !/line|connector/i.test(prst) && int('fFilled', 1);
    return {
      ...common,
      kind: 'shape',
      prst,
      path: type === 0 ? this.freeform(sp) : undefined,
      fill: filled ? rgb('fillColor', 0xffffff) : undefined,
      line: word ? undefined : line,
      text,
      insets: word ? [0, 0, 0, 0] : [inset('dyTextTop', 45720), inset('dxTextRight', 91440), inset('dyTextBottom', 45720), inset('dxTextLeft', 91440)],
      anchor: ['t', 'ctr', 'b', 't', 'ctr', 'b'][int('anchorText', 0)] ?? 't',
      vert: ({ 1: 'vert', 2: 'vert270', 3: 'vert' } as Record<number, string>)[int('txflTextFlow', 0)],
    };
  }

  private shape(g: RtfGroup) {
    const inst = groups(g, 'shpinst')[0];
    if (!inst) return;
    const sp = this.shapeProps(inst);
    if (sp.fHidden?.text === '1') return;
    const v = (name: string) => (wordOf(inst, name) ?? 0) / 20;
    const has = (name: string) => wordOf(inst, name) !== undefined;
    const box = { x: v('shpleft'), y: v('shptop'), w: v('shpright') - v('shpleft'), h: v('shpbottom') - v('shptop') };
    const graphic = this.graphic(inst, { ...box, x: 0, y: 0 });
    if (sp.fPseudoInline?.text === '1') {
      this.inlineShape = true;
      this.raw(rawRun(inlineXml({ ...graphic, x: 0, y: 0 })));
      return;
    }
    const place = (align: string | undefined, rel: string | undefined, rels: string[], aligns: string[], fallback: string, at: number): Place => ({
      rel: rel !== undefined ? (rels[Number(rel)] ?? fallback) : fallback,
      at: aligns[Number(align ?? 0)] || at,
    });
    // A quarter-turned object: the engine places its unturned box.
    const dx = (box.w - graphic.w) / 2;
    const dy = (box.h - graphic.h) / 2;
    const h = place(sp.posh?.text, sp.posrelh?.text, ['margin', 'page', 'column', 'character'], ['', 'left', 'center', 'right', 'left', 'right'], has('shpbxpage') ? 'page' : has('shpbxmargin') ? 'margin' : 'column', box.x + dx);
    const vert = place(sp.posv?.text, sp.posrelv?.text, ['margin', 'page', 'paragraph', 'line'], ['', 'top', 'center', 'bottom', 'top', 'bottom'], has('shpbypage') ? 'page' : has('shpbymargin') ? 'margin' : 'paragraph', box.y + dy);
    const wr = wordOf(inst, 'shpwr') ?? 3;
    const wrap: Wrap = wr === 1 ? 'TopAndBottom' : wr === 3 ? 'None' : 'Square';
    const behind = wordOf(inst, 'shpfblwtxt') === 1 || sp.fBehindDocument?.text === '1';
    this.raw(rawRun(anchorXml({ ...graphic, x: 0, y: 0 }, h, vert, wrap, behind)));
  }

  /* ---------------------------------------------------------------- fields */

  private field(g: RtfGroup, st: State) {
    const inst = groups(g, 'fldinst')[0];
    const code = inst ? plainText(inst) : '';
    if (this.band && /^\s*(PAGE|NUMPAGES|SECTIONPAGES)\b/i.test(code)) {
      this.raw(rawRun(`<w:instrText>${code.trim().split(/\s/)[0].toUpperCase()}</w:instrText>`));
      return;
    }
    const all = (group: RtfGroup): RtfGroup[] => [group, ...group.items.filter(isGroup).flatMap(all)];
    if (/FORMCHECKBOX/i.test(code)) {
      const form = inst ? all(inst).find((x) => destination(x).name === 'formfield') : undefined;
      const res = form ? (wordOf(form, 'ffres') ?? 25) : 0;
      this.emit((res === 25 ? wordOf(form!, 'ffdefres') === 1 : res === 1) ? '☒' : '☐', st.chr);
      return;
    }
    const symbol = /SYMBOL\s+(\d+)(?:.*\\f\s*"?([^"\\]+))?/i.exec(code);
    if (symbol) {
      const font = (symbol[2] ?? 'Symbol').trim();
      this.emit(isSymbolFont(font) ? symbolText(String.fromCharCode(Number(symbol[1]) & 0xff), font) : String.fromCharCode(Number(symbol[1])), st.chr);
      return;
    }
    for (const r of groups(g, 'fldrslt')) this.walk(r, clone(st));
  }

  /* ---------------------------------------------------------------- the stream */

  private paraBorder(p: Para, sides: string[]) {
    this.border = { width: 0.5, style: 'single', space: 1 };
    p.borders = { ...p.borders };
    for (const s of sides) p.borders[s] = this.border;
  }

  walk(g: RtfGroup, st: State) {
    const { name, star } = destination(g);
    if (SKIP.has(name) || (star && !STARRED.has(name) && name !== 'shpinst')) return;
    switch (name) {
      case 'pict': {
        // Word follows an in-line shape with a blank picture that only holds its room open.
        if (this.inlineShape && this.shapeProps(groups(g, 'picprop')[0]).fPseudoInline?.text === '1') {
          this.inlineShape = false;
          return;
        }
        const p = this.pict(g);
        if (p) {
          this.flush();
          const quarter = Math.abs(p.rot ?? 0) % 180;
          this.raw(rawRun(inlineXml(quarter > 45 && quarter < 135 ? { ...p, w: p.h, h: p.w } : p)));
        }
        return;
      }
      case 'nonshppict': {
        // The same picture for old readers: only useful when the good one could not be drawn.
        if (!this.lost) return;
        const inner = groups(g, 'pict')[0];
        const p = inner ? this.pict(inner) : null;
        if (p && !this.isLost() && this.runs.length) this.runs[this.runs.length - 1] = rawRun(inlineXml(p));
        return;
      }
      case 'shp':
      case 'shpgrp':
        this.shape(g);
        return;
      case 'object':
        for (const r of groups(g, 'result')) this.walk(r, clone(st));
        return;
      case 'field':
        this.field(g, st);
        return;
      case 'upr': {
        const uni = groups(g, 'ud')[0];
        if (uni) this.items({ items: uni.items.filter((i) => !isWord(i) || (i.w !== '*' && i.w !== 'ud')) }, st);
        return;
      }
      case 'footnote':
        this.raw(rawRun(this.doc.file.footnote(new Story(this.doc, false).read(g))));
        return;
      case 'listtext':
      case 'pntext':
        // The number or bullet as the writing program drew it.
        this.items(g, clone(st));
        this.marked = true;
        return;
      case 'nesttableprops': {
        const saved = this.row;
        this.items(g, st);
        this.row = saved;
        return;
      }
    }
    const band = HEADERS[name];
    if (band) {
      const [kind, type] = band;
      const xml = new Story(this.doc, false, true).read(g);
      const s = this.doc.section;
      s[kind] = { ...s[kind], [type]: this.doc.file.band(kind === 'headers' ? 'header' : 'footer', xml) };
      return;
    }
    this.items(g, st);
  }

  private items(g: RtfGroup, st: State) {
    for (const i of g.items) {
      if (isGroup(i)) this.walk(i, clone(st));
      else if ('t' in i) this.text(i.t, st.chr);
      else if ('u' in i) {
        const font = this.doc.fonts.get(st.chr.font)?.name;
        this.emit(isSymbolFont(font) ? symbolText(i.u, font!) : i.u, st.chr);
      } else if (isWord(i)) this.word(i.w, i.p, st);
    }
  }

  private word(w: string, p: number | null, st: State) {
    const { chr, para } = st;
    const on = p !== 0;
    const pts = (p ?? 0) / 20;
    if (CHARS[w] !== undefined) {
      this.emit(CHARS[w], chr);
      return;
    }
    switch (w) {
      case 'par': this.endPara(st); return;
      case 'page': this.raw(PAGE_BREAK_RUN); return;
      case 'softpage': this.raw(rawRun('<w:lastRenderedPageBreak/>')); return;
      case 'lbr': this.emit('\n', chr); return;
      case 'sect': {
        this.endPara(st, 0, this.main ? this.doc.file.section(this.doc.section) : '');
        return;
      }
      case 'chpgn': if (this.band) this.raw(rawRun('<w:instrText>PAGE</w:instrText>')); return;

      // Characters.
      case 'plain': st.chr = this.doc.plain(); return;
      case 'f': chr.font = p ?? 0; return;
      case 'fs': chr.size = (p ?? 24) / 2 || 12; return;
      case 'b': chr.b = on; return;
      case 'i': chr.i = on; return;
      case 'ulnone': chr.u = undefined; return;
      case 'strike': case 'striked': chr.strike = on; return;
      case 'super': chr.va = on ? 'superscript' : undefined; return;
      case 'sub': chr.va = on ? 'subscript' : undefined; return;
      case 'nosupersub': chr.va = undefined; return;
      case 'caps': chr.caps = on; return;
      case 'scaps': chr.smallCaps = on; return;
      case 'v': chr.hidden = on; return;
      case 'deleted': chr.deleted = on; return;
      case 'cf': chr.color = p ?? 0; return;
      case 'highlight': chr.bg = p ?? 0; return;
      case 'chcbpat': chr.shade = p ?? 0; return;
      case 'expndtw': chr.spacing = pts || undefined; return;
      case 'ul': case 'ulw': case 'uld': case 'uldb': case 'ulth': case 'uldash': case 'uldashd': case 'uldashdd': case 'ulwave': case 'ulhwave': case 'ululdbwave': case 'ulthd': case 'ulthdash': case 'ulldash':
        chr.u = on ? 'single' : undefined;
        return;

      // Paragraphs.
      case 'pard': st.para = {}; this.tab = { type: 'left' }; return;
      case 'ql': para.align = 'left'; return;
      case 'qc': para.align = 'center'; return;
      case 'qr': para.align = 'right'; return;
      case 'qj': case 'qd': para.align = 'both'; return;
      case 'li': case 'lin': para.left = pts; return;
      case 'ri': case 'rin': para.right = pts; return;
      case 'fi': para.first = pts; return;
      case 'sb': para.before = pts; return;
      case 'sa': para.after = pts; return;
      case 'sbauto': if (p) para.before = 14; return;
      case 'saauto': if (p) para.after = 14; return;
      case 'sl':
        para.line = !p ? undefined : p < 0 ? { rule: 'exact', value: -pts } : { rule: 'atLeast', value: pts };
        return;
      case 'slmult':
        if (on && p && para.line) para.line = { rule: 'auto', value: para.line.value / 12 };
        return;
      case 's': para.style = `S${p ?? 0}`; return;
      case 'contextualspace': para.contextual = on; return;
      case 'pagebb': para.pageBreak = on; return;
      case 'keepn': para.keepNext = on; return;
      case 'outlinelevel': para.outline = p ?? 0; return;
      case 'rtlpar': para.rtl = true; return;
      case 'cbpat': para.bg = this.doc.color(p); return;
      case 'ls': para.ls = p ?? 0; return;
      case 'ilvl': para.ilvl = p ?? 0; return;
      case 'intbl': para.intbl = true; return;
      case 'itap': para.itap = p ?? 1; return;
      case 'tqr': this.tab.type = 'right'; return;
      case 'tqc': this.tab.type = 'center'; return;
      case 'tqdec': this.tab.type = 'decimal'; return;
      case 'tldot': case 'tlmdot': this.tab.leader = 'dot'; return;
      case 'tlhyph': this.tab.leader = 'hyphen'; return;
      case 'tlul': case 'tlth': this.tab.leader = 'underscore'; return;
      case 'tx':
        para.tabs = [...(para.tabs ?? []), { pos: pts, ...this.tab }];
        this.tab = { type: 'left' };
        return;

      // Borders: a side, then how it looks.
      case 'brdrt': this.paraBorder(para, ['top']); return;
      case 'brdrb': this.paraBorder(para, ['bottom']); return;
      case 'brdrl': this.paraBorder(para, ['left']); return;
      case 'brdrr': this.paraBorder(para, ['right']); return;
      case 'box': this.paraBorder(para, ['top', 'bottom', 'left', 'right']); return;
      case 'brdrw': if (this.border) this.border.width = Math.max(0.25, pts); return;
      case 'brdrcf': if (this.border) this.border.color = this.doc.color(p); return;
      case 'brsp': if (this.border) this.border.space = pts; return;
      case 'brdrdb': case 'brdrtriple': case 'brdrtnthsg': case 'brdrthtnsg': case 'brdrtnthmg': case 'brdrthtnmg': case 'brdrtnthlg': case 'brdrthtnlg': if (this.border) this.border.style = 'double'; return;
      case 'brdrdot': if (this.border) this.border.style = 'dotted'; return;
      case 'brdrdash': case 'brdrdashsm': case 'brdrdashd': case 'brdrdashdd': if (this.border) this.border.style = 'dashed'; return;
      case 'brdrnil': case 'brdrnone': case 'brdrtbl': if (this.border) this.border.style = 'nil'; return;

      // Tables.
      case 'trowd':
        if (this.filled && !this.rowOpen && this.depth(para) === 0) this.endPara(st, 0);
        this.row = newRow();
        this.rowOpen = true;
        return;
      case 'cell': this.endCell(st, 1); return;
      case 'nestcell': this.endCell(st, Math.max(2, para.itap ?? 2)); return;
      case 'row':
        this.rowOpen = false;
        this.endRow(1);
        return;
      case 'nestrow': this.endRow(Math.max(2, para.itap ?? 2)); this.rowOpen = true; return;
      case 'trleft': this.row.left = pts; return;
      case 'trgaph': this.row.gap = Math.max(0, pts); return;
      case 'trqc': this.row.align = 'center'; return;
      case 'trqr': this.row.align = 'right'; return;
      case 'trhdr': this.row.head = true; return;
      case 'trrh': this.row.height = Math.abs(pts); return;
      case 'clvmgf': this.row.next.v = 'restart'; return;
      case 'clvmrg': this.row.next.v = 'continue'; return;
      case 'clmrg': this.row.next.h = true; return;
      case 'clvertalc': this.row.next.valign = 'center'; return;
      case 'clvertalb': this.row.next.valign = 'bottom'; return;
      case 'clcbpat': this.row.next.bg = this.doc.color(p); return;
      case 'clshdng':
        if (!this.row.next.bg && p) this.row.next.bg = `#${Math.round(255 * (1 - p / 10000)).toString(16).padStart(2, '0').repeat(3)}`;
        return;
      case 'cellx':
        this.row.cells.push({ ...this.row.next, x: pts });
        this.row.next = { borders: {} };
        this.border = null;
        return;

      // Sections.
      case 'sectd': {
        const { headers, footers } = this.doc.section;
        this.doc.section = { ...this.doc.paper, headers, footers };
        return;
      }
      case 'sbknone': this.doc.section.continuous = true; return;
      case 'titlepg': this.doc.section.titlePage = true; return;
      case 'cols': this.doc.section.columns = p ?? 1; return;
      case 'pgwsxn': this.doc.section.width = pts; return;
      case 'pghsxn': this.doc.section.height = pts; return;
      case 'marglsxn': this.doc.section.left = pts; return;
      case 'margrsxn': this.doc.section.right = pts; return;
      case 'margtsxn': this.doc.section.top = Math.abs(pts); return;
      case 'margbsxn': this.doc.section.bottom = Math.abs(pts); return;
      case 'headery': this.doc.section.header = pts; return;
      case 'footery': this.doc.section.footer = pts; return;
      case 'lndscpsxn': {
        const s = this.doc.section;
        if (s.width < s.height) [s.width, s.height] = [s.height, s.width];
        return;
      }
    }
    const side = /^(clbrdr|clpad|trpadd)([tlbr])$/.exec(w);
    if (side) {
      const at = SIDES[side[2]];
      if (side[1] === 'clbrdr') {
        this.border = { width: 0.5, style: 'single' };
        this.row.next.borders[at] = this.border;
      } else if (side[1] === 'clpad') {
        // Word swaps the top and left padding of a cell in its files.
        this.row.next.pad = { ...this.row.next.pad, [at === 'top' ? 'left' : at === 'left' ? 'top' : at]: pts };
      } else this.row.pad[at] = pts;
    }
  }

  /** Reads a whole story and returns its paragraphs and tables. */
  read(g: RtfGroup, tail = ''): string {
    const st: State = { chr: this.doc.plain(), para: {} };
    this.items({ items: g.items.filter((i) => !(isWord(i) && i.w === '*')) }, st);
    if (this.filled) this.endPara(st, 0);
    // A table cut off before its end still shows what it had.
    for (let d = this.cells.length - 1; d > 0; d -= 1) {
      if (this.cells[d]?.length) this.levels[0].push(...this.cells[d]);
      if (this.levels[d]?.length) this.levels[0].push(this.render(this.levels[d]));
    }
    return this.render(this.levels[0]) + tail;
  }
}

const clone = (st: State): State => ({ chr: { ...st.chr }, para: { ...st.para } });

export type RtfBody = { file: WordFile; body: string; normal: RunStyle };

/** Reads the source (one char per byte, see rtfText) into Word parts. */
export function readRtfBody(rtf: string): RtfBody {
  if (!/^\s*\{\\rtf/.test(rtf)) throw new Error('This is not an RTF file.');
  const tree = readRtf(rtf).items.find(isGroup)!;
  const doc = new RtfDoc(tree);
  const body = new Story(doc, true).read(tree);
  return { file: doc.file, body: body + doc.file.section(doc.section), normal: doc.normal() };
}

/** RTF → A4 pages that look like the document. Options left out (margin, fontPt, font) follow the file. */
export async function rtfPages(rtf: string, options: DocOptions = {}): Promise<DocxResult> {
  const { file, body, normal } = readRtfBody(rtf);
  return file.pages(body, normal, options);
}

/* ------------------------------------------------------------------ the simple look */

/** RTF in our own document look: text, bold and italic, alignment, tables and pictures, without the page layout. */
export function simpleRtfHtml(rtf: string, options: DocOptions = {}): string {
  const { file, body } = readRtfBody(rtf);
  const run = (r: XmlElement): string => {
    const pr = child(r, 'rPr');
    const css = [
      attr(child(pr, 'b'), 'val') === '1' ? 'font-weight:700' : '',
      attr(child(pr, 'i'), 'val') === '1' ? 'font-style:italic' : '',
      child(pr, 'u') || child(pr, 'strike') ? `text-decoration:${child(pr, 'u') ? 'underline' : ''} ${child(pr, 'strike') ? 'line-through' : ''}` : '',
      child(pr, 'color') ? `color:#${attr(child(pr, 'color'), 'val')}` : '',
      child(pr, 'vertAlign') ? `vertical-align:${attr(child(pr, 'vertAlign'), 'val') === 'subscript' ? 'sub' : 'super'};font-size:0.7em` : '',
    ].filter(Boolean);
    const inner = elements(r)
      .map((c) => {
        const kind = local(c.name);
        if (kind === 't') return escapeHtml(textOf(c));
        if (kind === 'tab') return '&emsp;';
        if (kind === 'br') return attr(c, 'type') === 'page' ? '<span class="page-break"></span>' : '<br>';
        if (kind !== 'drawing') return '';
        const size = descendants(c, 'extent')[0]?.attrs;
        const text = descendants(c, 'txbxContent').map((t) => blocks(elements(t))).join('');
        const pictures = descendants(c, 'blip').map((b) => {
          const m = file.media.get(attr(b, 'embed') ?? '');
          const mime = m && imageMime(m.name);
          const uri = mime ? `data:${mime};base64,${toBase64(m.bytes)}` : m && metafilePicture(m.bytes);
          return uri ? `<img src="${uri}" alt="" style="width:${Math.round(Number(size?.cx ?? 0) / 1270) / 10}pt">` : '';
        });
        return pictures.join('') + (text ? `<span>${text.replace(/<(\/?)(p|div)\b/g, '<$1span')}</span>` : '');
      })
      .join('');
    return css.length && inner ? `<span style="${css.join(';')}">${inner}</span>` : inner;
  };
  const blocks = (list: XmlElement[]): string =>
    list
      .map((el) => {
        const kind = local(el.name);
        if (kind === 'p') {
          const jc = attr(path(el, 'pPr', 'jc'), 'val');
          const inner = children(el, 'r').map(run).join('');
          if (/class="page-break"/.test(inner) && !textOf(el).trim() && !/<img/.test(inner)) return '<div class="page-break"></div>';
          return `<p${jc && jc !== 'left' ? ` style="text-align:${jc === 'both' ? 'justify' : jc}"` : ''}>${inner || '&nbsp;'}</p>`;
        }
        if (kind !== 'tbl') return '';
        const rows = children(el, 'tr').map((tr) => `<tr>${children(tr, 'tc').map((tc) => `<td colspan="${attr(path(tc, 'tcPr', 'gridSpan'), 'val') ?? 1}">${blocks(elements(tc))}</td>`).join('')}</tr>`);
        return `<table>${rows.join('')}</table>`;
      })
      .join('');
  const html = blocks(elements(parseXml(body)));
  return docHtml(/<img/.test(html) || html.replace(/<[^>]+>|&nbsp;/g, '').trim() ? html : '<p>(This document has no text.)</p>', options);
}
