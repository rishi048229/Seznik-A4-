/**
 * Canvas designs made by an AI app through the Seznik MCP server (backend/server/mcp): a page laid out from
 * Markdown, or a canvas template with its text filled in. Pure data, no React: the backend builds the design
 * with a copy of this file (backend/scripts/sync-shared.mjs) and the apps open, edit and print it like any
 * other design. Sizes are estimated from character widths (no fonts here), on the generous side, so text
 * never runs into the next block; the editor measures real text when the design is opened.
 */
import { makeShape, makeText } from './factory';
import { newDoc, newPage, presetById } from './pages';
import { templateById, TEMPLATES, type CanvasTemplate } from './templates';
import type { DesignCreator, Doc, El, FontKey, Page, TextEl } from './types';

/** What kind of paper the AI made (it decides the thermal-paper notice and the default look). */
export const AI_DOC_KINDS = ['notice', 'letter', 'application', 'affidavit', 'certificate', 'worksheet', 'minutes', 'circular', 'order', 'other'] as const;
export type AiDocKind = (typeof AI_DOC_KINDS)[number];

/** Who made a design: stored on the synced design so the apps can list "Made by your AI". */
export type CreatedBy = DesignCreator;

/** The thermal-paper notice kind for each document kind (see lib/printer/thermal-notice.ts). */
export const OFFICIAL_FOR_KIND: Record<AiDocKind, string | null> = {
  notice: 'office',
  letter: 'office',
  application: 'government',
  affidavit: 'legal',
  certificate: 'certificate',
  worksheet: null,
  minutes: 'office',
  circular: 'office',
  order: 'office',
  other: null,
};

const PT = 25.4 / 72;
const INK = '#000000';
const GREY = '#555555';

// ---------------------------------------------------------------------------------------------
// Text measuring (estimates)
// ---------------------------------------------------------------------------------------------

/** Width of one character in em, roughly, for a sans or serif face. Wide on purpose. */
function charEm(ch: string): number {
  const c = ch.codePointAt(0) ?? 32;
  if (c >= 0x0900 && c <= 0x097f) {
    // Devanagari: vowel signs and marks mostly sit on the letter before them.
    if ((c >= 0x0900 && c <= 0x0903) || (c >= 0x093a && c <= 0x094f) || (c >= 0x0951 && c <= 0x0957) || c === 0x0962 || c === 0x0963) return c === 0x093f || c === 0x0940 || c === 0x093e ? 0.26 : 0;
    return 0.66;
  }
  if (ch === ' ') return 0.28;
  if ('iljtfI!|.,;:\'’`'.includes(ch)) return 0.3;
  if ('mwMW@%'.includes(ch)) return 0.9;
  if (ch === '_') return 0.56;
  if (c >= 0x41 && c <= 0x5a) return 0.7;
  if (c >= 0x30 && c <= 0x39) return 0.58;
  if (c > 0x2e7f) return 1; // CJK and symbols
  return 0.55;
}

export type Measure = { font?: FontKey; size: number; bold?: boolean; letterSpacing?: number };

export function textWidthMm(text: string, m: Measure): number {
  // Latin text is scaled per face (measured against Switzer and Georgia / Noto Serif renders, kept a few per cent
  // wide); Devanagari keeps its own widths (the system's Noto Sans Devanagari whatever the face).
  let latin = 0;
  let other = 0;
  for (const ch of text) {
    const em = charEm(ch) + (m.letterSpacing ?? 0);
    const c = ch.codePointAt(0) ?? 32;
    if (c >= 0x0900 && c <= 0x097f) other += em;
    else latin += em;
  }
  const face = m.font === 'serif' ? 0.99 : m.font === 'mono' ? 1.12 : m.font === 'condensed' ? 0.8 : m.font === 'casual' ? 1.05 : 0.9;
  return (latin * face + other * 1.04) * m.size * PT * (m.bold ? 1.07 : 1);
}

/** Lines of `text` in a box `widthMm` wide. `hard` marks a line that ended with a newline in the source. */
export function wrapText(text: string, widthMm: number, m: Measure): { text: string; hard: boolean }[] {
  const out: { text: string; hard: boolean }[] = [];
  const paras = text.split('\n');
  paras.forEach((para, pi) => {
    const last = pi === paras.length - 1;
    const words = para.split(/ +/);
    let line = '';
    const push = (s: string, hard: boolean) => out.push({ text: s, hard });
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (textWidthMm(next, m) <= widthMm || !line) {
        if (!line && textWidthMm(word, m) > widthMm) {
          // One word longer than the line (a long blank "______" or a URL): the page breaks it anywhere.
          let chunk = '';
          for (const ch of word) {
            if (chunk && textWidthMm(chunk + ch, m) > widthMm) {
              push(chunk, false);
              chunk = '';
            }
            chunk += ch;
          }
          line = chunk;
        } else line = next;
      } else {
        push(line, false);
        line = word;
      }
    }
    push(line, !last);
  });
  return out;
}

export function lineHeightMm(m: Measure, lineHeight: number) {
  return m.size * PT * lineHeight;
}

export function textHeightMm(text: string, widthMm: number, m: Measure, lineHeight: number) {
  return wrapText(text, widthMm, m).length * lineHeightMm(m, lineHeight);
}

const joinLines = (lines: { text: string; hard: boolean }[]) => lines.map((l, i) => l.text + (i === lines.length - 1 ? '' : l.hard ? '\n' : ' ')).join('');

// ---------------------------------------------------------------------------------------------
// Markdown -> blocks
// ---------------------------------------------------------------------------------------------

type Align = 'left' | 'center' | 'right';
/** A line inside a paragraph: plain, all bold, or "**Label:** value". */
type Run = { kind: 'plain' | 'bold'; text: string } | { kind: 'label'; label: string; text: string };

export type Block =
  | { type: 'heading'; level: 1 | 2 | 3; text: string; align: Align }
  | { type: 'para'; runs: Run[]; align: Align; italic: boolean; quote: boolean }
  | { type: 'item'; marker: string; depth: number; runs: Run[] }
  | { type: 'table'; header: string[]; rows: string[][]; aligns: Align[] }
  | { type: 'rule' }
  | { type: 'space' }
  | { type: 'pagebreak' };

/** Inline Markdown to plain text (the canvas has no mixed styles inside one text box). Underscore blanks stay. */
export function inline(s: string): string {
  return s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, (_, t: string, u: string) => (t === u || /^#/.test(u) ? t : `${t} (${u})`))
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|[\s(])\*(?!\s)([^*\n]+?)\*(?=[\s).,;:!?]|$)/g, '$1$2')
    .replace(/~~(.+?)~~/g, '$1')
    .replace(/<\/?(u|b|i|strong|em|span|small)[^>]*>/gi, '')
    .replace(/\\([\\`*_{}[\]()#+\-.!|>~])/g, '$1')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+$/gm, '');
}

function runOf(line: string): Run {
  const t = line.trim();
  const whole = /^\*\*([^*]+)\*\*$/.exec(t) ?? /^__([^_][^]*?[^_])__$/.exec(t);
  if (whole) return { kind: 'bold', text: inline(whole[1]) };
  const label = /^\*\*([^*]{1,60}?)\*\*\s*(.*)$/.exec(t);
  if (label && label[2]) return { kind: 'label', label: inline(label[1]).trim(), text: inline(label[2]) };
  return { kind: 'plain', text: inline(t) };
}

const PAGEBREAK = /^(<!--\s*page-?break\s*-->|\\(pagebreak|newpage)|<div[^>]*page-break[^>]*>\s*(<\/div>)?|\[pagebreak\])$/i;
const ITEM = /^(\s*)([-*+•]|\d{1,3}[.)]|[a-zA-Z][.)](?=\s)|\(\w{1,3}\))\s+(.*)$/;

function splitRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  return s.split(/(?<!\\)\|/).map((c) => inline(c.trim()));
}

export function parseMarkdown(md: string): Block[] {
  const lines = md.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n');
  const blocks: Block[] = [];
  let align: Align = 'left';
  let para: string[] = [];
  let quote = false;

  const flush = () => {
    if (!para.length) return;
    const runs = para.map(runOf);
    const italicAll = para.every((l) => /^\s*(\*[^*].*[^*]\*|_[^_].*[^_]_)\s*$/.test(l));
    const cleaned = italicAll ? runs.map((r) => (r.kind === 'plain' ? { ...r, text: r.text.replace(/^_(.*)_$/, '$1') } : r)) : runs;
    blocks.push({ type: 'para', runs: mergeRuns(cleaned), align, italic: italicAll || quote, quote });
    para = [];
    quote = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) {
      flush();
      // Two or more empty lines in a row: keep a little extra room (letters use them before a signature).
      if (i > 0 && !lines[i - 1].trim() && blocks.length && blocks[blocks.length - 1].type !== 'space') blocks.push({ type: 'space' });
      continue;
    }
    const fence = /^:::+\s*(\{?\s*\.?(center|centre|right|left)\s*\}?)?\s*$/i.exec(line);
    if (fence) {
      flush();
      const a = (fence[2] ?? '').toLowerCase();
      align = a === 'center' || a === 'centre' ? 'center' : a === 'right' ? 'right' : 'left';
      continue;
    }
    if (/^<(div|p)\s+align=["']?(center|right)["']?\s*>$/i.test(line)) {
      flush();
      align = /center/i.test(line) ? 'center' : 'right';
      continue;
    }
    if (/^<\/(div|p)>$/i.test(line) || /^<\/?center>$/i.test(line)) {
      flush();
      align = /^<center>$/i.test(line) ? 'center' : 'left';
      continue;
    }
    if (PAGEBREAK.test(line)) {
      flush();
      blocks.push({ type: 'pagebreak' });
      continue;
    }
    if (/^(-{3,}|\*{3,}|(- ){2,}-|(\* ){2,}\*)$/.test(line)) {
      flush();
      blocks.push({ type: 'rule' });
      continue;
    }
    const h = /^(#{1,6})\s+(.*?)\s*#*$/.exec(line);
    if (h) {
      flush();
      const level = Math.min(3, h[1].length) as 1 | 2 | 3;
      const centred = /^->\s*(.*?)\s*<-$/.exec(h[2]);
      blocks.push({ type: 'heading', level, text: inline(centred ? centred[1] : h[2]).replace(/\*\*/g, ''), align: centred ? 'center' : level === 1 ? 'center' : align });
      continue;
    }
    if (line.startsWith('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1])) {
      flush();
      const header = splitRow(line);
      const aligns = splitRow(lines[i + 1]).map((c, k): Align => {
        const raw2 = lines[i + 1].trim().replace(/^\||\|$/g, '').split('|')[k]?.trim() ?? c;
        return raw2.startsWith(':') && raw2.endsWith(':') ? 'center' : raw2.endsWith(':') ? 'right' : 'left';
      });
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(splitRow(lines[i++]));
      i--;
      const cols = Math.max(header.length, ...rows.map((r) => r.length));
      const pad = (r: string[]) => [...r, ...Array(cols - r.length).fill('')].slice(0, cols);
      blocks.push({ type: 'table', header: pad(header), rows: rows.map(pad), aligns: pad(aligns as string[]) as Align[] });
      continue;
    }
    const item = ITEM.exec(raw);
    if (item) {
      flush();
      const depth = Math.min(3, Math.floor(item[1].length / 2));
      let text = item[3];
      // Lines indented under an item belong to it.
      while (i + 1 < lines.length && lines[i + 1].trim() && /^\s{2,}/.test(lines[i + 1]) && !ITEM.test(lines[i + 1])) text += `\n${lines[++i].trim()}`;
      const box = /^\[( |x|X)\]\s+(.*)$/.exec(text);
      const bullet = /^[-*+•]$/.test(item[2]);
      const marker = box ? (box[1] === ' ' ? '☐' : '☑') : bullet ? (depth % 2 ? '◦' : '•') : item[2];
      blocks.push({ type: 'item', marker, depth, runs: mergeRuns((box ? box[2] : text).split('\n').map(runOf)) });
      continue;
    }
    const q = /^>\s?(.*)$/.exec(line);
    if (q) {
      if (para.length && !quote) flush();
      quote = true;
      para.push(q[1]);
      continue;
    }
    const c = /^->\s*(.*?)\s*<-$/.exec(line);
    if (c) {
      flush();
      blocks.push({ type: 'para', runs: [runOf(c[1])], align: 'center', italic: false, quote: false });
      continue;
    }
    if (quote) flush();
    para.push(line);
  }
  flush();
  return blocks;
}

/** Neighbouring plain lines become one text box (kept as separate lines); bold lines likewise. */
function mergeRuns(runs: Run[]): Run[] {
  const out: Run[] = [];
  for (const r of runs) {
    const prev = out[out.length - 1];
    if (prev && prev.kind === r.kind && r.kind !== 'label') prev.text += `\n${r.text}`;
    else out.push({ ...r });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Blocks -> pages
// ---------------------------------------------------------------------------------------------

export type PageOptions = {
  /** mm on every side, 8 … 30. Default 18. */
  marginMm?: number;
  /** Body text in points, 8 … 18. Default 12 (11 for worksheets). */
  fontSize?: number;
  /** 'a4' (default) or 'a4-land'. */
  orientation?: 'portrait' | 'landscape';
  font?: 'sans' | 'serif';
};

export type MarkdownDocInput = {
  title: string;
  kind: AiDocKind;
  markdown: string;
  language?: 'en' | 'hi';
  page?: PageOptions;
};

const clampNum = (v: number | undefined, min: number, max: number, dflt: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : dflt);

const SERIF_KINDS: AiDocKind[] = ['letter', 'application', 'affidavit', 'certificate', 'notice', 'circular', 'order'];

class Layout {
  pages: El[][] = [[]];
  y: number;
  constructor(
    readonly W: number,
    readonly H: number,
    readonly margin: number,
    readonly size: number,
    readonly font: FontKey,
  ) {
    this.y = margin;
  }
  get x() {
    return this.margin;
  }
  get width() {
    return this.W - this.margin * 2;
  }
  /** Bottom of the writing area (room for the page number). */
  get bottom() {
    return this.H - this.margin - 4;
  }
  get els() {
    return this.pages[this.pages.length - 1];
  }
  newPage() {
    this.pages.push([]);
    this.y = this.margin;
  }
  room() {
    return this.bottom - this.y;
  }
  /** Space before a block, but never at the top of a page. */
  gap(mm: number) {
    if (this.y > this.margin + 0.01) this.y += mm;
  }
  ensure(h: number) {
    if (this.room() < h && this.y > this.margin + 0.01) this.newPage();
  }
  text(text: string, x: number, w: number, o: Partial<TextEl> & { size: number }) {
    const lh = o.lineHeight ?? 1.35;
    const m: Measure = { font: o.font ?? this.font, size: o.size, bold: o.bold, letterSpacing: o.letterSpacing };
    let lines = wrapText(text, w, m);
    const lineH = lineHeightMm(m, lh);
    // Split across pages at a line boundary (keep at least two lines together).
    while (lines.length) {
      let fit = Math.floor((this.room() + 0.01) / lineH);
      if (fit >= lines.length) fit = lines.length;
      else if (fit < 2 && this.y > this.margin + 0.01) {
        this.newPage();
        continue;
      } else fit = Math.max(1, fit);
      const part = lines.slice(0, fit);
      const h = part.length * lineH;
      this.els.push(makeText({ color: INK, font: this.font, lineHeight: lh, ...o, text: joinLines(part), x, y: this.y, w, h }));
      this.y += h;
      lines = lines.slice(fit);
      if (lines.length) this.newPage();
    }
  }
}

function headingSize(level: 1 | 2 | 3, body: number) {
  return level === 1 ? Math.round(body * 1.55) : level === 2 ? Math.round(body * 1.3) : Math.round(body * 1.12);
}

/** Lays one paragraph's runs out at (x, width), top to bottom. */
function runs(L: Layout, list: Run[], x: number, w: number, o: { size: number; align: Align; italic?: boolean }) {
  for (const r of list) {
    if (r.kind === 'label') {
      const label = r.label;
      const m: Measure = { font: L.font, size: o.size, bold: true };
      const lw = Math.min(w * 0.45, textWidthMm(label, m) + 1.6);
      const lineH = lineHeightMm(m, 1.35);
      L.ensure(lineH);
      const y0 = L.y;
      L.els.push(makeText({ text: label, x, y: y0, w: lw + 1, h: lineH, size: o.size, bold: true, color: INK, font: L.font, lineHeight: 1.35 }));
      // The value wraps beside the label (hanging indent).
      L.text(r.text, x + lw, w - lw, { size: o.size, italic: o.italic, align: 'left' });
      if (L.y < y0 + lineH) L.y = y0 + lineH;
    } else {
      L.text(r.text, x, w, { size: o.size, bold: r.kind === 'bold', italic: o.italic, align: o.align });
    }
  }
}

/** A design laid out from Markdown: A4 pages, real text boxes and lines the person can edit in the canvas. */
export function markdownToDesign(input: MarkdownDocInput): Doc {
  const land = input.page?.orientation === 'landscape';
  const preset = presetById(land ? 'a4-land' : 'a4') ?? { id: 'a4', w: 210, h: 297 };
  const margin = clampNum(input.page?.marginMm, 8, 30, 18);
  const size = clampNum(input.page?.fontSize, 8, 18, input.kind === 'worksheet' ? 11 : 12);
  const serif = input.page?.font ? input.page.font === 'serif' : SERIF_KINDS.includes(input.kind) && input.language !== 'hi';
  const font: FontKey = input.language === 'hi' ? (serif ? 'serif' : 'roboto') : serif ? 'serif' : 'switzer';
  const L = new Layout(preset.w, preset.h, margin, size, font);
  const blocks = parseMarkdown(input.markdown);
  const para = size * PT * 0.75;

  for (let b = 0; b < blocks.length; b++) {
    const block = blocks[b];
    switch (block.type) {
      case 'pagebreak':
        if (L.els.length) L.newPage();
        break;
      case 'space':
        L.gap(size * PT * 1.2);
        break;
      case 'rule':
        L.gap(para * 0.6);
        L.ensure(3);
        L.els.push(makeShape({ kind: 'line', x: L.x, y: L.y - 1.5 + 1, w: L.width, h: 3, fill: '', stroke: INK, strokeW: 0.4 }));
        L.y += 2.2;
        break;
      case 'heading': {
        const hs = headingSize(block.level, size);
        L.gap(block.level === 1 ? para * 1.2 : para * 1.4);
        // Keep a heading with the first lines of what follows it.
        L.ensure(hs * PT * 1.3 + size * PT * 1.35 * 2);
        L.text(block.text, L.x, L.width, { size: hs, bold: true, align: block.align, lineHeight: 1.2, letterSpacing: block.level === 1 ? 0.04 : 0 });
        L.y += block.level === 1 ? para * 0.9 : para * 0.4;
        break;
      }
      case 'para': {
        L.gap(para);
        const indent = block.quote ? 6 : 0;
        const y0 = L.y;
        const startPage = L.pages.length;
        runs(L, block.runs, L.x + indent, L.width - indent, { size, align: block.align, italic: block.italic });
        if (block.quote && L.pages.length === startPage) L.els.push(makeShape({ kind: 'rect', x: L.x + 1, y: y0, w: 0.8, h: L.y - y0, fill: INK, stroke: '' }));
        break;
      }
      case 'item': {
        const prev = blocks[b - 1];
        L.gap(prev?.type === 'item' ? size * PT * 0.35 : para);
        const ordered = !/^[•◦☐☑]$/.test(block.marker);
        const markW = ordered ? Math.max(6, textWidthMm(block.marker, { font, size, bold: false }) + 2.2) : 5;
        const x = L.x + block.depth * 6;
        L.ensure(size * PT * 1.35);
        L.els.push(makeText({ text: block.marker, x, y: L.y, w: markW, h: size * PT * 1.35, size, color: INK, font, lineHeight: 1.35, align: ordered ? 'right' : 'left' }));
        runs(L, block.runs, x + markW + (ordered ? 1.6 : 0), L.width - block.depth * 6 - markW - (ordered ? 1.6 : 0), { size, align: 'left' });
        break;
      }
      case 'table':
        L.gap(para);
        tableBlock(L, block, size);
        break;
    }
  }
  // Nothing after the last page break.
  if (L.pages.length > 1 && !L.els.length) L.pages.pop();

  const total = L.pages.length;
  if (total > 1) {
    L.pages.forEach((els, i) =>
      els.push(makeText({ text: `Page ${i + 1} of ${total}`, x: margin, y: preset.h - margin + 1, w: preset.w - margin * 2, h: 4, size: 8, color: GREY, align: 'center', font, lineHeight: 1.2 })),
    );
  }

  const doc = newDoc(preset, input.title.trim().slice(0, 80) || 'Untitled');
  const official = OFFICIAL_FOR_KIND[input.kind];
  return {
    ...doc,
    pages: L.pages.map((elements): Page => ({ ...newPage(), elements })),
    ...(official ? { official } : {}),
  } as Doc;
}

function tableBlock(L: Layout, t: Extract<Block, { type: 'table' }>, body: number) {
  const size = Math.max(8, body - 1);
  const pad = 1.4;
  const cols = t.header.length;
  const mB: Measure = { font: L.font, size, bold: true };
  const m: Measure = { font: L.font, size };
  // Natural width of each column (one line), then fit the page width.
  const natural = t.header.map((h, c) => Math.max(10, textWidthMm(h, mB), ...t.rows.map((r) => Math.min(90, textWidthMm(r[c] ?? '', m)))) + pad * 2 + 0.5);
  const sum = natural.reduce((a, b) => a + b, 0);
  let widths = natural;
  if (sum > L.width) {
    // Shrink wide columns first: every column keeps at least an even share or its own width.
    const fair = L.width / cols;
    const small = natural.filter((w) => w <= fair).reduce((a, b) => a + b, 0);
    const bigTotal = natural.filter((w) => w > fair).reduce((a, b) => a + b, 0);
    const scale = (L.width - small) / bigTotal;
    widths = natural.map((w) => (w <= fair ? w : w * scale));
  } else {
    // Official tables run the full width of the page.
    widths = natural.map((w) => (w * L.width) / sum);
  }
  const lineH = (mm: Measure) => lineHeightMm(mm, 1.25);
  const rowHeight = (cells: string[], mm: Measure) => Math.max(...cells.map((c, i) => Math.max(1, wrapText(c, widths[i] - pad * 2, mm).length) * lineH(mm))) + pad * 2;
  const tableW = widths.reduce((a, b) => a + b, 0);
  const hasHeader = t.header.some((h) => h.trim());
  const headerH = hasHeader ? rowHeight(t.header, mB) : 0;

  let top = L.y;
  let cuts: number[] = [];
  const closeBox = () => {
    const h = L.y - top;
    if (h <= 0) return;
    L.els.push(makeShape({ kind: 'rect', x: L.x, y: top, w: tableW, h, fill: '', stroke: INK, strokeW: 0.5 }));
    let cx = L.x;
    for (let c = 0; c < cols - 1; c++) {
      cx += widths[c];
      L.els.push(makeShape({ kind: 'line', x: cx - h / 2, y: top + h / 2 - 1.5, w: h, h: 3, rot: 90, fill: '', stroke: INK, strokeW: 0.3 }));
    }
    for (const y of cuts) L.els.push(makeShape({ kind: 'line', x: L.x, y: y - 1.5, w: tableW, h: 3, fill: '', stroke: INK, strokeW: 0.3 }));
    cuts = [];
  };
  const row = (cells: string[], mm: Measure, header: boolean) => {
    const h = header ? headerH : rowHeight(cells, mm);
    if (L.room() < h && L.y > top + 0.01) {
      closeBox();
      L.newPage();
      top = L.y;
      if (hasHeader && !header) row(t.header, mB, true);
    }
    if (L.y > top + 0.01) cuts.push(L.y);
    let cx = L.x;
    cells.forEach((c, i) => {
      if (c.trim()) {
        const lines = wrapText(c, widths[i] - pad * 2, mm);
        L.els.push(
          makeText({ text: joinLines(lines), x: cx + pad, y: L.y + pad, w: widths[i] - pad * 2, h: lines.length * lineH(mm), size, bold: header, color: INK, font: L.font, lineHeight: 1.25, align: header ? 'center' : (t.aligns[i] ?? 'left') }),
        );
      }
      cx += widths[i];
    });
    L.y += h;
  };
  L.ensure(headerH + (t.rows[0] ? rowHeight(t.rows[0], m) : 0));
  top = L.y;
  if (hasHeader) row(t.header, mB, true);
  for (const r of t.rows) row(r, m, false);
  closeBox();
}

// ---------------------------------------------------------------------------------------------
// Templates with their text filled in
// ---------------------------------------------------------------------------------------------

export type TemplateField = {
  /** "f1", "f2", ... in reading order across pages: stable for a template. */
  id: string;
  page: number;
  /** The template's sample text (placeholders such as "(Name of the Officer)" or "____"). */
  text: string;
  /** About how many characters fit without moving anything else. */
  fits: number;
  bold: boolean;
};

function textEls(doc: Doc): { el: TextEl; page: number }[] {
  return doc.pages.flatMap((p, page) => p.elements.filter((e): e is TextEl => e.type === 'text').map((el) => ({ el, page: page + 1 })));
}

/** The text fields of a template, in reading order. */
export function templateFields(tpl: CanvasTemplate): TemplateField[] {
  return textEls(tpl.build()).map(({ el, page }, i) => {
    const m: Measure = { font: el.font, size: el.size, bold: el.bold, letterSpacing: el.letterSpacing };
    const perLine = Math.max(1, Math.floor(el.w / Math.max(0.1, textWidthMm('n', m))));
    const lines = Math.max(1, Math.round(el.h / Math.max(0.1, lineHeightMm(m, el.lineHeight))));
    return { id: `f${i + 1}`, page, text: el.text, fits: perLine * lines, bold: el.bold };
  });
}

/**
 * Puts new text in a box. A longer text first widens a one-line box (up to the page margin), otherwise the box
 * grows downward and what sits below it on that page moves down with it.
 */
function setBoxText(doc: Doc, page: number, el: TextEl, value: string) {
  const m: Measure = { font: el.font, size: el.size, bold: el.bold, letterSpacing: el.letterSpacing };
  const text = value.replace(/\r\n?/g, '\n').slice(0, 4000);
  const oldH = el.h;
  const oneLine = !text.includes('\n') && wrapText(el.text, el.w, m).length === 1;
  el.text = text;
  if (oneLine) {
    const need = textWidthMm(text, m) + 1;
    if (need > el.w) {
      const left = 8;
      const right = doc.w - 8;
      const grow = need - el.w;
      if (el.align === 'center') {
        const cx = el.x + el.w / 2;
        const half = Math.min(need / 2, cx - left, right - cx);
        el.x = cx - half;
        el.w = half * 2;
      } else if (el.align === 'right') {
        const nx = Math.max(left, el.x - grow);
        el.w += el.x - nx;
        el.x = nx;
      } else el.w = Math.min(need, right - el.x);
    }
  }
  const h = textHeightMm(text, el.w, m, el.lineHeight);
  if (h > oldH + 0.3) {
    const delta = h - oldH;
    el.h = h;
    const bottom = el.y + oldH;
    for (const other of doc.pages[page - 1].elements) {
      if (other === el || other.locked) continue;
      const overlapsX = other.x < el.x + el.w && other.x + other.w > el.x;
      if (other.y >= bottom - 0.6 && (overlapsX || other.w > doc.w * 0.6)) other.y += delta;
    }
  } else el.h = Math.max(h, Math.min(oldH, h + 2));
}

/** Pages where something now reaches the bottom edge. */
function overflowPages(doc: Doc): string[] {
  return doc.pages.flatMap((p, i) => (p.elements.some((e) => !e.locked && e.y + e.h > doc.h - 3 && e.y < doc.h) ? [`page ${i + 1}`] : []));
}

export type TextChange = { find: string; with: string };

/** Changes words in a saved design, everywhere they stand, and leaves the layout and pictures alone. */
export function replaceText(source: Doc, changes: TextChange[]): { doc: Doc; changed: number; missing: string[]; overflow: string[] } {
  const doc = JSON.parse(JSON.stringify(source)) as Doc;
  const missing: string[] = [];
  const before = new Set(overflowPages(doc));
  let changed = 0;
  for (const c of changes) {
    const words = c.find.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const at = new RegExp(words.join('\\s+'), 'g');
    let hits = 0;
    for (const { el, page } of textEls(doc)) {
      const next = el.text.replace(at, () => {
        hits++;
        return c.with;
      });
      if (next !== el.text) setBoxText(doc, page, el, next);
    }
    if (!hits) missing.push(c.find);
    changed += hits;
  }
  return { doc, changed, missing, overflow: overflowPages(doc).filter((p) => !before.has(p)) };
}

export type FillResult = { doc: Doc; unknown: string[]; overflow: string[] };

/**
 * A template's design with new text in some fields. A longer text first widens a one-line box (up to the page
 * margin), otherwise the box grows downward and what sits below it on that page moves down with it.
 */
export function fillTemplate(tpl: CanvasTemplate, fields: Record<string, string>, name?: string): FillResult {
  const doc = tpl.build();
  const list = textEls(doc);
  const byId = new Map(list.map((x, i) => [`f${i + 1}`, x]));
  const unknown = Object.keys(fields).filter((k) => !byId.has(k));
  for (const [id, value] of Object.entries(fields)) {
    const hit = byId.get(id);
    if (!hit) continue;
    setBoxText(doc, hit.page, hit.el, value);
  }
  const overflow = overflowPages(doc);
  if (name?.trim()) doc.name = name.trim().slice(0, 80);
  const meta = { id: tpl.id, audience: tpl.audience, category: tpl.category, tags: tpl.tags ?? [] };
  return { doc: { ...doc, template: meta } as Doc, unknown, overflow };
}

export { templateById, TEMPLATES };
