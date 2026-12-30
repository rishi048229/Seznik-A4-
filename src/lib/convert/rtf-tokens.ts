/** Reading RTF source: groups, control words, text in its code page. Shared by rtf.ts; no layout here. */

export type RtfGroup = { items: RtfItem[] };
/** A nested group, a control word, bytes of text (one char per byte), a decoded character, or raw \bin data. */
export type RtfItem = RtfGroup | { w: string; p: number | null } | { t: string } | { u: string } | { bin: string };

export const isGroup = (i: RtfItem): i is RtfGroup => 'items' in i;
export const isWord = (i: RtfItem): i is { w: string; p: number | null } => 'w' in i;

const WORD = /([a-zA-Z]+)(-?\d+)? ?/y;

/** RTF source (one char per byte) → its tree of groups. Unclosed groups are tolerated. */
export function readRtf(rtf: string): RtfGroup {
  const root: RtfGroup = { items: [] };
  const stack: { group: RtfGroup; uc: number }[] = [{ group: root, uc: 1 }];
  let top = stack[0];
  /** Characters still to drop: the plain fallback written after each \u. */
  let skip = 0;
  let text: string[] = [];
  const flush = () => {
    if (text.length) top.group.items.push({ t: text.join('') });
    text = [];
  };
  const add = (item: RtfItem) => {
    flush();
    top.group.items.push(item);
  };
  const byte = (c: string) => {
    if (skip > 0) skip -= 1;
    else text.push(c);
  };
  const n = rtf.length;
  let i = 0;
  while (i < n) {
    const c = rtf[i];
    if (c === '{') {
      skip = 0;
      const group: RtfGroup = { items: [] };
      add(group);
      top = { group, uc: top.uc };
      stack.push(top);
      i += 1;
    } else if (c === '}') {
      skip = 0;
      flush();
      if (stack.length > 1) stack.pop();
      top = stack[stack.length - 1];
      i += 1;
    } else if (c === '\r' || c === '\n' || c === '\0') i += 1;
    else if (c !== '\\') {
      if (skip > 0) {
        byte(c);
        i += 1;
        continue;
      }
      // A stretch of plain text (pictures are megabytes of it).
      let end = i + 1;
      while (end < n) {
        const k = rtf.charCodeAt(end);
        if (k === 92 || k === 123 || k === 125 || k === 10 || k === 13 || k === 0) break;
        end += 1;
      }
      text.push(rtf.slice(i, end));
      i = end;
    } else {
      const next = rtf[i + 1];
      if (next === "'") {
        const code = parseInt(rtf.slice(i + 2, i + 4), 16);
        if (!Number.isNaN(code)) byte(String.fromCharCode(code));
        i += 4;
        continue;
      }
      if (next === '\\' || next === '{' || next === '}') {
        byte(next);
        i += 2;
        continue;
      }
      WORD.lastIndex = i + 1;
      const m = WORD.exec(rtf);
      if (!m) {
        skip = 0;
        if (next === '~') add({ u: '\u00a0' });
        else if (next === '_') add({ u: '\u2011' });
        else if (next === '*') add({ w: '*', p: null });
        else if (next === '\n' || next === '\r') add({ w: 'par', p: null });
        else if (next === '\t') add({ w: 'tab', p: null });
        i += 2;
        continue;
      }
      i = WORD.lastIndex;
      const p = m[2] === undefined ? null : Number(m[2]);
      skip = 0;
      if (m[1] === 'u' && p !== null) {
        add({ u: String.fromCharCode(p < 0 ? p + 65536 : p) });
        skip = top.uc;
      } else if (m[1] === 'uc') top.uc = p ?? 1;
      else if (m[1] === 'bin') {
        add({ bin: rtf.slice(i, i + (p ?? 0)) });
        i += p ?? 0;
      } else add({ w: m[1], p });
    }
  }
  flush();
  return root;
}

/** The first control word of a group, past \*. */
export function destination(g: RtfGroup): { name: string; star: boolean } {
  let star = false;
  for (const i of g.items) {
    if (!isWord(i)) break;
    if (i.w === '*') star = true;
    else return { name: i.w, star };
  }
  return { name: '', star };
}

export const groups = (g: RtfGroup, name: string) => g.items.filter((i): i is RtfGroup => isGroup(i) && destination(i).name === name);

/** All the plain text inside a group. */
export function plainText(g: RtfGroup): string {
  return g.items.map((i) => (isGroup(i) ? plainText(i) : 't' in i ? i.t : 'u' in i ? i.u : '')).join('');
}

export const wordOf = (g: RtfGroup, name: string): number | null | undefined => {
  const i = g.items.find((x) => isWord(x) && x.w === name);
  return i && isWord(i) ? i.p : undefined;
};

/* ------------------------------------------------------------------ code pages */

const CP1252 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
/** Windows Cyrillic, 0x80–0xBF (0xC0 up is А–я in order). */
const CP1251 = 'ЂЃ‚ѓ„…†‡€‰Љ‹ЊЌЋЏђ‘’“”•–—\u0098™љ›њќћџ\u00a0ЎўЈ¤Ґ¦§Ё©Є«¬\u00ad®Ї°±Ііґµ¶·ё№є»јЅѕї';

const CHARSET_CP: Record<number, number> = { 0: 1252, 77: 10000, 128: 932, 129: 949, 134: 936, 136: 950, 161: 1253, 162: 1254, 163: 1258, 177: 1255, 178: 1256, 186: 1257, 204: 1251, 222: 874, 238: 1250, 255: 437 };
export const charsetPage = (charset: number | null | undefined, fallback: number) => CHARSET_CP[charset ?? 1] ?? fallback;

const LABEL: Record<number, string> = { 932: 'shift_jis', 936: 'gbk', 949: 'euc-kr', 950: 'big5', 10000: 'macintosh', 65001: 'utf-8', 866: 'ibm866', 874: 'windows-874' };
const decoders = new Map<number, TextDecoder | null>();

/** Bytes (one char each) in a Windows code page → text. */
export function decodeBytes(text: string, page: number): string {
  if (!/[\x80-\xff]/.test(text)) return text;
  if (page !== 1252 && !decoders.has(page)) {
    let d: TextDecoder | null = null;
    try {
      // Browsers know every Windows code page; the phone's engine may only know UTF-8.
      d = new TextDecoder(LABEL[page] ?? `windows-${page}`);
    } catch {
      d = null;
    }
    decoders.set(page, d);
  }
  const d = decoders.get(page);
  if (d) return d.decode(Uint8Array.from(text, (c) => c.charCodeAt(0)));
  return text.replace(/[\x80-\xff]/g, (c) => {
    const k = c.charCodeAt(0);
    if (page === 1251) return k >= 0xc0 ? String.fromCharCode(0x410 + k - 0xc0) : CP1251[k - 0x80];
    if (page === 874 && k > 0xa0) return String.fromCharCode(0xe00 + k - 0xa0);
    return k < 0xa0 ? CP1252[k - 0x80] : c;
  });
}

const GREEK = 'ΑΒΧΔΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ';
const GREEK_SMALL = 'αβχδεφγηιϕκλμνοπθρστυϖωξψζ';
const SYMBOL: Record<number, string> = { 0x22: '∀', 0x24: '∃', 0x27: '∋', 0x2d: '−', 0x40: '≅', 0x5c: '∴', 0x5e: '⊥', 0x7e: '∼', 0xa2: '′', 0xa3: '≤', 0xa5: '∞', 0xab: '↔', 0xac: '←', 0xad: '↑', 0xae: '→', 0xaf: '↓', 0xb0: '°', 0xb1: '±', 0xb2: '″', 0xb3: '≥', 0xb4: '×', 0xb5: '∝', 0xb6: '∂', 0xb7: '•', 0xb8: '÷', 0xb9: '≠', 0xba: '≡', 0xbb: '≈', 0xbc: '…', 0xc5: '⊕', 0xc6: '∅', 0xc7: '∩', 0xc8: '∪', 0xce: '∈', 0xcf: '∉', 0xd0: '∠', 0xd5: '∏', 0xd6: '√', 0xd7: '⋅', 0xd8: '¬', 0xd9: '∧', 0xda: '∨', 0xdb: '⇔', 0xdc: '⇐', 0xdd: '⇑', 0xde: '⇒', 0xdf: '⇓', 0xe5: '∑', 0xf2: '∫' };

export const isSymbolFont = (font: string | undefined) => /^(symbol|wingdings|webdings|zapf ?dingbats)/i.test(font ?? '');

/** Text set in Symbol or Wingdings: Greek and maths as real characters, the rest left to the engine's own table. */
export function symbolText(text: string, font: string): string {
  const greek = /^symbol/i.test(font);
  return Array.from(text, (c) => {
    const code = c.charCodeAt(0);
    if (code > 0xff && (code < 0xf000 || code > 0xf0ff)) return c;
    const k = code & 0xff;
    if (k <= 0x20) return c;
    if (!greek) return String.fromCharCode(0xf000 + k);
    if (k >= 0x41 && k <= 0x5a) return GREEK[k - 0x41];
    if (k >= 0x61 && k <= 0x7a) return GREEK_SMALL[k - 0x61];
    return SYMBOL[k] ?? (k < 0x7f ? String.fromCharCode(k) : '•');
  }).join('');
}
