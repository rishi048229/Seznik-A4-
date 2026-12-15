import type { AppIconName } from '@/components/app-icon';
import type { ThumbSpec } from '@/components/template-picker';
import { amountInWords, rupees } from '@/lib/bills/gst';
import { escapeHtml } from '@/lib/documents/html';

/*
 * Agreements, affidavits, NOCs, sale & loan papers and letters.
 * Each document is data (fields + a body builder) and five shared print styles draw it.
 * Black only: the printer is a black thermal printer, so no grey fills.
 */

export type AgreementStyle = 'classic' | 'bordered' | 'modern' | 'minimal' | 'legal';
export type AgreementGroupId = 'rent' | 'affidavit' | 'sale' | 'letters';
export type FieldType = 'text' | 'multiline' | 'number' | 'date' | 'phone' | 'choice';

export type DocField = {
  key: string;
  label: string;
  section: string;
  type?: FieldType;
  options?: string[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
};

export type Values = Record<string, string>;

type Signer = { label: string; name: string; sig?: string; stamp?: boolean };

type Block =
  | { t: 'p'; html: string; center?: boolean }
  | { t: 'h'; text: string }
  | { t: 'clauses'; items: string[] }
  | { t: 'to'; lines: string[] }
  | { t: 'subject'; html: string }
  | { t: 'kv'; rows: [string, string][] }
  | { t: 'sign'; signers: Signer[] }
  | { t: 'witnesses'; rows: string[] }
  | { t: 'verify'; html: string; signer: string }
  | { t: 'placeDate'; place: string; date: string }
  | { t: 'amount'; html: string }
  | { t: 'close'; lines: string[]; sig?: string };

type Built = {
  title: string;
  /** Small line under the title, e.g. "(On ₹100 stamp paper)". */
  note?: string;
  letterhead?: { name: string; lines: string[] };
  blocks: Block[];
};

type BuildContext = { signature?: string };

export type AgreementDoc = {
  id: string;
  group: AgreementGroupId;
  title: string;
  hint: string;
  icon: AppIconName;
  /** Letters print as letters (no centred title); the style picker shows letter thumbs. */
  letter?: boolean;
  /** Offer "Leave space for stamp paper". */
  stamp: boolean;
  /** Can print the saved signature (the one who issues it is the app user). */
  selfSign?: boolean;
  fields: DocField[];
  build: (values: Values, context: BuildContext) => Built;
};

/* ---------- small helpers ---------- */

const val = (v: Values, key: string) => (v[key] ?? '').trim();
const blank = (mm = 32) => `<span class="blank" style="min-width:${mm}mm"></span>`;
/** A filled value in bold, or a line to write on by hand. */
const f = (v: Values, key: string, mm = 32) => (val(v, key) ? `<b>${escapeHtml(val(v, key))}</b>` : blank(mm));
/** Plain (not bold) value or line. */
const pf = (v: Values, key: string, mm = 32) => (val(v, key) ? escapeHtml(val(v, key)) : blank(mm));
/** First letter of a sentence fragment, except "I" and acronyms like "GST". */
const LOWER_FIRST = /^[A-Z](?![A-Z'’]|\s|$)/;
const num = (v: Values, key: string) => Number(val(v, key).replace(/[^\d.]/g, '')) || 0;
const lines = (v: Values, key: string) =>
  val(v, key)
    .split('\n')
    .map((line) => line.trim().replace(/^[-•*\d.)\s]+/, '').trim())
    .filter(Boolean)
    .map(escapeHtml);

function money(n: number) {
  return rupees(n, Number.isInteger(n) ? 0 : 2);
}

/** "₹15,000 (Rupees Fifteen Thousand Only)" or blanks to fill by hand. */
function amt(v: Values, key: string) {
  const n = num(v, key);
  if (!n) return `₹${blank(24)} (Rupees ${blank(60)} only)`;
  return `<b>${money(n)}</b> (${escapeHtml(amountInWords(n))})`;
}

function relation(v: Values, prefix: string) {
  const rel = val(v, `${prefix}Rel`);
  return escapeHtml(rel || 'S/o / D/o / W/o');
}

/** "Name, aged 34 years, S/o Father, resident of Address" */
function person(v: Values, prefix: string, withOccupation = false) {
  const occupation = withOccupation ? `, by occupation ${f(v, `${prefix}Occupation`, 26)}` : '';
  return `${f(v, `${prefix}Name`, 45)}, aged about ${f(v, `${prefix}Age`, 10)} years, ${relation(v, prefix)} ${f(v, `${prefix}Parent`, 40)}${occupation}, resident of ${f(v, `${prefix}Address`, 70)}`;
}

function personFields(prefix: string, section: string, who: string, opts: { occupation?: boolean; required?: boolean } = {}): DocField[] {
  const fields: DocField[] = [
    { key: `${prefix}Name`, label: `${who} full name`, section, required: opts.required ?? true, placeholder: 'Full name as on ID' },
    { key: `${prefix}Rel`, label: 'Relation', section, type: 'choice', options: ['S/o', 'D/o', 'W/o', 'C/o'], hint: 'Son of, daughter of, wife of or care of. Leave unpicked to strike out by hand.' },
    { key: `${prefix}Parent`, label: "Father's / husband's name", section, placeholder: 'Full name' },
    { key: `${prefix}Age`, label: 'Age (years)', section, type: 'number', placeholder: '35' },
  ];
  if (opts.occupation) fields.push({ key: `${prefix}Occupation`, label: 'Occupation', section, placeholder: 'Service / business / student' });
  fields.push({ key: `${prefix}Address`, label: 'Address', section, type: 'multiline', placeholder: 'House no., street, area, city, PIN' });
  return fields;
}

const placeDateFields = (section = 'Place & date'): DocField[] => [
  { key: 'place', label: 'Place', section, placeholder: 'City' },
  { key: 'date', label: 'Date', section, type: 'date' },
];

const witnessFields: DocField[] = [
  { key: 'witness1', label: 'Witness 1 (name & address)', section: 'Witnesses', type: 'multiline', hint: 'Leave empty to fill by hand.' },
  { key: 'witness2', label: 'Witness 2 (name & address)', section: 'Witnesses', type: 'multiline' },
];

/** dd/mm/yyyy, dd-mm-yyyy, dd.mm.yyyy or yyyy-mm-dd. */
export function parseDate(text: string) {
  const s = text.trim();
  let d: number, m: number, y: number;
  let match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(s);
  if (match) {
    [d, m, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
    if (y < 100) y += 2000;
  } else {
    match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    if (!match) return null;
    [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 ? date : null;
}

export function formatDate(date: Date) {
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

function endDate(start: string, months: number) {
  const date = parseDate(start);
  if (!date || !months) return '';
  const end = new Date(date.getFullYear(), date.getMonth() + months, date.getDate() - 1);
  return formatDate(end);
}

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

function witnessRows(v: Values) {
  return ['witness1', 'witness2'].map((key) => val(v, key).split('\n').map(escapeHtml).join('<br/>'));
}

/** "after marriage" stays; "spelling correction" becomes "due to spelling correction". */
function reasonPhrase(reason: string) {
  const r = reason.replace(/[.\s]+$/, '');
  return /^(due to|after|because|on account of|for)\b/i.test(r) ? r.replace(LOWER_FIRST, (c) => c.toLowerCase()) : `due to ${r.replace(LOWER_FIRST, (c) => c.toLowerCase())}`;
}

const verification = (v: Values) =>
  `Verified at ${f(v, 'place', 30)} on this ${f(v, 'date', 30)} that the contents of the above affidavit are true and correct to the best of my knowledge and belief, and that nothing material has been concealed therefrom.`;

/* ---------- the documents ---------- */

const rentAgreement: AgreementDoc = {
  id: 'rent-agreement',
  group: 'rent',
  title: 'Rent agreement',
  hint: '11-month rent or leave & licence, with deposit, notice and witnesses',
  icon: 'home',
  stamp: true,
  fields: [
    { key: 'kind', label: 'Agreement type', section: 'Agreement', type: 'choice', options: ['Rent agreement', 'Leave & licence'] },
    { key: 'purpose', label: 'Use of the premises', section: 'Agreement', type: 'choice', options: ['Residential', 'Commercial'] },
    ...placeDateFields('Agreement'),
    ...personFields('landlord', 'Owner (first party)', 'Owner', { required: true }),
    ...personFields('tenant', 'Tenant (second party)', 'Tenant', { required: true }),
    { key: 'property', label: 'Property address', section: 'Property', type: 'multiline', required: true, placeholder: 'Flat no., building, street, area, city, PIN' },
    { key: 'propertyDetails', label: 'Property details', section: 'Property', placeholder: '2 BHK, first floor, semi-furnished' },
    { key: 'rent', label: 'Monthly rent (₹)', section: 'Money & term', type: 'number', required: true, placeholder: '15000' },
    { key: 'dueDay', label: 'Rent due by day of month', section: 'Money & term', type: 'number', placeholder: '5' },
    { key: 'deposit', label: 'Security deposit (₹)', section: 'Money & term', type: 'number', placeholder: '30000' },
    { key: 'start', label: 'Start date', section: 'Money & term', type: 'date', required: true },
    { key: 'months', label: 'Term (months)', section: 'Money & term', type: 'number', placeholder: '11', hint: '11 months avoids compulsory registration in most states.' },
    { key: 'lockIn', label: 'Lock-in (months)', section: 'Money & term', type: 'number', placeholder: '6', hint: 'Optional. Neither side can end it before this.' },
    { key: 'notice', label: 'Notice period (months)', section: 'Money & term', type: 'number', placeholder: '1' },
    { key: 'increase', label: 'Rent increase on renewal (%)', section: 'Money & term', type: 'number', placeholder: '5' },
    { key: 'electricity', label: 'Electricity & water', section: 'Terms', type: 'multiline', placeholder: 'Tenant pays electricity as per sub-meter; water included in rent', hint: 'Leave empty for: the tenant pays actual bills.' },
    { key: 'maintenance', label: 'Society maintenance', section: 'Terms', placeholder: 'Paid by the owner', hint: 'Leave empty for: paid by the owner.' },
    { key: 'fittings', label: 'Fittings handed over', section: 'Terms', type: 'multiline', placeholder: '3 fans, 4 tube lights, 1 geyser, wardrobe' },
    { key: 'extra', label: 'Extra clauses', section: 'Terms', type: 'multiline', hint: 'One clause per line.', placeholder: 'No pets allowed\nParking for one two-wheeler' },
    ...witnessFields,
  ],
  build: (v) => {
    const licence = val(v, 'kind') === 'Leave & licence';
    const owner = licence ? 'LICENSOR' : 'LANDLORD';
    const tenant = licence ? 'LICENSEE' : 'TENANT';
    const Owner = licence ? 'Licensor' : 'Landlord';
    const Tenant = licence ? 'Licensee' : 'Tenant';
    const rentWord = licence ? 'licence fee' : 'rent';
    const purpose = (val(v, 'purpose') || 'Residential').toLowerCase();
    const months = num(v, 'months') || 11;
    const end = endDate(val(v, 'start'), months);
    const due = num(v, 'dueDay');
    const lockIn = num(v, 'lockIn');
    const notice = num(v, 'notice') || 1;
    const increase = num(v, 'increase');
    const details = val(v, 'propertyDetails');

    const clauses = [
      `That the ${licence ? 'licence' : 'tenancy'} shall commence from ${f(v, 'start', 28)} for a period of <b>${months} (${escapeHtml(amountInWords(months).replace(/^Rupees |\s*Only$/g, ''))}) months</b>${end ? `, and shall end on <b>${end}</b>` : ''}.`,
      `That the ${Tenant} shall pay to the ${Owner} a monthly ${rentWord} of ${amt(v, 'rent')}, in advance, on or before the <b>${due ? ordinal(due) : '5th'}</b> day of every English calendar month.`,
      num(v, 'deposit')
        ? `That the ${Tenant} has paid a sum of ${amt(v, 'deposit')} to the ${Owner} as an interest-free refundable security deposit, which shall be refunded to the ${Tenant} at the time of vacating the premises, after adjusting any unpaid ${rentWord}, bills or cost of damage, if any.`
        : `That the ${Tenant} has paid a sum of ₹${blank(24)} as an interest-free refundable security deposit, which shall be refunded at the time of vacating the premises, after adjusting any dues.`,
      val(v, 'electricity')
        ? `That electricity and water charges shall be paid as follows: ${pf(v, 'electricity')}.`
        : `That the ${Tenant} shall pay the electricity and water charges as per the actual bills / meter readings for the period of occupation.`,
      `That society maintenance charges shall be ${val(v, 'maintenance') ? escapeHtml(val(v, 'maintenance').replace(LOWER_FIRST, (c) => c.toLowerCase())) : `paid by the ${Owner}`}.`,
      ...(lockIn ? [`That there shall be a lock-in period of <b>${lockIn} months</b>, during which neither party shall terminate this agreement, except for breach of its terms.`] : []),
      `That either party may terminate this agreement by giving <b>${notice} month${notice === 1 ? "'s" : "s'"}</b> prior notice in writing to the other party.`,
      `That the ${Tenant} shall not sub-let, assign or part with the possession of the said premises or any part of it to any other person.`,
      `That the ${Tenant} shall use the said premises only for <b>${purpose}</b> purposes and shall not carry on any illegal or immoral activity, nor cause any nuisance to the neighbours.`,
      `That the ${Tenant} shall take care of the premises and its fittings, and shall carry out day-to-day minor repairs at their own cost. Major and structural repairs shall be done by the ${Owner}.`,
      `That the ${Tenant} shall not make any structural additions or alterations to the premises without the prior written consent of the ${Owner}.`,
      `That the ${Owner} or their authorised person may inspect the premises at a reasonable time, after giving prior notice to the ${Tenant}.`,
      ...(val(v, 'fittings') ? [`That the following fittings and fixtures have been handed over in good condition and shall be returned in the same condition: ${pf(v, 'fittings')}.`] : []),
      `That on expiry or termination of this agreement, the ${Tenant} shall hand over vacant and peaceful possession of the premises to the ${Owner}, in the same condition as received, subject to normal wear and tear.`,
      `That this agreement may be renewed for a further period by mutual consent of both parties${increase ? `, with an increase of <b>${increase}%</b> in the monthly ${rentWord}` : ''}.`,
      ...lines(v, 'extra').map((line) => `That ${line.replace(/^that\s+/i, '').replace(LOWER_FIRST, (c) => c.toLowerCase())}${/[.!?]$/.test(line) ? '' : '.'}`),
    ];

    return {
      title: licence ? 'Leave and Licence Agreement' : 'Rent Agreement',
      blocks: [
        {
          t: 'p',
          html: `This ${licence ? 'Leave and Licence' : 'Rent'} Agreement is made and executed at ${f(v, 'place', 30)} on this ${f(v, 'date', 30)}, by and between:`,
        },
        {
          t: 'p',
          html: `${person(v, 'landlord')} (hereinafter called the "<b>${owner}</b>", which expression shall, unless repugnant to the context or meaning thereof, include their heirs, legal representatives, executors and assigns) of the <b>FIRST PART</b>;`,
        },
        { t: 'p', html: '<b>AND</b>', center: true },
        {
          t: 'p',
          html: `${person(v, 'tenant')} (hereinafter called the "<b>${tenant}</b>", which expression shall, unless repugnant to the context or meaning thereof, include their heirs, legal representatives, executors and assigns) of the <b>SECOND PART</b>.`,
        },
        {
          t: 'p',
          html: `WHEREAS the ${Owner} is the lawful owner of the premises${details ? `, being ${pf(v, 'propertyDetails')},` : ''} situated at ${f(v, 'property', 80)} (hereinafter called the "said premises"), and the ${Tenant} has approached the ${Owner} to take the said premises on ${licence ? 'leave and licence' : 'rent'} for ${purpose} use, to which the ${Owner} has agreed on the following terms and conditions.`,
        },
        { t: 'h', text: 'Now this agreement witnesseth as under' },
        { t: 'clauses', items: clauses },
        {
          t: 'p',
          html: `IN WITNESS WHEREOF, both the parties have signed this agreement at the place and on the date first mentioned above, in the presence of the following witnesses, after reading and understanding its contents.`,
        },
        {
          t: 'sign',
          signers: [
            { label: `${owner} (First Party)`, name: pf(v, 'landlordName', 40) },
            { label: `${tenant} (Second Party)`, name: pf(v, 'tenantName', 40) },
          ],
        },
        { t: 'witnesses', rows: witnessRows(v) },
      ],
    };
  },
};

const generalAffidavit: AgreementDoc = {
  id: 'general-affidavit',
  group: 'affidavit',
  title: 'General affidavit',
  hint: 'Your own statements, with deponent and verification',
  icon: 'document-text',
  stamp: true,
  fields: [
    ...personFields('dep', 'Deponent (you)', 'Your', { occupation: true }),
    { key: 'statements', label: 'Statements', section: 'Statements', type: 'multiline', required: true, hint: 'One statement per line. Each becomes a numbered "That …" point.', placeholder: 'I am a citizen of India\nMy date of birth is 12/03/1990' },
    ...placeDateFields(),
  ],
  build: (v) => ({
    title: 'Affidavit',
    blocks: [
      { t: 'p', html: `I, ${person(v, 'dep', true)}, do hereby solemnly affirm and declare as under:` },
      {
        t: 'clauses',
        items: [
          ...lines(v, 'statements').map((line) => `That ${line.replace(/^that\s+/i, '').replace(LOWER_FIRST, (c) => c.toLowerCase())}${/[.!?]$/.test(line) ? '' : '.'}`),
          'That the above statements are true and correct to the best of my knowledge and belief.',
        ],
      },
      { t: 'sign', signers: [{ label: 'DEPONENT', name: pf(v, 'depName', 40) }] },
      { t: 'verify', html: verification(v), signer: 'DEPONENT' },
    ],
  }),
};

const nameChange: AgreementDoc = {
  id: 'name-change-affidavit',
  group: 'affidavit',
  title: 'Name change affidavit',
  hint: 'Old and new name are the same person',
  icon: 'swap-horizontal',
  stamp: true,
  fields: [
    { key: 'oldName', label: 'Old name', section: 'Names', required: true, placeholder: 'Name as on old documents' },
    { key: 'depName', label: 'New name', section: 'Names', required: true, placeholder: 'Name you will use now' },
    { key: 'reason', label: 'Reason (optional)', section: 'Names', placeholder: 'after marriage / spelling correction / numerology' },
    { key: 'documents', label: 'Documents to update', section: 'Names', placeholder: 'Aadhaar card, PAN card, bank account' },
    { key: 'depRel', label: 'Relation', section: 'About you', type: 'choice', options: ['S/o', 'D/o', 'W/o', 'C/o'] },
    { key: 'depParent', label: "Father's / husband's name", section: 'About you' },
    { key: 'depAge', label: 'Age (years)', section: 'About you', type: 'number' },
    { key: 'depAddress', label: 'Address', section: 'About you', type: 'multiline' },
    ...placeDateFields(),
  ],
  build: (v) => ({
    title: 'Affidavit for Change of Name',
    blocks: [
      { t: 'p', html: `I, ${person(v, 'dep')}, do hereby solemnly affirm and declare as under:` },
      {
        t: 'clauses',
        items: [
          `That I was earlier known as ${f(v, 'oldName', 45)}.`,
          `That I have changed my name from ${f(v, 'oldName', 40)} to ${f(v, 'depName', 40)}${val(v, 'reason') ? ` ${escapeHtml(reasonPhrase(val(v, 'reason')))}` : ''}.`,
          `That henceforth I shall be known as ${f(v, 'depName', 40)} for all purposes.`,
          `That ${f(v, 'oldName', 35)} and ${f(v, 'depName', 35)} are the names of one and the same person, that is, myself.`,
          `That I shall get the change of name published in two daily newspapers and, where required, in the Official Gazette.`,
          `That this affidavit is being made to update my name in ${val(v, 'documents') ? f(v, 'documents') : 'my records and documents'} and for all other legal purposes.`,
          'That the above statements are true and correct to the best of my knowledge and belief.',
        ],
      },
      { t: 'sign', signers: [{ label: 'DEPONENT', name: pf(v, 'depName', 40) }] },
      { t: 'verify', html: verification(v), signer: 'DEPONENT' },
    ],
  }),
};

const addressAffidavit: AgreementDoc = {
  id: 'address-affidavit',
  group: 'affidavit',
  title: 'Address proof affidavit',
  hint: 'Where you live and since when',
  icon: 'location',
  stamp: true,
  fields: [
    ...personFields('dep', 'About you', 'Your'),
    { key: 'since', label: 'Living here since', section: 'Address', placeholder: 'March 2019' },
    { key: 'ownership', label: 'You live here as', section: 'Address', type: 'choice', options: ['Owner', 'Tenant', 'With family'] },
    { key: 'previous', label: 'Previous address (optional)', section: 'Address', type: 'multiline' },
    { key: 'purpose', label: 'Needed for', section: 'Address', placeholder: 'Aadhaar address update / gas connection / school admission' },
    ...placeDateFields(),
  ],
  build: (v) => {
    const as = val(v, 'ownership');
    const asText = as === 'Owner' ? 'as the owner of the said premises' : as === 'Tenant' ? 'as a tenant' : as === 'With family' ? 'along with my family' : '';
    return {
      title: 'Affidavit for Address Proof',
      blocks: [
        { t: 'p', html: `I, ${f(v, 'depName', 45)}, aged about ${f(v, 'depAge', 10)} years, ${relation(v, 'dep')} ${f(v, 'depParent', 40)}, do hereby solemnly affirm and declare as under:` },
        {
          t: 'clauses',
          items: [
            `That I am presently residing at ${f(v, 'depAddress', 80)}${asText ? ` ${asText}` : ''}${val(v, 'since') ? `, since ${f(v, 'since')}` : ''}.`,
            ...(val(v, 'previous') ? [`That before this, I was residing at ${f(v, 'previous', 60)}.`] : []),
            'That the above address is my correct and current residential address, and all communication may be sent to me at this address.',
            `That this affidavit is being made for the purpose of ${val(v, 'purpose') ? f(v, 'purpose') : blank(60)} and for no other purpose.`,
            'That the above statements are true and correct to the best of my knowledge and belief.',
          ],
        },
        { t: 'sign', signers: [{ label: 'DEPONENT', name: pf(v, 'depName', 40) }] },
        { t: 'verify', html: verification(v), signer: 'DEPONENT' },
      ],
    };
  },
};

const nocLandlord: AgreementDoc = {
  id: 'noc-landlord',
  group: 'affidavit',
  title: 'NOC from landlord',
  hint: 'Tenant may use the address for electricity, GST, passport',
  icon: 'key',
  stamp: true,
  selfSign: true,
  fields: [
    ...personFields('landlord', 'Owner', 'Owner'),
    { key: 'landlordPhone', label: 'Owner phone', section: 'Owner', type: 'phone' },
    { key: 'tenantName', label: 'Tenant name', section: 'Tenant & property', required: true },
    { key: 'property', label: 'Property address', section: 'Tenant & property', type: 'multiline', required: true },
    { key: 'since', label: 'Tenant since', section: 'Tenant & property', placeholder: '01/04/2025' },
    { key: 'purpose', label: 'Tenant may use the address for', section: 'Tenant & property', required: true, placeholder: 'a new electricity connection / GST registration / passport' },
    ...placeDateFields(),
  ],
  build: (v, ctx) => ({
    title: 'No Objection Certificate',
    note: 'To whomsoever it may concern',
    blocks: [
      {
        t: 'p',
        html: `I, ${person(v, 'landlord')}, am the lawful owner of the property situated at ${f(v, 'property', 80)}.`,
      },
      {
        t: 'p',
        html: `I hereby confirm that ${f(v, 'tenantName', 45)} is occupying the said property as my tenant${val(v, 'since') ? ` since ${f(v, 'since')}` : ''}, and I have <b>no objection</b> to ${f(v, 'tenantName', 40)} using the address of the said property for ${f(v, 'purpose', 60)}.`,
      },
      {
        t: 'p',
        html: 'This certificate does not create any right, title or interest in the said property in favour of the tenant, other than the tenancy, and is issued at the request of the tenant.',
      },
      { t: 'placeDate', place: pf(v, 'place', 30), date: pf(v, 'date', 30) },
      {
        t: 'sign',
        signers: [{ label: 'OWNER', name: `${pf(v, 'landlordName', 40)}${val(v, 'landlordPhone') ? `<br/>Ph: ${pf(v, 'landlordPhone')}` : ''}`, sig: ctx.signature }],
      },
    ],
  }),
};

const nocEmployer: AgreementDoc = {
  id: 'noc-employer',
  group: 'affidavit',
  title: 'NOC from employer',
  hint: 'For passport, visa, higher studies or travel',
  icon: 'business',
  stamp: false,
  selfSign: true,
  fields: [
    { key: 'company', label: 'Company name', section: 'Company', required: true },
    { key: 'companyAddress', label: 'Company address', section: 'Company', type: 'multiline' },
    { key: 'companyContact', label: 'Phone / email', section: 'Company' },
    { key: 'ref', label: 'Reference no.', section: 'Company', placeholder: 'HR/NOC/2026/014' },
    { key: 'empName', label: 'Employee name', section: 'Employee', required: true },
    { key: 'designation', label: 'Designation', section: 'Employee', placeholder: 'Senior Accountant' },
    { key: 'empId', label: 'Employee ID', section: 'Employee' },
    { key: 'joined', label: 'Working since', section: 'Employee', placeholder: '15/06/2021' },
    { key: 'purpose', label: 'No objection to', section: 'Employee', required: true, placeholder: 'apply for an Indian passport / travel to Dubai from 10/05/2026 to 20/05/2026' },
    { key: 'signatory', label: 'Signed by (name)', section: 'Signed by' },
    { key: 'signatoryRole', label: 'Signatory designation', section: 'Signed by', placeholder: 'HR Manager' },
    ...placeDateFields('Signed by'),
  ],
  build: (v, ctx) => ({
    title: 'No Objection Certificate',
    letterhead: {
      name: val(v, 'company') ? escapeHtml(val(v, 'company')) : blank(70),
      lines: [val(v, 'companyAddress'), val(v, 'companyContact')].filter(Boolean).map((s) => escapeHtml(s).replace(/\n/g, ', ')),
    },
    blocks: [
      { t: 'placeDate', place: val(v, 'ref') ? `Ref: ${pf(v, 'ref')}` : '', date: pf(v, 'date', 30) },
      { t: 'p', html: '<b>TO WHOMSOEVER IT MAY CONCERN</b>', center: true },
      {
        t: 'p',
        html: `This is to certify that ${f(v, 'empName', 45)}${val(v, 'empId') ? ` (Employee ID: ${f(v, 'empId')})` : ''} is working with ${f(v, 'company', 45)} as ${f(v, 'designation', 35)}${val(v, 'joined') ? ` since ${f(v, 'joined')}` : ''}.`,
      },
      { t: 'p', html: `The company has <b>no objection</b> to ${f(v, 'empName', 40)} to ${f(v, 'purpose', 70)}.` },
      { t: 'p', html: 'This certificate is issued at the request of the employee for the above purpose only.' },
      {
        t: 'close',
        lines: [`For <b>${pf(v, 'company', 45)}</b>`],
        sig: ctx.signature,
      },
      { t: 'p', html: `${f(v, 'signatory', 40)}<br/>${pf(v, 'signatoryRole', 30)}` },
    ],
  }),
};

const nocParent: AgreementDoc = {
  id: 'noc-parent',
  group: 'affidavit',
  title: 'NOC from parent',
  hint: 'Consent for a trip, admission, travel or job',
  icon: 'people',
  stamp: false,
  selfSign: true,
  fields: [
    { key: 'parentName', label: 'Parent / guardian name', section: 'Parent / guardian', required: true },
    { key: 'parentRel', label: 'You are the', section: 'Parent / guardian', type: 'choice', options: ['Father', 'Mother', 'Guardian'] },
    { key: 'parentAddress', label: 'Address', section: 'Parent / guardian', type: 'multiline' },
    { key: 'parentPhone', label: 'Phone', section: 'Parent / guardian', type: 'phone' },
    { key: 'childName', label: 'Son / daughter / ward name', section: 'Child', required: true },
    { key: 'childAge', label: 'Age (years)', section: 'Child', type: 'number' },
    { key: 'childClass', label: 'Studying in / working at', section: 'Child', placeholder: 'Class 10-B, Kendriya Vidyalaya' },
    { key: 'purpose', label: 'No objection to', section: 'Child', required: true, placeholder: 'go on the school trip to Shimla from 12/05/2026 to 16/05/2026' },
    { key: 'addressTo', label: 'Addressed to (optional)', section: 'Child', placeholder: 'The Principal, Kendriya Vidyalaya' },
    ...placeDateFields(),
  ],
  build: (v, ctx) => {
    const rel = val(v, 'parentRel');
    const relText = rel ? escapeHtml(rel.toLowerCase()) : 'father / mother / guardian';
    return {
      title: 'No Objection Certificate',
      note: val(v, 'addressTo') ? undefined : 'To whomsoever it may concern',
      blocks: [
        ...(val(v, 'addressTo') ? [{ t: 'to' as const, lines: ['To,', ...val(v, 'addressTo').split(/,|\n/).map((s) => escapeHtml(s.trim())).filter(Boolean)] }] : []),
        {
          t: 'p',
          html: `I, ${f(v, 'parentName', 45)}, resident of ${f(v, 'parentAddress', 70)}, am the ${relText} of ${f(v, 'childName', 40)}${val(v, 'childAge') ? `, aged ${f(v, 'childAge')} years` : ''}${val(v, 'childClass') ? `, ${pf(v, 'childClass')}` : ''}.`,
        },
        { t: 'p', html: `I hereby give my consent and have <b>no objection</b> to my ${rel === 'Guardian' ? 'ward' : 'child'} ${f(v, 'childName', 40)} being allowed to ${f(v, 'purpose', 70)}.` },
        { t: 'p', html: 'I have read and understood the arrangements, and I take full responsibility for this decision.' },
        { t: 'placeDate', place: pf(v, 'place', 30), date: pf(v, 'date', 30) },
        {
          t: 'sign',
          signers: [{ label: rel ? rel.toUpperCase() : 'PARENT / GUARDIAN', name: `${pf(v, 'parentName', 40)}${val(v, 'parentPhone') ? `<br/>Ph: ${pf(v, 'parentPhone')}` : ''}`, sig: ctx.signature }],
        },
      ],
    };
  },
};

const vehicleSale: AgreementDoc = {
  id: 'vehicle-sale',
  group: 'sale',
  title: 'Vehicle sale agreement',
  hint: 'Bike or car: price, handover time and who pays challans',
  icon: 'car',
  stamp: true,
  fields: [
    ...personFields('seller', 'Seller', 'Seller'),
    ...personFields('buyer', 'Buyer', 'Buyer'),
    { key: 'vehicleType', label: 'Vehicle', section: 'Vehicle', type: 'choice', options: ['Two-wheeler', 'Car', 'Other'] },
    { key: 'model', label: 'Make & model', section: 'Vehicle', required: true, placeholder: 'Honda Activa 6G' },
    { key: 'regNo', label: 'Registration no.', section: 'Vehicle', required: true, placeholder: 'MH 12 AB 1234' },
    { key: 'chassis', label: 'Chassis no.', section: 'Vehicle' },
    { key: 'engine', label: 'Engine no.', section: 'Vehicle' },
    { key: 'year', label: 'Year & colour', section: 'Vehicle', placeholder: '2021, pearl white' },
    { key: 'price', label: 'Sale price (₹)', section: 'Payment & handover', type: 'number', required: true },
    { key: 'paid', label: 'Paid today (₹)', section: 'Payment & handover', type: 'number', hint: 'Leave empty if the full price is paid.' },
    { key: 'mode', label: 'Paid by', section: 'Payment & handover', type: 'choice', options: ['Cash', 'UPI', 'Bank transfer', 'Cheque'] },
    { key: 'handoverDate', label: 'Handover date', section: 'Payment & handover', type: 'date' },
    { key: 'handoverTime', label: 'Handover time', section: 'Payment & handover', placeholder: '4:30 PM' },
    ...placeDateFields('Payment & handover'),
    ...witnessFields,
  ],
  build: (v) => {
    const price = num(v, 'price');
    const paid = num(v, 'paid');
    const balance = price && paid && paid < price ? price - paid : 0;
    const mode = val(v, 'mode') ? ` by ${escapeHtml(val(v, 'mode'))}` : '';
    const when = `${f(v, 'handoverDate', 26)} at ${f(v, 'handoverTime', 18)}`;
    const vehicle = (val(v, 'vehicleType') || 'vehicle').toLowerCase();
    return {
      title: 'Vehicle Sale Agreement',
      blocks: [
        { t: 'p', html: `This Vehicle Sale Agreement is made at ${f(v, 'place', 30)} on ${f(v, 'date', 30)}, between:` },
        { t: 'p', html: `${person(v, 'seller')} (hereinafter called the "<b>SELLER</b>") of the <b>FIRST PART</b>;` },
        { t: 'p', html: '<b>AND</b>', center: true },
        { t: 'p', html: `${person(v, 'buyer')} (hereinafter called the "<b>BUYER</b>") of the <b>SECOND PART</b>.` },
        { t: 'p', html: `The Seller is the registered owner of the ${escapeHtml(vehicle)} described below (hereinafter called the "said vehicle"):` },
        {
          t: 'kv',
          rows: [
            ['Make & model', f(v, 'model', 50)],
            ['Registration no.', f(v, 'regNo', 40)],
            ['Chassis no.', f(v, 'chassis', 50)],
            ['Engine no.', f(v, 'engine', 50)],
            ['Year & colour', f(v, 'year', 40)],
          ],
        },
        { t: 'h', text: 'Both parties agree as follows' },
        {
          t: 'clauses',
          items: [
            `That the Seller has agreed to sell, and the Buyer has agreed to buy, the said vehicle for a total price of ${amt(v, 'price')}.`,
            balance
              ? `That the Buyer has paid ${amt(v, 'paid')}${mode} to the Seller today, and the balance of <b>${money(balance)}</b> (${escapeHtml(amountInWords(balance))}) shall be paid at the time of handover.`
              : `That the Buyer has paid the full price${mode} and the Seller acknowledges its receipt.`,
            `That the Seller has handed over / shall hand over the said vehicle, along with its keys, original RC, insurance papers and PUC certificate, to the Buyer on ${when}.`,
            `That all traffic challans, accidents, offences, taxes, loans and other liabilities in respect of the said vehicle up to ${when} shall be the sole responsibility of the Seller, and thereafter the sole responsibility of the Buyer.`,
            'That the Seller declares that the said vehicle is free from any loan, hypothecation, dispute, theft case or legal proceeding.',
            'That the Seller shall sign Form 29, Form 30 and all other papers needed to transfer the registration to the name of the Buyer, and the Buyer shall get the transfer done at the RTO within 30 days at their own cost.',
            'That the Buyer has inspected the said vehicle and is satisfied with its condition, and shall have no claim against the Seller about its condition afterwards.',
          ],
        },
        { t: 'p', html: 'IN WITNESS WHEREOF, both parties have signed this agreement in the presence of the witnesses below.' },
        {
          t: 'sign',
          signers: [
            { label: 'SELLER', name: pf(v, 'sellerName', 40) },
            { label: 'BUYER', name: pf(v, 'buyerName', 40) },
          ],
        },
        { t: 'witnesses', rows: witnessRows(v) },
      ],
    };
  },
};

const loanAgreement: AgreementDoc = {
  id: 'loan-agreement',
  group: 'sale',
  title: 'Loan agreement / promissory note',
  hint: 'Money lent to a friend or relative, with repayment',
  icon: 'cash',
  stamp: true,
  fields: [
    { key: 'format', label: 'Format', section: 'Loan', type: 'choice', options: ['Loan agreement', 'Promissory note'] },
    { key: 'amount', label: 'Loan amount (₹)', section: 'Loan', type: 'number', required: true },
    { key: 'interest', label: 'Interest (% per year)', section: 'Loan', type: 'number', hint: 'Leave empty or 0 for an interest-free loan.' },
    { key: 'mode', label: 'Given by', section: 'Loan', type: 'choice', options: ['Cash', 'UPI', 'Bank transfer', 'Cheque'] },
    { key: 'repayment', label: 'Repayment', section: 'Loan', type: 'choice', options: ['One time', 'Monthly'] },
    { key: 'repayBy', label: 'Repay by (date)', section: 'Loan', type: 'date', hint: 'For one-time repayment, or the last instalment.' },
    { key: 'emi', label: 'Monthly instalment (₹)', section: 'Loan', type: 'number', hint: 'Only for monthly repayment.' },
    ...personFields('lender', 'Lender', 'Lender'),
    ...personFields('borrower', 'Borrower', 'Borrower'),
    ...placeDateFields(),
    ...witnessFields,
  ],
  build: (v) => {
    const rate = num(v, 'interest');
    const monthly = val(v, 'repayment') === 'Monthly';
    const mode = val(v, 'mode') ? escapeHtml(val(v, 'mode').toLowerCase()) : 'cash';
    if (val(v, 'format') === 'Promissory note') {
      return {
        title: 'Promissory Note',
        blocks: [
          { t: 'placeDate', place: pf(v, 'place', 30), date: pf(v, 'date', 30) },
          { t: 'amount', html: num(v, 'amount') ? money(num(v, 'amount')) : `₹${blank(30)}` },
          {
            t: 'p',
            html: `On demand, I, ${person(v, 'borrower')}, promise to pay ${f(v, 'lenderName', 45)}, ${relation(v, 'lender')} ${f(v, 'lenderParent', 40)}, resident of ${f(v, 'lenderAddress', 70)}, or order, the sum of ${amt(v, 'amount')}${rate ? `, together with interest at the rate of <b>${rate}% per annum</b> from the date hereof` : ''}, for value received ${mode === 'cash' ? 'in cash' : `by ${mode}`}.`,
          },
          {
            t: 'sign',
            signers: [{ label: 'BORROWER', name: pf(v, 'borrowerName', 40), stamp: true }],
          },
          { t: 'witnesses', rows: witnessRows(v) },
        ],
      };
    }
    const repay = monthly
      ? `That the Borrower shall repay the loan in monthly instalments of ${amt(v, 'emi')}, payable on or before the 10th day of every month, the last instalment being due on ${f(v, 'repayBy', 28)}.`
      : `That the Borrower shall repay the entire loan amount${rate ? ' together with interest' : ''} in one payment on or before ${f(v, 'repayBy', 28)}.`;
    return {
      title: 'Loan Agreement',
      blocks: [
        { t: 'p', html: `This Loan Agreement is made at ${f(v, 'place', 30)} on ${f(v, 'date', 30)}, between:` },
        { t: 'p', html: `${person(v, 'lender')} (hereinafter called the "<b>LENDER</b>") of the <b>FIRST PART</b>;` },
        { t: 'p', html: '<b>AND</b>', center: true },
        { t: 'p', html: `${person(v, 'borrower')} (hereinafter called the "<b>BORROWER</b>") of the <b>SECOND PART</b>.` },
        { t: 'h', text: 'Both parties agree as follows' },
        {
          t: 'clauses',
          items: [
            `That the Lender has given, and the Borrower has received, a loan of ${amt(v, 'amount')} by ${mode} on the date of this agreement.`,
            rate
              ? `That the loan shall carry simple interest at the rate of <b>${rate}% per annum</b>, calculated on the outstanding amount.`
              : 'That the loan is interest-free.',
            repay,
            'That the Borrower may repay the loan, in whole or in part, before the due date without any penalty.',
            'That if the Borrower fails to repay any amount on time, the Lender shall be entitled to recover the entire outstanding amount at once, along with the costs of recovery, by due process of law.',
            'That the Lender shall give a written receipt for every repayment received.',
          ],
        },
        { t: 'p', html: 'IN WITNESS WHEREOF, both parties have signed this agreement in the presence of the witnesses below.' },
        {
          t: 'sign',
          signers: [
            { label: 'LENDER', name: pf(v, 'lenderName', 40) },
            { label: 'BORROWER', name: pf(v, 'borrowerName', 40), stamp: true },
          ],
        },
        { t: 'witnesses', rows: witnessRows(v) },
      ],
    };
  },
};

const moneyReceipt: AgreementDoc = {
  id: 'money-receipt',
  group: 'sale',
  title: 'Money receipt',
  hint: 'Cash, UPI or cheque received, amount in words',
  icon: 'receipt',
  stamp: false,
  selfSign: true,
  fields: [
    { key: 'issuer', label: 'Your name / business', section: 'Received by', placeholder: 'Shown at the top' },
    { key: 'issuerDetails', label: 'Address / phone', section: 'Received by' },
    { key: 'receiptNo', label: 'Receipt no.', section: 'Received by', placeholder: '001' },
    { key: 'from', label: 'Received from', section: 'Payment', required: true },
    { key: 'amount', label: 'Amount (₹)', section: 'Payment', type: 'number', required: true },
    { key: 'mode', label: 'Paid by', section: 'Payment', type: 'choice', options: ['Cash', 'UPI', 'Cheque', 'Bank transfer'] },
    { key: 'reference', label: 'Cheque / UPI reference', section: 'Payment', hint: 'Cheque no. and bank, or UPI transaction ID.' },
    { key: 'towards', label: 'Towards', section: 'Payment', required: true, placeholder: 'advance for kitchen work / tuition fee for May 2026' },
    { key: 'stampBox', label: 'Revenue stamp box', section: 'Payment', type: 'choice', options: ['Yes', 'No'], hint: 'Needed for cash receipts above ₹5,000.' },
    ...placeDateFields(),
  ],
  build: (v, ctx) => {
    const n = num(v, 'amount');
    const mode = val(v, 'mode') || 'Cash';
    const ref = val(v, 'reference');
    return {
      title: 'Money Receipt',
      letterhead: val(v, 'issuer') ? { name: escapeHtml(val(v, 'issuer')), lines: val(v, 'issuerDetails') ? [escapeHtml(val(v, 'issuerDetails'))] : [] } : undefined,
      blocks: [
        { t: 'placeDate', place: `Receipt no. ${pf(v, 'receiptNo', 20)}`, date: `${val(v, 'place') ? `${pf(v, 'place')}, ` : ''}${pf(v, 'date', 30)}` },
        { t: 'amount', html: n ? money(n) : `₹${blank(30)}` },
        {
          t: 'p',
          html: `Received with thanks from ${f(v, 'from', 60)} a sum of ${amt(v, 'amount')} by <b>${escapeHtml(mode)}</b>${ref ? ` (${mode === 'Cheque' ? 'Cheque no.' : 'Ref.'} ${f(v, 'reference')})` : ''} towards ${f(v, 'towards', 70)}.`,
        },
        ...(mode === 'Cheque' ? [{ t: 'p' as const, html: '<i>Subject to realisation of the cheque.</i>' }] : []),
        {
          t: 'sign',
          signers: [{ label: 'RECEIVED BY', name: val(v, 'issuer') ? pf(v, 'issuer') : blank(40), sig: ctx.signature, stamp: val(v, 'stampBox') !== 'No' && (n > 5000 || val(v, 'stampBox') === 'Yes') }],
        },
      ],
    };
  },
};

/* Letters */

const salutation = (v: Values) => (val(v, 'salutation') ? escapeHtml(val(v, 'salutation')) : 'Respected Sir / Madam');

function toLines(v: Values) {
  return ['To,', ...[val(v, 'toName'), val(v, 'toOrg'), val(v, 'toAddress')].flatMap((s) => s.split('\n')).map((s) => escapeHtml(s.trim())).filter(Boolean)];
}

const toFields: DocField[] = [
  { key: 'toName', label: 'To', section: 'To', required: true, placeholder: 'The Principal / The Manager' },
  { key: 'toOrg', label: 'School / company', section: 'To' },
  { key: 'toAddress', label: 'Address', section: 'To', type: 'multiline' },
  { key: 'salutation', label: 'Greeting', section: 'To', type: 'choice', options: ['Respected Sir', 'Respected Madam', 'Dear Sir / Madam'] },
];

const leaveApplication: AgreementDoc = {
  id: 'leave-application',
  group: 'letters',
  title: 'Leave application',
  hint: 'For school, college or office',
  icon: 'calendar',
  letter: true,
  stamp: false,
  selfSign: true,
  fields: [
    ...toFields,
    { key: 'name', label: 'Your name', section: 'From', required: true },
    { key: 'role', label: 'Class / designation', section: 'From', placeholder: 'Class 8-A, Roll no. 21 / Sales Executive' },
    { key: 'fromDate', label: 'Leave from', section: 'Leave', type: 'date', required: true },
    { key: 'toDate', label: 'Leave to', section: 'Leave', type: 'date', required: true },
    { key: 'reason', label: 'Reason', section: 'Leave', type: 'multiline', required: true, placeholder: 'I am suffering from high fever and the doctor has advised rest' },
    { key: 'date', label: 'Date', section: 'Leave', type: 'date' },
  ],
  build: (v, ctx) => {
    const a = parseDate(val(v, 'fromDate'));
    const b = parseDate(val(v, 'toDate'));
    const days = a && b && b >= a ? Math.round((b.getTime() - a.getTime()) / 86400000) + 1 : 0;
    const reason = val(v, 'reason').replace(/[.\s]+$/, '');
    return {
      title: '',
      blocks: [
        { t: 'to', lines: toLines(v) },
        { t: 'placeDate', place: '', date: `Date: ${pf(v, 'date', 30)}` },
        { t: 'subject', html: `Application for leave from ${pf(v, 'fromDate', 24)} to ${pf(v, 'toDate', 24)}` },
        { t: 'p', html: `${salutation(v)},` },
        {
          t: 'p',
          html: `With due respect, I, ${f(v, 'name', 40)}${val(v, 'role') ? `, ${pf(v, 'role')}` : ''}, wish to inform you that ${reason ? escapeHtml(reason.replace(LOWER_FIRST, (c) => c.toLowerCase())) : blank(90)}.`,
        },
        {
          t: 'p',
          html: `Therefore, I request you to kindly grant me leave for ${days ? `<b>${days} day${days === 1 ? '' : 's'}</b>` : blank(14)}, from ${f(v, 'fromDate', 24)} to ${f(v, 'toDate', 24)}. I shall be very thankful to you.`,
        },
        { t: 'close', lines: ['Yours faithfully,'], sig: ctx.signature },
        { t: 'p', html: `${f(v, 'name', 40)}${val(v, 'role') ? `<br/>${pf(v, 'role')}` : ''}` },
      ],
    };
  },
};

const resignation: AgreementDoc = {
  id: 'resignation-letter',
  group: 'letters',
  title: 'Resignation letter',
  hint: 'Polite, with notice period and last working day',
  icon: 'exit',
  letter: true,
  stamp: false,
  selfSign: true,
  fields: [
    ...toFields,
    { key: 'name', label: 'Your name', section: 'From', required: true },
    { key: 'role', label: 'Your designation', section: 'From', required: true },
    { key: 'empId', label: 'Employee ID', section: 'From' },
    { key: 'lastDay', label: 'Last working day', section: 'Resignation', type: 'date', required: true },
    { key: 'notice', label: 'Notice period', section: 'Resignation', placeholder: '30 days' },
    { key: 'reason', label: 'Reason (optional)', section: 'Resignation', placeholder: 'to pursue a new opportunity' },
    { key: 'date', label: 'Date', section: 'Resignation', type: 'date' },
  ],
  build: (v, ctx) => ({
    title: '',
    blocks: [
      { t: 'to', lines: toLines(v) },
      { t: 'placeDate', place: '', date: `Date: ${pf(v, 'date', 30)}` },
      { t: 'subject', html: `Resignation from the post of ${pf(v, 'role', 40)}` },
      { t: 'p', html: `${salutation(v)},` },
      {
        t: 'p',
        html: `Please accept this letter as formal notice of my resignation from the position of ${f(v, 'role', 40)}${val(v, 'toOrg') ? ` at ${f(v, 'toOrg')}` : ''}${val(v, 'reason') ? `, ${escapeHtml(val(v, 'reason').replace(/[.\s]+$/, '').replace(/^(?!to |as |because |due )/i, 'as '))}` : ''}. As per my ${val(v, 'notice') ? `notice period of ${f(v, 'notice')}` : 'notice period'}, my last working day will be ${f(v, 'lastDay', 28)}.`,
      },
      {
        t: 'p',
        html: 'I am grateful for the opportunities and support I have received during my time here. I will complete my pending work and help with a smooth handover of my responsibilities before I leave.',
      },
      { t: 'p', html: 'Kindly accept my resignation and arrange for my relieving letter and full and final settlement.' },
      { t: 'close', lines: ['Thanking you,', 'Yours sincerely,'], sig: ctx.signature },
      { t: 'p', html: `${f(v, 'name', 40)}<br/>${pf(v, 'role', 30)}${val(v, 'empId') ? `<br/>Employee ID: ${pf(v, 'empId')}` : ''}` },
    ],
  }),
};

const generalApplication: AgreementDoc = {
  id: 'general-application',
  group: 'letters',
  title: 'Application',
  hint: 'To the principal, manager, bank or society',
  icon: 'create',
  letter: true,
  stamp: false,
  selfSign: true,
  fields: [
    ...toFields,
    { key: 'subject', label: 'Subject', section: 'Application', required: true, placeholder: 'Request for issue of bonafide certificate' },
    { key: 'body', label: 'Your request', section: 'Application', type: 'multiline', required: true, hint: 'A blank line starts a new paragraph.' },
    { key: 'name', label: 'Your name', section: 'From', required: true },
    { key: 'details', label: 'Class / designation / address', section: 'From', type: 'multiline' },
    { key: 'phone', label: 'Phone', section: 'From', type: 'phone' },
    { key: 'date', label: 'Date', section: 'From', type: 'date' },
  ],
  build: (v, ctx) => ({
    title: '',
    blocks: [
      { t: 'to', lines: toLines(v) },
      { t: 'placeDate', place: '', date: `Date: ${pf(v, 'date', 30)}` },
      { t: 'subject', html: pf(v, 'subject', 90) },
      { t: 'p', html: `${salutation(v)},` },
      ...(val(v, 'body')
        ? val(v, 'body')
            .split(/\n\s*\n/)
            .map((para) => ({ t: 'p' as const, html: escapeHtml(para.trim()).replace(/\n/g, '<br/>') }))
        : [{ t: 'p' as const, html: `${blank(150)}<br/>${blank(150)}<br/>${blank(150)}` }]),
      { t: 'p', html: 'I shall be very thankful to you.' },
      { t: 'close', lines: ['Thanking you,', 'Yours faithfully,'], sig: ctx.signature },
      {
        t: 'p',
        html: [f(v, 'name', 40), ...val(v, 'details').split('\n').map((s) => escapeHtml(s.trim())).filter(Boolean), val(v, 'phone') ? `Ph: ${pf(v, 'phone')}` : ''].filter(Boolean).join('<br/>'),
      },
    ],
  }),
};

const authorityLetter: AgreementDoc = {
  id: 'authority-letter',
  group: 'letters',
  title: 'Authority letter',
  hint: 'Let someone collect or submit on your behalf',
  icon: 'hand-right',
  letter: true,
  stamp: false,
  selfSign: true,
  fields: [
    ...toFields,
    { key: 'name', label: 'Your name', section: 'From', required: true },
    { key: 'address', label: 'Your address', section: 'From', type: 'multiline' },
    { key: 'phone', label: 'Your phone', section: 'From', type: 'phone' },
    { key: 'agent', label: 'Authorised person', section: 'Authorised person', required: true },
    { key: 'agentRel', label: 'Relation to you', section: 'Authorised person', placeholder: 'my brother / my colleague' },
    { key: 'agentId', label: 'Their ID proof', section: 'Authorised person', placeholder: 'Aadhaar ending 4821' },
    { key: 'task', label: 'Authorised to', section: 'Authorised person', type: 'multiline', required: true, placeholder: 'collect my original marksheet and transfer certificate' },
    { key: 'onDate', label: 'On or before (optional)', section: 'Authorised person', placeholder: '15/05/2026' },
    { key: 'reason', label: 'Why you cannot come (optional)', section: 'Authorised person', placeholder: 'I am out of station for work' },
    { key: 'date', label: 'Date', section: 'Authorised person', type: 'date' },
  ],
  build: (v, ctx) => ({
    title: '',
    blocks: [
      { t: 'to', lines: toLines(v) },
      { t: 'placeDate', place: '', date: `Date: ${pf(v, 'date', 30)}` },
      { t: 'subject', html: `Authorisation to ${pf(v, 'agent', 40)}` },
      { t: 'p', html: `${salutation(v)},` },
      {
        t: 'p',
        html: `I, ${f(v, 'name', 40)}${val(v, 'address') ? `, resident of ${pf(v, 'address')}` : ''}, hereby authorise ${f(v, 'agent', 40)}${val(v, 'agentRel') ? ` (${pf(v, 'agentRel')})` : ''}${val(v, 'agentId') ? `, holding ${f(v, 'agentId')}` : ''}, to ${f(v, 'task', 80)} on my behalf${val(v, 'onDate') ? ` on or before ${f(v, 'onDate')}` : ''}.`,
      },
      ...(val(v, 'reason') ? [{ t: 'p' as const, html: `I am unable to come in person because ${escapeHtml(val(v, 'reason').replace(/[.\s]+$/, '').replace(LOWER_FIRST, (c) => c.toLowerCase()))}.` }] : []),
      { t: 'p', html: 'Kindly cooperate with the authorised person. Any action taken by them for the above purpose shall be binding on me.' },
      {
        t: 'sign',
        signers: [
          { label: 'AUTHORISED PERSON', name: `${pf(v, 'agent', 40)}<br/>(specimen signature)` },
          { label: 'AUTHORISED BY', name: `${pf(v, 'name', 40)}${val(v, 'phone') ? `<br/>Ph: ${pf(v, 'phone')}` : ''}`, sig: ctx.signature },
        ],
      },
    ],
  }),
};

export const AGREEMENT_DOCS: AgreementDoc[] = [
  rentAgreement,
  generalAffidavit,
  nameChange,
  addressAffidavit,
  nocLandlord,
  nocEmployer,
  nocParent,
  vehicleSale,
  loanAgreement,
  moneyReceipt,
  leaveApplication,
  resignation,
  generalApplication,
  authorityLetter,
];

export const AGREEMENT_GROUPS: { id: AgreementGroupId; title: string; icon: AppIconName }[] = [
  { id: 'rent', title: 'Rent', icon: 'home' },
  { id: 'affidavit', title: 'Affidavits & NOC', icon: 'shield-checkmark' },
  { id: 'sale', title: 'Sale, loan & receipts', icon: 'cash' },
  { id: 'letters', title: 'Letters & applications', icon: 'mail' },
];

export function findAgreementDoc(id: string | undefined) {
  return AGREEMENT_DOCS.find((doc) => doc.id === id);
}

export const AGREEMENT_STYLES: { value: AgreementStyle; label: string; hint: string; thumb: ThumbSpec; letterThumb: ThumbSpec }[] = [
  { value: 'classic', label: 'Classic', hint: 'Serif, centred', thumb: { header: 'center', layout: 'single' }, letterThumb: { header: 'none', layout: 'letter' } },
  { value: 'bordered', label: 'Bordered', hint: 'Double frame', thumb: { header: 'center', layout: 'single', border: 'double' }, letterThumb: { header: 'none', layout: 'letter', border: 'double' } },
  { value: 'modern', label: 'Modern', hint: 'Black title bar', thumb: { header: 'bar', layout: 'single', rules: true }, letterThumb: { header: 'bar', layout: 'letter' } },
  { value: 'minimal', label: 'Minimal', hint: 'Clean, airy', thumb: { header: 'left', layout: 'single' }, letterThumb: { header: 'none', layout: 'letter' } },
  { value: 'legal', label: 'Legal', hint: 'Margin line', thumb: { header: 'center', layout: 'single', rules: true, border: 'thin' }, letterThumb: { header: 'center', layout: 'letter', border: 'thin' } },
];

/* ---------- rendering ---------- */

type StyleSpec = { side: number; left?: number; top: number; bottom: number; css: string; frame?: string };

const SERIF = `"Times New Roman", Times, "Noto Serif", "Noto Serif Devanagari", Georgia, serif`;
const SANS = `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Devanagari", sans-serif`;

const STYLES: Record<AgreementStyle, StyleSpec> = {
  classic: {
    side: 22,
    top: 18,
    bottom: 18,
    css: `
      body { font-family: ${SERIF}; font-size: 12pt; line-height: 1.6; }
      .content { text-align: justify; }
      .title { text-align: center; font-weight: 700; font-size: 17pt; text-transform: uppercase; letter-spacing: 1.5px; text-decoration: underline; text-underline-offset: 4px; margin: 0 0 2mm; }
      .note { text-align: center; font-style: italic; margin-bottom: 5mm; }
      .h { text-align: center; font-weight: 700; text-transform: uppercase; margin: 4mm 0 3mm; letter-spacing: 0.5px; }
      .lh { text-align: center; border-bottom: 1.5px solid #000; padding-bottom: 3mm; margin-bottom: 6mm; }
      .lh .name { font-size: 18pt; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; }
    `,
  },
  bordered: {
    side: 22,
    top: 20,
    bottom: 20,
    frame: `<div class="frame f1"></div><div class="frame f2"></div>`,
    css: `
      body { font-family: ${SERIF}; font-size: 12pt; line-height: 1.6; }
      .content { text-align: justify; }
      .frame { position: fixed; border: 2.2px solid #000; }
      .f1 { top: 9mm; left: 9mm; right: 9mm; bottom: 9mm; }
      .f2 { top: 11mm; left: 11mm; right: 11mm; bottom: 11mm; border-width: 0.8px; }
      .title { display: flex; align-items: center; gap: 4mm; justify-content: center; font-weight: 700; font-size: 16pt; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 2mm; }
      .title::before, .title::after { content: ''; flex: 1; border-top: 1px solid #000; border-bottom: 1px solid #000; height: 2px; }
      .note { text-align: center; font-style: italic; margin-bottom: 5mm; }
      .h { text-align: center; font-weight: 700; text-transform: uppercase; margin: 4mm 0 3mm; letter-spacing: 1px; }
      .lh { text-align: center; margin-bottom: 6mm; }
      .lh .name { font-size: 18pt; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; }
      .lh .rule { border-top: 1px solid #000; border-bottom: 1px solid #000; height: 2px; margin-top: 3mm; }
    `,
  },
  modern: {
    side: 18,
    top: 16,
    bottom: 16,
    css: `
      body { font-family: ${SANS}; font-size: 10.8pt; line-height: 1.55; }
      .title { background: #000; color: #fff; font-weight: 800; font-size: 15pt; text-transform: uppercase; letter-spacing: 1.2px; padding: 3.5mm 5mm; margin: 0 0 2mm; }
      .note { font-weight: 600; text-transform: uppercase; font-size: 9pt; letter-spacing: 1px; margin-bottom: 5mm; }
      .h { font-weight: 800; text-transform: uppercase; font-size: 9.5pt; letter-spacing: 1.2px; margin: 5mm 0 3mm; padding-bottom: 1.5mm; border-bottom: 2px solid #000; }
      .lh { background: #000; color: #fff; padding: 4mm 5mm; margin-bottom: 6mm; }
      .lh .name { font-size: 16pt; font-weight: 800; letter-spacing: 0.5px; }
      .lh .line { font-size: 9pt; }
      ol.clauses li::marker { font-weight: 800; }
      .subject { border-left: 3px solid #000; padding-left: 3mm; }
    `,
  },
  minimal: {
    side: 24,
    top: 22,
    bottom: 20,
    css: `
      body { font-family: ${SANS}; font-size: 10.5pt; line-height: 1.7; }
      .title { font-weight: 600; font-size: 18pt; letter-spacing: -0.2px; margin: 0 0 1mm; padding-bottom: 3mm; border-bottom: 0.8px solid #000; }
      .note { font-size: 9pt; text-transform: uppercase; letter-spacing: 1.5px; margin: 2mm 0 6mm; }
      .h { font-weight: 600; font-size: 9pt; text-transform: uppercase; letter-spacing: 1.5px; margin: 6mm 0 3mm; }
      .lh { margin-bottom: 7mm; padding-bottom: 3mm; border-bottom: 0.8px solid #000; }
      .lh .name { font-size: 15pt; font-weight: 600; }
      .lh .line { font-size: 9pt; }
    `,
  },
  legal: {
    side: 18,
    left: 38,
    top: 20,
    bottom: 18,
    frame: `<div class="margin m1"></div><div class="margin m2"></div><div class="topline"></div>`,
    css: `
      body { font-family: ${SERIF}; font-size: 12pt; line-height: 1.65; }
      .content { text-align: justify; }
      .margin { position: fixed; top: 0; bottom: 0; border-left: 1.2px solid #000; }
      .m1 { left: 30mm; }
      .m2 { left: 31.5mm; }
      .topline { position: fixed; top: 12mm; left: 30mm; right: 12mm; border-top: 1px solid #000; }
      .title { text-align: center; font-weight: 700; font-size: 16pt; text-transform: uppercase; letter-spacing: 1.5px; margin: 0 0 2mm; }
      .note { text-align: center; font-style: italic; margin-bottom: 5mm; }
      .h { text-align: center; font-weight: 700; text-transform: uppercase; text-decoration: underline; margin: 4mm 0 3mm; }
      .lh { text-align: center; margin-bottom: 6mm; border-bottom: 1px solid #000; padding-bottom: 3mm; }
      .lh .name { font-size: 17pt; font-weight: 700; text-transform: uppercase; }
      ol.clauses { list-style: none; padding-left: 0; counter-reset: clause; }
      ol.clauses li { position: relative; counter-increment: clause; }
      ol.clauses li::before { content: counter(clause) "."; position: absolute; left: -17.5mm; width: 9mm; text-align: right; font-weight: 700; }
      table.sigt { width: 100%; border-collapse: collapse; margin-top: 8mm; page-break-inside: avoid; break-inside: avoid; }
      table.sigt td, table.sigt th { border: 1px solid #000; padding: 2mm 3mm; vertical-align: top; text-align: left; font-size: 10.5pt; }
      table.sigt th { font-weight: 700; text-transform: uppercase; font-size: 9.5pt; letter-spacing: 0.5px; }
      table.sigt .sigcell { height: 20mm; vertical-align: bottom; }
    `,
  },
};

const COMMON_CSS = `
  @page { size: A4; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  * { box-sizing: border-box; }
  table.wrap { width: 100%; border-collapse: collapse; }
  table.wrap > thead > tr > td, table.wrap > tfoot > tr > td, table.wrap > tbody > tr > td { padding: 0; border: 0; }
  p { margin: 0 0 3.2mm; orphans: 3; widows: 3; }
  p.center { text-align: center; }
  .blank { display: inline-block; border-bottom: 1px solid #000; height: 1.05em; vertical-align: -0.2em; }
  ol.clauses { margin: 0 0 3mm; padding-left: 7mm; }
  ol.clauses li { margin-bottom: 2.2mm; padding-left: 1mm; page-break-inside: avoid; break-inside: avoid; }
  .stamp-space { height: 90mm; }
  .lh .line { margin-top: 0.5mm; }
  .to { margin: 0 0 4mm; line-height: 1.45; }
  .pd { display: flex; justify-content: space-between; margin: 0 0 4mm; }
  .subject { font-weight: 700; margin: 0 0 4mm; }
  table.kv { width: 100%; border-collapse: collapse; margin: 0 0 4mm; page-break-inside: avoid; break-inside: avoid; }
  table.kv td { border: 1px solid #000; padding: 1.8mm 3mm; text-align: left; }
  table.kv td:first-child { width: 38%; font-weight: 600; }
  .content { overflow-wrap: break-word; }
  table.kv td, .to, .signame, .wit .row { overflow-wrap: anywhere; }
  .signs { display: flex; justify-content: space-between; gap: 12mm; margin-top: 12mm; page-break-inside: avoid; break-inside: avoid; }
  .signs.one { justify-content: flex-end; }
  .signer { min-width: 62mm; max-width: 82mm; text-align: center; }
  .sigspace { height: 16mm; display: flex; align-items: flex-end; justify-content: center; }
  .sigline { border-top: 1px solid #000; padding-top: 1.5mm; font-weight: 700; font-size: 0.85em; letter-spacing: 0.5px; }
  .signame { font-size: 0.92em; margin-top: 0.5mm; }
  .rstamp { width: 20mm; height: 24mm; border: 1px solid #000; margin: 0 auto 2mm; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 7pt; line-height: 1.2; padding: 1mm; }
  .wit { margin-top: 10mm; page-break-inside: avoid; break-inside: avoid; }
  .wit .head { font-weight: 700; text-transform: uppercase; margin-bottom: 2mm; letter-spacing: 0.5px; }
  .wit .rows { display: flex; gap: 12mm; }
  .wit .row { flex: 1; }
  .wit .sigspace { height: 12mm; }
  .wit .lab { font-size: 0.9em; }
  .verify { margin-top: 10mm; page-break-inside: avoid; break-inside: avoid; }
  .verify .vh { text-align: center; font-weight: 700; text-decoration: underline; text-transform: uppercase; margin-bottom: 3mm; }
  .amount { display: inline-block; border: 2px solid #000; padding: 2.5mm 6mm; font-size: 17pt; font-weight: 800; margin: 0 0 5mm; }
  .close { margin-top: 8mm; page-break-inside: avoid; break-inside: avoid; }
  .close .sigspace { justify-content: flex-start; height: 16mm; }
`;

function signersHtml(signers: Signer[], style: AgreementStyle) {
  if (style === 'legal') {
    return `<table class="sigt"><tr>${signers.map((s) => `<th>${s.label}</th>`).join('')}</tr>
      <tr>${signers.map((s) => `<td class="sigcell">${s.stamp ? '<div class="rstamp">Revenue<br/>stamp</div>' : ''}${s.sig ?? ''}</td>`).join('')}</tr>
      <tr>${signers.map((s) => `<td>Name: ${s.name}</td>`).join('')}</tr></table>`;
  }
  return `<div class="signs${signers.length === 1 ? ' one' : ''}">${signers
    .map(
      (s) => `<div class="signer">${s.stamp ? '<div class="rstamp">Revenue<br/>stamp</div>' : ''}<div class="sigspace">${s.sig ?? ''}</div><div class="sigline">${s.label}</div><div class="signame">${s.name}</div></div>`
    )
    .join('')}</div>`;
}

function witnessesHtml(rows: string[], style: AgreementStyle) {
  if (style === 'legal') {
    return `<table class="sigt"><tr><th>Witness 1</th><th>Witness 2</th></tr>
      <tr>${rows.map(() => '<td class="sigcell"></td>').join('')}</tr>
      <tr>${rows.map((r) => `<td>Name & address:<br/>${r || `${blank(55)}<br/>${blank(55)}`}</td>`).join('')}</tr></table>`;
  }
  return `<div class="wit"><div class="head">Witnesses</div><div class="rows">${rows
    .map(
      (r, i) =>
        `<div class="row"><div class="lab">${i + 1}. Signature</div><div class="sigspace"></div><div style="border-top:1px solid #000"></div><div class="lab" style="margin-top:1.5mm">Name & address:</div><div>${r || `${blank(60)}<br/>${blank(60)}`}</div></div>`
    )
    .join('')}</div></div>`;
}

function blockHtml(block: Block, style: AgreementStyle): string {
  switch (block.t) {
    case 'p':
      return `<p${block.center ? ' class="center"' : ''}>${block.html}</p>`;
    case 'h':
      return `<div class="h">${escapeHtml(block.text)}</div>`;
    case 'clauses':
      return `<ol class="clauses">${block.items.map((item) => `<li>${item}</li>`).join('')}</ol>`;
    case 'to':
      return `<div class="to">${block.lines.join('<br/>')}</div>`;
    case 'subject':
      return `<div class="subject">Subject: ${block.html}</div>`;
    case 'kv':
      return `<table class="kv">${block.rows.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${v}</td></tr>`).join('')}</table>`;
    case 'sign':
      return signersHtml(block.signers, style);
    case 'witnesses':
      return witnessesHtml(block.rows, style);
    case 'verify':
      return `<div class="verify"><div class="vh">Verification</div><p>${block.html}</p>${signersHtml([{ label: block.signer, name: '' }], style)}</div>`;
    case 'placeDate':
      if (!block.place && !block.date) return '';
      return `<div class="pd"><span>${block.place}</span><span>${block.date}</span></div>`;
    case 'amount':
      return `<div class="amount">${block.html}</div>`;
    case 'close':
      return `<div class="close">${block.lines.join('<br/>')}<div class="sigspace">${block.sig ?? ''}</div></div>`;
  }
}

/** The finished A4 HTML. Long documents flow onto more pages; frames and margins repeat on every page. */
export function agreementHtml(
  doc: AgreementDoc,
  values: Values,
  options: { style: AgreementStyle; stampSpace?: boolean; signatureHtml?: string }
) {
  const built = doc.build(values, { signature: options.signatureHtml });
  const spec = STYLES[options.style];
  const left = spec.left ?? spec.side;
  const letterhead = built.letterhead
    ? `<div class="lh"><div class="name">${built.letterhead.name}</div>${built.letterhead.lines.map((line) => `<div class="line">${line}</div>`).join('')}${options.style === 'bordered' ? '<div class="rule"></div>' : ''}</div>`
    : '';
  const title = built.title ? `<div class="title">${escapeHtml(built.title)}</div>` : '';
  const note = built.note ? `<div class="note">${escapeHtml(built.note)}</div>` : built.title ? '<div style="height:4mm"></div>' : '';
  const stamp = options.stampSpace && doc.stamp ? '<div class="stamp-space"></div>' : '';
  const body = built.blocks.map((block) => blockHtml(block, options.style)).join('\n');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(doc.title)}</title>
<style>${COMMON_CSS}${spec.css}
  .content { padding: 0 ${spec.side}mm 0 ${left}mm; }
</style></head>
<body>
${spec.frame ?? ''}
<table class="wrap">
  <thead><tr><td><div style="height:${spec.top}mm"></div></td></tr></thead>
  <tfoot><tr><td><div style="height:${spec.bottom}mm"></div></td></tr></tfoot>
  <tbody><tr><td><div class="content">
    ${stamp}${letterhead}${title}${note}
    ${body}
  </div></td></tr></tbody>
</table>
</body></html>`;
}
