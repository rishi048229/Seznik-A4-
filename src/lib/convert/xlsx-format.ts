/**
 * Excel number formats → text, the way Excel in India shows them: currency signs at the left edge of the cell
 * (accounting formats), colours such as [Red], lakh grouping, percentages and dates. SheetJS' own formatter
 * (SSF) writes each section; this file picks the section and handles what SSF leaves out.
 */

type Ssf = { format: (code: string | number, value: unknown, options?: { date1904?: boolean }) => string; is_date: (code: string) => boolean };

/** `left` is the part an accounting format keeps at the left edge (the currency sign). */
export type Formatted = { text: string; left?: string; color?: string };

const COLORS: Record<string, string> = { red: '#ff0000', blue: '#0000ff', green: '#00b050', black: '#000000', white: '#ffffff', yellow: '#ffff00', magenta: '#ff00ff', cyan: '#00b0f0' };
const FILL = '\u0001';

type Section = { body: string; color?: string; test?: (v: number) => boolean; lakh: boolean };

const outside = (code: string) => code.replace(/"[^"]*"|\\./g, '');
const INDIAN = /₹|\bRs\b|-4009\]|-4000439\]|-439\]|-hi-IN\]|-en-IN\]/i;
/** A format written for India: the rupee sign, an Indian locale, or lakh places. */
export const isIndianFormat = (code: string) => INDIAN.test(code) || /[#0?],[#0?]{2},[#0?]/.test(outside(code)) || /##\\?,##\\?,##/.test(code);

/** Excel groups digits the way the computer's region does: in India, every "#,##0" shows lakhs. */
export function inIndia() {
  try {
    const { locale, timeZone } = Intl.DateTimeFormat().resolvedOptions();
    return /-IN\b/.test(locale) || /^Asia\/(Kolkata|Calcutta)$/.test(timeZone);
  } catch {
    return false;
  }
}

function splitSections(code: string): string[] {
  const out: string[] = [''];
  for (let i = 0; i < code.length; i += 1) {
    const c = code[i];
    if (c === '"' || c === '[') {
      const end = code.indexOf(c === '"' ? '"' : ']', i + 1);
      const stop = end < 0 ? code.length - 1 : end;
      out[out.length - 1] += code.slice(i, stop + 1);
      i = stop;
    } else if (c === '\\' || c === '_' || c === '*') {
      out[out.length - 1] += code.slice(i, i + 2);
      i += 1;
    } else if (c === ';') out.push('');
    else out[out.length - 1] += c;
  }
  return out;
}

function section(raw: string, indianBook: boolean): Section {
  let color: string | undefined;
  let test: Section['test'];
  let body = raw.replace(/\[(red|blue|green|black|white|yellow|magenta|cyan|color\s*\d+)\]/gi, (_, name: string) => {
    color = COLORS[name.toLowerCase()];
    return '';
  });
  body = body.replace(/\[\s*(<=|>=|<>|<|>|=)\s*(-?[\d.]+)\s*\]/, (_, op: string, n: string) => {
    const k = Number(n);
    test = (v) => (op === '<' ? v < k : op === '>' ? v > k : op === '<=' ? v <= k : op === '>=' ? v >= k : op === '=' ? v === k : v !== k);
    return '';
  });
  // "* " fills the cell with spaces: what stands before it stays at the left edge.
  body = body.replace(/("[^"]*"|\\.|_.)|\*(.)/g, (_, keep: string | undefined) => keep ?? `"${FILL}"`);
  const grouped = /[#0?],[#0?]/.test(outside(body));
  const foreign = /[$€£¥]/.test(body.replace(/\[\$/g, '['));
  const lakh = grouped && (isIndianFormat(raw) || (indianBook && !foreign));
  if (lakh) body = body.replace(/[#0?](?:[#0?]*,)+(?=[#0?])/g, '#,').replace(/#,([#0?]{1,2})(?![#0?])/g, (_, d: string) => `#,${d.padStart(3, '#')}`);
  return { body, color, test, lakh };
}

/** 1,234,567.00 → 12,34,567.00 */
function lakhs(text: string) {
  return text.replace(/\d{1,3}(?:,\d{3})+/, (m) => {
    const digits = m.replace(/,/g, '');
    return `${digits.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',')},${digits.slice(-3)}`;
  });
}

export function numberFormatter(ssf: unknown, options: { date1904: boolean; indian: boolean }) {
  const lib = ssf as Ssf;
  const cache = new Map<string, Section[]>();
  const run = (code: string, value: unknown) => {
    try {
      return lib.format(code, value, { date1904: options.date1904 });
    } catch {
      return String(value);
    }
  };
  return {
    isDate: (code: string) => lib.is_date(code),
    general: (v: number) => run('General', v),
    /** Text cells: only formats that add words around "@" change anything. */
    text(value: string, code: string) {
      if (code === '@' || !code.includes('@')) return value;
      const own = splitSections(code).find((s) => s.includes('@')) ?? '@';
      return run(own.replace(/_./g, '').replace(/\*./g, '').trim(), value);
    },
    number(value: number, code: string): Formatted {
      if (!code || /^general$/i.test(code)) return { text: run('General', value) };
      let parts = cache.get(code);
      if (!parts) cache.set(code, (parts = splitSections(code).map((s) => section(s, options.indian))));
      let pick = parts[0];
      let v = value;
      if (parts.some((p) => p.test)) {
        pick = parts.find((p) => p.test?.(value)) ?? parts.find((p, i) => !p.test && (i > 0 || parts!.length === 1)) ?? parts[parts.length - 1];
        if (value < 0 && pick === parts[1] && !pick.test) v = -value;
      } else if (value < 0 && parts.length > 1) {
        pick = parts[1];
        v = -value;
      } else if (value === 0 && parts.length > 2) pick = parts[2];
      if (!pick.body) return { text: '' };
      let text = /^\s*general\s*$/i.test(pick.body) ? run('General', v) : run(pick.body, v);
      if (pick.lakh) text = lakhs(text);
      const at = text.indexOf(FILL);
      return at < 0 ? { text, color: pick.color } : { left: text.slice(0, at).trim(), text: text.slice(at + 1).split(FILL).join(''), color: pick.color };
    },
  };
}

export type NumberFormatter = ReturnType<typeof numberFormatter>;

/* ------------------------------------------------------------------ text widths */

/** Calibri advance widths in 1/1000 em (other fonts are scaled from these). */
const WIDTHS: Record<string, number> = {
  ' ': 226, '!': 326, '"': 401, '#': 498, '%': 715, '&': 682, "'": 221, '(': 303, ')': 303, '*': 498, ',': 250, '-': 306, '.': 252, '/': 386, ':': 268, ';': 268, '@': 894, _: 498, '|': 460,
  a: 479, b: 525, c: 423, d: 525, e: 498, f: 305, g: 471, h: 525, i: 229, j: 239, k: 455, l: 229, m: 799, n: 525, o: 527, p: 525, q: 525, r: 349, s: 391, t: 335, u: 525, v: 452, w: 715, x: 433, y: 453, z: 395,
  A: 579, B: 544, C: 533, D: 615, E: 488, F: 459, G: 631, H: 623, I: 252, J: 319, K: 520, L: 420, M: 855, N: 646, O: 662, P: 517, Q: 673, R: 543, S: 459, T: 487, U: 642, V: 567, W: 890, X: 519, Y: 487, Z: 468,
};

function fontFactor(name: string) {
  if (/verdana/i.test(name)) return 1.25;
  if (/arial narrow/i.test(name)) return 0.92;
  if (/arial|helvetica|segoe|tahoma|roboto|inter|georgia|trebuchet|aptos(?! narrow)/i.test(name)) return 1.12;
  if (/cambria|times|garamond/i.test(name)) return 1.02;
  return 1;
}

/** Width of one line of text, in points. An estimate: the phone's fonts are not Excel's. */
export function textWidth(text: string, sizePt: number, font: string, bold: boolean) {
  if (/cour|consol|mono/i.test(font)) return text.length * 0.6 * sizePt;
  let w = 0;
  for (const c of text) w += WIDTHS[c] ?? (c >= '\u2e80' ? 1000 : 507);
  return (w / 1000) * sizePt * fontFactor(font) * (bold ? 1.04 : 1);
}
