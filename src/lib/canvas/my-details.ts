/**
 * "My details": the person's own name, designation, office… kept once and written into a design's
 * blanks with one click. Templates draw a blank as "Name: ______" (one text) or as a label with a
 * rule after it (template-kit field()); both are found by their label. Pure: the phone and the
 * website keep the details in their own storage.
 */
import { makeText } from './factory';
import type { Doc, El, Page, TextEl } from './types';

export type MyDetails = {
  name: string;
  designation: string;
  office: string;
  department: string;
  idNo: string;
  address: string;
  place: string;
  phone: string;
  email: string;
};

export const EMPTY_DETAILS: MyDetails = { name: '', designation: '', office: '', department: '', idNo: '', address: '', place: '', phone: '', email: '' };

export const DETAIL_FIELDS: { key: keyof MyDetails; label: string; placeholder: string }[] = [
  { key: 'name', label: 'Your name', placeholder: 'Rajesh Kumar Sharma' },
  { key: 'designation', label: 'Designation / rank', placeholder: 'Section Officer · Advocate · Sub-Inspector · Teacher' },
  { key: 'office', label: 'Office, court, police station or school', placeholder: 'Office of the Tehsildar, Sanganer' },
  { key: 'department', label: 'Department / section / class', placeholder: 'Revenue Department' },
  { key: 'idNo', label: 'ID / employee / bar council / roll no.', placeholder: 'R/1234/2015' },
  { key: 'address', label: 'Address', placeholder: 'Collectorate Campus, Jaipur 302001' },
  { key: 'place', label: 'Place / city', placeholder: 'Jaipur' },
  { key: 'phone', label: 'Phone', placeholder: '98765 43210' },
  { key: 'email', label: 'Email', placeholder: 'name@example.gov.in' },
];

/** Labels (lower case, no punctuation) that ask for each detail. Today's date fills "Date". */
const LABELS: Record<keyof MyDetails | 'date', string[]> = {
  name: ['name', 'full name', 'your name', 'applicant name', 'name of applicant', 'employee name', 'name of employee', 'officer name', 'name of officer', 'teacher name', 'student name', 'name of student', 'advocate', 'name of advocate', 'नाम', 'आवेदक का नाम'],
  designation: ['designation', 'post', 'rank', 'पद', 'पदनाम'],
  office: ['office', 'office name', 'name of office', 'organisation', 'organization', 'company', 'firm', 'school', 'school name', 'college', 'institution', 'court', 'police station', 'ps', 'thana', 'कार्यालय', 'विद्यालय', 'थाना'],
  department: ['department', 'dept', 'section', 'branch', 'class', 'class section', 'विभाग', 'कक्षा'],
  idNo: ['employee id', 'emp id', 'emp no', 'employee no', 'employee code', 'id no', 'id', 'bar council no', 'enrolment no', 'enrollment no', 'roll no', 'belt no', 'badge no', 'registration no', 'reg no'],
  address: ['address', 'office address', 'postal address', 'पता'],
  place: ['place', 'city', 'district', 'station', 'स्थान', 'जिला'],
  phone: ['phone', 'phone no', 'mobile', 'mobile no', 'mob', 'mob no', 'contact', 'contact no', 'tel', 'telephone', 'मोबाइल', 'फ़ोन', 'फोन'],
  email: ['email', 'e mail', 'email id', 'e mail id'],
  date: ['date', 'dated', 'dt', 'दिनांक', 'तारीख'],
};

const normalise = (label: string) =>
  label
    .toLowerCase()
    .replace(/[’'`]/g, '')
    // Latin letters, digits and Devanagari (Hindi); written out because Hermes lacks \p{…}.
    .replace(/[^a-z0-9\u0900-\u097F]+/g, ' ')
    .trim();

function exactKey(n: string): keyof MyDetails | 'date' | null {
  for (const [key, words] of Object.entries(LABELS) as [keyof MyDetails | 'date', string[]][]) {
    if (words.includes(n)) return key;
  }
  return null;
}

function keyForLabel(label: string): keyof MyDetails | 'date' | null {
  const n = normalise(label);
  if (!n || n.length > 40) return null;
  const whole = exactKey(n);
  if (whole) return whole;
  // "Designation / Class", "Department / Section", "Employee / Roll no.": the first part that is known.
  for (const part of label.split(/\/|\bor\b|\|/i)) {
    const key = exactKey(normalise(part));
    if (key) return key;
  }
  return null;
}

export function todayText(date = new Date()) {
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function valueFor(key: keyof MyDetails | 'date', details: MyDetails, today: string) {
  return key === 'date' ? today : details[key].trim();
}

/** "Name: ______" inside one text: the underscores are replaced line by line. */
const INLINE = /^(\s*)([^:\n_：]{1,40}?)(\s*[:：.-]\s*)(_{3,}|\.{4,})(.*)$/;

function fillInline(text: string, details: MyDetails, today: string): { text: string; filled: number } {
  let filled = 0;
  const lines = text.split('\n').map((line) => {
    const m = INLINE.exec(line);
    if (!m) return line;
    const key = keyForLabel(m[2]);
    if (!key) return line;
    const value = valueFor(key, details, today);
    if (!value) return line;
    filled += 1;
    return `${m[1]}${m[2]}${m[3]}${value}${m[5]}`;
  });
  return { text: lines.join('\n'), filled };
}

type Rule = { x: number; y: number; w: number };

export function horizontalRules(elements: readonly El[]): Rule[] {
  const out: Rule[] = [];
  for (const el of elements) {
    if (el.type !== 'shape' || el.kind !== 'line') continue;
    const r = ((el.rot % 180) + 180) % 180;
    if (r < 1 || r > 179) out.push({ x: el.x, y: el.y + el.h / 2, w: el.w });
  }
  return out;
}

export function textOnRule(elements: readonly El[], rule: Rule) {
  return elements.some((el) => el.type === 'text' && el.text.trim() !== '' && el.y + el.h > rule.y - 6 && el.y < rule.y + 1 && el.x + el.w > rule.x + 2 && el.x < rule.x + rule.w - 2 && !(el.x < rule.x - 1));
}

function fillPage(page: Page, details: MyDetails, today: string): { page: Page; filled: number } {
  let filled = 0;
  const rules = horizontalRules(page.elements);
  const added: TextEl[] = [];
  const elements = page.elements.map((el) => {
    if (el.type !== 'text' || el.locked) return el;
    const inline = fillInline(el.text, details, today);
    if (inline.filled > 0) {
      filled += inline.filled;
      return { ...el, text: inline.text };
    }
    // A label followed by a rule: "Name:" then ______ (template-kit field()).
    const key = keyForLabel(el.text);
    if (!key) return el;
    const value = valueFor(key, details, today);
    if (!value) return el;
    const baseline = el.y + el.h;
    const rule = rules.find((r) => Math.abs(r.y - baseline) < 4 && r.x >= el.x - 1 && r.x <= el.x + el.w + 8 && r.w >= 8);
    if (!rule || textOnRule([...page.elements, ...added], rule)) return el;
    const size = Math.min(el.size, 14);
    const h = size * 0.3528 * 1.2;
    added.push(makeText({ text: value, x: rule.x + 1.5, y: rule.y - h - 0.4, w: Math.max(6, rule.w - 3), h, size, color: '#000000', font: el.font }));
    filled += 1;
    return el;
  });
  return { page: filled ? { ...page, elements: [...elements, ...added] } : page, filled };
}

/** Writes the details into every blank the design asks for. `filled` counts the blanks filled. */
export function fillMyDetails(doc: Doc, details: MyDetails, today = todayText()): { doc: Doc; filled: number } {
  let filled = 0;
  const pages = doc.pages.map((page) => {
    const result = fillPage(page, details, today);
    filled += result.filled;
    return result.page;
  });
  return { doc: filled ? { ...doc, pages } : doc, filled };
}

export function hasDetails(details: MyDetails) {
  return Object.values(details).some((value) => value.trim() !== '');
}

export function parseDetails(raw: string | null): MyDetails {
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<MyDetails>) : {};
    const out = { ...EMPTY_DETAILS };
    for (const key of Object.keys(out) as (keyof MyDetails)[]) if (typeof parsed[key] === 'string') out[key] = parsed[key] as string;
    return out;
  } catch {
    return { ...EMPTY_DETAILS };
  }
}

export const MY_DETAILS_KEY = 'a4.canvas.mydetails.v1';
