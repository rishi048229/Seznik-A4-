/**
 * "Fill from a list": one design and a list (Excel, CSV or rows pasted from a sheet) make one page for every row,
 * each with its own name, class, date… A column takes the place of a whole text, of a part of it ("certify that
 * *Riya Sharma* of Class *8*"), or of what a QR code or barcode says.
 *
 * Pure: the phone and the website measure text, draw and save in their own way (bulk-run.ts, lib/bulk-pages.ts).
 * The list is never saved or sent anywhere.
 */
import type { SheetBook } from '../convert/documents';
import { printableBox } from '@/lib/documents/html';

import { codeIssue } from './code';
import { makeText } from './factory';
import { PT_MM } from './fonts';
import { furnitureEls } from './furniture';
import { defaultPrintOptions, marginFor, type ExportOptions } from './html';
import { horizontalRules, textOnRule } from './my-details';
import { layoutOnSheet } from './sheet-layout';
import type { CodeEl, Doc, El, Page, TextEl } from './types';

/** Rows a Starter account can print; the whole flow works with them. */
export const FREE_ROWS = 3;
/** More rows than this are left out (and said so). */
export const MAX_ROWS = 2000;
const MAX_COLUMNS = 60;

/* ------------------------------------------------------------------ the list */

export type ListTable = {
  /** One per column; never empty ("Column C" when the sheet has no heading there). */
  headings: string[];
  rows: string[][];
  /** Rows of the sheet that were left out because of MAX_ROWS. */
  cut: number;
};

/** The bytes of a .csv or .txt as text: UTF-8, Excel's "Unicode text" (UTF-16), or the old Windows letters. */
export function decodeText(bytes: Uint8Array): string {
  const le = bytes[0] === 0xff && bytes[1] === 0xfe;
  const be = bytes[0] === 0xfe && bytes[1] === 0xff;
  if (le || be) {
    const out: string[] = [];
    for (let i = 2; i + 1 < bytes.length; i += 2) out.push(String.fromCharCode(le ? bytes[i] | (bytes[i + 1] << 8) : (bytes[i] << 8) | bytes[i + 1]));
    return out.join('');
  }
  const text = new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, '');
  if (!text.includes('\uFFFD')) return text;
  const windows: Record<number, string> = { 0x80: '€', 0x85: '…', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—' };
  const out: string[] = [];
  for (const byte of bytes) out.push(windows[byte] ?? String.fromCharCode(byte));
  return out.join('');
}

/** Rows copied from a sheet (tabs) or a CSV (commas or semicolons; "quoted, text" too). Values stay exactly as written. */
export function parseDelimited(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const first = source.split('\n').find((line) => line.trim()) ?? '';
  const count = (mark: string) => first.replace(/"[^"]*"/g, '').split(mark).length;
  const mark = count('\t') > 1 ? '\t' : count(';') > count(',') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < source.length; i += 1) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (source[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === mark) {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return tidyGrid(rows);
}

/** Cells trimmed, empty rows and empty columns left out. */
function tidyGrid(rows: string[][]): string[][] {
  const kept = rows.map((row) => row.slice(0, 200).map((cell) => cell.replace(/\u00A0/g, ' ').trim())).filter((row) => row.some(Boolean));
  const width = kept.reduce((most, row) => Math.max(most, row.length), 0);
  const used = Array.from({ length: width }, (_, c) => c).filter((c) => kept.some((row) => row[c]));
  return kept.map((row) => used.slice(0, MAX_COLUMNS).map((c) => row[c] ?? ''));
}

/**
 * One sheet of a workbook as text, each cell the way Excel shows it. The one exception: long numbers in the General
 * format (a 12-digit Aadhaar number) keep their digits instead of Excel's 1.23457E+11.
 */
export function sheetGrid(book: SheetBook, name: string): string[][] {
  const sheet = book.rich?.sheets.find((s) => s.name === name);
  if (!sheet) return tidyGrid(book.read(name));
  if (!sheet.used) return [];
  const width = Math.min(200, sheet.used.c2 + 1);
  const rows: string[][] = [];
  for (const row of sheet.rows) {
    if (!row) continue;
    rows.push(
      Array.from({ length: width }, (_, c) => {
        const cell = row[c];
        if (!cell) return '';
        if (cell.general && cell.num !== undefined && Number.isSafeInteger(cell.num)) return String(cell.num);
        return `${cell.left ?? ''}${cell.text}`;
      })
    );
  }
  return tidyGrid(rows);
}

/** An opened list: its sheets, and the cells of one of them. */
export type ListFile = { sheets: string[]; grid: (sheet: string) => string[][] };

/** Opens an Excel or CSV file by what is in it, not by its name (many ".xls" downloads are CSV or web pages). */
export async function openList(bytes: Uint8Array): Promise<ListFile> {
  const workbook = (bytes[0] === 0x50 && bytes[1] === 0x4b) || (bytes[0] === 0xd0 && bytes[1] === 0xcf);
  const text = workbook ? '' : decodeText(bytes);
  if (!workbook && !/^\s*</.test(text)) return { sheets: ['List'], grid: () => parseDelimited(text) };
  const { readSheetBook } = await import('../convert/documents');
  const book = await readSheetBook({ bytes });
  // Only the sheets that have something in them.
  const sheets = book.names.filter((name) => book.rich?.sheets.find((s) => s.name === name)?.used !== null && sheetGrid(book, name).length > 0);
  return { sheets, grid: (sheet) => sheetGrid(book, sheet) };
}

/** Which row holds the headings (0-based), or -1 when the list starts straight away with names. */
export function guessHeadingRow(grid: string[][]): number {
  const width = grid[0]?.length ?? 0;
  for (let r = 0; r < Math.min(grid.length, 8); r += 1) {
    const cells = grid[r].filter(Boolean);
    // A title over the table ("Class 8 result") fills one cell only.
    if (cells.length < Math.min(2, width)) continue;
    if (cells.some((cell) => kindOf(cell))) return r;
    const wordy = cells.every((cell) => !/^[\d\s./:,%+-]+$/.test(cell) && cell.length <= 40);
    const below = grid[r + 1];
    if (wordy && below?.some((cell) => /\d/.test(cell))) return r;
    return -1;
  }
  return width === 1 && grid[0] && kindOf(grid[0][0]) ? 0 : -1;
}

const letter = (c: number): string => (c < 26 ? String.fromCharCode(65 + c) : `${letter(Math.floor(c / 26) - 1)}${letter(c % 26)}`);

export function makeTable(grid: string[][], headingRow: number): ListTable {
  const width = grid[0]?.length ?? 0;
  const seen = new Map<string, number>();
  const headings = Array.from({ length: width }, (_, c) => {
    const text = (headingRow >= 0 ? (grid[headingRow]?.[c] ?? '') : '').replace(/\s+/g, ' ').trim() || `Column ${letter(c)}`;
    const times = (seen.get(text) ?? 0) + 1;
    seen.set(text, times);
    return times > 1 ? `${text} (${times})` : text;
  });
  const rows = grid.slice(headingRow + 1);
  return { headings, rows: rows.slice(0, MAX_ROWS), cut: Math.max(0, rows.length - MAX_ROWS) };
}

/* ------------------------------------------------------------------ places on the design */

/** A column takes the place of `start`…`end` of a text, or of everything an element says (`whole`). */
export type Slot = { id: string; page: number; elId: string; start: number; end: number; whole: boolean; col: number };

export type Token = { start: number; end: number; text: string };

const PLACEHOLDER = /\{\{\s*([^{}\n]{1,40}?)\s*\}\}|\{\s*([^{}\n]{1,40}?)\s*\}|<<\s*([^<>\n]{1,40}?)\s*>>|«\s*([^«»\n]{1,40}?)\s*»|\[\s*([^[\]\n]{1,40}?)\s*\]/g;

function placeholders(text: string): (Token & { name: string })[] {
  return [...text.matchAll(PLACEHOLDER)].map((m) => ({ start: m.index, end: m.index + m[0].length, text: m[0], name: m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5] ?? '' }));
}

const EDGE = '"\'“”‘’()[]<>.,;:!?·|*।–—-/';

/** The words of a text that can be picked, without the commas and full stops around them. "{Name}" and "____" are one word. */
export function tokensOf(text: string): Token[] {
  const marks = placeholders(text);
  const out: Token[] = marks.map(({ start, end, text: t }) => ({ start, end, text: t }));
  for (const m of text.matchAll(/\S+/g)) {
    let start = m.index;
    let end = start + m[0].length;
    if (marks.some((p) => start < p.end && end > p.start)) continue;
    while (start < end && EDGE.includes(text[start])) start += 1;
    while (end > start && EDGE.includes(text[end - 1])) end -= 1;
    if (end > start) out.push({ start, end, text: text.slice(start, end) });
  }
  return out.sort((a, b) => a.start - b.start);
}

const BLANK = /^[_.…\s/–—-]*_[_.…\s/\d–—-]*$/;
const isBlank = (text: string) => BLANK.test(text);

/** The id given to the empty text put on a blank line. */
const BLANK_ID = 'bulk-blank-';
export const isBlankLine = (id: string) => id.startsWith(BLANK_ID);

/**
 * Blank lines to fill ("Name" and then a ruled line) have no text of their own: each gets an empty one, so it can be
 * picked like any other. An empty text prints nothing.
 */
export function withBlankLines(doc: Doc): Doc {
  let changed = false;
  const pages = doc.pages.map((page) => {
    const rules = horizontalRules(page.elements);
    const added: TextEl[] = [];
    for (const el of page.elements) {
      if (el.type !== 'text' || !el.text.trim() || el.text.length > 40 || el.rot) continue;
      const bottom = el.y + el.h;
      const rule = rules.find((r) => Math.abs(r.y - bottom) < 4 && r.x >= el.x - 1 && r.x <= el.x + el.w + 8 && r.w >= 8);
      // Words standing over the line are the sample itself ("Name" on a certificate), not a label before it.
      const words = el.text.length * el.size * PT_MM * 0.5;
      const from = el.align === 'center' ? el.x + (el.w - words) / 2 : el.align === 'right' ? el.x + el.w - words : el.x;
      if (rule && (rule.y < el.y + el.h * 0.4 || from + words > rule.x + 3)) continue;
      if (!rule || textOnRule([...page.elements, ...added], rule)) continue;
      const size = Math.min(el.size, 14);
      const h = size * PT_MM * 1.2;
      added.push({ ...makeText({ text: '', x: rule.x + 1.5, y: rule.y - h - 0.4, w: Math.max(6, rule.w - 3), h, size, color: '#000000', font: el.font }), id: `${BLANK_ID}${el.id}` });
    }
    if (!added.length) return page;
    changed = true;
    return { ...page, elements: [...page.elements, ...added] };
  });
  return changed ? { ...doc, pages } : doc;
}

/** Texts and codes a column can fill. */
export function canFill(el: El): el is TextEl | CodeEl {
  return el.type === 'code' || (el.type === 'text' && (el.text.trim() !== '' || isBlankLine(el.id)));
}

export const contentOf = (el: TextEl | CodeEl) => (el.type === 'code' ? el.value : el.text);

export const slotId = (elId: string, start: number, whole: boolean) => `${elId}:${whole ? 'all' : start}`;

/** Adds or changes a slot; anything it covers is replaced. */
export function putSlot(slots: Slot[], slot: Omit<Slot, 'id'>): Slot[] {
  const next = { ...slot, id: slotId(slot.elId, slot.start, slot.whole) };
  return [...slots.filter((s) => s.elId !== slot.elId || (!s.whole && !slot.whole && (s.end <= slot.start || s.start >= slot.end))), next];
}

/** Slots that still belong to this design and list (kept from the last time the list was open). */
export function validSlots(doc: Doc, table: ListTable, slots: Slot[], texts: Record<string, string>): Slot[] {
  return slots.filter((s) => {
    const el = doc.pages[s.page]?.elements.find((e) => e.id === s.elId);
    return !!el && canFill(el) && contentOf(el) === texts[s.elId] && s.col < table.headings.length;
  });
}

/* ------------------------------------------------------------------ guessing what goes where */

const KINDS: Record<string, string[]> = {
  name: ['name', 'full name', 'your name', 'student', 'student name', 'name of student', 'name of the student', 'students name', 'participant', 'participant name', 'name of participant', 'recipient', 'recipient name', 'candidate', 'candidate name', 'name of candidate', 'employee', 'employee name', 'name of employee', 'member name', 'guest name', 'name of the pupil', 'pupil name', 'winner', 'winner name', 'person name', 'नाम', 'पूरा नाम', 'छात्र का नाम', 'विद्यार्थी का नाम', 'छात्र नाम', 'विद्यार्थी'],
  class: ['class', 'std', 'standard', 'class section', 'class sec', 'class and section', 'class course', 'कक्षा', 'वर्ग'],
  section: ['section', 'sec', 'div', 'division', 'अनुभाग'],
  roll: ['roll', 'roll no', 'roll number', 'r no', 'exam roll no', 'अनुक्रमांक', 'रोल नंबर', 'रोल नं'],
  admission: ['admission no', 'adm no', 'admission number', 'scholar no', 'gr no', 'enrolment no', 'enrollment no', 'registration no', 'reg no'],
  id: ['id', 'id no', 'id number', 'employee id', 'emp id', 'emp no', 'employee code', 'emp code', 'employee no', 'staff id', 'member id', 'card no', 'student id'],
  serial: ['s no', 'sr no', 'serial no', 'sl no', 'क्रमांक'],
  certificate: ['certificate no', 'certificate id', 'cert no', 'certificate number', 'प्रमाण पत्र संख्या'],
  father: ['father', 'father name', 'fathers name', 'name of father', 'fathers name mr', 's o', 'parent name', 'guardian name', 'पिता', 'पिता का नाम'],
  mother: ['mother', 'mother name', 'mothers name', 'माता', 'माता का नाम'],
  dob: ['dob', 'd o b', 'date of birth', 'birth date', 'born on', 'जन्म तिथि', 'जन्मतिथि'],
  date: ['date', 'dated', 'dt', 'issue date', 'date of issue', 'held on', 'event date', 'दिनांक', 'तारीख', 'तिथि'],
  valid: ['valid', 'valid till', 'valid upto', 'valid up to', 'validity', 'expiry', 'expiry date', 'best before'],
  phone: ['phone', 'phone no', 'phone number', 'mobile', 'mobile no', 'mobile number', 'mob', 'mob no', 'contact', 'contact no', 'contact number', 'मोबाइल', 'फोन', 'मोबाइल नंबर'],
  email: ['email', 'e mail', 'email id', 'e mail id'],
  address: ['address', 'residential address', 'पता'],
  designation: ['designation', 'post', 'job title', 'role', 'पद', 'पदनाम'],
  department: ['department', 'dept', 'branch', 'विभाग'],
  blood: ['blood group', 'blood', 'b group', 'रक्त समूह'],
  position: ['position', 'prize', 'rank', 'place secured', 'स्थान'],
  school: ['school', 'school name', 'college', 'institution', 'विद्यालय', 'स्कूल'],
  marks: ['marks', 'score', 'percentage', 'percent', 'अंक'],
  course: ['course', 'course title', 'course name', 'subject', 'विषय'],
  event: ['event', 'event name', 'competition', 'activity', 'प्रतियोगिता'],
  price: ['price', 'mrp', 'rate', 'मूल्य'],
  product: ['product', 'product name', 'item', 'item name'],
  code: ['barcode', 'bar code', 'ean', 'sku', 'item code', 'product code'],
  link: ['qr', 'qr code', 'url', 'link', 'website', 'verify link'],
};
/** These always have a figure in them, so a word next to the label is not the value. */
const FIGURES = new Set(['roll', 'admission', 'id', 'serial', 'certificate', 'dob', 'date', 'valid', 'phone', 'marks', 'price']);
/** "Full Name", "Designation": a design's own sample can be just the word. The others are labels. */
const SAMPLES = new Set(['name', 'class', 'designation', 'department', 'school', 'address', 'course', 'event', 'product', 'position', 'father', 'mother']);
const KIND_OF = new Map(Object.entries(KINDS).flatMap(([kind, words]) => words.map((word) => [word, kind] as const)));

/** Written out because the phone's JavaScript has no \p{…}: Latin letters, digits, Devanagari. */
const norm = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[^a-z0-9\u0900-\u097F]+/g, ' ')
    .trim();

function kindOf(label: string): string | null {
  const whole = KIND_OF.get(norm(label));
  if (whole) return whole;
  // "Designation / Class", "Name (in capitals)"
  for (const part of label.split(/[/|(]/)) {
    const kind = KIND_OF.get(norm(part));
    if (kind) return kind;
  }
  return null;
}

function sameLabel(a: string, b: string) {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const kind = kindOf(b);
  // "Designation / Class" takes either.
  return kind !== null && (kind === kindOf(a) || a.split(/[/|]/).some((part) => kindOf(part) === kind));
}

const TITLES = '(?:(?:Mr|Mrs|Ms|Miss|Master|Kumari|Km|Shri|Sri|Smt|Dr|Prof)\\.?\\s*(?:/\\s*)?)*';
/** The name in "This is to certify that Ms. Riya Sharma, D/o …", or the blank for it. */
const CUE = new RegExp(`\\b(?:certify|certifies|certified) that\\s+${TITLES}(_{3,}|[A-Z][\\w.’']*(?:\\s+[A-Z][\\w.’']*){0,3})|\\b(?:presented|awarded|given|goes) to\\s+${TITLES}(_{3,}|[A-Z][\\w.’']*(?:\\s+[A-Z][\\w.’']*){0,3})`);
const PERSON = /^(?:(?:Dr|Mr|Mrs|Ms|Miss|Smt|Shri|Sri|Prof|Adv|Master|Kumari)\.?\s+)?[A-Z][a-z’']+(?:[A-Z][a-z]+)?(?: +[A-Z][a-zA-Z’'.]*){1,3}$/;
const PERSON_HI = /^(श्री|श्रीमती|कुमारी|सुश्री)\s/;
const NOT_PERSON = /certificate|school|award|teacher|principal|academy|prize|seal|signature|photo|logo|head|manager|director|officer|name|class|college|university|road|street|nagar|day|event|title|course|company|centre|center|club|trust|department|office|valid|training|champion|training|group|clerk|guest|organi[sz]er|judge|time|star$|best|happy/i;
const CLASS_IN = /\b(?:Class|Std|Grade|Standard)\.?\s*:?\s*(_{2,}|[IVX]{1,5}\b(?:\s*[–-]\s*[A-H]\b)?|\d{1,2}(?:st|nd|rd|th)?(?:\s*[–-]?\s*[A-H]\b)?)/;
const ROLL_IN = /\bRoll\s*(?:No|Number)?\.?\s*:?\s*(_{2,}|[A-Z0-9/-]*\d[A-Z0-9/-]*)/i;
const DATE_IN = /_{2,}\s*\/\s*_{2,}\s*\/\s*(?:20)?_{2,}|\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b|\b\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*,?\s+\d{4}\b/;

/** "Label: value" inside a text: where the value is. Labels can also be set apart by two spaces ("Roll No.  21"). */
function inlineLabels(text: string): { label: string; start: number; end: number }[] {
  const out: { label: string; start: number; end: number }[] = [];
  let at = 0;
  for (const line of text.split('\n')) {
    let from = 0;
    for (const part of line.split(/(\s*·\s*|\s{3,})/)) {
      const m = /^(\s*([^:：_\n]{1,40}?)(?:\s*[:：]\s*|\s{2,}|\s+(?=_{3,})))(\S.*?)\s*$/.exec(part);
      if (m) out.push({ label: m[2], start: at + from + m[1].length, end: at + from + m[1].length + m[3].length });
      from += part.length;
    }
    at += line.length + 1;
  }
  return out;
}

type Candidate = { page: number; el: TextEl | CodeEl; start: number; end: number; whole: boolean; score: number };

function candidatesFor(doc: Doc, heading: string, values: Set<string>): Candidate[] {
  const kind = kindOf(heading);
  const out: Candidate[] = [];
  doc.pages.forEach((page, pageIndex) => {
    const texts = page.elements.filter((el): el is TextEl => el.type === 'text' && canFill(el));
    const add = (el: TextEl | CodeEl, start: number, end: number, score: number) => {
      const length = contentOf(el).length;
      if (end > start || length === 0) out.push({ page: pageIndex, el, start, end, whole: start === 0 && end === length, score });
    };
    for (const el of texts) {
      const { text } = el;
      for (const mark of placeholders(text)) if (sameLabel(mark.name, heading)) add(el, mark.start, mark.end, 200);
      const big = Math.min(el.size, 40);
      const trimmed = text.trim();
      if (trimmed && values.has(trimmed)) add(el, 0, text.length, 120);
      else if (trimmed && sameLabel(trimmed, heading)) {
        // A label ("Name") or the sample itself ("Student Name")? The sample is large; a label has its value next to it.
        const value = besideLabel(el, texts, kind);
        if (value) add(value, 0, value.text.length, 78);
        else if (!trimmed.endsWith(':') && (!kind || SAMPLES.has(kind))) add(el, 0, text.length, 50 + big);
      }
      for (const item of inlineLabels(text)) if (sameLabel(item.label, heading) && fits(text.slice(item.start, item.end), kind)) add(el, item.start, item.end, 85);
      if (kind === 'name') {
        const cue = CUE.exec(text);
        const name = cue?.[1] ?? cue?.[2];
        if (cue && name && !/^(I|He|She|We|The|This|It)$/.test(name)) {
          const start = cue.index + cue[0].length - name.length;
          add(el, start, start + name.replace(/[.,]+$/, '').length, 88);
        }
        if ((PERSON.test(trimmed) && !NOT_PERSON.test(trimmed)) || PERSON_HI.test(trimmed)) add(el, 0, text.length, 48 + big);
      }
      const found = kind === 'class' ? CLASS_IN.exec(text) : kind === 'roll' ? ROLL_IN.exec(text) : null;
      if (found) {
        // A column that says "Class 8" replaces "Class" too, or the page would read "Class Class 8".
        const spelled = [...values].some((value) => /^(class|std|grade|roll)/i.test(value));
        const end = found.index + found[0].length;
        add(el, spelled ? found.index : end - found[1].length, end, 70);
      }
      const date = kind === 'date' ? DATE_IN.exec(text) : null;
      const until = (near: TextEl) => /valid|until|expir|upto/i.test(near.text) && near.y <= el.y + 1 && el.y - near.y < 8 && near.x < el.x + el.w && near.x + near.w > el.x - 30;
      // "Valid till" is not the day of the certificate.
      if (date && !texts.some(until)) add(el, date.index, date.index + date[0].length, 62 + (el.y / doc.h) * 4);
    }
    for (const el of page.elements) {
      if (el.type !== 'code') continue;
      if (el.kind === 'qr' ? kind === 'link' : kind === 'code') add(el, 0, el.value.length, 90);
      else if (el.kind === 'barcode' && (kind === 'id' || kind === 'admission' || kind === 'roll')) add(el, 0, el.value.length, 40);
    }
  });
  return out.sort((a, b) => b.score - a.score);
}

const fits = (value: string, kind: string | null) => !kind || !FIGURES.has(kind) || /[\d_]/.test(value);

/** The value that goes with a label: on the same line to its right, or else right under or over it. */
function besideLabel(label: TextEl, texts: TextEl[], kind: string | null): TextEl | null {
  const blank = texts.find((el) => el.id === `${BLANK_ID}${label.id}`);
  if (blank) return blank;
  const isValue = (el: TextEl) => el !== label && el.rot === label.rot && fits(el.text, kind) && !(kindOf(el.text) && !isBlank(el.text)) && !/(:|\bno\.?)\s*$/i.test(el.text);
  const middle = label.y + label.h / 2;
  const right = texts
    .filter((el) => el !== label && el.x >= label.x + 2 && middle > el.y - 1.5 && middle < el.y + Math.max(el.h, el.size * 0.42) + 1.5)
    .sort((a, b) => a.x - b.x)[0];
  if (right && right.x < label.x + Math.max(label.w, 45) + 12 && isValue(right)) return right;
  const near = (el: TextEl) => Math.abs(el.x - label.x) < 3 || Math.abs(el.x + el.w / 2 - label.x - label.w / 2) < 3;
  const gap = (el: TextEl) => (el.y > label.y ? el.y - label.y - label.h : label.y - el.y - el.h);
  const stacked = kind && FIGURES.has(kind) ? texts.filter((el) => isValue(el) && near(el) && gap(el) < 4 && el.text.length < 30) : [];
  return stacked.sort((a, b) => gap(a) - gap(b))[0] ?? null;
}

/** Matches columns to the design by their headings and by the sample text already there. The user corrects the rest. */
export function guessSlots(doc: Doc, table: ListTable): Slot[] {
  const all = table.headings.flatMap((heading, col) => {
    const values = new Set(table.rows.slice(0, 60).map((row) => (row[col] ?? '').trim()).filter((value) => value.length > 1));
    return candidatesFor(doc, heading, values).map((candidate) => ({ ...candidate, col }));
  });
  all.sort((a, b) => b.score - a.score || a.col - b.col);
  const taken = new Set<number>();
  let slots: Slot[] = [];
  const clashes = (c: Candidate) => slots.some((s) => s.elId === c.el.id && (s.whole || c.whole || (s.start < c.end && s.end > c.start)));
  const put = (c: Candidate, col: number) => {
    slots = putSlot(slots, { page: c.page, elId: c.el.id, start: c.start, end: c.end, whole: c.whole, col });
  };
  for (const c of all) {
    // "{Name}" is filled wherever it stands; anything else only at its best place.
    if ((taken.has(c.col) && c.score < 200) || clashes(c)) continue;
    taken.add(c.col);
    put(c, c.col);
    if (!c.whole || c.el.type !== 'text' || !c.el.text.trim()) continue;
    // The same sample twice (both sides of a card, two on a page) is filled twice.
    doc.pages.forEach((page, index) => {
      for (const el of page.elements) {
        const twin = el.type === 'text' && el.id !== c.el.id && el.text === contentOf(c.el) ? { ...c, page: index, el } : null;
        if (twin && !clashes(twin) && Math.abs(twin.el.size - (c.el as TextEl).size) < 2) put(twin, c.col);
      }
    });
  }
  return slots;
}

/* ------------------------------------------------------------------ filling */

/** Height in mm the text takes at its width. Each side measures with the fonts it draws with. */
export type Measure = (el: TextEl) => number;

type Part = { start: number; end: number; col: number };
type Target = {
  el: TextEl | CodeEl;
  parts: Part[];
  /** Height in mm the filled text may take, and the height it had. */
  room: number;
  was: number;
  minSize: number;
};

export type FillPlan = {
  doc: Doc;
  table: ListTable;
  slots: Slot[];
  /** Columns in use. */
  cols: number[];
  targets: Map<string, Target>[];
  /** Header, footer and page number of each page of the design. */
  extras: El[][];
  measure: Measure;
};

const SHRINK_TO = 0.6;
const MIN_PT = 6;

/** Free height under an element, up to whatever is drawn below it. */
function spaceBelow(page: Page, el: TextEl, h: number, pageH: number) {
  let limit = pageH - 3;
  for (const other of page.elements) {
    if (other.id === el.id || other.y < el.y + h * 0.8) continue;
    if (other.x + other.w <= el.x || other.x >= el.x + el.w) continue;
    limit = Math.min(limit, other.y - 0.5);
  }
  return limit - el.y;
}

/** Everything that is the same for every row, worked out once. `doc` is the design after withBlankLines. */
export function planFill(doc: Doc, table: ListTable, slots: Slot[], measure: Measure): FillPlan {
  const targets = doc.pages.map((page, index) => {
    const map = new Map<string, Target>();
    for (const slot of slots) {
      if (slot.page !== index) continue;
      const el = page.elements.find((e) => e.id === slot.elId);
      if (!el || !canFill(el)) continue;
      const part = { start: slot.whole ? 0 : slot.start, end: slot.whole ? contentOf(el).length : slot.end, col: slot.col };
      const known = map.get(el.id);
      if (known) {
        known.parts.push(part);
        // From the end backwards, so the places before stay where they are.
        known.parts.sort((a, b) => b.start - a.start);
        continue;
      }
      let was = 0;
      let room = 0;
      if (el.type === 'text') {
        const line = measure({ ...el, text: 'Ag' });
        was = el.text.trim() ? measure(el) : line;
        // A line of its own stays one line; a paragraph may grow by two lines when there is space under it.
        room = was < line * 1.5 || el.rot ? was : Math.max(was, Math.min(spaceBelow(page, el, was, doc.h), was + line * 2));
      }
      map.set(el.id, { el, parts: [part], room: room * 1.02 + 0.05, was, minSize: el.type === 'text' ? Math.min(el.size, Math.max(MIN_PT, el.size * SHRINK_TO)) : 0 });
    }
    return map;
  });
  return { doc, table, slots, cols: [...new Set(slots.map((s) => s.col))].sort((a, b) => a - b), targets, extras: doc.pages.map((_, i) => furnitureEls(doc, i)), measure };
}

function write(target: Target, row: string[]) {
  let text = contentOf(target.el);
  for (const part of target.parts) {
    const value = (row[part.col] ?? '').trim();
    // No value for a "______": the line stays, to be written by hand.
    if (!value && isBlank(text.slice(part.start, part.end))) continue;
    text = text.slice(0, part.start) + value + text.slice(part.end);
  }
  return text;
}

type Fit = { el: TextEl; fit: 'ok' | 'smaller' | 'long' };

/** Makes the text smaller, down to 60% (never under 6 pt), until it takes no more room than the sample did. */
function fitText(target: Target, el: TextEl, measure: Measure): Fit {
  let size = el.size;
  let h = measure(el);
  while (h > target.room && size > target.minSize + 0.01) {
    size = Math.max(target.minSize, size - Math.max(0.25, el.size * 0.03));
    h = measure({ ...el, size });
  }
  const fit = h > target.room ? 'long' : size < el.size ? 'smaller' : 'ok';
  if (fit === 'ok' && !el.rot) return { el, fit };
  // Smaller letters stand on the same line as the sample; turned text stays centred.
  const dy = el.rot ? (target.el.h - h) / 2 : target.was < target.room * 1.1 && h < target.was ? (target.was - h) * 0.8 : 0;
  return { el: { ...el, size, h, y: el.y + dy }, fit };
}

/** The elements of one page that change with the row, filled, in the order they are drawn. */
export function filledEls(plan: FillPlan, row: string[], page: number): { els: (TextEl | CodeEl)[]; smaller: boolean; long: string[]; code: string | null } {
  const els: (TextEl | CodeEl)[] = [];
  const long: string[] = [];
  let smaller = false;
  let code: string | null = null;
  for (const target of plan.targets[page].values()) {
    const text = write(target, row);
    if (target.el.type === 'code') {
      if (!text) continue;
      const el = { ...target.el, value: text };
      code ??= codeIssue(el);
      els.push(el);
      continue;
    }
    if (!text.trim()) continue;
    const { el, fit } = fitText(target, { ...target.el, text }, plan.measure);
    if (fit === 'smaller') smaller = true;
    if (fit === 'long') long.push(text);
    els.push(el);
  }
  return { els, smaller, long, code };
}

/** The design's pages filled with one row, header, footer and page numbers included. */
export function rowPages(plan: FillPlan, row: string[]): Page[] {
  return plan.doc.pages.map((page, index) => {
    const filled = new Map<string, El>(filledEls(plan, row, index).els.map((el) => [el.id, el]));
    return {
      ...page,
      elements: [...page.elements.flatMap((el) => (plan.targets[index].has(el.id) ? (filled.get(el.id) ?? []) : el)), ...plan.extras[index]],
    };
  });
}

/** The design filled with one row, to look at. */
export function rowDoc(plan: FillPlan, index: number): Doc {
  return { ...plan.doc, id: `${plan.doc.id}-row-${index}`, pages: rowPages(plan, plan.table.rows[index] ?? []), furniture: undefined };
}

/** The design without the texts and codes that change: drawn once for all the rows. */
export function unfilledDoc(plan: FillPlan): Doc {
  return { ...plan.doc, pages: plan.doc.pages.map((page, index) => ({ ...page, elements: page.elements.filter((el) => !plan.targets[index].has(el.id)) })) };
}

/* ------------------------------------------------------------------ checking the rows */

/** What to call a row on screen: the name in it, else its first used words. */
export function rowName(plan: FillPlan, row: number): string {
  const { headings, rows } = plan.table;
  const cells = rows[row] ?? [];
  const named = headings.findIndex((heading, c) => /name|नाम/i.test(heading) && cells[c]);
  const words = (cell: string | undefined) => !!cell && !/^[\d\s./-]+$|:\/\//.test(cell);
  return cells[named] || plan.cols.map((c) => cells[c]).find(words) || cells.find(words) || '';
}


export type RowIssue = {
  /** 0-based row of the list. */
  row: number;
  /** Headings of the used columns that are empty. */
  empty: string[];
  smaller: boolean;
  /** Texts too long even at the smallest size. */
  long: string[];
  /** Why the code will not print. */
  code: string | null;
};

/** What to look at in one row, or null when all is well. */
export function checkRow(plan: FillPlan, index: number): RowIssue | null {
  const row = plan.table.rows[index];
  const empty = plan.cols.filter((c) => !row[c]?.trim()).map((c) => plan.table.headings[c]);
  let smaller = false;
  let code: string | null = null;
  const long: string[] = [];
  for (let page = 0; page < plan.doc.pages.length; page += 1) {
    const result = filledEls(plan, row, page);
    smaller ||= result.smaller;
    code ??= result.code;
    long.push(...result.long);
  }
  return empty.length || smaller || long.length || code ? { row: index, empty, smaller, long, code } : null;
}

/** "Empty: Class. Text made smaller to fit." */
export function issueText(issue: RowIssue): string {
  const out: string[] = [];
  if (issue.empty.length) out.push(`Empty: ${issue.empty.join(', ')}`);
  if (issue.long.length) out.push('Text too long: it takes more room than the design has');
  else if (issue.smaller) out.push('Long text, made smaller to fit');
  if (issue.code) out.push(`Code: ${issue.code}`);
  return out.join('. ');
}

export const isSerious = (issue: RowIssue) => issue.empty.length > 0 || issue.long.length > 0 || issue.code !== null;

/* ------------------------------------------------------------------ rows → sheets */

export type SheetPlan = { options: ExportOptions; /** Rows on one sheet. */ perSheet: number; /** mm of the sheet left white on each side. */ margin: number };

/** How many of this design fit on A4 at real size; 1 for a full page. */
export function fitsPerSheet(doc: Pick<Doc, 'w' | 'h'>) {
  const layout = layoutOnSheet(doc.w, doc.h, { box: printableBox(8), mode: 'repeat', gap: 5 });
  return layout.scale > 0.99 ? layout.cells.length : 1;
}

/** Small designs (ID cards, labels) go several to a sheet with cut lines; the rest as their own print dialog would start. */
export function planSheets(doc: Doc, many: boolean): SheetPlan {
  const perSheet = many ? fitsPerSheet(doc) : 1;
  const options: ExportOptions = perSheet > 1 ? { mode: 'repeat', cutMarks: true, margin: 8 } : defaultPrintOptions(doc);
  return { options, perSheet, margin: marginFor(options) };
}

/** Sheets for `rows` rows. A design of two pages (front and back) gives a sheet of fronts, then one of backs. */
export function sheetCount(plan: SheetPlan, rows: number, pages: number) {
  return Math.ceil(rows / plan.perSheet) * pages;
}

/** The page of the design on sheet `index`, and the rows on it, from the chosen `rows`. */
export function sheetAt(plan: SheetPlan, rows: number[], pages: number, index: number): { page: number; rows: number[] } {
  const group = Math.floor(index / pages);
  return { page: index % pages, rows: rows.slice(group * plan.perSheet, (group + 1) * plan.perSheet) };
}

/** The sheets `from`…`to` as a design of their own, for designHtml. */
export function batchDoc(plan: FillPlan, sheets: SheetPlan, rows: number[], from: number, to: number): { doc: Doc; options: ExportOptions } {
  const pages: Page[] = [];
  const list: number[][] = [];
  const made = new Map<number, Page[]>();
  for (let i = from; i < to; i += 1) {
    const sheet = sheetAt(sheets, rows, plan.doc.pages.length, i);
    list.push(
      sheet.rows.map((row) => {
        let filled = made.get(row);
        if (!filled) made.set(row, (filled = rowPages(plan, plan.table.rows[row])));
        return pages.push(filled[sheet.page]) - 1;
      })
    );
  }
  return { doc: { ...plan.doc, pages, furniture: undefined }, options: { ...sheets.options, sheets: list } };
}
