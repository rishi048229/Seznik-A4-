import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';

import { docCss, type DocOptions } from './doc-html';
import { colorOf } from './pptx';
import { cropBox, croppedImage, shapeSvg, xfrmTransform, type Stroke } from './shapes';
import { attr, child, children, descendants, elements, local, parseXml, path, textOf, type XmlElement } from './xml';
import { dirOf, imageDataUri, openZip, resolvePath, type ZipFiles } from './zip';

/**
 * Word (.docx) → A4 HTML that keeps the document's own layout, on the phone and the website: page margins,
 * styles, fonts and sizes, numbering, tabs, tables with their borders and shading, headers and footers, and
 * above all pictures, text boxes, shapes and groups at the size, crop and position Word gives them.
 *
 * How positions work: the browser flows the text, so a floating picture is placed from the paragraph it is
 * anchored to. A picture tied to the page is placed from the top of its page, worked out from the breaks Word
 * saved in the file (or an estimate). Sizes are points; a document wider than A4 is scaled to fit.
 * Not drawn: charts and SmartArt without a saved picture, vector EMF/WMF art, text columns.
 */

export type DocxResult = { html: string; notes: string[]; landscape: boolean };

const EMU = 12700;
const A4 = { width: 595.28, height: 841.89 };
const MIN_MARGIN = 14.2; // 5 mm: closer to the edge does not print.

type Rels = Record<string, { target: string; external: boolean }>;
type Part = { rels: Rels };
type RunProps = {
  b?: boolean; i?: boolean; u?: string; strike?: boolean; color?: string; sz?: number; font?: string; bg?: string;
  va?: string; caps?: boolean; smallCaps?: boolean; hidden?: boolean; spacing?: number; symbol?: string; border?: boolean;
};
type Tab = { pos: number; type: string; leader?: string };
type ParaProps = {
  jc?: string; left?: number; right?: number; first?: number; before?: number; after?: number; line?: number; lineRule?: string;
  contextual?: boolean; pageBreak?: boolean; keepNext?: boolean; borders?: Record<string, string>; bg?: string; num?: string; ilvl?: number;
  tabs?: Tab[]; outline?: number; rtl?: boolean; style?: string;
};
type Style = { type: string; base?: string; name: string; p: ParaProps; r: RunProps; el: XmlElement };
type Level = { fmt: string; text: string; start: number; p: ParaProps; r: RunProps; suff: string; picture?: string };
type Section = { width: number; height: number; top: number; right: number; bottom: number; left: number; header: number; footer: number; type: string; pitch: number; headers: Record<string, string>; footers: Record<string, string>; titlePage: boolean; columns: number };
/** Where a block is being laid out: the width of its column, and whether page positions mean anything there. */
type Area = { width: number; page: boolean; part: Part; table?: { p: ParaProps; r: RunProps } };
type Anchored = { html: string; w: number; h: number; x: number; y: number; wrap: string; behind: boolean; fromPage: boolean; dist: number };

const n2 = (v: number) => String(Math.round(v * 100) / 100);
const pt = (v: number) => `${n2(v)}pt`;
const on = (el: XmlElement | undefined): boolean | undefined => (el ? !/^(0|false|off|none)$/.test(attr(el, 'val') ?? '1') : undefined);
const tw = (v: string | undefined) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? undefined : Number(v) / 20);

const PAGE_BREAK = '\u0000page\u0000';

const HIGHLIGHT: Record<string, string> = { yellow: '#ff0', green: '#0f0', cyan: '#0ff', magenta: '#f0f', blue: '#00f', red: '#f00', darkBlue: '#000080', darkCyan: '#008080', darkGreen: '#008000', darkMagenta: '#800080', darkRed: '#800000', darkYellow: '#808000', darkGray: '#808080', lightGray: '#c0c0c0', black: '#000', white: '#fff' };

/** Characters of the Symbol and Wingdings fonts (stored in a private range) that documents use as bullets and boxes. */
const SYMBOLS: Record<string, string> = {
  b7: '•', a7: '▪', a8: '◻', fc: '✓', fb: '✗', fe: '☑', fd: '☒', d8: '➢', '76': '❖', '6f': '□', '71': '❑', '72': '❒', '6c': '●', '6e': '■', '6d': '❍', '75': '◆', '77': '⬥', e0: '→', e8: '➔', f0: '⇨', df: '←', '2d': '–', '4a': '☺', '4c': '☹', '28': '☎', '29': '✆', '2a': '✉', '9f': '•', '9e': '·', ab: '★', a4: '◉', a1: '○',
};
const symbol = (code: number) => SYMBOLS[(code & 0xff).toString(16)] ?? null;
const plainSymbols = (text: string) => text.replace(/[\uf020-\uf0ff]/g, (c) => symbol(c.charCodeAt(0)) ?? '•');

function fontStack(name: string | undefined) {
  if (!name) return '';
  const clean = name.replace(/["'<>;{}\\]/g, '').split(';')[0].trim();
  const generic = /cour|consol|mono|typewriter/i.test(clean)
    ? '"Courier New",monospace'
    : /times|cambria|georgia|garamond|book|roman|serif(?!.*sans)|palat|century|song|ming|kokila|baskerville|didot|constantia/i.test(clean) && !/sans/i.test(clean)
      ? '"Times New Roman","Noto Serif","Noto Serif Devanagari",serif'
      : '"Carlito","Segoe UI","Noto Sans","Noto Sans Devanagari",Roboto,Arial,sans-serif';
  return `'${clean}',${generic}`.replace(/"/g, "'");
}

/** Word's single line spacing, as a multiple of the text size. */
const SINGLE: [RegExp, number][] = [
  [/times|arial|helvetica|liberation (serif|sans)/i, 1.15], [/calibri|carlito/i, 1.22], [/cambria/i, 1.17], [/georgia|courier|garamond/i, 1.13],
  [/segoe|nirmala/i, 1.33], [/aptos/i, 1.28], [/mangal|kokila|utsaah/i, 1.5],
];
const singleLine = (font: string | undefined) => SINGLE.find(([name]) => name.test(font ?? ''))?.[1] ?? 1.2;

/** Arial's letter widths from the space to "~", in hundredths of an em. */
const WIDTHS = [28,28,36,56,56,89,67,19,33,33,39,58,28,33,28,28,56,56,56,56,56,56,56,56,56,56,28,28,58,58,58,56,102,67,67,72,72,67,61,78,72,28,50,67,56,83,72,78,67,78,72,67,61,72,67,94,67,67,61,28,28,28,47,56,33,56,56,50,56,56,28,56,56,22,22,50,22,83,56,56,56,56,33,50,28,56,50,72,50,50,50,33,26,33,58];
/** Other fonts against Arial, on average. */
const WIDER: [RegExp, number][] = [[/times|garamond/i, 0.905], [/calibri|carlito/i, 0.917], [/cambria/i, 0.957], [/verdana/i, 1.152], [/courier|consolas/i, 1.345]];

/** The text's width in em, close enough to know how many lines it takes. */
function emWidth(text: string, font?: string, bold?: boolean) {
  let w = 0;
  for (const c of text) w += c > '\u2e80' ? 100 : (WIDTHS[c.charCodeAt(0) - 32] ?? 52);
  return (w / 100) * (WIDER.find(([name]) => name.test(font ?? ''))?.[1] ?? 1) * (bold ? 1.06 : 1);
}

const stripHtml = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, 'x');

function numberText(n: number, fmt: string): string {
  const letters = (v: number) => {
    const i = ((v - 1) % 26) + 1;
    return String.fromCharCode(96 + i).repeat(Math.floor((v - 1) / 26) + 1);
  };
  const roman = (v: number) => {
    let out = '';
    let left = v;
    for (const [k, s] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']] as [number, string][]) while (left >= k) { out += s; left -= k; }
    return out;
  };
  switch (fmt) {
    case 'none':
      return '';
    case 'lowerLetter':
      return letters(n);
    case 'upperLetter':
      return letters(n).toUpperCase();
    case 'lowerRoman':
      return roman(n).toLowerCase();
    case 'upperRoman':
      return roman(n);
    case 'decimalZero':
      return n < 10 ? `0${n}` : String(n);
    case 'ordinal':
      return `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;
    case 'hindiNumbers':
      return String(n).replace(/\d/g, (d) => String.fromCharCode(0x966 + Number(d)));
    default:
      return String(n);
  }
}

export async function docxPages(bytes: Uint8Array, options: DocOptions = {}): Promise<DocxResult> {
  const files = await openZip(bytes, 'This Word file', '.doc');
  const root = await files.text('_rels/.rels');
  const main = root ? descendants(parseXml(root), 'Relationship').find((r) => /\/officeDocument$/.test(r.attrs.Type ?? ''))?.attrs.Target : undefined;
  const docPath = (main ?? 'word/document.xml').replace(/^\//, '');
  const xml = await files.text(docPath);
  if (!xml) throw new Error('This is not a Word (.docx) file.');
  const engine = new Engine(files, options, dirOf(docPath));
  return engine.run(xml, docPath);
}

class Engine {
  private styles = new Map<string, Style>();
  private defaults: { p: ParaProps; r: RunProps } = { p: {}, r: {} };
  private defaultStyle: Record<string, string> = {};
  private nums = new Map<string, { abstract: string; levels: Map<number, Level> }>();
  private counters = new Map<string, number[]>();
  private started = new Set<string>();
  private theme: Record<string, string> = {};
  private fonts = { major: 'Calibri Light', minor: 'Calibri' };
  private images = new Map<string, string | null>();
  private notes = new Set<string>();
  private footnotes: { mark: string; html: string }[] = [];
  private noteParts: Record<string, { root: XmlElement; part: Part } | null> = {};
  /** Scale of everything measured by Word, so a page wider than A4 fits. */
  private k = 1;
  private section!: Section;
  /** Height of text laid out so far on this stretch of pages (estimate), and pages counted from Word's saved breaks. */
  private flow = 0;
  private savedBreaks = 0;
  private hasSavedBreaks = false;
  /** Pictures tied to the page, drawn from the top of the current stretch. */
  private pageLayer: string[] = [];

  constructor(
    private files: ZipFiles,
    private options: DocOptions,
    private base: string
  ) {}

  /* ---------------------------------------------------------------- loading */

  private async part(partPath: string): Promise<Part> {
    const dir = dirOf(partPath);
    const text = await this.files.text(`${dir}${dir ? '/' : ''}_rels/${partPath.split('/').pop()}.rels`);
    const rels: Rels = {};
    if (text) {
      for (const r of descendants(parseXml(text), 'Relationship')) {
        const external = r.attrs.TargetMode === 'External';
        rels[r.attrs.Id] = { external, target: external ? (r.attrs.Target ?? '') : resolvePath(dir, r.attrs.Target ?? '') };
      }
    }
    return { rels };
  }

  private async load() {
    const read = async (name: string) => {
      const text = await this.files.text(`${this.base}/${name}`);
      return text ? parseXml(text) : null;
    };
    const theme = await read('theme/theme1.xml');
    if (theme) {
      for (const c of elements(descendants(theme, 'clrScheme')[0])) {
        const v = elements(c)[0];
        if (v) this.theme[local(c.name)] = v.attrs.lastClr ?? v.attrs.val ?? '000000';
      }
      this.fonts.major = path(descendants(theme, 'majorFont')[0], 'latin')?.attrs.typeface || this.fonts.major;
      this.fonts.minor = path(descendants(theme, 'minorFont')[0], 'latin')?.attrs.typeface || this.fonts.minor;
    }
    const styles = await read('styles.xml');
    if (styles) {
      const dd = descendants(styles, 'docDefaults')[0];
      this.defaults = { p: this.paraProps(path(dd, 'pPrDefault', 'pPr')), r: this.runProps(path(dd, 'rPrDefault', 'rPr')) };
      for (const s of descendants(styles, 'style')) {
        const id = attr(s, 'styleId');
        if (!id) continue;
        const type = attr(s, 'type') ?? 'paragraph';
        this.styles.set(id, { type, base: attr(child(s, 'basedOn'), 'val'), name: attr(child(s, 'name'), 'val') ?? id, p: this.paraProps(child(s, 'pPr')), r: this.runProps(child(s, 'rPr')), el: s });
        if (/^(1|true)$/.test(attr(s, 'default') ?? '')) this.defaultStyle[type] = id;
      }
    }
    const numbering = await read('numbering.xml');
    if (numbering) {
      const part = await this.part(`${this.base}/numbering.xml`);
      const bullets = new Map<string, string>();
      for (const b of descendants(numbering, 'numPicBullet')) {
        const uri = await this.image(attr(descendants(b, 'imagedata')[0] ?? descendants(b, 'blip')[0], descendants(b, 'imagedata')[0] ? 'id' : 'embed'), part);
        if (uri) bullets.set(attr(b, 'numPicBulletId') ?? '', uri);
      }
      const level = (l: XmlElement): Level => ({
        fmt: attr(child(l, 'numFmt'), 'val') ?? 'decimal',
        text: attr(child(l, 'lvlText'), 'val') ?? '',
        start: Number(attr(child(l, 'start'), 'val') ?? 1),
        p: this.paraProps(child(l, 'pPr')),
        r: this.runProps(child(l, 'rPr')),
        suff: attr(child(l, 'suff'), 'val') ?? 'tab',
        picture: bullets.get(attr(child(l, 'lvlPicBulletId'), 'val') ?? '-'),
      });
      const abstracts = new Map<string, Map<number, Level>>();
      for (const a of descendants(numbering, 'abstractNum')) abstracts.set(attr(a, 'abstractNumId') ?? '', new Map(children(a, 'lvl').map((l) => [Number(attr(l, 'ilvl') ?? 0), level(l)])));
      for (const n of children(child(numbering, 'numbering'), 'num')) {
        const abstract = attr(child(n, 'abstractNumId'), 'val') ?? '';
        const levels = new Map(abstracts.get(abstract) ?? []);
        for (const o of children(n, 'lvlOverride')) {
          const i = Number(attr(o, 'ilvl') ?? 0);
          const own = child(o, 'lvl');
          if (own) levels.set(i, level(own));
          const start = attr(child(o, 'startOverride'), 'val');
          const cur = levels.get(i);
          if (start !== undefined && cur) levels.set(i, { ...cur, start: Number(start) });
          if (start !== undefined) this.started.add(`restart:${attr(n, 'numId')}`);
        }
        this.nums.set(attr(n, 'numId') ?? '', { abstract, levels });
      }
    }
  }

  private async image(rid: string | undefined, part: Part): Promise<string | null> {
    const rel = rid ? part.rels[rid] : undefined;
    if (!rel) return null;
    if (rel.external) {
      this.notes.add('Pictures linked from the internet or another computer are not inside the file and were left out.');
      return null;
    }
    if (!this.images.has(rel.target)) this.images.set(rel.target, await imageDataUri(this.files, rel.target));
    const uri = this.images.get(rel.target) ?? null;
    if (!uri) this.notes.add('Some drawings are in an old Windows format (EMF/WMF) and show as an empty box. In Word, copy them and paste as a picture.');
    return uri;
  }

  /* ---------------------------------------------------------------- properties */

  private color(el: XmlElement | undefined, key = 'color'): string | undefined {
    const v = attr(el, key);
    const theme = attr(el, key === 'fill' ? 'themeFill' : 'themeColor');
    if (v && /^[0-9a-f]{6}$/i.test(v)) return `#${v}`;
    if (theme) {
      const name = ({ text1: 'dk1', text2: 'dk2', background1: 'lt1', background2: 'lt2', dark1: 'dk1', dark2: 'dk2', light1: 'lt1', light2: 'lt2', hyperlink: 'hlink', followedHyperlink: 'folHlink' } as Record<string, string>)[theme] ?? theme;
      const c = this.theme[name];
      if (c && /^[0-9a-f]{6}$/i.test(c)) return `#${c}`;
    }
    return undefined;
  }

  private border(el: XmlElement | undefined): string | undefined {
    if (!el) return undefined;
    const val = attr(el, 'val') ?? 'single';
    if (/^(nil|none)$/.test(val)) return 'none';
    const w = Math.max(0.5, Number(attr(el, 'sz') ?? 4) / 8);
    const style = /double|triple|thinThick|thickThin/i.test(val) ? 'double' : /dash/i.test(val) ? 'dashed' : /dot/i.test(val) ? 'dotted' : 'solid';
    return `${pt(style === 'double' ? Math.max(2.25, w) : w)} ${style} ${this.color(el) ?? '#000'}`;
  }

  private runProps(rPr: XmlElement | undefined): RunProps {
    const r: RunProps = {};
    if (!rPr) return r;
    for (const e of elements(rPr)) {
      const val = attr(e, 'val');
      switch (local(e.name)) {
        case 'b': r.b = on(e); break;
        case 'i': r.i = on(e); break;
        case 'u': r.u = val ?? 'single'; break;
        case 'strike': case 'dstrike': r.strike = on(e); break;
        case 'color': r.color = this.color(e, 'val') ?? (val === 'auto' ? 'auto' : undefined); break;
        case 'sz': r.sz = Number(val) / 2 || undefined; break;
        case 'highlight': r.bg = HIGHLIGHT[val ?? ''] ?? 'none'; break;
        case 'shd': r.bg = r.bg ?? this.color(e, 'fill'); break;
        case 'vertAlign': r.va = val; break;
        case 'caps': r.caps = on(e); break;
        case 'smallCaps': r.smallCaps = on(e); break;
        case 'vanish': r.hidden = on(e); break;
        case 'spacing': r.spacing = tw(val); break;
        case 'bdr': r.border = val !== 'none' && val !== 'nil'; break;
        case 'rFonts': {
          const theme = attr(e, 'asciiTheme');
          const name = theme ? (/^major/.test(theme) ? this.fonts.major : this.fonts.minor) : (attr(e, 'ascii') ?? attr(e, 'hAnsi') ?? attr(e, 'eastAsia'));
          if (name) r.font = name;
          break;
        }
      }
    }
    for (const key of Object.keys(r) as (keyof RunProps)[]) if (r[key] === undefined) delete r[key];
    return r;
  }

  private paraProps(pPr: XmlElement | undefined): ParaProps {
    const p: ParaProps = {};
    if (!pPr) return p;
    for (const e of elements(pPr)) {
      const val = attr(e, 'val');
      switch (local(e.name)) {
        case 'pStyle': p.style = val; break;
        case 'jc': p.jc = val; break;
        case 'ind': {
          p.left = tw(attr(e, 'left') ?? attr(e, 'start'));
          p.right = tw(attr(e, 'right') ?? attr(e, 'end'));
          const hanging = tw(attr(e, 'hanging'));
          p.first = hanging !== undefined ? -hanging : tw(attr(e, 'firstLine'));
          break;
        }
        case 'spacing':
          p.before = /^(1|true)$/.test(attr(e, 'beforeAutospacing') ?? '') ? 14 : tw(attr(e, 'before'));
          p.after = /^(1|true)$/.test(attr(e, 'afterAutospacing') ?? '') ? 14 : tw(attr(e, 'after'));
          if (attr(e, 'line') !== undefined) {
            p.line = Number(attr(e, 'line'));
            p.lineRule = attr(e, 'lineRule') ?? 'auto';
          }
          break;
        case 'contextualSpacing': p.contextual = on(e); break;
        case 'pageBreakBefore': p.pageBreak = on(e); break;
        case 'keepNext': p.keepNext = on(e); break;
        case 'bidi': p.rtl = on(e); break;
        case 'outlineLvl': p.outline = Number(val); break;
        case 'shd': p.bg = this.color(e, 'fill'); break;
        case 'numPr':
          p.num = attr(child(e, 'numId'), 'val');
          p.ilvl = attr(child(e, 'ilvl'), 'val') !== undefined ? Number(attr(child(e, 'ilvl'), 'val')) : undefined;
          break;
        case 'pBdr':
          p.borders = {};
          for (const b of elements(e)) {
            const css = this.border(b);
            if (css && css !== 'none') p.borders[local(b.name)] = `${css}|${Number(attr(b, 'space') ?? 1)}`;
          }
          break;
        case 'tabs':
          p.tabs = children(e, 'tab').map((t) => ({ pos: tw(attr(t, 'pos')) ?? 0, type: attr(t, 'val') ?? 'left', leader: attr(t, 'leader') }));
          break;
      }
    }
    for (const key of Object.keys(p) as (keyof ParaProps)[]) if (p[key] === undefined) delete p[key];
    return p;
  }

  private chain(id: string | undefined): Style[] {
    const out: Style[] = [];
    for (let cur = id; cur && out.length < 20; ) {
      const s = this.styles.get(cur);
      if (!s || out.includes(s)) break;
      out.unshift(s);
      cur = s.base;
    }
    return out;
  }

  private mergeP(...list: ParaProps[]): ParaProps {
    const out: ParaProps = {};
    for (const p of list) {
      const tabs = p.tabs ? [...(out.tabs ?? []).filter((t) => !p.tabs!.some((n) => Math.abs(n.pos - t.pos) < 0.1)), ...p.tabs.filter((t) => t.type !== 'clear')] : out.tabs;
      Object.assign(out, p);
      if (tabs) out.tabs = tabs;
    }
    return out;
  }

  /* ---------------------------------------------------------------- pictures, shapes, groups */

  private fill(spPr: XmlElement | undefined, style: XmlElement | undefined): string | null {
    const ctx = { theme: this.theme, clrMap: {} };
    if (child(spPr, 'noFill')) return null;
    const solid = child(spPr, 'solidFill');
    if (solid) return colorOf(solid, ctx);
    const grad = child(spPr, 'gradFill');
    if (grad) return colorOf(children(child(grad, 'gsLst'), 'gs')[0], ctx);
    if (child(spPr, 'pattFill')) return colorOf(child(child(spPr, 'pattFill'), 'fgClr'), ctx);
    const ref = child(style, 'fillRef');
    return ref && Number(ref.attrs.idx ?? 0) > 0 ? colorOf(ref, ctx) : null;
  }

  private stroke(spPr: XmlElement | undefined, style: XmlElement | undefined): Stroke {
    const ctx = { theme: this.theme, clrMap: {} };
    const ln = child(spPr, 'ln');
    if (ln && child(ln, 'noFill')) return null;
    const ref = child(style, 'lnRef');
    const color = colorOf(child(ln, 'solidFill'), ctx) ?? (ref && Number(ref.attrs.idx ?? 0) > 0 ? colorOf(ref, ctx) : null);
    if (!color) return null;
    const end = (n: string) => !/^(none)?$/.test(child(ln, n)?.attrs.type ?? '');
    return { color, width: (ln?.attrs.w ? Math.max(0.5, Number(ln.attrs.w) / EMU) : 0.75) * this.k, dash: !/^(solid)?$/.test(child(ln, 'prstDash')?.attrs.val ?? ''), head: end('headEnd'), tail: end('tailEnd') };
  }

  /** The inside of a w × h box (already scaled) for a picture, shape, group or canvas. */
  private async graphic(el: XmlElement, w: number, h: number, area: Area): Promise<string> {
    const kind = local(el.name);
    if (kind === 'pic') {
      const spPr = child(el, 'spPr');
      const fillEl = child(el, 'blipFill');
      const uri = await this.image(attr(child(fillEl, 'blip'), 'embed') ?? attr(child(fillEl, 'blip'), 'link'), area.part);
      const round = /^(ellipse|roundRect)$/.exec(path(spPr, 'prstGeom')?.attrs.prst ?? '')?.[1];
      const line = shapeSvg(spPr, w, h, null, this.stroke(spPr, undefined));
      if (!uri) return `<span class="lost"></span>${line}`;
      return croppedImage(uri, w, h, child(fillEl, 'srcRect'), round ? `border-radius:${round === 'ellipse' ? '50%' : pt(Math.min(w, h) / 6)};` : '') + line;
    }
    if (kind === 'wsp' || kind === 'sp') {
      const spPr = child(el, 'spPr');
      const style = child(el, 'style');
      const blip = path(spPr, 'blipFill', 'blip');
      const pic = blip ? await this.image(attr(blip, 'embed'), area.part) : null;
      const back = `${pic ? croppedImage(pic, w, h, path(spPr, 'blipFill', 'srcRect')) : ''}${shapeSvg(spPr, w, h, pic ? null : this.fill(spPr, style), this.stroke(spPr, style))}`;
      const content = path(el, 'txbx', 'txbxContent');
      if (!content) return back;
      const body = child(el, 'bodyPr');
      const ins = (key: string, d: number) => (body?.attrs[key] !== undefined ? Number(body.attrs[key]) / EMU : d) * this.k;
      const fontColor = colorOf(child(style, 'fontRef'), { theme: this.theme, clrMap: {} });
      return back + (await this.textBox(content, w, h, [ins('tIns', 3.6), ins('rIns', 7.2), ins('bIns', 3.6), ins('lIns', 7.2)], body?.attrs.anchor ?? 't', area, fontColor, body?.attrs.vert));
    }
    if (/^(wgp|grpSp|wpc)$/.test(kind)) {
      const x = path(el, 'grpSpPr', 'xfrm');
      const ext = child(x, 'chExt') ?? child(x, 'ext');
      const off = child(x, 'chOff');
      const kx = Number(ext?.attrs.cx) ? w / Number(ext!.attrs.cx) : this.k / EMU;
      const ky = Number(ext?.attrs.cy) ? h / Number(ext!.attrs.cy) : this.k / EMU;
      const ox = Number(off?.attrs.x ?? 0);
      const oy = Number(off?.attrs.y ?? 0);
      const out: string[] = [];
      for (const c of elements(el)) {
        if (!/^(wsp|sp|pic|grpSp|wgp|graphicFrame)$/.test(local(c.name))) continue;
        const own = path(c, local(c.name) === 'grpSp' ? 'grpSpPr' : 'spPr', 'xfrm') ?? child(c, 'xfrm');
        const o = child(own, 'off');
        const e = child(own, 'ext');
        if (!o || !e) continue;
        const cw = Number(e.attrs.cx) * kx;
        const ch = Number(e.attrs.cy) * ky;
        const inner = local(c.name) === 'graphicFrame' ? this.lost('A chart') : await this.graphic(c, cw, ch, area);
        out.push(`<span class="bx" style="left:${pt((Number(o.attrs.x) - ox) * kx)};top:${pt((Number(o.attrs.y) - oy) * ky)};width:${pt(cw)};height:${pt(ch)};${xfrmTransform(own)}">${inner}</span>`);
      }
      return out.join('');
    }
    return this.lost(/chart/i.test(kind) ? 'Chart' : 'Drawing');
  }

  private lost(label: string) {
    this.notes.add('Charts and SmartArt show as a labelled box. In Word, copy them and paste as a picture to print them.');
    return `<span class="lost">${escapeHtml(label)}</span>`;
  }

  private async textBox(content: XmlElement, w: number, h: number, ins: number[], anchor: string, area: Area, color: string | null, vert?: string): Promise<string> {
    // Turned text (vert) is laid out sideways and rotated into the box.
    const turn = vert === 'vert' || vert === 'eaVert' ? 90 : vert === 'vert270' ? -90 : 0;
    const bw = turn ? h : w;
    const bh = turn ? w : h;
    const saved = [this.flow, this.savedBreaks] as const;
    const html = (await this.blocks(elements(content), { width: Math.max(1, bw - ins[1] - ins[3]), page: false, part: area.part })).filter((b) => b !== PAGE_BREAK).join('');
    [this.flow, this.savedBreaks] = saved;
    const place = turn ? `left:${pt((w - bw) / 2)};top:${pt((h - bh) / 2)};transform:rotate(${turn}deg);` : 'left:0;top:0;';
    return `<span class="tb" style="${place}width:${pt(bw)};height:${pt(bh)};padding:${ins.map(pt).join(' ')};justify-content:${anchor === 'ctr' ? 'center' : anchor === 'b' ? 'flex-end' : 'flex-start'};${color ? `color:${color};` : ''}"><span class="tbi">${html}</span></span>`;
  }

  /** w:drawing → text-line picture (`inline`) or a floating object. */
  private async drawing(d: XmlElement, area: Area, inline: string[], floats: Anchored[], paraX: number) {
    for (const box of elements(d)) {
      const isAnchor = local(box.name) === 'anchor';
      const ext = child(box, 'extent');
      const data = path(box, 'graphic', 'graphicData');
      if (!ext || !data) continue;
      if (on(child(child(box, 'docPr'), 'hidden')) || attr(child(box, 'docPr'), 'hidden') === '1') continue;
      let w = (Number(ext.attrs.cx) / EMU) * this.k;
      let h = (Number(ext.attrs.cy) / EMU) * this.k;
      const g = elements(data)[0];
      if (!g || (!w && !h)) continue;
      const own = path(g, /^(wgp|wpc)$/.test(local(g.name)) ? 'grpSpPr' : 'spPr', 'xfrm');
      // A quarter-turned object: Word gives its unturned size, and the space it takes is the turned box.
      const rot = Math.abs(Number(own?.attrs.rot ?? 0) / 60000) % 180;
      const limit = area.width;
      if (!isAnchor && w > limit + 0.5) {
        h *= limit / w;
        w = limit;
      }
      const inner = await this.graphic(g, w, h, area);
      const turned = xfrmTransform(own);
      if (!isAnchor) {
        const swap = rot > 45 && rot < 135;
        const bw = swap ? h : w;
        const bh = swap ? w : h;
        inline.push(
          `<span class="il" style="width:${pt(bw)};height:${pt(bh)}"><span class="bx" style="left:${pt((bw - w) / 2)};top:${pt((bh - h) / 2)};width:${pt(w)};height:${pt(h)};${turned}">${inner}</span></span>`
        );
        continue;
      }
      const wrapEl = elements(box).find((e) => /^wrap/.test(local(e.name)));
      const wrap = wrapEl ? local(wrapEl.name).slice(4) : 'None';
      const ph = child(box, 'positionH');
      const pv = child(box, 'positionV');
      const s = this.section;
      const k = this.k;
      const relH = ph?.attrs.relativeFrom ?? 'column';
      const [hx, hw] =
        !area.page || /column|margin$|character/i.test(relH) && !/left|right|inside|outside/i.test(relH)
          ? [relH === 'page' && !area.page ? 0 : 0, area.width]
          : relH === 'page' ? [-s.left * k, s.width * k]
          : /left|inside/i.test(relH) ? [-s.left * k, s.left * k]
          : /right|outside/i.test(relH) ? [area.width, s.right * k]
          : [0, area.width];
      const offsetOf = (e: XmlElement | undefined, span: number, size: number) => {
        const align = textOf(child(e, 'align')).trim();
        if (align) return align === 'center' ? (span - size) / 2 : /right|bottom|outside/.test(align) ? span - size : 0;
        const pct = Number(textOf(child(e, 'pctPosHOffset') ?? child(e, 'pctPosVOffset')));
        if (pct) return (span * pct) / 100000;
        return (Number(textOf(child(e, 'posOffset'))) / EMU) * k || 0;
      };
      let x = hx + offsetOf(ph, hw, w) + (/character/i.test(relH) ? paraX : 0);
      const relV = pv?.attrs.relativeFrom ?? 'paragraph';
      const fromPage = area.page && !/paragraph|line/i.test(relV);
      const contentH = (s.height - s.top - s.bottom) * k;
      let y = fromPage
        ? /^page$/i.test(relV) ? offsetOf(pv, s.height * k, h) - s.top * k
          : /top/i.test(relV) ? offsetOf(pv, s.top * k, h) - s.top * k
          : /bottom/i.test(relV) ? contentH + offsetOf(pv, s.bottom * k, h)
          : offsetOf(pv, contentH, h)
        : offsetOf(pv, area.page ? 0 : h, h);
      // Keep the object on the paper that prints.
      if (area.page) {
        const left = (MIN_MARGIN - s.left) * k;
        const right = area.width + (s.right - MIN_MARGIN) * k;
        if (w < right - left) x = Math.min(Math.max(x, left), right - w);
        if (fromPage && h < contentH) y = Math.min(Math.max(y, 0), contentH - h);
        else if (fromPage) y = 0;
      }
      const behind = /^(1|true)$/.test(box.attrs.behindDoc ?? '');
      floats.push({ html: `<span class="bx${behind ? ' bh' : ''}" style="LEFTTOP;width:${pt(w)};height:${pt(h)};${turned}">${inner}</span>`, w, h, x, y, wrap, behind, fromPage, dist: (Number(box.attrs.distB ?? 0) / EMU) * k });
    }
  }

  /** Old-style pictures and boxes (w:pict and w:object, VML). */
  private async vml(el: XmlElement, area: Area, inline: string[], floats: Anchored[]) {
    const draw = async (shape: XmlElement, w: number, h: number): Promise<string> => {
      const kind = local(shape.name);
      const parts: string[] = [];
      const color = (v: string | undefined) => (v && /^(#[0-9a-f]{3,6}|[a-z]+)/i.test(v) ? v.split(' ')[0] : null);
      const filled = !/^(f|false)$/i.test(shape.attrs.filled ?? (kind === 'shape' ? 'f' : 't'));
      const stroked = !/^(f|false)$/i.test(shape.attrs.stroked ?? (kind === 'shape' ? 'f' : 't'));
      const data = child(shape, 'imagedata');
      if (!data && (filled || stroked) && kind !== 'group') {
        const bg = filled ? (color(shape.attrs.fillcolor) ?? '#fff') : 'transparent';
        parts.push(`<span class="bx" style="left:0;top:0;width:${pt(w)};height:${pt(Math.max(h, 0.1))};background:${bg};${stroked ? `border:${pt(Math.max(0.5, parseFloat(shape.attrs.strokeweight ?? '0.75') || 0.75))} solid ${color(shape.attrs.strokecolor) ?? '#000'};` : ''}${kind === 'oval' ? 'border-radius:50%;' : kind === 'roundrect' ? 'border-radius:12%;' : ''}"></span>`);
      }
      if (data) {
        const uri = await this.image(attr(data, 'r:id') ?? attr(data, 'id') ?? attr(data, 'relid'), area.part);
        const crop = (v: string | undefined) => (!v ? 0 : /f$/.test(v) ? parseFloat(v) / 65536 : parseFloat(v) || 0);
        parts.push(uri ? cropBox(uri, w, h, { l: crop(data.attrs.cropleft), t: crop(data.attrs.croptop), r: crop(data.attrs.cropright), b: crop(data.attrs.cropbottom) }) : '<span class="lost"></span>');
      }
      const word = child(shape, 'textpath')?.attrs.string;
      if (word) {
        const size = Math.min(h * 0.8, w / Math.max(1, emWidth(word)));
        parts.push(`<span class="wa" style="font-size:${pt(size)};line-height:${pt(h)};color:${color(shape.attrs.fillcolor) ?? '#c0c0c0'}">${escapeHtml(word)}</span>`);
      }
      const content = path(shape, 'textbox', 'txbxContent');
      if (content) parts.push(await this.textBox(content, w, h, [3.6, 7.2, 3.6, 7.2].map((v) => v * this.k), 't', area, null));
      if (kind === 'group') {
        const [cw, chh] = (shape.attrs.coordsize ?? '1000,1000').split(',').map(Number);
        const [cx, cy] = (shape.attrs.coordorigin ?? '0,0').split(',').map((v) => Number(v) || 0);
        for (const c of elements(shape)) {
          if (!/^(shape|rect|roundrect|oval|line|group)$/.test(local(c.name))) continue;
          const st = styleOf(c);
          const gw = ((parseFloat(st.width) || 0) * w) / (cw || 1000);
          const gh = ((parseFloat(st.height) || 0) * h) / (chh || 1000);
          parts.push(`<span class="bx" style="left:${pt((((parseFloat(st.left) || 0) - cx) * w) / (cw || 1000))};top:${pt((((parseFloat(st.top) || 0) - cy) * h) / (chh || 1000))};width:${pt(gw)};height:${pt(gh)}">${await draw(c, gw, gh)}</span>`);
        }
      }
      return parts.join('');
    };
    const styleOf = (shape: XmlElement) => Object.fromEntries((shape.attrs.style ?? '').split(';').map((s) => s.split(':').map((v) => v.trim())).filter((v) => v.length === 2)) as Record<string, string>;
    const len = (v: string | undefined) => {
      const m = /^(-?[\d.]+)(pt|in|cm|mm|px)?$/.exec(v ?? '');
      return m ? Number(m[1]) * ({ pt: 1, in: 72, cm: 28.346, mm: 2.8346, px: 0.75 }[m[2] ?? 'px'] ?? 0.75) : 0;
    };
    for (const shape of elements(el)) {
      if (!/^(shape|rect|roundrect|oval|line|group)$/.test(local(shape.name))) continue;
      if (/^(t|true)$/i.test(attr(shape, 'hr') ?? '')) {
        inline.push('<span class="hr"></span>');
        continue;
      }
      const st = styleOf(shape);
      let w = len(st.width) * this.k;
      let h = len(st.height) * this.k;
      if (!w && !h) continue;
      if (w > area.width && st.position !== 'absolute') {
        h *= area.width / w;
        w = area.width;
      }
      const inner = await draw(shape, w, h);
      const rot = parseFloat(st.rotation ?? '0');
      const turned = rot ? `transform:rotate(${n2(rot > 360 ? rot / 65536 : rot)}deg);` : '';
      if (st.position !== 'absolute') {
        inline.push(`<span class="il" style="width:${pt(w)};height:${pt(h)}"><span class="bx" style="left:0;top:0;width:${pt(w)};height:${pt(h)};${turned}">${inner}</span></span>`);
        continue;
      }
      const hrel = st['mso-position-horizontal-relative'];
      const vrel = st['mso-position-vertical-relative'];
      const s = this.section;
      const pageX = area.page && hrel === 'page';
      const span = pageX ? s.width * this.k : area.width;
      const align = st['mso-position-horizontal'];
      const valign = st['mso-position-vertical'];
      const x = (pageX ? -s.left * this.k : 0) + (align === 'center' ? (span - w) / 2 : align === 'right' ? span - w : len(st['margin-left'] ?? st.left) * this.k);
      const fromPage = area.page && (vrel === 'page' || vrel === 'margin' || (!!valign && valign !== 'absolute'));
      const contentH = (s.height - s.top - s.bottom) * this.k;
      const y = fromPage && valign === 'center' ? (contentH - h) / 2 : len(st['margin-top'] ?? st.top) * this.k - (fromPage && vrel === 'page' ? s.top * this.k : 0);
      const wrap = attr(child(shape, 'wrap'), 'type') ?? 'none';
      const behind = Number(st['z-index'] ?? 0) < 0;
      floats.push({ html: `<span class="bx${behind ? ' bh' : ''}" style="LEFTTOP;width:${pt(w)};height:${pt(h)};${turned}">${inner}</span>`, w, h, x, y: fromPage ? Math.max(0, y) : y, wrap: wrap === 'square' || wrap === 'tight' ? 'Square' : wrap === 'topAndBottom' ? 'TopAndBottom' : 'None', behind, fromPage, dist: 0 });
    }
  }

  /* ---------------------------------------------------------------- paragraphs */

  private runCss(r: RunProps, base: RunProps, size: number, baseSize: number): string {
    const out: string[] = [];
    if (r.b !== base.b && (r.b || base.b)) out.push(`font-weight:${r.b ? 700 : 400}`);
    if (r.i !== base.i && (r.i || base.i)) out.push(`font-style:${r.i ? 'italic' : 'normal'}`);
    const small = r.va === 'superscript' || r.va === 'subscript';
    if (size !== baseSize || small) out.push(`font-size:${pt(small ? size * 0.65 : size)}`);
    if (small) out.push(`vertical-align:${r.va === 'superscript' ? 'super' : 'sub'};line-height:0`);
    if (r.font !== base.font && r.font && !this.options.font) out.push(`font-family:${fontStack(r.font)}`);
    const deco = [r.u && r.u !== 'none' ? 'underline' : '', r.strike ? 'line-through' : ''].filter(Boolean).join(' ');
    if (deco) out.push(`text-decoration:${deco}`);
    if (r.color && r.color !== 'auto') out.push(`color:${r.color}`);
    if (r.bg && r.bg !== 'none') out.push(`background:${r.bg}`);
    if (r.caps) out.push('text-transform:uppercase');
    if (r.smallCaps) out.push('font-variant:small-caps');
    if (r.spacing) out.push(`letter-spacing:${pt(r.spacing * this.fontK)}`);
    if (r.border) out.push('border:0.5pt solid #000;padding:0 1pt');
    return out.join(';');
  }

  /** Text scale: Word's own sizes, or the size chosen on screen. */
  private get fontK() {
    return this.options.fontPt ? this.options.fontPt / (this.bodySize || 11) : this.k;
  }
  private bodySize = 11;

  private async paragraph(p: XmlElement, area: Area, prev: { style?: string; contextual?: boolean; after: number } | null): Promise<{ html: string[]; style?: string; contextual?: boolean; after: number }> {
    const direct = this.paraProps(child(p, 'pPr'));
    const styleId = direct.style ?? this.defaultStyle.paragraph;
    const chain = this.chain(styleId);
    const styleP = this.mergeP(...chain.map((s) => s.p));
    const numId = direct.num ?? styleP.num;
    const ilvl = direct.ilvl ?? styleP.ilvl ?? 0;
    const num = numId && numId !== '0' ? this.nums.get(numId) : undefined;
    const level = num?.levels.get(ilvl);
    const props = this.mergeP(this.defaults.p, area.table?.p ?? {}, ...chain.slice(0, 1).map((s) => s.p), direct.num || !level ? styleP : this.mergeP(level.p, styleP), direct.num && level ? level.p : {}, direct);
    const base: RunProps = Object.assign({}, this.defaults.r, area.table?.r ?? {}, ...chain.map((s) => s.r));
    const k = this.k;
    const baseSize = (base.sz ?? 10) * this.fontK;

    const left = (props.left ?? 0) * k;
    const first = (props.first ?? 0) * k;
    const right = (props.right ?? 0) * k;

    // Content, cut at tabs; page breaks split the paragraph.
    type Seg = { html: string; em: number; tabbed: boolean; filled: boolean };
    const newSeg = (tabbed = false, filled = false): Seg => ({ html: '', em: 0, tabbed, filled });
    const splits: { segs: Seg[]; floats: Anchored[]; hasPicture: boolean }[] = [{ segs: [newSeg()], floats: [], hasPicture: false }];
    const cur = () => splits[splits.length - 1];
    const seg = () => cur().segs[cur().segs.length - 1];
    let biggest = 0;
    let marked = '';
    const fields: { instr: string; result: boolean }[] = [];

    const put = (html: string, text: string, r: RunProps) => {
      const size = (r.sz ?? 10) * this.fontK;
      const css = this.runCss(r, base, size, baseSize);
      seg().html += css ? `<span style="${css}">${html}</span>` : html;
      seg().em += emWidth(text, r.font, r.b) * size;
      if (text.trim()) biggest = Math.max(biggest, size);
    };

    const runs = async (parent: XmlElement) => {
      for (const c of elements(parent)) {
        const name = local(c.name);
        if (/^(hyperlink|ins|smartTag|fldSimple|moveTo|dir|bdo|customXml)$/.test(name)) await runs(c);
        else if (name === 'sdt') await runs(child(c, 'sdtContent') ?? { name: '', attrs: {}, children: [] });
        else if (name === 'oMath' || name === 'oMathPara') put(escapeHtml(descendants(c, 't').map(textOf).join('')), 'x', { ...base, i: true });
        else if (name === 'r') await run(c);
      }
    };

    const run = async (el: XmlElement) => {
      const rPr = child(el, 'rPr');
      const rStyle = attr(child(rPr, 'rStyle'), 'val');
      const r: RunProps = Object.assign({}, base, ...this.chain(rStyle).map((s) => s.r), this.runProps(rPr));
      if (r.hidden) return;
      const inField = () => fields.some((f) => !f.result);
      const visit = async (parent: XmlElement) => {
        for (const c of elements(parent)) {
          switch (local(c.name)) {
            case 'fldChar': {
              const type = attr(c, 'fldCharType');
              if (type === 'begin') fields.push({ instr: '', result: false });
              else if (type === 'separate' && fields.length) fields[fields.length - 1].result = true;
              else if (type === 'end') {
                const f = fields.pop();
                if (f && !f.result && /FORMCHECKBOX/.test(f.instr)) put('☐', 'x', r);
              }
              break;
            }
            case 'instrText':
              if (fields.length) fields[fields.length - 1].instr += textOf(c);
              break;
            case 't': {
              if (inField()) break;
              const text = plainSymbols(textOf(c));
              if (text) put(escapeHtml(text), text, r);
              break;
            }
            case 'sym': {
              const code = parseInt(attr(c, 'char') ?? '', 16);
              put(symbol(code) ?? '•', 'x', { ...r, font: undefined });
              break;
            }
            case 'tab':
            case 'ptab':
              if (!inField()) cur().segs.push(newSeg(true, !!r.u && r.u !== 'none'));
              break;
            case 'br':
            case 'cr': {
              const type = attr(c, 'type');
              if (type === 'page' && area.page) {
                splits.push({ segs: [newSeg()], floats: [], hasPicture: false });
              } else if (type !== 'column') {
                const s = seg();
                s.html += '<br>';
                s.em = Math.ceil((s.em + 1) / area.width) * area.width;
              }
              break;
            }
            case 'noBreakHyphen':
              put('\u2011', '-', r);
              break;
            case 'softHyphen':
              put('\u00ad', '', r);
              break;
            case 'lastRenderedPageBreak':
              if (area.page) {
                this.hasSavedBreaks = true;
                this.savedBreaks += 1;
              }
              break;
            case 'footnoteReference':
            case 'endnoteReference': {
              const kind = local(c.name) === 'footnoteReference' ? 'footnote' : 'endnote';
              const mark = await this.footnote(kind, attr(c, 'id') ?? '');
              if (mark) put(mark, 'x', { ...r, va: 'superscript' });
              break;
            }
            case 'drawing':
            case 'pict':
            case 'object': {
              const inline: string[] = [];
              if (local(c.name) === 'drawing') await this.drawing(c, area, inline, cur().floats, seg().em);
              else await this.vml(c, area, inline, cur().floats);
              for (const html of inline) {
                cur().hasPicture = true;
                const size = /width:([\d.]+)pt;height:([\d.]+)pt/.exec(html);
                seg().html += html;
                seg().em += size ? Number(size[1]) : 0;
                if (size) biggest = Math.max(biggest, Number(size[2]) / 1.2);
              }
              break;
            }
            case 'AlternateContent': {
              const choice = child(c, 'Choice');
              const good = choice && descendants(choice, 'graphicData').some((d) => /(wordprocessing(Shape|Group|Canvas)|picture)$/.test(d.attrs.uri ?? ''));
              const pick = good ? choice : (child(c, 'Fallback') ?? choice);
              if (pick) await visit(pick);
              break;
            }
          }
        }
      };
      await visit(el);
    };
    await runs(p);

    // Number or bullet.
    if (level && num) {
      const counts = this.counters.get(num.abstract) ?? [];
      const restart = `restart:${numId}`;
      if (this.started.has(restart)) {
        this.started.delete(restart);
        counts.length = Math.min(counts.length, ilvl);
      }
      counts[ilvl] = counts[ilvl] === undefined ? level.start : counts[ilvl] + 1;
      counts.length = ilvl + 1;
      for (let i = 0; i < ilvl; i += 1) counts[i] ??= num.levels.get(i)?.start ?? 1;
      this.counters.set(num.abstract, counts);
      const r = Object.assign({}, base, level.r);
      const size = (r.sz ?? 10) * this.fontK;
      let text = '';
      if (level.picture) text = `<img src="${level.picture}" alt="" style="width:${pt(size * 0.8)};height:${pt(size * 0.8)}">`;
      else if (level.fmt === 'bullet') {
        const c = plainSymbols(level.text);
        text = escapeHtml(c === 'o' && /courier/i.test(level.r.font ?? '') ? '○' : c);
      } else text = escapeHtml(level.text.replace(/%(\d)/g, (_, d: string) => numberText(counts[Number(d) - 1] ?? 1, num.levels.get(Number(d) - 1)?.fmt ?? 'decimal')));
      if (text) {
        const css = this.runCss({ ...r, u: undefined, font: level.fmt === 'bullet' ? base.font : r.font }, base, size, baseSize);
        const gap = level.suff === 'nothing' ? '' : level.suff === 'space' ? '&nbsp;' : '';
        const room = level.suff === 'tab' ? (first < 0 ? -first : 18 * k) : 0;
        marked = `<span class="mk" style="${room ? `min-width:${pt(room)};` : ''}${css}">${text}${gap || (room ? '&nbsp;' : '')}</span>`;
      }
    }

    const size = biggest || baseSize;
    const rule = props.lineRule ?? 'auto';
    const auto = (props.line ?? 240) / 240;
    const single = singleLine(base.font);
    let lineHeight = single * auto * size;
    if (rule === 'exact' && props.line) lineHeight = (props.line / 20) * this.fontK;
    else if (rule === 'atLeast' && props.line) lineHeight = Math.max(single * size, (props.line / 20) * this.fontK);
    else if (this.section.pitch && area.page) lineHeight = Math.max(lineHeight, this.section.pitch * auto * this.fontK);
    const sameStyle = prev && prev.style === styleId;
    const before = props.contextual && sameStyle ? 0 : (props.before ?? 0) * k;
    const after = (props.after ?? 0) * k;

    const out: string[] = [];
    splits.forEach((split, index) => {
      if (index > 0) {
        out.push(PAGE_BREAK);
        this.newStretch();
      }
      const mark = index === 0 ? marked : '';
      const inner = this.line(split.segs, props, left, first, right, area.width, mark);
      const empty = !inner && !split.floats.length;
      // The end mark left after (or before) a page break is not a line of its own.
      if (empty && splits.length > 1) return;
      const innerWidth = Math.max(20, area.width - left - right);
      const em = split.segs.reduce((sum, s) => sum + s.em, 0);
      const lines = Math.max(1, Math.ceil((em * 1.025) / innerWidth));
      const height = split.hasPicture ? Math.max(lineHeight, biggest * 1.2) * lines : lineHeight * lines;
      const top = this.flow + (index ? 0 : before);

      const css: string[] = [];
      // A box or shading starts at the indent, not at the margin (pictures measure from the margin, so not with those).
      const boxed = (!!props.bg || Object.keys(props.borders ?? {}).length > 0) && !split.floats.length;
      const jc = props.jc;
      const align = jc === 'center' ? 'center' : jc === 'right' || jc === 'end' ? (props.rtl ? 'left' : 'right') : jc === 'both' || jc === 'distribute' ? 'justify' : props.rtl ? 'right' : '';
      if (align) css.push(`text-align:${align}`);
      if (props.rtl) css.push('direction:rtl');
      if (left && !boxed) css.push(`padding-left:${pt(left)}`);
      if (right && !boxed) css.push(`padding-right:${pt(right)}`);
      if (first && index === 0) css.push(`text-indent:${pt(first)}`);
      const mt = index ? 0 : before;
      const mb = index === splits.length - 1 ? after : 0;
      if (mt || mb || (boxed && (left || right))) css.push(`margin:${pt(mt)} ${boxed ? pt(right) : 0} ${pt(mb)} ${boxed ? pt(left) : 0}`);
      css.push(rule === 'exact' && props.line && !split.hasPicture ? `line-height:${pt(lineHeight)}` : split.hasPicture ? 'line-height:1.2' : `line-height:${n2(lineHeight / size)}`);
      if (Math.abs(baseSize - (this.options.fontPt ?? this.bodySize)) > 0.05) css.push(`font-size:${pt(baseSize)}`);
      // The line height is a multiple of the paragraph's own size, so set it from the biggest text in it.
      if (!split.hasPicture && rule !== 'exact') css[css.findIndex((c) => c.startsWith('line-height'))] = `line-height:${n2(lineHeight / baseSize)}`;
      if (base.b) css.push('font-weight:700');
      if (base.i) css.push('font-style:italic');
      if (base.color && base.color !== 'auto') css.push(`color:${base.color}`);
      if (base.font && !this.options.font) css.push(`font-family:${fontStack(base.font)}`);
      if (props.bg) css.push(`background:${props.bg}`);
      for (const [side, value] of Object.entries(props.borders ?? {})) {
        const [line, space] = value.split('|');
        if (/^(top|bottom|left|right)$/.test(side)) css.push(`border-${side}:${line}`, side === 'top' || side === 'bottom' ? `padding-${side}:${space}pt` : '');
      }
      if (props.keepNext || props.outline !== undefined && props.outline < 9) css.push('break-after:avoid');

      const { over, before: pre, after: post } = this.placeFloats(split.floats, area, top, height, !inner);
      const heading = props.outline !== undefined && props.outline < 6 ? `h${props.outline + 1}` : '';
      const cls = `p${heading ? ' hd' : ''}`;
      // An empty paragraph is only a height, so it lies beside a floating picture as it does in Word.
      // Where this paragraph starts on its stretch of pages, for pictures placed above it later.
      const mark0 = area.page ? `<!--${n2(top)}-->` : '';
      if (!inner) out.push(`${mark0}${pre}<div class="${cls} e" style="${css.filter((c) => c && !/^(line-height|padding|text-indent)/.test(c)).join(';')};height:${pt(lineHeight)}">${over}</div>${post}`);
      else out.push(`${mark0}${pre}<${heading || 'div'} class="${cls}" style="${css.filter(Boolean).join(';')}">${over}${inner}</${heading || 'div'}>${post}`);
      this.flow = top + height + (index === splits.length - 1 ? after : 0);
    });
    return { html: out, style: styleId, contextual: props.contextual, after };
  }

  /** The text of a paragraph, with tab stops: each piece before a tab fills the space up to its stop. */
  private line(segs: { html: string; em: number; tabbed: boolean; filled: boolean }[], props: ParaProps, left: number, first: number, right: number, width: number, mark: string): string {
    if (segs.length === 1) return mark || segs[0].html ? mark + segs[0].html : '';
    if (!mark && segs.every((s) => !s.html.trim() && !s.filled)) return '';
    const k = this.k;
    const stops = [...(props.tabs ?? []).map((t) => ({ ...t, pos: t.pos * k }))];
    if (first < 0) stops.push({ pos: left, type: 'left' });
    stops.sort((a, b) => a.pos - b.pos);
    const leader = (l: string | undefined, filled: boolean) => (filled || l === 'underscore' || l === 'heavy' ? 'border-bottom:0.75pt solid currentColor;' : l === 'dot' || l === 'middleDot' ? 'border-bottom:1pt dotted currentColor;' : l === 'hyphen' ? 'border-bottom:0.75pt dashed currentColor;' : '');
    const last = stops[stops.length - 1];
    // Text pushed to the right edge (a date, a page number in a contents list): a flexible gap.
    if (segs.length >= 2 && last && /^(right|end|center|decimal)$/.test(last.type) && !segs.some((s) => /<br>/.test(s.html))) {
      const kinds = stops.filter((s) => s.type !== 'left' || s.pos > left + 0.5);
      const parts = segs.map((s, i) => {
        if (!i) return `<span>${mark}${s.html}</span>`;
        const stop = kinds[Math.min(i - 1, kinds.length - 1)];
        // A left stop has a known place; only centred and right-aligned text needs the flexible gap.
        if (stop?.type === 'left') {
          const from = i > 1 && kinds[i - 2]?.type === 'left' ? kinds[i - 2].pos : left + first;
          if (i === 1 || kinds[i - 2]?.type === 'left') return `<span class="tk" style="${leader(stop.leader, s.filled)}" data-w="${pt(stop.pos - from)}"></span><span>${s.html}</span>`;
        }
        return `<span class="tl" style="${leader(stop?.leader, s.filled)}"></span><span>${s.html}</span>`;
      });
      // A piece that ends at a left stop fills the space up to it, together with its gap.
      for (let i = 1; i < parts.length; i += 1) {
        const gap = /^(<span class="tk" style="[^"]*") data-w="([^"]*)"><\/span>/.exec(parts[i]);
        if (!gap) continue;
        parts[i] = parts[i].slice(gap[0].length);
        parts[i - 1] = `<span class="ts" style="min-width:${gap[2]}">${parts[i - 1]}${gap[1].replace('"tk"', '"tl"')}></span></span>`;
      }
      const tail = last.type === 'center' && segs.length - 1 <= kinds.length && kinds[segs.length - 2]?.type === 'center' ? '<span class="tl"></span>' : '';
      return `<span class="tr">${parts.join('')}${tail}</span>`;
    }
    let at = left + first;
    const markWidth = mark ? (first < 0 ? -first : 18 * k) : 0;
    let out = mark;
    at += markWidth;
    segs.forEach((s, i) => {
      const next = segs[i + 1];
      if (!next) {
        out += s.html;
        return;
      }
      const end = at + s.em;
      const custom = stops.find((t) => t.pos > end + 0.5);
      const stop = custom?.pos ?? (Math.floor(end / (36 * k) + 0.02) + 1) * 36 * k;
      const room = stop - at;
      if (stop > width - right + 1) {
        out += `${s.html}<span class="tg" style="${leader(custom?.leader, next.filled)}width:${pt(Math.max(6, Math.min(36 * k, width - right - end)))}"></span>`;
        at = end;
        return;
      }
      out += `<span class="ts" style="min-width:${pt(room)}">${s.html ? `<span>${s.html}</span>` : ''}<span class="tl" style="${leader(custom?.leader, next.filled)}"></span></span>`;
      at = stop;
    });
    return out;
  }

  /**
   * Floating objects of a paragraph: drawn at their exact place, plus the room they push the text out of.
   * `over` goes inside the paragraph, `before`/`after` around it.
   */
  private placeFloats(floats: Anchored[], area: Area, top: number, height: number, empty: boolean) {
    let over = '';
    let before = '';
    let after = '';
    if (!floats.length) return { over, before, after };
    const s = this.section;
    const contentH = (s.height - s.top - s.bottom) * this.k;
    if (area.page && floats.some((f) => f.x < -1 || f.x + f.w > area.width + 1 || (f.fromPage && (f.y < -1 || f.y + f.h > contentH + 1)))) this.bleeds = true;
    const pageIndex = area.page ? (this.hasSavedBreaks ? this.savedBreaks : Math.floor(Math.max(0, top) / contentH)) : 0;
    // Print counts the space kept for the header and footer on every page; the website's own page cutter does not (it sets --hf to 0).
    const at = (y: number) => (pageIndex ? `calc(${pt(y)} + ${pageIndex} * var(--hf))` : pt(y));
    // After a page break the place of the text is an estimate: start wrapping a line early, so no words end up under the picture.
    const slack = pageIndex ? 15 * this.k : 0;
    const spacers: { y: number; h: number }[] = [];
    const sides: { x: number; w: number; y: number; h: number }[] = [];
    for (const f of floats) {
      let y = f.y;
      // Never past the end of its page: that would make an empty one.
      if (area.page) this.reach = Math.max(this.reach, Math.min((pageIndex + 1) * contentH - 2, (f.fromPage ? pageIndex * contentH : top) + f.y + f.h));
      if (f.fromPage) {
        y = pageIndex * contentH + f.y - top;
        this.pageLayer.push(f.html.replace('LEFTTOP', `left:${pt(f.x)};top:${at(pageIndex * contentH + f.y)}`));
      } else over += f.html.replace('LEFTTOP', `left:${pt(f.x)};top:${pt(f.y)}`);
      if (f.wrap === 'None' || f.behind) continue;
      if (f.fromPage && y < -6 && f.wrap !== 'TopAndBottom') this.early.push({ stretch: this.stretches.length, top: pageIndex * contentH + f.y - slack, x: f.x, w: f.w, h: f.h + slack, width: area.width });
      if (y + f.h <= 0) continue;
      if (f.wrap === 'TopAndBottom') spacers.push({ y, h: f.h + f.dist });
      else if (!f.fromPage || y >= -6) sides.push(f.fromPage ? { x: f.x, w: f.w, y: y - slack, h: f.h + slack } : { x: f.x, w: f.w, y, h: f.h });
    }
    if (spacers.length) {
      const from = Math.min(...spacers.map((b) => b.y));
      const to = Math.max(...spacers.map((b) => b.y + b.h));
      if (from >= height * 0.8 && !empty) {
        // The paragraph's own text fits above the object.
        after = `<div class="sp" style="height:${pt(Math.max(0, to - height))}"></div>`;
        this.flow += Math.max(0, to - height);
      } else {
        // The object comes first: the text starts under it.
        over = over ? `<span class="up" style="top:${pt(-Math.max(0, to))}">${over}</span>` : '';
        before = `<div class="sp" style="height:${pt(Math.max(0, to))}"></div>`;
        this.flow += Math.max(0, to);
      }
    }
    if (sides.length) {
      const x0 = Math.min(...sides.map((b) => b.x));
      const x1 = Math.max(...sides.map((b) => b.x + b.w));
      const y0 = Math.max(0, Math.min(...sides.map((b) => b.y)));
      const y1 = Math.max(...sides.map((b) => b.y + b.h));
      const gapL = x0;
      const gapR = area.width - x1;
      const gap = 9 * this.k;
      // Word needs an inch beside a picture before it puts text there.
      const wide = Math.max(gapL, gapR) < 72 * this.k;
      const toLeft = gapR >= gapL;
      const width = wide ? area.width : Math.min(area.width, toLeft ? x1 + gap : area.width - x0 + gap);
      const shape = y0 > 1 ? `shape-outside:inset(${pt(y0)} 0 0 0);` : '';
      before += `<div class="fl" style="float:${wide || toLeft ? 'left' : 'right'};width:${pt(Math.max(0, width - 0.1))};height:${pt(y1)};${shape}"></div>`;
    }
    return { over, before, after };
  }

  private async footnote(kind: 'footnote' | 'endnote', id: string): Promise<string> {
    if (!(kind in this.noteParts)) {
      const file = `${this.base}/${kind}s.xml`;
      const text = await this.files.text(file);
      this.noteParts[kind] = text ? { root: parseXml(text), part: await this.part(file) } : null;
    }
    const src = this.noteParts[kind];
    const note = src && descendants(src.root, kind).find((n) => attr(n, 'id') === id);
    if (!src || !note) return '';
    const mark = String(this.footnotes.length + 1);
    const slot = { mark, html: '' };
    this.footnotes.push(slot);
    const flow = this.flow;
    slot.html = (await this.blocks(elements(note), { width: this.width, page: false, part: src.part })).filter((b) => b !== PAGE_BREAK).join('');
    this.flow = flow;
    return mark;
  }

  /* ---------------------------------------------------------------- tables */

  private async table(tbl: XmlElement, area: Area): Promise<string> {
    const tblPr = child(tbl, 'tblPr');
    const styleChain = this.chain(attr(child(tblPr, 'tblStyle'), 'val') ?? this.defaultStyle.table);
    const k = this.k;
    const grid = children(child(tbl, 'tblGrid'), 'gridCol').map((c) => (tw(attr(c, 'w')) ?? 0) * k);
    const sides = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'];
    const readBorders = (el: XmlElement | undefined, into: Record<string, string>) => {
      for (const b of elements(el)) {
        const side = ({ start: 'left', end: 'right' } as Record<string, string>)[local(b.name)] ?? local(b.name);
        const css = this.border(b);
        if (css && sides.includes(side)) into[side] = css;
      }
    };
    const borders: Record<string, string> = {};
    const margins: Record<string, number> = { top: 0, left: 5.4, bottom: 0, right: 5.4 };
    const readMargins = (el: XmlElement | undefined, into: Record<string, number>) => {
      for (const m of elements(el)) {
        const v = tw(attr(m, 'w'));
        if (v !== undefined) into[({ start: 'left', end: 'right' } as Record<string, string>)[local(m.name)] ?? local(m.name)] = v;
      }
    };
    for (const s of styleChain) {
      readBorders(path(s.el, 'tblPr', 'tblBorders'), borders);
      readMargins(path(s.el, 'tblPr', 'tblCellMar'), margins);
    }
    readBorders(child(tblPr, 'tblBorders'), borders);
    readMargins(child(tblPr, 'tblCellMar'), margins);
    const styleP = this.mergeP(...styleChain.map((s) => s.p));
    const styleR: RunProps = Object.assign({}, ...styleChain.map((s) => s.r));

    // Special looks of the table style (first row, first column, bands).
    const look = child(tblPr, 'tblLook');
    const bits = parseInt(attr(look, 'val') ?? '04A0', 16);
    const flag = (name: string, bit: number) => (attr(look, name) !== undefined ? /^(1|true)$/.test(attr(look, name)!) : (bits & bit) !== 0);
    const looks = { firstRow: flag('firstRow', 0x20), lastRow: flag('lastRow', 0x40), firstCol: flag('firstColumn', 0x80), lastCol: flag('lastColumn', 0x100), band1Horz: !flag('noHBand', 0x200) };
    const special = (type: string) => styleChain.flatMap((s) => children(s.el, 'tblStylePr').filter((e) => attr(e, 'type') === type));

    const rows = elements(tbl).flatMap((e) => (local(e.name) === 'tr' ? [e] : local(e.name) === 'sdt' ? children(child(e, 'sdtContent'), 'tr') : []));
    type Cell = { el: XmlElement; pr: XmlElement | undefined; col: number; span: number; rows: number; merged: boolean };
    const table: Cell[][] = rows.map((tr) => {
      let col = Number(attr(path(tr, 'trPr', 'gridBefore'), 'val') ?? 0);
      return elements(tr)
        .flatMap((e) => (local(e.name) === 'tc' ? [e] : local(e.name) === 'sdt' ? children(child(e, 'sdtContent'), 'tc') : []))
        .map((el) => {
          const pr = child(el, 'tcPr');
          const span = Math.max(1, Number(attr(child(pr, 'gridSpan'), 'val') ?? 1));
          const v = child(pr, 'vMerge');
          const cell = { el, pr, col, span, rows: 1, merged: !!v && attr(v, 'val') !== 'restart' };
          col += span;
          return cell;
        });
    });
    const columns = Math.max(grid.length, ...table.map((r) => r.reduce((m, c) => Math.max(m, c.col + c.span), 0)), 1);
    // Cells merged downwards belong to the cell that starts them.
    table.forEach((row, r) =>
      row.forEach((cell) => {
        if (cell.merged) return;
        if (!child(cell.pr, 'vMerge')) return;
        for (let below = r + 1; below < table.length; below += 1) {
          const next = table[below].find((c) => c.col === cell.col);
          if (!next?.merged) break;
          cell.rows += 1;
        }
      })
    );
    // Column widths: the grid, or the widest claim of a cell when the grid is empty.
    if (!grid.length || grid.every((w) => !w)) {
      grid.length = 0;
      for (let i = 0; i < columns; i += 1) {
        const claim = Math.max(0, ...table.flat().filter((c) => c.col === i && c.span === 1).map((c) => (tw(attr(child(c.pr, 'tcW'), 'w')) ?? 0) * k));
        grid.push(claim || area.width / columns);
      }
    }
    while (grid.length < columns) grid.push(grid[grid.length - 1] || 36);
    const indent = (tw(attr(child(tblPr, 'tblInd'), 'w')) ?? 0) * k;
    const natural = grid.reduce((a, b) => a + b, 0);
    const wanted = child(tblPr, 'tblW');
    const pct = attr(wanted, 'type') === 'pct' ? (/%$/.test(attr(wanted, 'w') ?? '') ? parseFloat(attr(wanted, 'w')!) / 100 : Number(attr(wanted, 'w')) / 5000) : 0;
    const total = Math.min(pct ? area.width * pct : natural, area.width + (area.page ? margins.left + margins.right : 0) * k);
    const fit = total / natural;

    const htmlRows: { html: string; head: boolean }[] = [];
    const startFlow = this.flow;
    let y = startFlow;
    for (const [r, row] of table.entries()) {
      const trPr = child(rows[r], 'trPr');
      if (on(child(trPr, 'hidden'))) continue;
      const cells: string[] = [];
      const trH = child(trPr, 'trHeight');
      const minH = (tw(attr(trH, 'val')) ?? 0) * k;
      let tallest = minH;
      let at = 0;
      for (const cell of row) {
        if (cell.col > at) cells.push(`<td class="gap" colspan="${cell.col - at}"></td>`);
        at = cell.col + cell.span;
        if (cell.merged) continue;
        const types = [
          looks.band1Horz && r - (looks.firstRow ? 1 : 0) >= 0 ? ((r - (looks.firstRow ? 1 : 0)) % 2 === 0 ? 'band1Horz' : 'band2Horz') : '',
          looks.firstCol && cell.col === 0 ? 'firstCol' : '',
          looks.lastCol && at >= columns ? 'lastCol' : '',
          looks.firstRow && r === 0 ? 'firstRow' : '',
          looks.lastRow && r === table.length - 1 ? 'lastRow' : '',
        ].filter(Boolean);
        const extra = types.flatMap(special);
        const own: Record<string, string> = { ...borders };
        const css: string[] = [];
        let bg: string | undefined;
        const p = this.mergeP(styleP, ...extra.map((e) => this.paraProps(child(e, 'pPr'))));
        const rr: RunProps = Object.assign({}, styleR, ...extra.map((e) => this.runProps(child(e, 'rPr'))));
        const cb: Record<string, string> = {};
        for (const e of extra) {
          readBorders(path(e, 'tcPr', 'tcBorders'), cb);
          bg = this.color(path(e, 'tcPr', 'shd'), 'fill') ?? bg;
        }
        readBorders(child(cell.pr, 'tcBorders'), cb);
        const shd = child(cell.pr, 'shd');
        if (shd) bg = this.color(shd, 'fill') ?? (attr(shd, 'val') === 'clear' ? undefined : bg);
        const lastRow = r + cell.rows >= table.length;
        const edge = {
          top: cb.top ?? (r === 0 ? own.top : own.insideH),
          bottom: cb.bottom ?? (lastRow ? own.bottom : own.insideH),
          left: cb.left ?? (cell.col === 0 ? own.left : own.insideV),
          right: cb.right ?? (at >= columns ? own.right : own.insideV),
        };
        for (const [side, v] of Object.entries(edge)) if (v && v !== 'none') css.push(`border-${side}:${v}`);
        const m = { ...margins };
        readMargins(child(cell.pr, 'tcMar'), m);
        css.push(`padding:${pt(m.top * k)} ${pt(m.right * k)} ${pt(m.bottom * k)} ${pt(m.left * k)}`);
        if (bg) css.push(`background:${bg}`);
        const v = attr(child(cell.pr, 'vAlign'), 'val');
        if (v === 'center' || v === 'bottom') css.push(`vertical-align:${v === 'center' ? 'middle' : 'bottom'}`);
        const w = grid.slice(cell.col, at).reduce((a, b) => a + b, 0) * fit;
        this.flow = 0;
        const inner = (await this.blocks(elements(cell.el), { width: Math.max(8, w - (m.left + m.right) * k), page: false, part: area.part, table: { p, r: rr } })).filter((b) => b !== PAGE_BREAK).join('');
        if (cell.rows === 1) tallest = Math.max(tallest, this.flow + (m.top + m.bottom) * k);
        cells.push(`<td${cell.span > 1 ? ` colspan="${cell.span}"` : ''}${cell.rows > 1 ? ` rowspan="${cell.rows}"` : ''} style="${css.join(';')}">${inner}</td>`);
      }
      y += tallest;
      htmlRows.push({ head: !!on(child(trPr, 'tblHeader')), html: `<tr${minH ? ` style="height:${pt(minH)}"` : ''}>${cells.join('')}</tr>` });
    }
    this.flow = y;
    let heads = 0;
    while (heads < htmlRows.length - 1 && htmlRows[heads].head) heads += 1;
    const jc = attr(child(tblPr, 'jc'), 'val') ?? (attr(child(tblPr, 'tblpPr'), 'tblpXSpec') === 'center' ? 'center' : undefined);
    const shift = jc === 'center' || jc === 'right' || jc === 'end' ? 0 : area.page ? indent - margins.left * k * (indent ? 0 : 1) : indent;
    const place = jc === 'center' ? 'margin-left:auto;margin-right:auto' : jc === 'right' || jc === 'end' ? 'margin-left:auto;margin-right:0' : shift ? `margin-left:${pt(shift)}` : '';
    const join = (list: typeof htmlRows) => list.map((r) => r.html).join('');
    return `<table class="t" style="width:${pt(total)};${place}"><colgroup>${grid.map((w) => `<col style="width:${pt(w * fit)}">`).join('')}</colgroup>${heads ? `<thead>${join(htmlRows.slice(0, heads))}</thead>` : ''}<tbody>${join(htmlRows.slice(heads))}</tbody></table>`;
  }

  /* ---------------------------------------------------------------- blocks, sections, pages */

  private async blocks(list: XmlElement[], area: Area): Promise<string[]> {
    const out: string[] = [];
    let prev: Awaited<ReturnType<Engine['paragraph']>> | null = null;
    for (const el of list) {
      switch (local(el.name)) {
        case 'p': {
          const r: Awaited<ReturnType<Engine['paragraph']>> = await this.paragraph(el, area, prev);
          // "Don't add space between paragraphs of the same style".
          if (prev?.contextual && prev.after && prev.style === r.style && r.html.length && out.length) out[out.length - 1] = out[out.length - 1].replace(/(margin:[-\d.]+pt 0 )[-\d.]+pt/, '$10');
          out.push(...r.html);
          prev = r;
          break;
        }
        case 'tbl':
          out.push(await this.table(el, area));
          prev = null;
          break;
        case 'sdt':
          out.push(...(await this.blocks(elements(child(el, 'sdtContent')), area)));
          prev = null;
          break;
        case 'customXml':
        case 'ins':
        case 'moveTo':
          out.push(...(await this.blocks(elements(el), area)));
          prev = null;
          break;
        case 'AlternateContent':
          out.push(...(await this.blocks(elements(child(el, 'Choice') ?? child(el, 'Fallback')), area)));
          break;
      }
    }
    return out;
  }

  private breakBefore(p: XmlElement) {
    const direct = this.paraProps(child(p, 'pPr'));
    return direct.pageBreak ?? this.mergeP(...this.chain(direct.style ?? this.defaultStyle.paragraph).map((s) => s.p)).pageBreak ?? false;
  }

  /** Something is placed in the page's margins, so the margins must be part of what is drawn. */
  private bleeds = false;
  /** Pictures placed on the page above the paragraph they belong to: the text there makes room too. */
  private early: { stretch: number; top: number; x: number; w: number; h: number; width: number }[] = [];
  private stretches: { layer: string[]; reach: number }[] = [];
  /** How far down the pictures placed on this stretch's pages go: room for them where pages are cut by the website (--flat: 1). */
  private reach = 0;
  /** A new page starts here for certain: positions count from it. */
  private newStretch() {
    this.stretches.push({ layer: this.pageLayer, reach: this.reach });
    this.reach = 0;
    this.pageLayer = [];
    this.flow = 0;
    this.savedBreaks = 0;
  }

  private readSection(el: XmlElement | undefined, before: Section | null): Section {
    const size = child(el, 'pgSz');
    const mar = child(el, 'pgMar');
    let width = tw(attr(size, 'w')) ?? before?.width ?? A4.width;
    let height = tw(attr(size, 'h')) ?? before?.height ?? A4.height;
    if (attr(size, 'orient') === 'landscape' && width < height) [width, height] = [height, width];
    const side = (name: string, d: number) => Math.max(MIN_MARGIN, Math.abs(tw(attr(mar, name)) ?? d));
    const refs = (name: string, from: Record<string, string> | undefined) => {
      const out = { ...from };
      for (const r of children(el, name)) out[attr(r, 'type') ?? 'default'] = attr(r, 'r:id') ?? attr(r, 'id') ?? '';
      return out;
    };
    const grid = child(el, 'docGrid');
    return {
      width,
      height,
      top: side('top', 72),
      right: side('right', 72),
      bottom: side('bottom', 72),
      left: side('left', 72),
      header: tw(attr(mar, 'header')) ?? 36,
      footer: tw(attr(mar, 'footer')) ?? 36,
      type: attr(child(el, 'type'), 'val') ?? 'nextPage',
      pitch: /lines/i.test(attr(grid, 'type') ?? '') ? (tw(attr(grid, 'linePitch')) ?? 0) : 0,
      headers: refs('headerReference', before?.headers),
      footers: refs('footerReference', before?.footers),
      titlePage: !!on(child(el, 'titlePg')),
      columns: Number(attr(child(el, 'cols'), 'num') ?? 1),
    };
  }

  private width = 451;

  /** A header or footer that has something to show, or ''. Paragraphs that are only a page number are left out. */
  private async band(rid: string | undefined, part: Part): Promise<string> {
    const target = rid ? part.rels[rid]?.target : undefined;
    const text = target ? await this.files.text(target) : null;
    if (!target || !text) return '';
    const own = await this.part(target);
    const root = elements(parseXml(text))[0];
    const paged = (p: XmlElement) => descendants(p, 'instrText').some((i) => /\b(PAGE|NUMPAGES|SECTIONPAGES)\b/.test(textOf(i))) || descendants(p, 'fldSimple').some((f) => /\b(PAGE|NUMPAGES)\b/.test(attr(f, 'instr') ?? '')) || descendants(p, 'pgNum').length > 0;
    const prune = (el: XmlElement): XmlElement => ({ ...el, children: el.children.filter((c) => typeof c === 'string' || local(c.name) !== 'p' || !paged(c)).map((c) => (typeof c === 'string' ? c : prune(c))) });
    if (descendants(root, 'p').some(paged)) this.notes.add('Page numbers from Word are left out. Add them with the Page numbers tool.');
    const saved = [this.flow, this.savedBreaks, this.hasSavedBreaks, this.pageLayer] as const;
    this.flow = 0;
    this.pageLayer = [];
    const html = (await this.blocks(elements(prune(root)), { width: this.width, page: false, part: own })).filter((b) => b !== PAGE_BREAK).join('');
    [this.flow, this.savedBreaks, this.hasSavedBreaks, this.pageLayer] = saved;
    return /<img|<svg|class="(lost|wa|hr)"/.test(html) || stripHtml(html).replace(/&nbsp;|\s/g, '') ? html : '';
  }

  async run(xml: string, docPath: string): Promise<DocxResult> {
    await this.load();
    const part = await this.part(docPath);
    const body = descendants(parseXml(xml), 'body')[0];
    if (!body) throw new Error('This Word file has no text.');
    const normal: RunProps = Object.assign({}, this.defaults.r, ...this.chain(this.defaultStyle.paragraph).map((s) => s.r));
    this.bodySize = normal.sz ?? 10;

    // Sections: each ends with its own w:sectPr.
    const sections: { list: XmlElement[]; props: Section }[] = [];
    let list: XmlElement[] = [];
    let before: Section | null = null;
    const end = (sect: XmlElement | undefined) => {
      before = this.readSection(sect, before);
      sections.push({ list, props: before });
      list = [];
    };
    for (const el of elements(body)) {
      if (local(el.name) === 'sectPr') {
        end(el);
        continue;
      }
      list.push(el);
      const sect = local(el.name) === 'p' ? path(el, 'pPr', 'sectPr') : undefined;
      if (sect) end(sect);
    }
    if (list.length) end(undefined);

    const landscape = this.options.landscape ?? (sections.length > 0 && sections.filter((s) => s.props.width > s.props.height).length > sections.length / 2);
    const sheet = landscape ? { width: A4.height, height: A4.width } : A4;
    const chosen = this.options.margin ? { narrow: 8, normal: 14, wide: 22 }[this.options.margin] * 2.8346 : 0;
    const main = sections[0]?.props ?? this.readSection(undefined, null);
    const page = chosen ? { top: chosen, right: chosen, bottom: chosen, left: chosen } : { top: main.top, right: main.right, bottom: main.bottom, left: main.left };
    this.width = sheet.width - page.left - page.right;

    type Sheet = { head: string; foot: string; groups: string[] };
    const sheets: Sheet[] = [];
    for (const [i, s] of sections.entries()) {
      this.section = s.props;
      this.k = Math.min(1.25, this.width / (s.props.width - s.props.left - s.props.right));
      // A little wider than Word's own column (A4 instead of Letter): keep true sizes.
      if (this.k > 1 && !chosen) this.k = 1;
      if (s.props.columns > 1) this.notes.add('Text in columns is printed as one wide column.');
      const area: Area = { width: this.width, page: true, part };
      this.stretches = [];
      this.reach = 0;
      this.pageLayer = [];
      // A continuous section goes on where the last one stopped, on the same page.
      const fresh = i === 0 || s.props.type !== 'continuous';
      if (fresh) {
        this.flow = 0;
        this.savedBreaks = 0;
      }
      this.early = [];
      const items = await this.collect(s.list, area);
      this.stretches.push({ layer: this.pageLayer, reach: this.reach });
      const groups: string[][] = [[]];
      for (const item of items) {
        if (item === PAGE_BREAK) groups.push([]);
        else groups[groups.length - 1].push(item);
      }
      for (const e of this.early) {
        const g = groups[e.stretch];
        const tops = g?.map((html) => Number(/^<!--([\d.-]+)-->/.exec(html)?.[1] ?? NaN)) ?? [];
        let i = tops.length - 1;
        while (i >= 0 && !(tops[i] <= e.top + 4)) i -= 1;
        if (i < 0) continue;
        const from = Math.max(0, e.top - tops[i]);
        const left = e.width - e.x - e.w >= e.x;
        const gap = 9 * this.k;
        const w = Math.max(left ? e.width - e.x - e.w : e.x, 0) < 72 * this.k ? e.width : left ? e.x + e.w + gap : e.width - e.x + gap;
        g.splice(i, 0, `<div class="fl" style="float:${left ? 'left' : 'right'};width:${pt(Math.max(0, w - 0.1))};height:${pt(from + e.h)};${from > 1 ? `shape-outside:inset(${pt(from)} 0 0 0);` : ''}"></div>`);
      }
      const pages = groups.map((g, n) => `<div class="s${n ? ' br' : ''}"${this.stretches[n]?.reach > 0 ? ` style="min-height:calc(var(--flat, 0) * ${pt(this.stretches[n].reach)})"` : ''}>${this.stretches[n]?.layer.join('') ?? ''}${g.join('')}</div>`);
      if (!fresh) {
        sheets[sheets.length - 1].groups.push(...pages);
        continue;
      }
      const head = await this.band(s.props.headers.default, part);
      const foot = await this.band(s.props.footers.default, part);
      const first = s.props.titlePage ? { head: await this.band(s.props.headers.first, part), foot: await this.band(s.props.footers.first, part) } : null;
      if (first && (first.head || first.foot) && pages.length > 1) sheets.push({ ...first, groups: pages.splice(0, 1) }, { head, foot, groups: [pages.shift()!.replace('class="s br"', 'class="s"'), ...pages] });
      // Where a first page of its own ends is not known: its letterhead goes above the text, once.
      else if (first?.head) sheets.push({ head: '', foot: foot || first.foot, groups: [`<div class="band">${first.head}</div>`, ...pages] });
      else sheets.push({ head, foot: foot || (first?.foot ?? ''), groups: pages });
    }

    if (this.footnotes.length) sheets[sheets.length - 1]?.groups.push(`<div class="fn">${this.footnotes.map((f) => `<div class="fnr"><sup>${f.mark}</sup><div>${f.html}</div></div>`).join('')}</div>`);

    // With headers, footers or pictures in the margins, the margins are part of the page that is drawn:
    // a table header and footer keep them free on every page.
    const framed = this.bleeds || sheets.some((x) => x.head || x.foot);
    const space = { header: Math.max(0, Math.min(main.header, page.top) - MIN_MARGIN), footer: Math.max(0, Math.min(main.footer, page.bottom) - MIN_MARGIN) };
    // The same footer everywhere is pinned to the bottom, so a short last page has it there too.
    const pinned = framed && sheets.every((x) => x.foot === sheets[0].foot) ? sheets[0].foot : '';
    const ghost = (foot: string) => `<div class="band gh">${foot.replace(/src="data:[^"]*"/g, 'src="data:image/gif;base64,R0lGODlhAQABAAAAACw="')}</div>`;
    const html = sheets.map((x, i) => {
      const body = x.groups.join('');
      const apart = i ? ' style="break-before:page"' : '';
      if (!framed) return `<div${apart}>${body}</div>`;
      return `<table class="pg"${apart}><thead><tr><td><div class="band">${x.head}</div></td></tr></thead><tbody><tr><td>${body}</td></tr></tbody><tfoot><tr><td>${pinned ? ghost(x.foot) : `<div class="band">${x.foot}</div>`}</td></tr></tfoot></table>`;
    });
    if (pinned) html.push(`<div class="ff">${pinned}</div>`);
    const text = html.join('');
    const mm = (v: number) => `${n2(v / 2.8346)}mm`;
    const family = this.options.font ? '' : `font-family:${fontStack(normal.font ?? 'Times New Roman')};`;
    const css = `
      ${docCss(this.options).replace(/@page\s*\{[^}]*\}/, `@page { size: A4${landscape ? ' landscape' : ''}; margin: ${framed ? '5mm' : `${mm(page.top)} ${mm(page.right)} ${mm(page.bottom)} ${mm(page.left)}`}; }`)}
      body { font-size: ${pt(this.bodySize * (this.options.fontPt ? this.options.fontPt / this.bodySize : 1))}; ${family} line-height: 1.2; overflow-wrap: break-word; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      ${framed ? `:root { --hf: ${pt(page.top + page.bottom - 2 * MIN_MARGIN)}; }` : ':root { --hf: 0pt; }'}
      .doc { position: relative;${framed ? ` padding: 0 ${pt(page.right - MIN_MARGIN)} 0 ${pt(page.left - MIN_MARGIN)};` : ''} }
      .doc .p { position: relative; margin: 0; padding: 0; border: 0; white-space: pre-wrap; letter-spacing: normal; }
      .doc h1, .doc h2, .doc h3, .doc h4, .doc h5, .doc h6 { font: inherit; text-transform: none; color: inherit; }
      .s { position: relative; isolation: isolate; }
      .s.br { break-before: page; }
      .band { position: relative; isolation: isolate; }
      .gh { visibility: hidden; }
      .ff { position: fixed; left: ${pt(page.left - MIN_MARGIN)}; right: ${pt(page.right - MIN_MARGIN)}; bottom: ${pt(space.footer)}; }
      .il { display: inline-block; position: relative; vertical-align: bottom; text-indent: 0; line-height: 0; break-inside: avoid; }
      .bx { display: block; position: absolute; text-indent: 0; text-align: left; font-weight: 400; font-style: normal; color: #000; white-space: normal; break-inside: avoid; }
      .bx { z-index: 1; }
      .bx .bx { z-index: auto; }
      .bh { z-index: -1; }
      .up { display: block; position: absolute; left: 0; }
      .tb { display: flex; flex-direction: column; position: absolute; box-sizing: border-box; line-height: 1.2; }
      .tbi { display: block; }
      .lost { position: absolute; inset: 0; border: 0.75pt dashed #aaa; color: #777; font-size: 9pt; line-height: 1.2; display: flex; align-items: center; justify-content: center; }
      .wa { position: absolute; inset: 0; text-align: center; white-space: nowrap; }
      .hr { display: block; border-top: 1pt solid #888; margin: 4pt 0; }
      .mk { display: inline-block; text-indent: 0; text-align: left; white-space: nowrap; }
      .tr { display: flex; align-items: baseline; text-indent: 0; }
      .ts { display: inline-flex; align-items: baseline; text-indent: 0; text-align: left; }
      .tl { flex: 1 1 0; min-width: 2pt; height: 1px; }
      .tg { display: inline-block; height: 1px; }
      .fl { margin: 0; }
      .doc table.pg { width: 100%; border: 0; margin: 0; font-size: 1em; }
      .doc table.pg > * > tr { break-inside: auto; }
      .doc table.pg > * > tr > td { border: 0; padding: 0; overflow-wrap: break-word; }
      .doc table.pg > thead > tr > td { box-sizing: border-box; height: ${pt(page.top - MIN_MARGIN)}; padding-top: ${pt(space.header)}; background: none; font-weight: inherit; }
      .doc table.pg > tfoot > tr > td { box-sizing: border-box; height: ${pt(page.bottom - MIN_MARGIN)}; padding-bottom: ${pt(space.footer)}; vertical-align: bottom; }
      .doc table.pg > thead, .doc table.pg > tfoot { break-inside: avoid; }
      .doc table.t { table-layout: fixed; border-collapse: collapse; margin-bottom: 0; font-size: 1em; }
      .doc table.t td { border: 0; padding: 0; text-align: left; overflow-wrap: break-word; }
      .doc img { break-inside: avoid; }
      .fn { border-top: 0.75pt solid #000; margin-top: 14pt; padding-top: 4pt; font-size: 0.9em; }
      .fnr { display: flex; gap: 4pt; }
    `;
    const shown = /<img|<svg|class="lost/.test(text) || stripHtml(text).trim();
    return { html: wrapPrintHtml(`<main class="doc">${shown ? text : '<p>(This document has no text.)</p>'}</main>`, css), notes: Array.from(this.notes), landscape };
  }

  /** Blocks of a section; a paragraph that starts a page starts a new stretch before it is laid out. */
  private async collect(list: XmlElement[], area: Area): Promise<string[]> {
    const out: string[] = [];
    let from = 0;
    for (let i = 0; i <= list.length; i += 1) {
      const starts = i < list.length && i > from && local(list[i].name) === 'p' && this.breakBefore(list[i]);
      if (i < list.length && !starts) continue;
      if (from > 0) {
        out.push(PAGE_BREAK);
        this.newStretch();
      }
      out.push(...(await this.blocks(list.slice(from, i), area)));
      from = i;
    }
    return out;
  }
}
