import type JSZip from 'jszip';

import type { DocOptions } from './doc-html';
import { docxPages, type DocxResult } from './docx';
import { dibToBmp } from './metafile';

/**
 * RTF and OpenDocument text describe a page with the same parts Word does (paragraphs, runs, tables with
 * merged cells, sections, anchored pictures). Their readers (rtf.ts, odt.ts) write those parts here as a small
 * Word file in memory, and the Word layout engine (docx.ts) draws it, so all three formats print alike.
 */

const EMU = 12700;
const emu = (pt: number) => Math.round(pt * EMU);
/** Points → twentieths of a point. */
export const twips = (pt: number) => Math.round(pt * 20);

export function xmlText(text: string) {
  return text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const NS =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

/* ------------------------------------------------------------------ runs and paragraphs */

export type RunStyle = {
  b?: boolean;
  i?: boolean;
  u?: string;
  strike?: boolean;
  color?: string;
  bg?: string;
  /** Points. */
  size?: number;
  font?: string;
  va?: 'superscript' | 'subscript';
  caps?: boolean;
  smallCaps?: boolean;
  hidden?: boolean;
  /** Letter spacing in points. */
  spacing?: number;
};

const hex6 = (color: string) => color.replace('#', '').toUpperCase();

export function runProps(r: RunStyle) {
  const out = [
    r.font ? `<w:rFonts w:ascii="${xmlText(r.font)}"/>` : '',
    r.b !== undefined ? `<w:b w:val="${r.b ? 1 : 0}"/>` : '',
    r.i !== undefined ? `<w:i w:val="${r.i ? 1 : 0}"/>` : '',
    r.u ? `<w:u w:val="${r.u}"/>` : '',
    r.strike ? '<w:strike/>' : '',
    r.color ? `<w:color w:val="${r.color === 'auto' ? 'auto' : hex6(r.color)}"/>` : '',
    r.size ? `<w:sz w:val="${Math.round(r.size * 2)}"/>` : '',
    r.bg ? `<w:shd w:val="clear" w:fill="${hex6(r.bg)}"/>` : '',
    r.va ? `<w:vertAlign w:val="${r.va}"/>` : '',
    r.caps ? '<w:caps/>' : '',
    r.smallCaps ? '<w:smallCaps/>' : '',
    r.hidden ? '<w:vanish/>' : '',
    r.spacing ? `<w:spacing w:val="${twips(r.spacing)}"/>` : '',
  ].join('');
  return out ? `<w:rPr>${out}</w:rPr>` : '';
}

/** One run; `text` may hold tabs and line feeds. */
export function runXml(text: string, r: RunStyle) {
  const parts = text.split(/([\t\n])/).map((t) => (t === '\t' ? '<w:tab/>' : t === '\n' ? '<w:br/>' : t ? `<w:t xml:space="preserve">${xmlText(t)}</w:t>` : ''));
  const inner = parts.join('');
  return inner ? `<w:r>${runProps(r)}${inner}</w:r>` : '';
}

/** A run holding ready-made pieces: breaks, pictures, references. */
export const rawRun = (inner: string, r: RunStyle = {}) => `<w:r>${runProps(r)}${inner}</w:r>`;

export const PAGE_BREAK_RUN = '<w:r><w:br w:type="page"/></w:r>';

export type BorderLine = { width: number; style: string; color?: string; space?: number };

export const borderXml = (side: string, b: BorderLine | null | undefined) =>
  b === undefined ? '' : b === null ? `<w:${side} w:val="nil"/>` : `<w:${side} w:val="${b.style}" w:sz="${Math.max(2, Math.round(b.width * 8))}" w:space="${Math.round(b.space ?? 0)}" w:color="${b.color ? hex6(b.color) : 'auto'}"/>`;

export type ParaStyle = {
  /** A style from WordFile.style, or any name: neighbours of one style may close up (contextual spacing). */
  style?: string;
  align?: 'left' | 'center' | 'right' | 'both';
  left?: number;
  right?: number;
  first?: number;
  before?: number;
  after?: number;
  /** Multiple of a line (1 = single) or points. */
  line?: { rule: 'auto' | 'exact' | 'atLeast'; value: number };
  contextual?: boolean;
  pageBreak?: boolean;
  keepNext?: boolean;
  borders?: Record<string, BorderLine>;
  bg?: string;
  tabs?: { pos: number; type: string; leader?: string }[];
  num?: { id: number; level: number };
  outline?: number;
  rtl?: boolean;
};

export function paraXml(p: ParaStyle, content: string, sectPr = '') {
  const ind = p.left !== undefined || p.right !== undefined || p.first !== undefined;
  const spacing = p.before !== undefined || p.after !== undefined || p.line;
  const pr = [
    p.style ? `<w:pStyle w:val="${xmlText(p.style)}"/>` : '',
    p.keepNext ? '<w:keepNext/>' : '',
    p.pageBreak ? '<w:pageBreakBefore/>' : '',
    p.num ? `<w:numPr><w:ilvl w:val="${p.num.level}"/><w:numId w:val="${p.num.id}"/></w:numPr>` : '',
    p.borders && Object.keys(p.borders).length ? `<w:pBdr>${Object.entries(p.borders).map(([side, b]) => borderXml(side, b)).join('')}</w:pBdr>` : '',
    p.bg ? `<w:shd w:val="clear" w:fill="${hex6(p.bg)}"/>` : '',
    p.tabs?.length ? `<w:tabs>${p.tabs.map((t) => `<w:tab w:val="${t.type}" w:pos="${twips(t.pos)}"${t.leader ? ` w:leader="${t.leader}"` : ''}/>`).join('')}</w:tabs>` : '',
    p.rtl ? '<w:bidi/>' : '',
    spacing
      ? `<w:spacing${p.before !== undefined ? ` w:before="${twips(p.before)}"` : ''}${p.after !== undefined ? ` w:after="${twips(p.after)}"` : ''}${p.line ? ` w:line="${p.line.rule === 'auto' ? Math.round(p.line.value * 240) : twips(p.line.value)}" w:lineRule="${p.line.rule}"` : ''}/>`
      : '',
    ind
      ? `<w:ind${p.left !== undefined ? ` w:left="${twips(p.left)}"` : ''}${p.right !== undefined ? ` w:right="${twips(p.right)}"` : ''}${p.first !== undefined ? (p.first < 0 ? ` w:hanging="${twips(-p.first)}"` : ` w:firstLine="${twips(p.first)}"`) : ''}/>`
      : '',
    p.contextual ? '<w:contextualSpacing/>' : '',
    p.align ? `<w:jc w:val="${p.align}"/>` : '',
    p.outline !== undefined ? `<w:outlineLvl w:val="${p.outline}"/>` : '',
    sectPr,
  ].join('');
  return `<w:p>${pr ? `<w:pPr>${pr}</w:pPr>` : ''}${content}</w:p>`;
}

/* ------------------------------------------------------------------ tables */

export type WordCell = {
  xml: string;
  /** Grid column and how many columns it covers. */
  col: number;
  span: number;
  /** 'restart' starts a cell that runs down; 'continue' is covered by the cell above. */
  merge?: 'restart' | 'continue';
  borders?: Partial<Record<'top' | 'left' | 'bottom' | 'right', BorderLine | null>>;
  bg?: string;
  pad?: Partial<Record<'top' | 'left' | 'bottom' | 'right', number>>;
  valign?: 'center' | 'bottom';
};
export type WordRow = { cells: WordCell[]; height?: number; head?: boolean };
export type WordTable = { grid: number[]; rows: WordRow[]; align?: 'center' | 'right'; indent?: number; pad?: WordCell['pad'] };

const padXml = (tag: string, pad: WordCell['pad']) => (pad ? `<w:${tag}>${Object.entries(pad).map(([side, v]) => `<w:${side} w:w="${twips(v ?? 0)}" w:type="dxa"/>`).join('')}</w:${tag}>` : '');

export function tableXml(t: WordTable) {
  const rows = t.rows.map((row) => {
    let at = 0;
    const lead = row.cells[0]?.col ?? 0;
    const cells: string[] = [];
    for (const c of row.cells) {
      if (cells.length && c.col > at) cells.push(`<w:tc><w:tcPr>${c.col - at > 1 ? `<w:gridSpan w:val="${c.col - at}"/>` : ''}</w:tcPr><w:p/></w:tc>`);
      at = c.col + c.span;
      const b = c.borders;
      cells.push(
        `<w:tc><w:tcPr>${c.span > 1 ? `<w:gridSpan w:val="${c.span}"/>` : ''}${c.merge ? `<w:vMerge${c.merge === 'restart' ? ' w:val="restart"' : ''}/>` : ''}${
          b ? `<w:tcBorders>${(['top', 'left', 'bottom', 'right'] as const).map((side) => borderXml(side, b[side])).join('')}</w:tcBorders>` : ''
        }${c.bg ? `<w:shd w:val="clear" w:fill="${hex6(c.bg)}"/>` : ''}${padXml('tcMar', c.pad)}${c.valign ? `<w:vAlign w:val="${c.valign}"/>` : ''}</w:tcPr>${c.xml || '<w:p/>'}</w:tc>`
      );
    }
    return `<w:tr><w:trPr>${lead ? `<w:gridBefore w:val="${lead}"/>` : ''}${row.height ? `<w:trHeight w:val="${twips(row.height)}"/>` : ''}${row.head ? '<w:tblHeader/>' : ''}</w:trPr>${cells.join('')}</w:tr>`;
  });
  // An indent of exactly zero means "line the text up with the margin" to the engine; here it is the edge itself.
  const indent = t.indent === undefined ? 1 : twips(t.indent) || 1;
  return `<w:tbl><w:tblPr>${t.align ? `<w:jc w:val="${t.align}"/>` : ''}<w:tblInd w:w="${indent}" w:type="dxa"/>${padXml('tblCellMar', { top: 0, left: 0, bottom: 0, right: 0, ...t.pad })}<w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>${t.grid.map((w) => `<w:gridCol w:w="${twips(w)}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;
}

/* ------------------------------------------------------------------ pictures and shapes */

export type Crop = { l: number; t: number; r: number; b: number };

const geom = (w: number, h: number, x = 0, y = 0, rot = 0, flip = '') => `<a:xfrm${rot ? ` rot="${Math.round(rot * 60000)}"` : ''}${flip}><a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm>`;
const flips = (g: Graphic) => `${g.flipH ? ' flipH="1"' : ''}${g.flipV ? ' flipV="1"' : ''}`;

type Outline = { color: string; width: number; dash?: boolean; head?: boolean; tail?: boolean };
/** A picture, a shape (perhaps with text in it) or a group of them. Points, degrees. */
export type Graphic = { w: number; h: number; x?: number; y?: number; rot?: number; flipH?: boolean; flipV?: boolean } & (
  | { kind: 'picture'; rid: string; crop?: Crop; line?: Outline }
  | { kind: 'shape'; prst: string; path?: string; fill?: string; line?: Outline; text?: string; insets?: number[]; anchor?: string; vert?: string }
  | { kind: 'group'; items: Graphic[]; cw: number; ch: number; cx: number; cy: number }
);

const lineXml = (line: Outline | undefined) =>
  line
    ? `<a:ln w="${emu(line.width)}"><a:solidFill><a:srgbClr val="${hex6(line.color)}"/></a:solidFill>${line.dash ? '<a:prstDash val="dash"/>' : ''}${line.head ? '<a:headEnd type="triangle"/>' : ''}${line.tail ? '<a:tailEnd type="triangle"/>' : ''}</a:ln>`
    : '<a:ln><a:noFill/></a:ln>';

function graphicXml(g: Graphic): string {
  const at = geom(g.w, g.h, g.x, g.y, g.rot, flips(g));
  if (g.kind === 'picture') {
    const c = g.crop;
    const crop = c && (c.l || c.t || c.r || c.b) ? `<a:srcRect ${(['l', 't', 'r', 'b'] as const).map((k) => `${k}="${Math.round(c[k] * 100000)}"`).join(' ')}/>` : '';
    return `<pic:pic><pic:blipFill><a:blip r:embed="${g.rid}"/>${crop}</pic:blipFill><pic:spPr>${at}<a:prstGeom prst="rect"/>${lineXml(g.line)}</pic:spPr></pic:pic>`;
  }
  if (g.kind === 'group') {
    const own = `<a:xfrm${g.rot ? ` rot="${Math.round(g.rot * 60000)}"` : ''}${flips(g)}><a:off x="${emu(g.x ?? 0)}" y="${emu(g.y ?? 0)}"/><a:ext cx="${emu(g.w)}" cy="${emu(g.h)}"/><a:chOff x="${emu(g.cx)}" y="${emu(g.cy)}"/><a:chExt cx="${emu(g.cw)}" cy="${emu(g.ch)}"/></a:xfrm>`;
    return `<wpg:wgp><wpg:grpSpPr>${own}</wpg:grpSpPr>${g.items.map((i) => graphicXml(i).replace(/^<wpg:wgp>/, '<wpg:grpSp>').replace(/<\/wpg:wgp>$/, '</wpg:grpSp>')).join('')}</wpg:wgp>`;
  }
  const [t, r, b, l] = g.insets ?? [3.6, 7.2, 3.6, 7.2];
  return `<wps:wsp><wps:spPr>${at}${g.path ?? `<a:prstGeom prst="${g.prst}"/>`}${g.fill ? `<a:solidFill><a:srgbClr val="${hex6(g.fill)}"/></a:solidFill>` : '<a:noFill/>'}${lineXml(g.line)}</wps:spPr>${g.text ? `<wps:txbx><w:txbxContent>${g.text}</w:txbxContent></wps:txbx>` : ''}<wps:bodyPr lIns="${emu(l)}" tIns="${emu(t)}" rIns="${emu(r)}" bIns="${emu(b)}" anchor="${g.anchor ?? 't'}"${g.vert ? ` vert="${g.vert}"` : ''}/></wps:wsp>`;
}

const graphicData = (g: Graphic) => `<a:graphic><a:graphicData>${graphicXml(g)}</a:graphicData></a:graphic>`;

/** In the line of text, like a big letter. */
export const inlineXml = (g: Graphic) => `<w:drawing><wp:inline><wp:extent cx="${emu(g.w)}" cy="${emu(g.h)}"/>${graphicData(g)}</wp:inline></w:drawing>`;

/** `rel` as Word names it (page, margin, column, paragraph…); `at` is an alignment or an offset in points. */
export type Place = { rel: string; at: string | number };
export type Wrap = 'Square' | 'TopAndBottom' | 'None';

export function anchorXml(g: Graphic, h: Place, v: Place, wrap: Wrap, behind: boolean, below = 0) {
  const pos = (p: Place) => (typeof p.at === 'string' ? `<wp:align>${p.at}</wp:align>` : `<wp:posOffset>${emu(p.at)}</wp:posOffset>`);
  return `<w:drawing><wp:anchor distB="${emu(below)}" behindDoc="${behind ? 1 : 0}"><wp:positionH relativeFrom="${h.rel}">${pos(h)}</wp:positionH><wp:positionV relativeFrom="${v.rel}">${pos(v)}</wp:positionV><wp:extent cx="${emu(g.w)}" cy="${emu(g.h)}"/><wp:wrap${wrap}/>${graphicData(g)}</wp:anchor></w:drawing>`;
}

/* ------------------------------------------------------------------ the file */

export type WordLevel = { fmt: string; text: string; start: number; left: number; first: number; suff?: 'tab' | 'space' | 'nothing'; run?: RunStyle; align?: string };
export type WordSection = {
  width: number;
  height: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
  header?: number;
  footer?: number;
  /** Not on a new page. */
  continuous?: boolean;
  titlePage?: boolean;
  columns?: number;
  headers?: Partial<Record<'default' | 'first' | 'even', string>>;
  footers?: Partial<Record<'default' | 'first' | 'even', string>>;
};

/** What the first bytes say a picture is, as a file extension the engine knows. */
function pictureKind(b: Uint8Array): string | null {
  const at = (o: number, ...sig: number[]) => sig.every((v, i) => b[o + i] === v);
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return 'png';
  if (at(0, 0xff, 0xd8)) return 'jpg';
  if (at(0, 0x47, 0x49, 0x46)) return 'gif';
  if (at(0, 0x42, 0x4d)) return 'bmp';
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return 'webp';
  if (at(0, 1, 0, 0, 0) && at(40, 0x20, 0x45, 0x4d, 0x46)) return 'emf';
  if (at(0, 0xd7, 0xcd, 0xc6, 0x9a) || at(0, 1, 0, 9, 0) || at(0, 2, 0, 9, 0)) return 'wmf';
  if (/<svg[\s>]/i.test(String.fromCharCode(...b.subarray(0, 2000)))) return 'svg';
  return null;
}

export class WordFile {
  readonly notes = new Set<string>();
  /** Pictures by relationship id. */
  readonly media = new Map<string, { name: string; bytes: Uint8Array }>();
  private known = new Map<string, string>();
  private parts = new Map<string, string>();
  private rels: string[] = [];
  private noteXml: string[] = [];
  private abstracts: string[] = [];
  private nums: string[] = [];

  private rel(type: string, target: string) {
    const id = `rId${this.rels.length + 1}`;
    this.rels.push(`<Relationship Id="${id}" Type="${REL}/${type}" Target="${target}"/>`);
    return id;
  }

  /** Adds a picture and returns its id. `key` tells the same picture used twice. Unknown formats still take their place on the page. */
  picture(bytes: Uint8Array, key?: string): string {
    const had = key ? this.known.get(key) : undefined;
    if (had) return had;
    let data = bytes;
    let ext = pictureKind(bytes);
    if (!ext) {
      const bmp = dibToBmp(bytes);
      if (bmp) [data, ext] = [bmp, 'bmp'];
    }
    const name = `media/image${this.media.size + 1}.${ext ?? 'bin'}`;
    const id = this.rel('image', name);
    this.media.set(id, { name, bytes: data });
    if (key) this.known.set(key, id);
    return id;
  }

  band(kind: 'header' | 'footer', content: string): string {
    const xml = this.withoutPageNumbers(content);
    const name = `${kind}${this.parts.size + 1}.xml`;
    const tag = kind === 'header' ? 'hdr' : 'ftr';
    this.parts.set(name, `<w:${tag} ${NS}>${xml}</w:${tag}>`);
    return this.rel(kind, name);
  }

  /**
   * The engine drops a header line that holds a page number. When the line says more than that ("Leave rules, page 3"),
   * only the number and the words around it go.
   */
  private withoutPageNumbers(xml: string) {
    if (/<w:txbxContent>/.test(xml)) return xml;
    return xml.replace(/<w:p>(?:(?!<\/w:p>).)*<w:instrText>(?:(?!<\/w:p>).)*<\/w:p>/gs, (p) => {
      const rest = p
        .replace(/<w:r>(?:<w:rPr>(?:(?!<\/w:rPr>).)*<\/w:rPr>)?<w:instrText>[^<]*<\/w:instrText><\/w:r>/gs, '\u0001')
        .replace(/(?:\s*[,;(|–-]\s*(?=(?:page|pg|p)\b|पृष्ठ|પાનું))?(?:\b(?:page|pg|p)\b\.?|पृष्ठ|પાનું)?\s*(?:no\.?)?\s*[-–:|/(,;]?\s*(<\/w:t><\/w:r>)\u0001/gi, '$1\u0001')
        .replace(/\u0001(<w:r>(?:<w:rPr>(?:(?!<\/w:rPr>).)*<\/w:rPr>)?<w:t[^>]*>)\s*(?:of\b|[-–/|)])?/gi, '$1')
        .replace(/\u0001/g, '');
      if (!/[\p{L}\d]/u.test(rest.replace(/<[^>]+>/g, '')) && !/<w:drawing>/.test(rest)) return p;
      this.notes.add('Page numbers are left out. Add them with the Page numbers tool.');
      return rest;
    });
  }

  private looks = new Map<string, string>();

  /** A paragraph style: the letters its text starts from. */
  style(name: string, run: RunStyle): string {
    const xml = runProps(run);
    const key = `${name}|${xml}`;
    let id = this.looks.get(key)?.match(/w:styleId="([^"]+)"/)?.[1];
    if (!id) {
      id = `S${this.looks.size + 1}`;
      this.looks.set(key, `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${id}"/>${xml}</w:style>`);
    }
    return id;
  }

  /** A footnote (endnotes print in the same place); returns its reference. */
  footnote(xml: string): string {
    this.noteXml.push(`<w:footnote w:id="${this.noteXml.length + 1}">${xml}</w:footnote>`);
    return `<w:footnoteReference w:id="${this.noteXml.length}"/>`;
  }

  numbering(levels: Map<number, WordLevel>): number {
    const id = this.abstracts.length;
    this.abstracts.push(
      `<w:abstractNum w:abstractNumId="${id}">${Array.from(levels)
        .map(
          ([i, l]) =>
            `<w:lvl w:ilvl="${i}"><w:start w:val="${l.start}"/><w:numFmt w:val="${l.fmt}"/><w:suff w:val="${l.suff ?? 'tab'}"/><w:lvlText w:val="${xmlText(l.text)}"/><w:pPr><w:ind w:left="${twips(l.left)}" ${l.first < 0 ? `w:hanging="${twips(-l.first)}"` : `w:firstLine="${twips(l.first)}"`}/></w:pPr>${runProps(l.run ?? {})}</w:lvl>`
        )
        .join('')}</w:abstractNum>`
    );
    return id;
  }

  /** A list that uses a numbering; `start` restarts it at those numbers. */
  list(numbering: number, start?: Map<number, number>): number {
    const id = this.nums.length + 1;
    const over = start ? Array.from(start).map(([i, v]) => `<w:lvlOverride w:ilvl="${i}"><w:startOverride w:val="${v}"/></w:lvlOverride>`).join('') : '';
    this.nums.push(`<w:num w:numId="${id}"><w:abstractNumId w:val="${numbering}"/>${over}</w:num>`);
    return id;
  }

  section(s: WordSection) {
    const refs = (kind: 'header' | 'footer', bands: WordSection['headers']) => Object.entries(bands ?? {}).map(([type, id]) => `<w:${kind}Reference w:type="${type}" r:id="${id}"/>`).join('');
    return `<w:sectPr>${refs('header', s.headers)}${refs('footer', s.footers)}<w:type w:val="${s.continuous ? 'continuous' : 'nextPage'}"/><w:pgSz w:w="${twips(s.width)}" w:h="${twips(s.height)}"/><w:pgMar w:top="${twips(s.top)}" w:right="${twips(s.right)}" w:bottom="${twips(s.bottom)}" w:left="${twips(s.left)}" w:header="${twips(s.header ?? 36)}" w:footer="${twips(s.footer ?? 36)}"/>${(s.columns ?? 1) > 1 ? `<w:cols w:num="${s.columns}"/>` : ''}${s.titlePage ? '<w:titlePg/>' : ''}</w:sectPr>`;
  }

  /** Lays the document out on A4. `normal` is the look of most of its text. */
  async pages(body: string, normal: RunStyle, options: DocOptions): Promise<DocxResult> {
    const mod = await import('jszip');
    const Zip = ((mod as unknown as { default?: typeof JSZip }).default ?? mod) as unknown as typeof JSZip;
    const zip = new Zip();
    const rels = `<Relationships>${this.rels.join('')}</Relationships>`;
    zip.file('_rels/.rels', `<Relationships><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>`);
    zip.file('word/document.xml', `<w:document ${NS}><w:body>${body}</w:body></w:document>`);
    zip.file('word/_rels/document.xml.rels', rels);
    zip.file('word/styles.xml', `<w:styles ${NS}><w:docDefaults><w:rPrDefault>${runProps(normal)}</w:rPrDefault></w:docDefaults>${Array.from(this.looks.values()).join('')}</w:styles>`);
    if (this.nums.length) zip.file('word/numbering.xml', `<w:numbering ${NS}>${this.abstracts.join('')}${this.nums.join('')}</w:numbering>`);
    if (this.noteXml.length) {
      zip.file('word/footnotes.xml', `<w:footnotes ${NS}>${this.noteXml.join('')}</w:footnotes>`);
      zip.file('word/_rels/footnotes.xml.rels', rels);
    }
    for (const [name, xml] of this.parts) {
      zip.file(`word/${name}`, xml);
      zip.file(`word/_rels/${name}.rels`, rels);
    }
    for (const { name, bytes } of this.media.values()) zip.file(`word/${name}`, bytes);
    const result = await docxPages(await zip.generateAsync({ type: 'uint8array', compression: 'STORE' }), options);
    // The engine's advice speaks about Word files.
    const notes = result.notes.map((n) => n.replace(' from Word', '').replace(/In Word, /, 'In the original program, '));
    return { ...result, notes: Array.from(new Set([...this.notes, ...notes])) };
  }
}
