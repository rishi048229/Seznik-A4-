/**
 * Field kinds shared by the phone form kit (src/components/form) and the website one
 * (A4 web/src/components/form). Pure TypeScript: no react-native, no DOM.
 *
 * A kind decides the keyboard, capitalisation, autofill hint, length limit, how typed text is cleaned
 * up, and the plain-language check that runs when the person leaves the field.
 */

export type FieldKind =
  | 'text'
  | 'name'
  | 'multiline'
  | 'phone'
  | 'email'
  | 'number'
  | 'decimal'
  | 'currency'
  | 'percent'
  | 'gstin'
  | 'pan'
  | 'ifsc'
  | 'pincode'
  | 'upi'
  | 'date'
  | 'url';

export type KindSpec = {
  /** React Native keyboardType. */
  keyboard: 'default' | 'phone-pad' | 'email-address' | 'number-pad' | 'decimal-pad' | 'url';
  /** HTML inputmode. */
  inputMode: 'text' | 'tel' | 'email' | 'numeric' | 'decimal' | 'url';
  /** HTML input type. */
  htmlType: 'text' | 'tel' | 'email' | 'url';
  capitalize: 'none' | 'sentences' | 'words' | 'characters';
  /** Shared autofill token (HTML autocomplete / RN autoComplete). */
  autoComplete?: 'name' | 'tel' | 'email' | 'postal-code' | 'url' | 'off';
  maxLength?: number;
  /** Clean up as the person types (upper-case codes, digits only). */
  clean?: (value: string) => string;
  /** Example shown as the placeholder when the screen gives none. */
  example?: string;
  /** Plain message for a value that is filled in but not valid. */
  check?: (value: string) => string | undefined;
  /** Shown before the text box (₹, %). */
  prefix?: string;
  suffix?: string;
};

const digits = (value: string) => value.replace(/\D/g, '');
const upper = (value: string) => value.toUpperCase().replace(/\s/g, '');
const decimalText = (value: string) => {
  // Keep digits, one dot and commas (people type 1,20,000); the screen's own parser reads the number.
  const cleaned = value.replace(/[^\d.,]/g, '');
  const dot = cleaned.indexOf('.');
  return dot === -1 ? cleaned : cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, '');
};

const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN = /^[A-Z]{5}\d{4}[A-Z]$/;
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPI = /^[\w.\-]{2,256}@[a-zA-Z][a-zA-Z0-9.\-]{1,64}$/;

export const KINDS: Record<FieldKind, KindSpec> = {
  text: { keyboard: 'default', inputMode: 'text', htmlType: 'text', capitalize: 'sentences' },
  name: { keyboard: 'default', inputMode: 'text', htmlType: 'text', capitalize: 'words', autoComplete: 'name' },
  multiline: { keyboard: 'default', inputMode: 'text', htmlType: 'text', capitalize: 'sentences' },
  phone: {
    keyboard: 'phone-pad',
    inputMode: 'tel',
    htmlType: 'tel',
    capitalize: 'none',
    autoComplete: 'tel',
    maxLength: 16,
    clean: (value) => value.replace(/[^\d+\s-]/g, ''),
    example: 'e.g. 98765 43210',
    check: (value) => {
      const count = digits(value).length;
      return count < 10 || count > 13 ? 'Enter a 10-digit mobile number.' : undefined;
    },
  },
  email: {
    keyboard: 'email-address',
    inputMode: 'email',
    htmlType: 'email',
    capitalize: 'none',
    autoComplete: 'email',
    clean: (value) => value.replace(/\s/g, ''),
    example: 'e.g. name@example.com',
    check: (value) => (EMAIL.test(value.trim()) ? undefined : 'That email looks incomplete.'),
  },
  number: { keyboard: 'number-pad', inputMode: 'numeric', htmlType: 'text', capitalize: 'none', clean: digits },
  decimal: { keyboard: 'decimal-pad', inputMode: 'decimal', htmlType: 'text', capitalize: 'none', clean: decimalText },
  currency: {
    keyboard: 'decimal-pad',
    inputMode: 'decimal',
    htmlType: 'text',
    capitalize: 'none',
    clean: decimalText,
    prefix: '₹',
    example: '0',
    check: (value) => (Number.isFinite(Number(value.replace(/,/g, ''))) ? undefined : 'Enter an amount, like 1500 or 1,500.50.'),
  },
  percent: { keyboard: 'decimal-pad', inputMode: 'decimal', htmlType: 'text', capitalize: 'none', clean: decimalText, suffix: '%' },
  gstin: {
    keyboard: 'default',
    inputMode: 'text',
    htmlType: 'text',
    capitalize: 'characters',
    autoComplete: 'off',
    maxLength: 15,
    clean: upper,
    example: 'e.g. 27ABCDE1234F1Z5',
    check: (value) => (GSTIN.test(value) ? undefined : 'A GSTIN has 15 characters, like 27ABCDE1234F1Z5.'),
  },
  pan: {
    keyboard: 'default',
    inputMode: 'text',
    htmlType: 'text',
    capitalize: 'characters',
    autoComplete: 'off',
    maxLength: 10,
    clean: upper,
    example: 'e.g. ABCDE1234F',
    check: (value) => (PAN.test(value) ? undefined : 'A PAN has 10 characters, like ABCDE1234F.'),
  },
  ifsc: {
    keyboard: 'default',
    inputMode: 'text',
    htmlType: 'text',
    capitalize: 'characters',
    autoComplete: 'off',
    maxLength: 11,
    clean: upper,
    example: 'e.g. SBIN0001234',
    check: (value) => (IFSC.test(value) ? undefined : 'An IFSC has 11 characters, like SBIN0001234.'),
  },
  pincode: {
    keyboard: 'number-pad',
    inputMode: 'numeric',
    htmlType: 'text',
    capitalize: 'none',
    autoComplete: 'postal-code',
    maxLength: 6,
    clean: digits,
    example: 'e.g. 400001',
    check: (value) => (/^[1-9]\d{5}$/.test(value) ? undefined : 'A PIN code has 6 digits.'),
  },
  upi: {
    keyboard: 'email-address',
    inputMode: 'email',
    htmlType: 'text',
    capitalize: 'none',
    autoComplete: 'off',
    clean: (value) => value.replace(/\s/g, ''),
    example: 'e.g. yourshop@okaxis',
    check: (value) => (UPI.test(value) ? undefined : 'A UPI ID looks like name@bank.'),
  },
  date: { keyboard: 'default', inputMode: 'text', htmlType: 'text', capitalize: 'none', example: 'e.g. 14 March 2026' },
  url: {
    keyboard: 'url',
    inputMode: 'url',
    htmlType: 'url',
    capitalize: 'none',
    autoComplete: 'url',
    clean: (value) => value.replace(/\s/g, ''),
    example: 'e.g. yourshop.in',
  },
};

/**
 * The message to show for a field when the person leaves it, or undefined when it is fine.
 * Empty optional fields are always fine.
 */
export function fieldError(
  kind: FieldKind,
  value: string,
  opts: { required?: boolean; label?: string; validate?: (value: string) => string | undefined } = {},
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return opts.required ? `Add ${opts.label ? lowerFirst(opts.label) : 'this'} to continue.` : undefined;
  return opts.validate?.(trimmed) ?? KINDS[kind].check?.(trimmed);
}

/** True when a group of values has something typed in it (used to open optional sections). */
export function anyFilled(...values: (string | number | boolean | null | undefined)[]): boolean {
  return values.some((value) => (typeof value === 'string' ? value.trim() !== '' : typeof value === 'number' ? value !== 0 : Boolean(value)));
}

/** "3 of 5" style progress for a section's badge. */
export function filledCount(values: (string | null | undefined)[]): { filled: number; total: number } {
  return { filled: values.filter((value) => (value ?? '').trim() !== '').length, total: values.length };
}

/** Indian digit grouping for showing an amount next to a field (1,20,000.50). Display only. */
export function formatRupees(value: number): string {
  if (!Number.isFinite(value)) return '₹0';
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

/** Today in the "14 March 2026" form the documents print. */
export function todayLong(now = new Date()): string {
  return now.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

function lowerFirst(text: string) {
  // Keep acronyms (GSTIN, PAN) as they are.
  return /^[A-Z]{2,}/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);
}
