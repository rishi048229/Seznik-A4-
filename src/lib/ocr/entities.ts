import type { EntityKind, OcrDoc, OcrEntity } from './types';

/*
 * "Other things" on the page: phone numbers, emails, links, dates, ₹ amounts and Indian codes
 * (GSTIN, PAN, IFSC, PIN code). Regex based, so treat them as suggestions to check.
 */

type Rule = { kind: EntityKind; re: RegExp; make: (match: RegExpExecArray) => Omit<OcrEntity, 'kind' | 'text'> | null };

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

function isoDate(year: number, month: number, day: number) {
  if (year < 100) year += year >= 70 ? 1900 : 2000;
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** GSTIN check character (mod-36 Luhn variant used by GSTN). */
export function gstinValid(gstin: string) {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (!/^[0-9A-Z]{15}$/.test(gstin)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const value = chars.indexOf(gstin[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(value / 36) + (value % 36);
  }
  return chars[(36 - (sum % 36)) % 36] === gstin[14];
}

const TO_DIGIT: Record<string, string> = { O: '0', D: '0', Q: '0', I: '1', L: '1', Z: '2', S: '5', B: '8', G: '6', T: '7' };
const TO_LETTER: Record<string, string> = { '0': 'O', '1': 'I', '2': 'Z', '5': 'S', '8': 'B', '6': 'G', '7': 'T', '4': 'A' };
const GSTIN_SHAPE = /^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/;

/**
 * Undo common OCR mix-ups (O/0, I/1, Z/2, S/5, B/8…) by what each GSTIN position must be.
 * Only trusted when the check digit then matches.
 */
export function repairGstin(raw: string) {
  const shape = 'ddaaaaaddddaxZx';
  const fixed = [...raw.toUpperCase()]
    .map((char, index) => {
      const want = shape[index];
      if (want === 'd') return TO_DIGIT[char] ?? char;
      if (want === 'a') return TO_LETTER[char] ?? char;
      if (want === 'Z') return char === '2' ? 'Z' : char;
      return char;
    })
    .join('');
  if (fixed.length === 15) return GSTIN_SHAPE.test(fixed) && gstinValid(fixed) ? fixed : null;
  if (fixed.length !== 16) return null;
  // One stray character read in (a speck, a doubled letter): accept only if exactly one removal verifies.
  const found = new Set<string>();
  for (let index = 0; index < raw.length; index += 1) {
    const shorter = repairGstin(raw.slice(0, index) + raw.slice(index + 1));
    if (shorter) found.add(shorter);
  }
  return found.size === 1 ? [...found][0] : null;
}

const RULES: Rule[] = [
  {
    kind: 'email',
    re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
    make: (m) => ({ value: m[0].toLowerCase(), href: `mailto:${m[0]}` }),
  },
  {
    kind: 'url',
    re: /\b(?:https?:\/\/|www\.)[^\s<>"'()]+|\b[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|in|org|net|co\.in|gov\.in|edu|io|app|info|shop|store)\b(?:\/[^\s<>"'()]*)?/gi,
    make: (m) => {
      const value = m[0].replace(/[.,;:]+$/, '');
      return { value, href: /^https?:/i.test(value) ? value : `https://${value}` };
    },
  },
  {
    kind: 'gstin',
    re: /\b[0-9A-Z]{15,16}\b/g,
    make: (m) => {
      if (GSTIN_SHAPE.test(m[0])) {
        const verified = gstinValid(m[0]);
        return { value: verified ? m[0] : (repairGstin(m[0]) ?? m[0]), verified: verified || repairGstin(m[0]) !== null };
      }
      const repaired = repairGstin(m[0]);
      return repaired ? { value: repaired, verified: true } : null;
    },
  },
  // The fifth IFSC character is always zero; OCR often reads it as the letter O.
  { kind: 'ifsc', re: /\b[A-Z]{4}[0O][A-Z0-9]{6}\b/g, make: (m) => ({ value: `${m[0].slice(0, 4)}0${m[0].slice(5)}` }) },
  { kind: 'pan', re: /\b[A-Z]{3}[PCHABGJLFT][A-Z]\d{4}[A-Z]\b/g, make: (m) => ({ value: m[0] }) },
  {
    kind: 'amount',
    re: /(?:₹|\bRs\.?|\bINR|रु\.?)\s?(\d{1,3}(?:,\d{2,3})+|\d+)(\.\d{1,2})?(?:\s?\/-)?|\b(\d{1,3}(?:,\d{2,3})+|\d+)(\.\d{1,2})?\s?(?:\/-|rupees\b)/gi,
    make: (m) => {
      const whole = m[1] ?? m[3];
      const fraction = m[2] ?? m[4] ?? '';
      const value = Number(`${whole.replaceAll(',', '')}${fraction}`);
      return Number.isFinite(value) ? { value: String(value) } : null;
    },
  },
  {
    kind: 'date',
    re: /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b|\b(\d{4})-(\d{1,2})-(\d{1,2})\b|\b(\d{1,2})(?:st|nd|rd|th)?[\s-]+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)[a-z]*\.?,?[\s-]+(\d{4}|\d{2})\b|\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi,
    make: (m) => {
      let iso: string | null = null;
      if (m[1]) iso = isoDate(Number(m[3]), Number(m[2]), Number(m[1])); // Indian order: day first
      else if (m[4]) iso = isoDate(Number(m[4]), Number(m[5]), Number(m[6]));
      else if (m[7]) iso = isoDate(Number(m[9]), MONTHS[m[8].toLowerCase().slice(0, 3)], Number(m[7]));
      else if (m[10]) iso = isoDate(Number(m[12]), MONTHS[m[10].toLowerCase().slice(0, 3)], Number(m[11]));
      return iso ? { value: iso } : null;
    },
  },
  {
    kind: 'phone',
    // Indian mobiles (+91 / 0 optional) and landlines with an STD code; never part of a longer number.
    re: /(?<![\d+])(?:(?:\+|00)91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)|(?<![\d+])(?:\+|00)91[\s-]?\d{2,4}[\s-]?\d{6,8}(?!\d)|(?<!\d)0\d{2,4}[\s-]\d{6,8}(?!\d)|(?<![\d+])\+(?!91)\d{1,3}[\s-]?\d{3,4}[\s-]?\d{3,4}[\s-]?\d{0,4}(?!\d)/g,
    make: (m) => {
      const digits = m[0].replace(/[^\d+]/g, '');
      const bare = digits.replace(/^\+/, '');
      if (bare.length < 10 || bare.length > 14) return null;
      return { value: digits, href: `tel:${digits}` };
    },
  },
  {
    kind: 'pin',
    re: /(?:\b(?:pin|pincode|pin code|postal code|zip|पिन)\s*(?:code)?\s*[:.-]?\s*)([1-9]\d{2}\s?\d{3})\b|\b[A-Za-z]{3,}\s?[-–,]\s?([1-9]\d{2}\s?\d{3})\b(?!\s*\d)/giu,
    make: (m) => ({ value: (m[1] ?? m[2]).replace(/\s/g, '') }),
  },
];

/** Every entity in a piece of text, in order. Earlier rules win where matches overlap. */
export function findEntities(text: string, blockId?: string): OcrEntity[] {
  const taken: [number, number][] = [];
  const found: (OcrEntity & { at: number })[] = [];
  for (const rule of RULES) {
    rule.re.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.re.exec(text))) {
      let start = match.index;
      let end = start + match[0].length;
      // For PIN codes, only the number itself is the entity.
      const groupText = rule.kind === 'pin' ? (match[1] ?? match[2]) : null;
      if (groupText) {
        start = start + match[0].lastIndexOf(groupText);
        end = start + groupText.length;
      }
      if (taken.some(([a, b]) => start < b && end > a)) continue;
      const made = rule.make(match);
      if (!made) continue;
      taken.push([start, end]);
      found.push({ kind: rule.kind, text: text.slice(start, end).trim(), ...made, blockId, at: start });
    }
  }
  return found.sort((a, b) => a.at - b.at).map(({ at: _at, ...entity }) => entity);
}

/** Entities across a document, one per distinct value, tagged with the block they came from. */
export function docEntities(doc: OcrDoc): OcrEntity[] {
  const seen = new Set<string>();
  const out: OcrEntity[] = [];
  for (const block of doc.blocks) {
    const texts =
      block.kind === 'table'
        ? block.rows.map((row) => row.join('  '))
        : block.kind === 'list'
          ? block.items
          : block.kind === 'field'
            ? [`${block.label}: ${block.value}`]
            : [block.text];
    for (const text of texts) {
      for (const entity of findEntities(text, block.id)) {
        const key = `${entity.kind}:${entity.value}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(entity);
      }
    }
  }
  return out;
}

export const ENTITY_LABELS: Record<EntityKind, string> = {
  phone: 'Phone',
  email: 'Email',
  url: 'Link',
  date: 'Date',
  amount: 'Amount',
  gstin: 'GSTIN',
  pan: 'PAN',
  ifsc: 'IFSC',
  pin: 'PIN code',
};

/** "₹1,23,456.50" in Indian grouping for an amount entity's value. */
export function formatRupees(value: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return value;
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: amount % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
}
