/**
 * The QR wizard: small forms that build what a QR code says, so nobody has to hand-type
 * `upi://pay?…` or `WIFI:T:WPA;…`. Pure: shared by the phone and the website.
 */
export type QrKind = 'upi' | 'whatsapp' | 'phone' | 'vcard' | 'wifi' | 'link' | 'email' | 'sms' | 'location' | 'text';

export type QrField = {
  key: string;
  label: string;
  placeholder?: string;
  /** Keyboard hint. */
  input?: 'text' | 'tel' | 'email' | 'url' | 'decimal';
  optional?: boolean;
  options?: { key: string; label: string }[];
};

export type QrType = { kind: QrKind; label: string; hint: string; fields: QrField[] };

export const QR_TYPES: QrType[] = [
  {
    kind: 'upi',
    label: 'UPI payment',
    hint: 'Customers scan it with any UPI app (GPay, PhonePe, Paytm, BHIM) to pay you.',
    fields: [
      { key: 'pa', label: 'UPI ID', placeholder: 'shopname@okaxis', input: 'email' },
      { key: 'pn', label: 'Name shown to the payer', placeholder: 'Sharma General Store' },
      { key: 'am', label: 'Fixed amount in ₹', placeholder: 'Leave empty to let them type it', input: 'decimal', optional: true },
      { key: 'tn', label: 'Note', placeholder: 'Bill no. / purpose', optional: true },
    ],
  },
  {
    kind: 'whatsapp',
    label: 'WhatsApp chat',
    hint: 'Opens a WhatsApp chat with this number, with your message typed in.',
    fields: [
      { key: 'phone', label: 'WhatsApp number', placeholder: '98765 43210', input: 'tel' },
      { key: 'text', label: 'Message', placeholder: 'Hello, I saw your notice…', optional: true },
    ],
  },
  { kind: 'phone', label: 'Phone call', hint: 'Scanning offers to call this number.', fields: [{ key: 'phone', label: 'Phone number', placeholder: '98765 43210', input: 'tel' }] },
  {
    kind: 'vcard',
    label: 'Contact card',
    hint: 'Saves your name, number and office straight into the phone’s contacts.',
    fields: [
      { key: 'name', label: 'Full name', placeholder: 'Adv. Priya Sharma' },
      { key: 'title', label: 'Designation', placeholder: 'Advocate, High Court', optional: true },
      { key: 'org', label: 'Office / organisation', placeholder: 'Sharma & Associates', optional: true },
      { key: 'phone', label: 'Phone', placeholder: '98765 43210', input: 'tel' },
      { key: 'email', label: 'Email', placeholder: 'name@example.com', input: 'email', optional: true },
      { key: 'address', label: 'Address', placeholder: 'Chamber 12, District Court, Jaipur', optional: true },
      { key: 'url', label: 'Website', placeholder: 'https://…', input: 'url', optional: true },
    ],
  },
  {
    kind: 'wifi',
    label: 'Wi-Fi',
    hint: 'Guests scan it to join your Wi-Fi without typing the password.',
    fields: [
      { key: 'ssid', label: 'Network name', placeholder: 'Office-WiFi' },
      { key: 'password', label: 'Password', placeholder: 'Wi-Fi password', optional: true },
      {
        key: 'security',
        label: 'Security',
        options: [
          { key: 'WPA', label: 'WPA / WPA2' },
          { key: 'WEP', label: 'WEP' },
          { key: 'nopass', label: 'Open' },
        ],
      },
    ],
  },
  { kind: 'link', label: 'Website', hint: 'Opens the link.', fields: [{ key: 'url', label: 'Link', placeholder: 'https://example.com', input: 'url' }] },
  { kind: 'location', label: 'Location', hint: 'Opens the place in Google Maps.', fields: [{ key: 'place', label: 'Address, or a Google Maps link, or lat,long', placeholder: 'District Court, Jaipur' }] },
  {
    kind: 'email',
    label: 'Email',
    hint: 'Starts an email to this address.',
    fields: [
      { key: 'to', label: 'Email address', placeholder: 'office@example.gov.in', input: 'email' },
      { key: 'subject', label: 'Subject', optional: true },
      { key: 'body', label: 'Message', optional: true },
    ],
  },
  {
    kind: 'sms',
    label: 'SMS',
    hint: 'Starts a text message to this number.',
    fields: [
      { key: 'phone', label: 'Number', placeholder: '98765 43210', input: 'tel' },
      { key: 'text', label: 'Message', optional: true },
    ],
  },
  { kind: 'text', label: 'Plain text', hint: 'Any text: a token number, a room, a note.', fields: [{ key: 'text', label: 'Text', placeholder: 'Room 12, first floor' }] },
];

export type QrValues = Record<string, string>;

export function qrType(kind: QrKind) {
  return QR_TYPES.find((type) => type.kind === kind) ?? QR_TYPES[QR_TYPES.length - 1];
}

/** Digits only; a 10-digit Indian mobile number gets +91. */
export function cleanPhone(raw: string, withCountry = true) {
  const digits = raw.replace(/[^\d+]/g, '');
  const plain = digits.replace(/^\+/, '');
  if (!withCountry) return plain;
  if (digits.startsWith('+')) return plain;
  if (plain.length === 10) return `91${plain}`;
  if (plain.length === 11 && plain.startsWith('0')) return `91${plain.slice(1)}`;
  return plain;
}

const wifiEscape = (value: string) => value.replace(/([\\;,:"])/g, '\\$1');
const vEscape = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** What is missing or wrong, or null when the code can be made. */
export function qrProblem(kind: QrKind, v: QrValues): string | null {
  const type = qrType(kind);
  for (const field of type.fields) {
    if (!field.optional && !field.options && !(v[field.key] ?? '').trim()) return `Fill in “${field.label}”.`;
  }
  if (kind === 'upi') {
    if (!/^[\w.\-]{2,256}@[a-zA-Z][\w.\-]{1,64}$/.test((v.pa ?? '').trim())) return 'A UPI ID looks like name@bank (for example shop@okaxis).';
    const am = (v.am ?? '').trim();
    if (am && !(Number(am) > 0 && /^\d+(\.\d{1,2})?$/.test(am))) return 'The amount must be a number, like 250 or 99.50.';
  }
  if ((kind === 'whatsapp' || kind === 'phone' || kind === 'sms') && cleanPhone(v.phone ?? '', false).length < 6) return 'That phone number is too short.';
  if (kind === 'email' && !/^\S+@\S+\.\S+$/.test((v.to ?? '').trim())) return 'That email address does not look right.';
  return null;
}

/** The text the QR code holds. */
export function qrValue(kind: QrKind, v: QrValues): string {
  const get = (key: string) => (v[key] ?? '').trim();
  switch (kind) {
    case 'upi': {
      // Built by hand: React Native's URLSearchParams is incomplete.
      // The @ stays as it is: some UPI apps do not read %40 (same as upiLink on bills).
      const params = [`pa=${encodeURIComponent(get('pa')).replace('%40', '@')}`];
      if (get('pn')) params.push(`pn=${encodeURIComponent(get('pn'))}`);
      if (get('am')) params.push(`am=${Number(get('am')).toFixed(2)}`);
      if (get('tn')) params.push(`tn=${encodeURIComponent(get('tn'))}`);
      params.push('cu=INR');
      return `upi://pay?${params.join('&')}`;
    }
    case 'whatsapp': {
      const text = get('text');
      return `https://wa.me/${cleanPhone(get('phone'))}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
    }
    case 'phone':
      return `tel:+${cleanPhone(get('phone'))}`;
    case 'sms': {
      const text = get('text');
      return `SMSTO:+${cleanPhone(get('phone'))}${text ? `:${text}` : ''}`;
    }
    case 'vcard': {
      const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${vEscape(get('name'))}`, `N:${vEscape(get('name'))};;;;`];
      if (get('org')) lines.push(`ORG:${vEscape(get('org'))}`);
      if (get('title')) lines.push(`TITLE:${vEscape(get('title'))}`);
      if (get('phone')) lines.push(`TEL;TYPE=CELL:+${cleanPhone(get('phone'))}`);
      if (get('email')) lines.push(`EMAIL:${get('email')}`);
      if (get('address')) lines.push(`ADR;TYPE=WORK:;;${vEscape(get('address'))};;;;`);
      if (get('url')) lines.push(`URL:${get('url')}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }
    case 'wifi': {
      const security = get('security') || 'WPA';
      const pass = security === 'nopass' ? '' : `P:${wifiEscape(get('password'))};`;
      return `WIFI:T:${security};S:${wifiEscape(get('ssid'))};${pass};`;
    }
    case 'link': {
      const url = get('url');
      return /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
    }
    case 'location': {
      const place = get('place');
      if (/^https?:\/\//i.test(place)) return place;
      if (/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(place)) return `geo:${place.replace(/\s+/g, '')}`;
      return `https://maps.google.com/?q=${encodeURIComponent(place)}`;
    }
    case 'email': {
      const params: string[] = [];
      if (get('subject')) params.push(`subject=${encodeURIComponent(get('subject'))}`);
      if (get('body')) params.push(`body=${encodeURIComponent(get('body'))}`);
      return `mailto:${get('to')}${params.length ? `?${params.join('&')}` : ''}`;
    }
    default:
      return get('text');
  }
}

/** A caption to print under the code ("Scan to pay ₹250 · shop@okaxis"). */
export function qrCaption(kind: QrKind, v: QrValues): string {
  const get = (key: string) => (v[key] ?? '').trim();
  if (kind === 'upi') return `Scan to pay${get('am') ? ` ₹${get('am')}` : ''}\n${get('pa')}`;
  if (kind === 'whatsapp') return 'Scan to chat on WhatsApp';
  if (kind === 'wifi') return `Wi-Fi: ${get('ssid')}${get('password') && get('security') !== 'nopass' ? `\nPassword: ${get('password')}` : ''}`;
  if (kind === 'vcard') return `Scan to save ${get('name')}`;
  if (kind === 'phone') return `Scan to call`;
  if (kind === 'location') return 'Scan for directions';
  return '';
}

function queryOf(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  const at = url.indexOf('?');
  if (at < 0) return out;
  for (const part of url.slice(at + 1).split('&')) {
    const eq = part.indexOf('=');
    const key = eq < 0 ? part : part.slice(0, eq);
    try {
      out[key] = decodeURIComponent((eq < 0 ? '' : part.slice(eq + 1)).replace(/\+/g, ' '));
    } catch {
      out[key] = part.slice(eq + 1);
    }
  }
  return out;
}

/** Best guess at which wizard made a value, to reopen it with its fields filled in. */
export function parseQr(value: string): { kind: QrKind; values: QrValues } {
  const v = value.trim();
  try {
    if (/^upi:\/\/pay\?/i.test(v)) {
      const params = queryOf(v);
      return { kind: 'upi', values: { pa: params.pa ?? '', pn: params.pn ?? '', am: params.am ? String(Number(params.am)) : '', tn: params.tn ?? '' } };
    }
    if (/^https:\/\/wa\.me\//i.test(v)) {
      return { kind: 'whatsapp', values: { phone: v.slice('https://wa.me/'.length).split('?')[0], text: queryOf(v).text ?? '' } };
    }
    if (/^WIFI:/i.test(v)) {
      const field = (key: string) => new RegExp(`${key}:((?:\\\\.|[^;])*)`).exec(v)?.[1]?.replace(/\\(.)/g, '$1') ?? '';
      return { kind: 'wifi', values: { ssid: field('S'), password: field('P'), security: field('T') || 'WPA' } };
    }
    if (/^tel:/i.test(v)) return { kind: 'phone', values: { phone: v.slice(4) } };
    if (/^mailto:/i.test(v)) {
      const params = queryOf(v);
      return { kind: 'email', values: { to: v.slice(7).split('?')[0], subject: params.subject ?? '', body: params.body ?? '' } };
    }
    if (/^SMSTO:/i.test(v)) {
      const [phone, ...text] = v.slice(6).split(':');
      return { kind: 'sms', values: { phone, text: text.join(':') } };
    }
    if (/^geo:/i.test(v)) return { kind: 'location', values: { place: v.slice(4) } };
    if (/^https:\/\/maps\.google\.com\/\?q=/i.test(v)) return { kind: 'location', values: { place: queryOf(v).q ?? '' } };
    if (/^BEGIN:VCARD/i.test(v)) {
      const line = (key: string) => new RegExp(`^${key}[^:\\n]*:(.*)$`, 'mi').exec(v)?.[1]?.replace(/\\(.)/g, '$1') ?? '';
      return { kind: 'vcard', values: { name: line('FN'), title: line('TITLE'), org: line('ORG'), phone: line('TEL'), email: line('EMAIL'), address: line('ADR').replace(/^;;/, '').replace(/;+$/, ''), url: line('URL') } };
    }
    if (/^https?:\/\//i.test(v) && v !== 'https://') return { kind: 'link', values: { url: v } };
  } catch {
    // Falls through to plain text.
  }
  return { kind: v === 'https://' || v === '' ? 'upi' : 'text', values: v === 'https://' ? {} : { text: v } };
}
