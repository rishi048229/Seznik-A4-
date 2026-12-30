import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFDocument,
  type PDFFont,
  PDFName,
  PDFNumber,
  type PDFObject,
  type PDFPage,
  PDFRawStream,
  PDFRef,
  PDFStream,
  StandardFontEmbedder,
  StandardFonts,
} from 'pdf-lib';

import { pictureFile } from './pdf-images';
import { canEncode, hexColor, loadPdf, savePdf, type TextRaster, viewTransform } from './pdf-tools';

/**
 * Editing the words a PDF already has, for the website's and the phone's PDF editor. Plain JavaScript on top of
 * pdf-lib, so it is the same on both (the phone has no pdf.js).
 *
 * readPdfText walks a page's drawing commands and gives back its lines of text with their place, size and
 * colour. applyTextEdits rewrites those commands: the old words are taken OUT of the file (not covered) and the
 * new ones are written in the same spot, with the PDF's own font when it has every letter, else the closest
 * built-in font, else (Hindi and other scripts) a picture of the words. Nothing else on the page moves.
 *
 * One line at a time: a paragraph does not re-flow. Letters that are pictures (a scan) are not text here.
 */

export type PdfTextLine = {
  /** Same for the same file each time it is read. */
  id: string;
  page: number;
  text: string;
  /** As shown: points from the top-left of the page. */
  x: number;
  y: number;
  w: number;
  h: number;
  sizePt: number;
  color: string;
  bold: boolean;
  italic: boolean;
  family: 'sans' | 'serif' | 'mono';
  /** Invisible text over a scanned picture: changing it covers the picture's words in white. */
  hidden: boolean;
};

export type TextEdit = {
  page: number;
  line: string;
  /** Empty removes the line. */
  text: string;
  sizePt?: number;
  color?: string;
  bold?: boolean;
};

/* ------------------------------------------------------------------ small matrix helpers */

type M = [number, number, number, number, number, number];
const ID: M = [1, 0, 0, 1, 0, 0];
/** a applied first, then b. */
const mul = (a: M, b: M): M => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
  a[4] * b[0] + a[5] * b[2] + b[4],
  a[4] * b[1] + a[5] * b[3] + b[5],
];
const at = (m: M, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/* ------------------------------------------------------------------ reading drawing commands */

type Bytes = Uint8Array;
type Arg = number | { name: string } | { str: number[] } | Arg[] | null;
type Op = { op: string; args: Arg[]; start: number; end: number };

const WS = new Set([0, 9, 10, 12, 13, 32]);
const DELIM = new Set([40, 41, 60, 62, 91, 93, 123, 125, 47, 37]);
const isHex = (c: number) => (c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102);
const hexVal = (c: number) => (c <= 57 ? c - 48 : (c | 32) - 87);

/** Every command of a content stream with its byte range. Damaged parts are skipped, never thrown on. */
function readOps(b: Bytes): Op[] {
  const ops: Op[] = [];
  const n = b.length;
  let i = 0;
  let args: Arg[] = [];
  let start = -1;

  const skip = () => {
    while (i < n) {
      if (WS.has(b[i])) i += 1;
      else if (b[i] === 37) while (i < n && b[i] !== 10 && b[i] !== 13) i += 1;
      else break;
    }
  };
  const word = () => {
    const from = i;
    while (i < n && !WS.has(b[i]) && !DELIM.has(b[i])) i += 1;
    let s = '';
    for (let k = from; k < i; k += 1) s += String.fromCharCode(b[k]);
    return s;
  };
  const string = (): Arg => {
    const out: number[] = [];
    let depth = 1;
    i += 1;
    while (i < n) {
      let c = b[i];
      i += 1;
      if (c === 92) {
        c = b[i];
        i += 1;
        if (c === 110) out.push(10);
        else if (c === 114) out.push(13);
        else if (c === 116) out.push(9);
        else if (c === 98) out.push(8);
        else if (c === 102) out.push(12);
        else if (c >= 48 && c <= 55) {
          let v = c - 48;
          for (let k = 0; k < 2 && b[i] >= 48 && b[i] <= 55; k += 1, i += 1) v = v * 8 + b[i] - 48;
          out.push(v & 255);
        } else if (c === 13) {
          if (b[i] === 10) i += 1;
        } else if (c !== 10) out.push(c);
      } else if (c === 40) {
        depth += 1;
        out.push(c);
      } else if (c === 41) {
        depth -= 1;
        if (!depth) break;
        out.push(c);
      } else out.push(c);
    }
    return { str: out };
  };
  const hex = (): Arg => {
    const out: number[] = [];
    let half = -1;
    i += 1;
    while (i < n && b[i] !== 62) {
      if (isHex(b[i])) {
        if (half < 0) half = hexVal(b[i]);
        else {
          out.push(half * 16 + hexVal(b[i]));
          half = -1;
        }
      }
      i += 1;
    }
    i += 1;
    if (half >= 0) out.push(half * 16);
    return { str: out };
  };
  /** One operand, or undefined when an operator (or the end) is next. */
  const operand = (): Arg | undefined => {
    skip();
    if (i >= n) return undefined;
    const c = b[i];
    if (c === 40) return string();
    if (c === 60) {
      if (b[i + 1] !== 60) return hex();
      i += 2;
      for (;;) {
        skip();
        if (i >= n) return null;
        if (b[i] === 62) {
          i += 2;
          return null;
        }
        const before = i;
        if (operand() === undefined) word();
        if (i === before) i += 1;
      }
    }
    if (c === 47) {
      i += 1;
      const raw = word();
      return { name: raw.replace(/#([0-9a-fA-F]{2})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16))) };
    }
    if (c === 91) {
      i += 1;
      const list: Arg[] = [];
      for (;;) {
        skip();
        if (i >= n) return list;
        if (b[i] === 93) {
          i += 1;
          return list;
        }
        const before = i;
        const v = operand();
        if (v !== undefined) list.push(v);
        else word();
        if (i === before) i += 1;
      }
    }
    if ((c >= 48 && c <= 57) || c === 43 || c === 45 || c === 46) {
      const v = parseFloat(word().replace(/^--/, '-'));
      return Number.isFinite(v) ? v : 0;
    }
    return undefined;
  };

  while (i < n) {
    skip();
    if (i >= n) break;
    if (start < 0) start = i;
    const before = i;
    const v = operand();
    if (v !== undefined) {
      args.push(v);
      continue;
    }
    const op = word();
    if (!op) {
      i = Math.max(i, before + 1);
      continue;
    }
    if (op === 'true' || op === 'false' || op === 'null') {
      args.push(null);
      continue;
    }
    if (op === 'BI') {
      // Inline picture: its data runs to an EI standing alone.
      while (i < n && !(b[i] === 73 && b[i + 1] === 68 && WS.has(b[i + 2]))) i += 1;
      i += 3;
      while (i < n && !(WS.has(b[i]) && b[i + 1] === 69 && b[i + 2] === 73 && (i + 3 >= n || WS.has(b[i + 3])))) i += 1;
      i = Math.min(n, i + 3);
    }
    ops.push({ op, args, start, end: i });
    args = [];
    start = -1;
  }
  return ops;
}

/* ------------------------------------------------------------------ fonts */

type FontInfo = {
  key: string;
  bytesPerCode: 1 | 2;
  /** Code -> letters. */
  toText: Map<number, string>;
  fromText: Map<string, number>;
  /** Thousandths of the font size. */
  width: (code: number) => number;
  /** Letters a cut-down (subset) font is known to have: the ones the document uses. null = has them all. */
  used: Set<number> | null;
  bold: boolean;
  italic: boolean;
  family: 'sans' | 'serif' | 'mono';
};

/** The built-in font closest to a family: plain, bold, italic, bold italic. */
const FALLBACK: Record<FontInfo['family'], StandardFonts[]> = {
  sans: [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.HelveticaOblique, StandardFonts.HelveticaBoldOblique],
  serif: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic, StandardFonts.TimesRomanBoldItalic],
  mono: [StandardFonts.Courier, StandardFonts.CourierBold, StandardFonts.CourierOblique, StandardFonts.CourierBoldOblique],
};

/** pdf-lib types its font names from a package this project does not list; the values are the same strings. */
const builtIn = (name: StandardFonts) => StandardFontEmbedder.for(name as unknown as Parameters<typeof StandardFontEmbedder.for>[0]);

type Encoding = { encodeUnicodeCodePoint: (cp: number) => { code: number; name: string }; supportedCodePoints: number[] };

let glyphNames: Map<string, string> | null = null;
let winAnsi: Map<number, { text: string; name: string }> | null = null;

function tables() {
  if (!glyphNames || !winAnsi) {
    glyphNames = new Map();
    winAnsi = new Map();
    const latin = builtIn(StandardFonts.Helvetica).encoding as unknown as Encoding;
    for (const e of [builtIn(StandardFonts.Symbol).encoding as unknown as Encoding, latin]) {
      for (const cp of e.supportedCodePoints) {
        const { code, name } = e.encodeUnicodeCodePoint(cp);
        glyphNames.set(name, String.fromCodePoint(cp));
        if (e === latin) winAnsi.set(code, { text: String.fromCodePoint(cp), name });
      }
    }
    for (const [name, text] of Object.entries({ fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', nbspace: ' ', space: ' ', sfthyphen: '-', rupee: '₹', indianrupee: '₹', minus: '−' })) glyphNames.set(name, text);
  }
  return { glyphNames, winAnsi };
}

/** Mac Roman above 127, the other encoding PDFs name. */
const MAC = 'ÄÅÇÉÑÖÜáàâäãåçéèêëíìîïñóòôöõúùûü†°¢£§•¶ß®©™´¨≠ÆØ∞±≤≥¥µ∂∑∏π∫ªºΩæø¿¡¬√ƒ≈∆«»… ÀÃÕŒœ–—“”‘’÷◊ÿŸ⁄€‹›ﬁﬂ‡·‚„‰ÂÊÁËÈÍÎÏÌÓÔÒÚÛÙıˆ˜¯˘˙˚¸˝˛ˇ';

function glyphText(name: string): string | null {
  const known = tables().glyphNames.get(name);
  if (known) return known;
  const uni = /^uni([0-9A-Fa-f]{4})/.exec(name) ?? /^u([0-9A-Fa-f]{4,6})$/.exec(name);
  if (uni) return String.fromCodePoint(Math.min(0x10ffff, parseInt(uni[1], 16)));
  const dot = name.indexOf('.');
  return dot > 0 ? glyphText(name.slice(0, dot)) : null;
}

const latin1 = (b: Bytes) => {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return s;
};

function streamBytes(s: PDFObject | undefined): Bytes | null {
  try {
    if (s instanceof PDFRawStream) return decodePDFRawStream(s).decode();
    if (s instanceof PDFStream) return s.getContents();
  } catch {
    // A filter pdf-lib cannot read.
  }
  return null;
}

function readCMap(src: string) {
  const map = new Map<number, string>();
  const utf16 = (h: string) => {
    let s = '';
    for (let i = 0; i + 4 <= h.length; i += 4) s += String.fromCharCode(parseInt(h.slice(i, i + 4), 16));
    return h.length === 2 ? String.fromCharCode(parseInt(h, 16)) : s;
  };
  const clean = (h: string) => h.replace(/[^0-9a-fA-F]/g, '');
  const space = /begincodespacerange\s*<([^>]*)>/.exec(src);
  for (const block of src.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const m of block[1].matchAll(/<([^>]*)>\s*<([^>]*)>/g)) map.set(parseInt(clean(m[1]), 16), utf16(clean(m[2])));
  }
  for (const block of src.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const m of block[1].matchAll(/<([^>]*)>\s*<([^>]*)>\s*(?:<([^>]*)>|\[([\s\S]*?)\])/g)) {
      const from = parseInt(clean(m[1]), 16);
      const to = Math.min(parseInt(clean(m[2]), 16), from + 65535);
      if (m[3] !== undefined) {
        const first = utf16(clean(m[3]));
        const head = first.slice(0, -1);
        const last = first.charCodeAt(first.length - 1);
        for (let c = from; c <= to; c += 1) map.set(c, head + String.fromCharCode(last + c - from));
      } else {
        [...(m[4] ?? '').matchAll(/<([^>]*)>/g)].forEach((v, k) => map.set(from + k, utf16(clean(v[1]))));
      }
    }
  }
  return { map, bytes: space ? Math.ceil(clean(space[1]).length / 2) : 0 };
}

const nameOf = (o: PDFObject | undefined) => (o instanceof PDFName ? o.decodeText() : '');
const numOf = (o: PDFObject | undefined) => (o instanceof PDFNumber ? o.asNumber() : 0);

function readFont(dict: PDFDict, key: string): FontInfo {
  const look = (d: PDFDict, k: string) => d.lookup(PDFName.of(k));
  const type0 = nameOf(look(dict, 'Subtype')) === 'Type0';
  const type3 = nameOf(look(dict, 'Subtype')) === 'Type3';
  const kids = look(dict, 'DescendantFonts');
  const inner = type0 && kids instanceof PDFArray ? kids.lookup(0) : dict;
  const base = inner instanceof PDFDict ? inner : dict;
  const fontName = nameOf(look(dict, 'BaseFont')) || nameOf(look(base, 'BaseFont'));
  const desc = look(base, 'FontDescriptor');
  const flags = desc instanceof PDFDict ? numOf(look(desc, 'Flags')) : 0;
  const weight = desc instanceof PDFDict ? numOf(look(desc, 'FontWeight')) : 0;
  const bold = /bold|black|heavy|semibold|demi/i.test(fontName) || weight >= 600;
  const italic = /italic|oblique/i.test(fontName) || (flags & 64) !== 0;
  const family: FontInfo['family'] = /courier|mono|consol/i.test(fontName) || (flags & 1) !== 0 ? 'mono' : /arial|helvetica|sans|calibri|verdana|roboto|inter/i.test(fontName) ? 'sans' : /times|serif|georgia|garamond|cambria|roman|book/i.test(fontName) || (flags & 2) !== 0 ? 'serif' : 'sans';

  const cmap = streamBytes(look(dict, 'ToUnicode'));
  const uni = cmap ? readCMap(latin1(cmap)) : null;
  const toText = new Map<number, string>();
  let bytesPerCode: 1 | 2 = 1;
  let width: (code: number) => number;

  if (type0) {
    bytesPerCode = uni?.bytes === 1 ? 1 : 2;
    uni?.map.forEach((v, k) => toText.set(k, v));
    const dw = look(base, 'DW') instanceof PDFNumber ? numOf(look(base, 'DW')) : 1000;
    const widths = new Map<number, number>();
    const w = look(base, 'W');
    if (w instanceof PDFArray) {
      for (let i = 0; i < w.size(); ) {
        const first = numOf(w.lookup(i));
        const next = w.lookup(i + 1);
        if (next instanceof PDFArray) {
          for (let k = 0; k < next.size(); k += 1) widths.set(first + k, numOf(next.lookup(k)));
          i += 2;
        } else {
          const last = Math.min(numOf(next), first + 65535);
          const v = numOf(w.lookup(i + 2));
          for (let c = first; c <= last; c += 1) widths.set(c, v);
          i += 3;
        }
      }
    }
    width = (c) => widths.get(c) ?? dw;
  } else {
    const { winAnsi: win } = tables();
    const enc = look(dict, 'Encoding');
    const baseEnc = enc instanceof PDFDict ? nameOf(look(enc, 'BaseEncoding')) : nameOf(enc);
    const symbolic = (flags & 4) !== 0 && !baseEnc;
    const names = new Map<number, string>();
    if (!symbolic || !uni) {
      for (let c = 32; c < 256; c += 1) {
        if (baseEnc === 'MacRomanEncoding' && c > 127) {
          const ch = MAC[c - 128];
          if (ch) toText.set(c, ch);
        } else {
          const g = win.get(c);
          if (g) {
            toText.set(c, g.text);
            names.set(c, g.name);
          }
        }
      }
    }
    const diff = enc instanceof PDFDict ? look(enc, 'Differences') : undefined;
    if (diff instanceof PDFArray) {
      let c = 0;
      for (let i = 0; i < diff.size(); i += 1) {
        const v = diff.lookup(i);
        if (v instanceof PDFNumber) c = v.asNumber();
        else {
          const name = nameOf(v);
          const text = glyphText(name);
          names.set(c, name);
          if (text) toText.set(c, text);
          else toText.delete(c);
          c += 1;
        }
      }
    }
    uni?.map.forEach((v, k) => toText.set(k, v));
    const list = look(dict, 'Widths');
    const first = numOf(look(dict, 'FirstChar'));
    if (list instanceof PDFArray) {
      const missing = desc instanceof PDFDict ? numOf(look(desc, 'MissingWidth')) : 0;
      const fm = type3 ? look(dict, 'FontMatrix') : undefined;
      const k = fm instanceof PDFArray ? numOf(fm.lookup(0)) * 1000 : 1;
      const values: number[] = [];
      for (let i = 0; i < list.size(); i += 1) values.push(numOf(list.lookup(i)) * k);
      width = (c) => values[c - first] ?? missing;
    } else {
      const metrics = builtIn(FALLBACK[family][(bold ? 1 : 0) + (italic ? 2 : 0)]).font;
      width = (c) => metrics.getWidthOfGlyph(names.get(c) ?? '') ?? 500;
    }
  }
  const embedded = desc instanceof PDFDict && ['FontFile', 'FontFile2', 'FontFile3'].some((k) => look(desc, k));
  const fromText = new Map<string, number>();
  toText.forEach((t, c) => {
    if (!fromText.has(t)) fromText.set(t, c);
  });
  return { key, bytesPerCode, toText, fromText, width, used: embedded || type3 || type0 ? new Set() : null, bold, italic, family };
}

/* ------------------------------------------------------------------ walking a page */

/** One show-text command. */
type Run = {
  /** Which content stream: '' is the page's own, 'Fm0/Fm1' a form inside it. */
  stream: string;
  op: Op;
  font: FontInfo;
  fontName: string;
  text: string;
  /** Text space (size 1, before Tz) -> page user space. */
  matrix: M;
  size: number;
  tz: number;
  tc: number;
  tw: number;
  /** Movement along the line, in unscaled text space (Tz in). */
  advance: number;
  /** User space: start and end of the baseline, letter height. */
  p0: [number, number];
  p1: [number, number];
  height: number;
  angle: number;
  color: string;
  hidden: boolean;
  readable: boolean;
};

type State = { ctm: M; font: FontInfo | null; fontName: string; size: number; tc: number; tw: number; tz: number; tl: number; ts: number; tr: number; color: string };

const hex2 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0');
const rgbHex = (r: number, g: number, b: number) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;
const cmykHex = (c: number, m: number, y: number, k: number) => rgbHex((1 - c) * (1 - k), (1 - m) * (1 - k), (1 - y) * (1 - k));

type Streams = Map<string, Bytes>;
/** A picture drawn on the page: its file and the square it fills, before the page's own turn. */
type Drawn = { stream: PDFRawStream; ctm: M };
type Walked = { runs: Run[]; streams: Streams; drawn: Drawn[] };

function pageBytes(page: PDFPage): Bytes {
  const c = page.node.Contents();
  const parts: Bytes[] = [];
  if (c instanceof PDFArray) for (let i = 0; i < c.size(); i += 1) parts.push(streamBytes(c.lookup(i)) ?? new Uint8Array());
  else if (c) parts.push(streamBytes(c) ?? new Uint8Array());
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length + 1, 0));
  let k = 0;
  for (const p of parts) {
    out.set(p, k);
    out[k + p.length] = 10;
    k += p.length + 1;
  }
  return out;
}

const child = (d: PDFDict | undefined, key: string) => {
  const v = d?.lookup(PDFName.of(key));
  return v instanceof PDFDict ? v : undefined;
};

function walkPage(page: PDFPage, fonts: Map<PDFObject, FontInfo>): Walked {
  const runs: Run[] = [];
  const streams: Streams = new Map();
  const drawn: Drawn[] = [];

  const fontOf = (res: PDFDict | undefined, name: string): FontInfo | null => {
    const list = child(res, 'Font');
    const raw = list?.get(PDFName.of(name));
    const dict = list?.lookup(PDFName.of(name));
    if (!raw || !(dict instanceof PDFDict)) return null;
    let info = fonts.get(raw);
    if (!info) fonts.set(raw, (info = readFont(dict, `f${fonts.size}`)));
    return info;
  };

  const walk = (key: string, bytes: Bytes, res: PDFDict | undefined, start: State, depth: number) => {
    streams.set(key, bytes);
    let s = { ...start };
    const stack: State[] = [];
    let tm = ID;
    let tlm = ID;
    const num = (a: Arg | undefined) => (typeof a === 'number' ? a : 0);

    const show = (op: Op, parts: Arg[]) => {
      const f = s.font;
      if (!f) return;
      let text = '';
      let x = 0;
      let readable = true;
      for (const part of parts) {
        if (typeof part === 'number') {
          const move = (-part / 1000) * s.size * s.tz;
          x += move;
          // A jump as wide as a space is a space the writer did not type.
          if (move > s.size * s.tz * 0.18 && text && !text.endsWith(' ')) text += ' ';
          continue;
        }
        if (!part || !('str' in part)) continue;
        const codes = part.str;
        for (let i = 0; i < codes.length; i += f.bytesPerCode) {
          const code = f.bytesPerCode === 2 ? codes[i] * 256 + (codes[i + 1] ?? 0) : codes[i];
          const letters = f.toText.get(code);
          if (letters === undefined) readable = false;
          else text += letters;
          f.used?.add(code);
          const space = f.bytesPerCode === 1 && code === 32;
          x += ((f.width(code) / 1000) * s.size + s.tc + (space ? s.tw : 0)) * s.tz;
        }
      }
      const matrix = mul([1, 0, 0, 1, 0, s.ts], mul(tm, s.ctm));
      const p0 = at(matrix, 0, 0);
      const p1 = at(matrix, x, 0);
      const up = at(matrix, 0, s.size);
      const height = Math.hypot(up[0] - p0[0], up[1] - p0[1]);
      const dir = at(matrix, 1, 0);
      runs.push({
        stream: key,
        op,
        font: f,
        fontName: s.fontName,
        text,
        matrix,
        size: s.size,
        tz: s.tz,
        tc: s.tc,
        tw: s.tw,
        advance: x,
        p0,
        p1,
        height,
        angle: Math.atan2(dir[1] - p0[1], dir[0] - p0[0]),
        color: s.color,
        hidden: s.tr === 3 || s.tr === 7,
        readable,
      });
      tm = mul([1, 0, 0, 1, x, 0], tm);
    };
    const line = (x: number, y: number) => {
      tlm = mul([1, 0, 0, 1, x, y], tlm);
      tm = tlm;
    };

    for (const o of readOps(bytes)) {
      const a = o.args;
      switch (o.op) {
        case 'q':
          stack.push({ ...s });
          break;
        case 'Q':
          s = stack.pop() ?? s;
          break;
        case 'cm':
          s.ctm = mul([num(a[0]), num(a[1]), num(a[2]), num(a[3]), num(a[4]), num(a[5])], s.ctm);
          break;
        case 'BT':
          tm = tlm = ID;
          break;
        case 'Tf': {
          const name = a[0] && typeof a[0] === 'object' && 'name' in a[0] ? a[0].name : '';
          s.fontName = name;
          s.font = fontOf(res, name);
          s.size = num(a[1]);
          break;
        }
        case 'Tc':
          s.tc = num(a[0]);
          break;
        case 'Tw':
          s.tw = num(a[0]);
          break;
        case 'Tz':
          s.tz = num(a[0]) / 100 || 1;
          break;
        case 'TL':
          s.tl = num(a[0]);
          break;
        case 'Ts':
          s.ts = num(a[0]);
          break;
        case 'Tr':
          s.tr = num(a[0]);
          break;
        case 'Td':
          line(num(a[0]), num(a[1]));
          break;
        case 'TD':
          s.tl = -num(a[1]);
          line(num(a[0]), num(a[1]));
          break;
        case 'Tm':
          tm = tlm = [num(a[0]), num(a[1]), num(a[2]), num(a[3]), num(a[4]), num(a[5])];
          break;
        case 'T*':
          line(0, -s.tl);
          break;
        case 'Tj':
          show(o, a);
          break;
        case 'TJ':
          show(o, Array.isArray(a[0]) ? a[0] : []);
          break;
        case "'":
          line(0, -s.tl);
          show(o, a);
          break;
        case '"':
          s.tw = num(a[0]);
          s.tc = num(a[1]);
          line(0, -s.tl);
          show(o, [a[2] ?? null]);
          break;
        case 'g':
          s.color = rgbHex(num(a[0]), num(a[0]), num(a[0]));
          break;
        case 'rg':
          s.color = rgbHex(num(a[0]), num(a[1]), num(a[2]));
          break;
        case 'k':
          s.color = cmykHex(num(a[0]), num(a[1]), num(a[2]), num(a[3]));
          break;
        case 'cs':
          s.color = '#000000';
          break;
        case 'sc':
        case 'scn': {
          const v = a.filter((n): n is number => typeof n === 'number');
          if (v.length === 1) s.color = rgbHex(v[0], v[0], v[0]);
          else if (v.length === 3) s.color = rgbHex(v[0], v[1], v[2]);
          else if (v.length === 4) s.color = cmykHex(v[0], v[1], v[2], v[3]);
          break;
        }
        case 'Do': {
          const name = a[0] && typeof a[0] === 'object' && 'name' in a[0] ? a[0].name : '';
          const x = child(res, 'XObject')?.lookup(PDFName.of(name));
          if (x instanceof PDFRawStream && nameOf(x.dict.lookup(PDFName.of('Subtype'))) === 'Image') {
            drawn.push({ stream: x, ctm: s.ctm });
            break;
          }
          if (!(x instanceof PDFStream) || depth > 6 || nameOf(x.dict.lookup(PDFName.of('Subtype'))) !== 'Form') break;
          const inner = streamBytes(x);
          const path = key ? `${key}/${name}` : name;
          // A form drawn twice on one page cannot be changed in one place only: its second drawing is left alone.
          if (!inner || streams.has(path)) break;
          const m = x.dict.lookup(PDFName.of('Matrix'));
          const mm = m instanceof PDFArray && m.size() === 6 ? ([0, 1, 2, 3, 4, 5].map((i) => numOf(m.lookup(i))) as M) : ID;
          walk(path, inner, child(x.dict, 'Resources') ?? res, { ...s, ctm: mul(mm, s.ctm) }, depth + 1);
          break;
        }
        default:
      }
    }
  };
  walk('', pageBytes(page), page.node.Resources(), { ctm: ID, font: null, fontName: '', size: 1, tc: 0, tw: 0, tz: 1, tl: 0, ts: 0, tr: 0, color: '#000000' }, 0);
  return { runs, streams, drawn };
}

/* ------------------------------------------------------------------ lines */

/** `twins`: the same words drawn again in the same place (a common way to fake bold). */
type Line = PdfTextLine & { runs: Run[]; twins: Run[] };

function viewPoint(page: PDFPage) {
  const t = viewTransform(page);
  const box = page.getCropBox();
  const { width: W, height: H } = box;
  return (ux: number, uy: number): [number, number] => {
    const x = ux - box.x;
    const y = uy - box.y;
    // The inverse of viewTransform().toUser, then measured from the top.
    const [vx, vy] = t.rotation === 90 ? [y, W - x] : t.rotation === 180 ? [W - x, H - y] : t.rotation === 270 ? [H - y, x] : [x, y];
    return [vx, t.view.height - vy];
  };
}

/** The size of words read off a scan: the one at which they fill the width they have on the picture. */
function scanSize(text: string, width: number, height: number) {
  const font = builtIn(StandardFonts.Helvetica);
  let unit = 0;
  try {
    unit = font.widthOfTextAtSize(text, 1);
  } catch {
    return height; // Hindi and other letters it does not have
  }
  return unit > 0 ? Math.min(height * 1.8, Math.max(height * 0.8, width / unit)) : height;
}

function linesOf(page: PDFPage, index: number, runs: Run[]): Line[] {
  const toView = viewPoint(page);
  type Item = { run: Run; n: number; along: number; end: number; across: number };
  const items: Item[] = [];
  runs.forEach((run, n) => {
    if (!run.readable || !run.text || run.height < 1.5) return;
    const ux = Math.cos(run.angle);
    const uy = Math.sin(run.angle);
    items.push({ run, n, along: run.p0[0] * ux + run.p0[1] * uy, end: run.p1[0] * ux + run.p1[1] * uy, across: -run.p0[0] * uy + run.p0[1] * ux });
  });

  const groups: Item[][] = [];
  const same = (a: Run, b: Run) => a.stream === b.stream && a.font === b.font && a.color === b.color && a.hidden === b.hidden && Math.abs(a.height - b.height) < (a.hidden ? 0.6 : 0.08) * a.height && Math.abs(Math.sin(a.angle - b.angle)) < 0.01;
  const rows: Item[][] = [];
  for (const it of [...items].sort((a, b) => b.across - a.across || a.along - b.along)) {
    const row = rows.find((r) => Math.abs(r[0].across - it.across) < (it.run.hidden ? 0.45 : 0.25) * it.run.height && Math.abs(Math.sin(r[0].run.angle - it.run.angle)) < 0.01);
    if (row) row.push(it);
    else rows.push([it]);
  }
  for (const row of rows) {
    row.sort((a, b) => a.along - b.along || a.n - b.n);
    let cur: Item[] = [];
    for (const it of row) {
      const prev = cur[cur.length - 1];
      const gap = prev ? it.along - prev.end : 0;
      if (prev && same(prev.run, it.run) && gap > -0.35 * it.run.height && gap < 0.95 * it.run.height) cur.push(it);
      else {
        if (cur.length) groups.push(cur);
        cur = [it];
      }
    }
    if (cur.length) groups.push(cur);
  }

  const out: Line[] = [];
  for (let g of groups) {
    // Blank pieces at the ends are only spacing.
    while (g.length && !g[0].run.text.trim()) g = g.slice(1);
    while (g.length && !g[g.length - 1].run.text.trim()) g = g.slice(0, -1);
    if (!g.length) continue;
    let text = '';
    g.forEach((it, k) => {
      const prev = g[k - 1];
      if (prev && it.along - prev.end > 0.16 * it.run.height && !text.endsWith(' ') && !it.run.text.startsWith(' ')) text += ' ';
      text += it.run.text;
    });
    text = text.replace(/[\u00a0\u0000]/g, ' ').replace(/\s+$/, '');
    if (!text.trim()) continue;
    const first = g[0].run;
    const last = g[g.length - 1].run;
    const nx = -Math.sin(first.angle);
    const ny = Math.cos(first.angle);
    // Words read off a scan differ a little in height from one to the next.
    const h = first.hidden ? scanSize(text, Math.hypot(last.p1[0] - first.p0[0], last.p1[1] - first.p0[1]), g.reduce((n, it) => n + it.run.height, 0) / g.length) : first.height;
    const corners = [first.p0, last.p1].flatMap((p) => [toView(p[0] + nx * h * 0.82, p[1] + ny * h * 0.82), toView(p[0] - nx * h * 0.24, p[1] - ny * h * 0.24)]);
    const xs = corners.map((c) => c[0]);
    const ys = corners.map((c) => c[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    out.push({
      id: `${index}.${g[0].n}`,
      page: index,
      text,
      x,
      y,
      w: Math.max(...xs) - x,
      h: Math.max(...ys) - y,
      sizePt: Math.round(h * 10) / 10,
      color: first.color,
      bold: first.font.bold,
      italic: first.font.italic,
      family: first.font.family,
      hidden: first.hidden,
      runs: g.map((it) => it.run),
      twins: [],
    });
  }
  const { width, height } = viewTransform(page).view;
  const kept: Line[] = [];
  for (const l of out) {
    if (l.x > width || l.y > height || l.x + l.w < 0 || l.y + l.h < 0) continue;
    const twin = kept.find((k) => k.text === l.text && Math.abs(k.x - l.x) < 1.5 && Math.abs(k.y - l.y) < 1.5);
    if (twin) twin.twins.push(...l.runs);
    else kept.push(l);
  }
  return kept.sort((a, b) => a.y - b.y || a.x - b.x);
}

/** The lines of text on one page (0-based), top to bottom. Empty for a scan. */
export async function readPdfText(source: Uint8Array | PDFDocument, index: number): Promise<PdfTextLine[]> {
  const doc = source instanceof PDFDocument ? source : await loadPdf(source);
  const page = doc.getPages()[index];
  if (!page) return [];
  return linesOf(page, index, walkPage(page, new Map()).runs).map(({ runs: _runs, twins: _twins, ...line }) => line);
}

/** A picture of a page with its place in points from the top-left, and the size of that page. */
export type PdfPicture = { x: number; y: number; w: number; h: number; pageW: number; pageH: number; bytes: Uint8Array; type: 'image/jpeg' | 'image/png' };

/**
 * The upright photos and logos of one page, for PDF to Word on the phone. Whole-page pictures (scans,
 * backgrounds), specks, turned pictures and formats that cannot be saved are left out.
 */
export async function readPdfPictures(doc: PDFDocument, index: number): Promise<PdfPicture[]> {
  const page = doc.getPages()[index];
  if (!page) return [];
  const view = viewPoint(page);
  const { width: pageW, height: pageH } = viewTransform(page).view;
  const out: PdfPicture[] = [];
  for (const { stream, ctm } of walkPage(page, new Map()).drawn) {
    if (out.length >= 40) break;
    const [x, y] = view(...at(ctm, 0, 1));
    const [x2, y2] = view(...at(ctm, 1, 1));
    const [x3, y3] = view(...at(ctm, 0, 0));
    const w = x2 - x;
    const h = y3 - y;
    if (w < 18 || h < 18 || Math.abs(y2 - y) > 2 || Math.abs(x3 - x) > 2) continue;
    if (w * h > pageW * pageH * 0.85 || x >= pageW || y >= pageH || x + w <= 0 || y + h <= 0) continue;
    const file = await pictureFile(stream, doc).catch(() => null);
    if (file) out.push({ x, y, w, h, pageW, pageH, ...file });
  }
  return out;
}

/* ------------------------------------------------------------------ writing */

type Seg = { kind: 'own' | 'standard'; text: string } | { kind: 'picture'; text: string };

function ownCodes(f: FontInfo, text: string): number[] | null {
  const out: number[] = [];
  for (const ch of text) {
    const code = f.fromText.get(ch) ?? (ch === ' ' ? f.fromText.get('\u00a0') : undefined);
    if (code === undefined || (f.used && !f.used.has(code))) return null;
    out.push(code);
  }
  return out;
}

const hexCodes = (codes: number[], bytes: 1 | 2) => `<${codes.map((c) => c.toString(16).padStart(bytes * 2, '0')).join('')}>`;
const fmt = (n: number) => (Math.abs(n) < 1e-6 ? '0' : String(Math.round(n * 10000) / 10000));
const rgbOps = (hex: string) => {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return `${v.map(fmt).join(' ')} rg`;
};
const nameToken = (name: string) => PDFName.of(name).toString();

/** Where a changed line stays put: its left edge, or its right edge / middle when that is what lines up. */
function anchorOf(line: Line, all: Line[], pageWidth: number): 'left' | 'right' | 'center' {
  const others = all.filter((l) => l !== line && Math.abs(l.y - line.y) > line.h * 0.5);
  const near = (a: number, b: number) => Math.abs(a - b) < 1.2;
  // A column of amounts: equally long ones line up on both sides, but it is the right edge that counts.
  if (/\d/.test(line.text) && !/\p{L}{3}/u.test(line.text) && others.some((l) => near(l.x + l.w, line.x + line.w) && /\d/.test(l.text) && Math.abs(l.x - line.x) > 1.2)) return 'right';
  if (others.some((l) => near(l.x, line.x))) return 'left';
  if (others.some((l) => near(l.x + l.w, line.x + line.w))) return 'right';
  return Math.abs(line.x + line.w / 2 - pageWidth / 2) < 3 && line.x > pageWidth * 0.15 ? 'center' : 'left';
}

/** The PDF with these lines changed. Later edits of the same line win. */
export async function applyTextEdits(bytes: Uint8Array, edits: TextEdit[], raster?: TextRaster): Promise<Uint8Array> {
  if (!edits.length) return bytes;
  const doc = await loadPdf(bytes);
  const pages = doc.getPages();
  const fonts = new Map<PDFObject, FontInfo>();
  const byPage = new Map<number, Map<string, TextEdit>>();
  for (const e of edits) {
    if (!byPage.has(e.page)) byPage.set(e.page, new Map());
    byPage.get(e.page)!.set(e.line, e);
  }
  // Which letters a cut-down font holds is learnt from the pages that use it: the changed ones and the first few.
  const walked = new Map<number, Walked>();
  for (const i of new Set([...byPage.keys(), ...Array.from({ length: Math.min(8, pages.length) }, (_, k) => k)])) {
    if (pages[i]) walked.set(i, walkPage(pages[i], fonts));
  }
  const standard = new Map<StandardFonts, PDFFont>();
  const standardFont = async (name: StandardFonts) => {
    let f = standard.get(name);
    if (!f) standard.set(name, (f = await doc.embedFont(name)));
    return f;
  };

  for (const [index, wanted] of byPage) {
    const page = pages[index];
    const w = walked.get(index);
    if (!page || !w) continue;
    const all = linesOf(page, index, w.runs);
    const view = viewTransform(page).view;
    const changes = new Map<string, { start: number; end: number; text: string }[]>();
    const newFonts = new Map<string, Map<string, PDFFont>>();
    const after: (() => Promise<void> | void)[] = [];
    const replace = (run: Run, text: string) => {
      if (!changes.has(run.stream)) changes.set(run.stream, []);
      changes.get(run.stream)!.push({ start: run.op.start, end: run.op.end, text });
    };
    /** What ' and " do before showing text. */
    const lead = (run: Run) => (run.op.op === "'" ? 'T* ' : run.op.op === '"' ? `${fmt(run.tw)} Tw ${fmt(run.tc)} Tc T* ` : '');
    /** Moves along the line without drawing (dx in text space). */
    const skip = (run: Run, dx: number) => (Math.abs(dx) < 1e-4 || !run.size ? '' : `[${fmt((-dx * 1000) / (run.size * run.tz))}] TJ `);

    for (const edit of wanted.values()) {
      const line = all.find((l) => l.id === edit.line);
      if (!line) continue;
      const text = edit.text.replace(/\s*\n\s*/g, ' ').replace(/\t/g, ' ');
      const [first, ...rest] = line.runs;
      // Text laid over a scan is squeezed to fit each word: write the new words in their true shape.
      const k = first.height / (Math.hypot(first.matrix[0], first.matrix[1]) * first.size || 1);
      const head: Run = line.hidden ? { ...first, tz: 1, matrix: [first.matrix[0] * k, first.matrix[1] * k, first.matrix[2], first.matrix[3], first.matrix[4], first.matrix[5]] } : first;
      for (const run of [...rest, ...line.twins]) replace(run, ` ${lead(run)}${skip(run, run.advance)}`);
      if (!text.trim()) {
        replace(head, ` ${lead(head)}${skip(head, head.advance)}`);
        continue;
      }
      const scale = line.hidden ? (edit.sizePt ?? line.sizePt) / head.height : edit.sizePt && line.sizePt ? edit.sizePt / line.sizePt : 1;
      const size = head.size * scale;
      const bold = edit.bold ?? line.bold;
      const own = bold === line.bold ? ownCodes(head.font, text) : null;
      const std = await standardFont(FALLBACK[line.family][(bold ? 1 : 0) + (line.italic ? 2 : 0)]);

      const segs: Seg[] = [];
      if (own) segs.push({ kind: 'own', text });
      else if (canEncode(std, text)) segs.push({ kind: 'standard', text });
      else {
        // Runs of letters nobody can write (with the spaces between them) become pictures, so joined scripts stay joined.
        const plain = (ch: string) => (bold === line.bold && ownCodes(head.font, ch) ? 'own' : canEncode(std, ch) ? 'standard' : 'picture');
        for (const ch of text) {
          const last = segs[segs.length - 1];
          const kind = ch === ' ' && last ? last.kind : plain(ch);
          if (last && last.kind === kind) last.text += ch;
          else segs.push({ kind, text: ch });
        }
      }

      /** Width in text space at Tz 1. */
      type Part = { seg: Seg; width: number; codes?: number[]; png?: Awaited<ReturnType<TextRaster>> };
      const parts: Part[] = [];
      const color = edit.color ?? line.color;
      /** Points on the page per unit of text space along / up the line. */
      const perUnit = head.size ? head.height / head.size : 1;
      for (const seg of segs) {
        if (seg.kind === 'own') {
          const codes = ownCodes(head.font, seg.text) ?? [];
          parts.push({ seg, codes, width: codes.reduce((n, c) => n + (head.font.width(c) / 1000) * size, 0) });
        } else if (seg.kind === 'standard') parts.push({ seg, width: std.widthOfTextAtSize(seg.text, size) });
        else {
          const png = raster ? await raster(seg.text, { sizePt: size * perUnit, color, bold }) : null;
          if (!png) throw new Error('These letters cannot be written into this PDF here. Try English letters and numbers.');
          parts.push({ seg, png, width: png.widthPt / perUnit });
        }
      }
      const natural = parts.reduce((n, p) => n + p.width, 0);

      // How far the new words may reach before they run into the next piece of text or the edge of the page.
      const lineWidth = line.runs.reduce((n, r) => Math.max(n, Math.hypot(r.p1[0] - head.p0[0], r.p1[1] - head.p0[1])), 0);
      const xUnit = Math.hypot(head.matrix[0], head.matrix[1]) || 1;
      const level = line.w >= line.h && Math.abs(line.w - lineWidth) < 2;
      const anchor = level ? anchorOf(line, all, view.width) : 'left';
      const row = all.filter((l) => l !== line && l.y < line.y + line.h * 0.7 && l.y + l.h > line.y + line.h * 0.3);
      const right = Math.min(view.width - 8, ...row.filter((l) => l.x >= line.x + line.w - 1).map((l) => l.x - 2));
      const left = Math.max(8, ...row.filter((l) => l.x + l.w <= line.x + 1).map((l) => l.x + l.w + 2));
      const mid = line.x + line.w / 2;
      const room = !level ? Infinity : anchor === 'left' ? right - line.x : anchor === 'right' ? line.x + line.w - left : 2 * Math.min(mid - left, right - mid);
      let tz = head.tz;
      const drawn = natural * tz * xUnit;
      if (drawn > room) tz *= Math.max(0.6, Math.max(room, lineWidth) / drawn);
      const width = natural * tz * xUnit;
      const shift = (anchor === 'right' ? lineWidth - width : anchor === 'center' ? (lineWidth - width) / 2 : 0) / xUnit;

      if (line.hidden) {
        // The words on show are part of a scanned picture: cover them, then write on top.
        const covered = { ...line };
        after.push(() => coverBox(page, covered));
      }
      const res = newFonts.get(head.stream) ?? new Map<string, PDFFont>();
      newFonts.set(head.stream, res);
      const restoreFont = `${nameToken(head.fontName)} ${fmt(head.size)} Tf `;
      let code = ` ${lead(head)}`;
      let x = shift;
      code += skip(head, shift);
      const styled = `${edit.color ? `${rgbOps(edit.color)} ` : ''}0 Tc 0 Tw ${fmt(tz * 100)} Tz `;
      let body = '';
      for (const p of parts) {
        const dx = p.width * tz;
        if (p.seg.kind === 'picture' || line.hidden) {
          const from = x;
          const part = p;
          after.push(async () => {
            const m = mul([1, 0, 0, 1, from, 0], head.matrix);
            if (part.png) {
              const img = await doc.embedPng(part.png.png);
              const k = 1 / perUnit;
              const drop = part.png.heightPt * 0.22 * k;
              drawAt(page, mul([part.png.widthPt * k * tz, 0, 0, part.png.heightPt * k, 0, -drop], m), img.ref);
            } else {
              const f = canEncode(std, part.seg.text) ? std : null;
              if (f) drawWords(page, f, part.seg.text, mul([tz, 0, 0, 1, 0, 0], m), size, color);
            }
          });
          body += `[${fmt((-dx * 1000) / (head.size * tz))}] TJ `;
        } else if (p.seg.kind === 'own') {
          body += `${nameToken(head.fontName)} ${fmt(size)} Tf ${hexCodes(p.codes ?? [], head.font.bytesPerCode)} Tj ${restoreFont}`;
        } else {
          const key = `Szk${std.name.replace(/[^A-Za-z]/g, '')}`;
          res.set(key, std);
          body += `/${key} ${fmt(size)} Tf ${std.encodeText(p.seg.text).toString()} Tj ${restoreFont}`;
        }
        x += dx;
      }
      code += styled + body + `${fmt(head.tc)} Tc ${fmt(head.tw)} Tw ${fmt(head.tz * 100)} Tz `;
      if (edit.color) code += `${rgbOps(line.color)} `;
      code += skip(head, head.advance - x);
      replace(head, code);
    }

    await writeStreams(doc, page, w.streams, changes, newFonts);
    for (const draw of after) await draw();
  }
  return savePdf(doc);
}

/** Puts the changed commands back: the page's own stream, and copies of the forms it draws. */
async function writeStreams(doc: PDFDocument, page: PDFPage, streams: Streams, changes: Map<string, { start: number; end: number; text: string }[]>, fonts: Map<string, Map<string, PDFFont>>) {
  const ctx = doc.context;
  const enc = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
  const rebuilt = (key: string) => {
    const src = streams.get(key)!;
    const list = [...(changes.get(key) ?? [])].sort((a, b) => a.start - b.start);
    const parts: Uint8Array[] = [];
    let from = 0;
    for (const c of list) {
      parts.push(src.subarray(from, c.start), enc(c.text));
      from = c.end;
    }
    parts.push(src.subarray(from));
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let k = 0;
    for (const p of parts) {
      out.set(p, k);
      k += p.length;
    }
    return out;
  };
  /** A private copy of a dictionary inside another, so other pages keep theirs. */
  const own = (parent: PDFDict, key: string) => {
    const cur = child(parent, key);
    const copy = cur ? cur.clone(ctx) : ctx.obj({});
    parent.set(PDFName.of(key), copy);
    return copy;
  };
  const addFonts = (res: PDFDict, key: string) => {
    const list = fonts.get(key);
    if (!list?.size) return;
    const dict = own(res, 'Font');
    list.forEach((f, name) => dict.set(PDFName.of(name), f.ref));
  };

  const resources = page.node.Resources()?.clone(ctx) ?? ctx.obj({});
  page.node.set(PDFName.of('Resources'), resources);
  addFonts(resources, '');

  const touched = [...changes.keys()].filter(Boolean);
  const needed = new Set(touched.flatMap((k) => k.split('/').map((_, i, all) => all.slice(0, i + 1).join('/'))));
  const holders = new Map<string, PDFDict>([['', resources]]);
  for (const key of [...needed].sort((a, b) => a.split('/').length - b.split('/').length)) {
    const cut = key.lastIndexOf('/');
    const parent = holders.get(cut < 0 ? '' : key.slice(0, cut))!;
    const name = PDFName.of(key.slice(cut + 1));
    const old = child(parent, 'XObject')?.lookup(name);
    if (!(old instanceof PDFStream)) continue;
    const res = (child(old.dict, 'Resources') ?? parent).clone(ctx);
    addFonts(res, key);
    const dict = old.dict.clone(ctx);
    for (const k of ['Filter', 'DecodeParms', 'Length']) dict.delete(PDFName.of(k));
    const next = ctx.flateStream(rebuilt(key));
    for (const [k, v] of dict.entries()) next.dict.set(k, v);
    next.dict.set(PDFName.of('Resources'), res);
    own(parent, 'XObject').set(name, ctx.register(next));
    holders.set(key, res);
  }
  // q … Q keeps a page that leaves its drawing state changed from moving what is drawn after it.
  const main = rebuilt('');
  const wrapped = new Uint8Array(main.length + 5);
  wrapped.set([113, 10], 0);
  wrapped.set(main, 2);
  wrapped.set([10, 81, 10], main.length + 2);
  page.node.set(PDFName.of('Contents'), ctx.register(ctx.flateStream(wrapped)));
}

function append(page: PDFPage, code: string) {
  const ctx = page.doc.context;
  const list = page.node.Contents();
  const ref = ctx.register(ctx.flateStream(code));
  if (list instanceof PDFArray) list.push(ref);
  else {
    const cur = page.node.get(PDFName.of('Contents'));
    page.node.set(PDFName.of('Contents'), ctx.obj([...(cur ? [cur] : []), ref]));
  }
}

let seq = 0;

function resource(page: PDFPage, kind: 'XObject' | 'Font', ref: PDFRef) {
  const ctx = page.doc.context;
  const res = page.node.Resources()!;
  const dict = child(res, kind)?.clone(ctx) ?? ctx.obj({});
  const name = `Szk${kind[0]}${(seq += 1)}`;
  dict.set(PDFName.of(name), ref);
  res.set(PDFName.of(kind), dict);
  return name;
}

const drawAt = (page: PDFPage, m: M, ref: PDFRef) => append(page, `\nq ${m.map(fmt).join(' ')} cm /${resource(page, 'XObject', ref)} Do Q\n`);

const drawWords = (page: PDFPage, font: PDFFont, text: string, m: M, size: number, color: string) =>
  append(page, `\nq BT ${rgbOps(color)} /${resource(page, 'Font', font.ref)} ${fmt(size)} Tf ${m.map(fmt).join(' ')} Tm ${font.encodeText(text).toString()} Tj ET Q\n`);

function coverBox(page: PDFPage, l: PdfTextLine) {
  const t = viewTransform(page);
  const pad = l.h * 0.1;
  const a = t.toUser(l.x - 1, t.view.height - l.y + pad);
  const b = t.toUser(l.x + l.w + 1, t.view.height - l.y - l.h - pad);
  page.drawRectangle({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y), color: hexColor('#ffffff') });
}

