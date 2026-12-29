import type { AppIconName } from '@/components/app-icon';
import type { ThumbSpec } from '@/components/template-picker';
import { amountInWords, rupees } from '@/lib/bills/gst';
import { escapeHtml } from '@/lib/documents/html';

/*
 * Agreements, affidavits, NOCs, sale & loan papers and letters.
 * Each document is data (fields + a body builder + an example fill) and seven shared print styles draw it
 * (the last two are Plus styles).
 * Black only: the printer is a black thermal printer, so no grey fills.
 */

export type AgreementStyle = 'classic' | 'bordered' | 'modern' | 'minimal' | 'legal' | 'heritage' | 'court';
export type AgreementGroupId = 'rent' | 'affidavit' | 'sale' | 'police' | 'letters';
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
  /** A complete, realistic example fill: used for template previews and "Fill with an example". */
  sample?: Values;
  build: (values: Values, context: BuildContext) => Built;
};

/** The example values for a document (a fresh copy, safe to edit). */
export function sampleValues(doc: AgreementDoc): Values {
  return { ...(doc.sample ?? {}) };
}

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

/** Each line of a multiline field as a numbered "That …" clause. */
const thatClauses = (v: Values, key: string) =>
  lines(v, key).map((line) => `That ${line.replace(/^that\s+/i, '').replace(LOWER_FIRST, (c) => c.toLowerCase())}${/[.!?;:]$/.test(line) ? '' : '.'}`);

/** A free-text fragment that continues a sentence: lower-case first letter, no full stop. */
const fragment = (text: string) => escapeHtml(text.trim().replace(/[.\s]+$/, '').replace(LOWER_FIRST, (c) => c.toLowerCase()));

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
  sample: {
    kind: 'Rent agreement',
    purpose: 'Residential',
    place: 'Pune',
    date: '10/01/2026',
    landlordName: 'Suresh Ramchandra Patil',
    landlordRel: 'S/o',
    landlordParent: 'Ramchandra Patil',
    landlordAge: '58',
    landlordAddress: 'Flat 12, Shanti Kunj Society, Karve Road, Kothrud, Pune, Maharashtra 411038',
    tenantName: 'Ankit Sharma',
    tenantRel: 'S/o',
    tenantParent: 'Rajesh Kumar Sharma',
    tenantAge: '29',
    tenantAddress: 'Ward no. 6, Near Shiv Mandir, Ara, District Bhojpur, Bihar 802301',
    property: 'Flat no. B-304, Sai Residency, Baner Road, Baner, Pune, Maharashtra 411045',
    propertyDetails: '2 BHK flat on the third floor, semi-furnished',
    rent: '18000',
    dueDay: '5',
    deposit: '50000',
    start: '15/01/2026',
    months: '11',
    lockIn: '6',
    notice: '1',
    increase: '5',
    electricity: 'The Tenant pays electricity as per the separate meter reading; water charges are included in the rent',
    maintenance: 'Paid by the Landlord',
    fittings: '4 ceiling fans, 6 LED tube lights, 1 geyser, 2 wardrobes and a modular kitchen with chimney',
    extra: 'No pets shall be kept in the premises without the written consent of the Landlord\nThe Tenant may park one four-wheeler in the allotted basement slot',
    witness1: 'Mahesh Jadhav\nSr. No. 44, Warje, Pune 411058',
    witness2: 'Priya Deshmukh\nAundh Road, Khadki, Pune 411020',
  },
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
  sample: {
    depName: 'Meena Kumari',
    depRel: 'W/o',
    depParent: 'Ramesh Prasad',
    depAge: '42',
    depOccupation: 'Homemaker',
    depAddress: 'House no. 23, Gali no. 4, Shastri Nagar, Patna, Bihar 800023',
    statements:
      'I am a citizen of India and the above address is my permanent residence\nMy date of birth is 12/03/1984, as recorded in my Aadhaar card\nMy name is wrongly recorded as "Meena Devi" in my ration card, and Meena Kumari and Meena Devi are the names of one and the same person, that is, myself\nI am making this affidavit for correction of my name in the ration card',
    place: 'Patna',
    date: '15/01/2026',
  },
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
  sample: {
    oldName: 'Pooja Verma',
    depName: 'Pooja Agarwal',
    reason: 'after my marriage',
    documents: 'my Aadhaar card, PAN card, passport and bank accounts',
    depRel: 'W/o',
    depParent: 'Rohit Agarwal',
    depAge: '28',
    depAddress: 'A-56, Sector 62, Noida, Uttar Pradesh 201301',
    place: 'Noida',
    date: '15/01/2026',
  },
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
  sample: {
    depName: 'Rahul Yadav',
    depRel: 'S/o',
    depParent: 'Shyam Lal Yadav',
    depAge: '32',
    depAddress: 'House no. 118, Ward no. 7, Civil Lines, Jhansi, Uttar Pradesh 284001',
    since: 'March 2019',
    ownership: 'Tenant',
    previous: 'Village & Post Barua Sagar, Tehsil Jhansi, Uttar Pradesh 284201',
    purpose: 'updating my address in my Aadhaar card',
    place: 'Jhansi',
    date: '15/01/2026',
  },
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
  sample: {
    landlordName: 'Harpreet Singh',
    landlordRel: 'S/o',
    landlordParent: 'Gurdev Singh',
    landlordAge: '61',
    landlordAddress: 'House no. 1452, Sector 34-C, Chandigarh 160022',
    landlordPhone: '98140 23456',
    tenantName: 'Vikas Malhotra',
    property: 'House no. 2210, Ground floor, Sector 22-C, Chandigarh 160022',
    since: '01/04/2025',
    purpose: 'applying for a new electricity connection in his own name',
    place: 'Chandigarh',
    date: '15/01/2026',
  },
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
  sample: {
    company: 'Sunrise Infotech Pvt. Ltd.',
    companyAddress: '4th Floor, Cyber Towers, HITEC City, Hyderabad, Telangana 500081',
    companyContact: '040 4012 3456 | hr@sunriseinfotech.in',
    ref: 'HR/NOC/2026/014',
    empName: 'Kavya Reddy',
    designation: 'Senior Software Engineer',
    empId: 'SI-2187',
    joined: '15/06/2021',
    purpose: 'apply for an Indian passport',
    signatory: 'Srinivas Rao',
    signatoryRole: 'HR Manager',
    place: 'Hyderabad',
    date: '15/01/2026',
  },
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
      { t: 'p', html: `${f(v, 'signatory', 40)}<br/>${pf(v, 'signatoryRole', 30)}${val(v, 'place') ? `<br/>Place: ${pf(v, 'place')}` : ''}` },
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
  sample: {
    parentName: 'Rajendra Prasad Gupta',
    parentRel: 'Father',
    parentAddress: '12/4, Gandhi Nagar, Lucknow, Uttar Pradesh 226001',
    parentPhone: '94150 12345',
    childName: 'Aditi Gupta',
    childAge: '15',
    childClass: 'studying in Class 10-B, Kendriya Vidyalaya, Aliganj',
    purpose: 'go on the school educational trip to Shimla from 12/05/2026 to 16/05/2026',
    addressTo: 'The Principal, Kendriya Vidyalaya, Aliganj, Lucknow',
    place: 'Lucknow',
    date: '15/01/2026',
  },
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
  sample: {
    sellerName: 'Arjun Mehta',
    sellerRel: 'S/o',
    sellerParent: 'Prakash Mehta',
    sellerAge: '36',
    sellerAddress: 'C-14, Vaishali Nagar, Jaipur, Rajasthan 302021',
    buyerName: 'Imran Khan',
    buyerRel: 'S/o',
    buyerParent: 'Salim Khan',
    buyerAge: '27',
    buyerAddress: '88, Ramganj Bazaar, Jaipur, Rajasthan 302003',
    vehicleType: 'Two-wheeler',
    model: 'Honda Activa 6G',
    regNo: 'RJ 14 SK 4821',
    chassis: 'ME4JF91BCMG012345',
    engine: 'JF91EG1012345',
    year: '2021, pearl precious white',
    price: '52000',
    paid: '40000',
    mode: 'UPI',
    handoverDate: '18/01/2026',
    handoverTime: '4:30 PM',
    place: 'Jaipur',
    date: '15/01/2026',
    witness1: 'Rakesh Sharma\nA-21, Malviya Nagar, Jaipur 302017',
    witness2: 'Farhan Qureshi\n12, Johari Bazaar, Jaipur 302003',
  },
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
  sample: {
    format: 'Loan agreement',
    amount: '200000',
    interest: '8',
    mode: 'Bank transfer',
    repayment: 'Monthly',
    repayBy: '10/01/2027',
    emi: '17400',
    lenderName: 'Sanjay Joshi',
    lenderRel: 'S/o',
    lenderParent: 'Madhav Joshi',
    lenderAge: '48',
    lenderAddress: 'Plot 7, Shivaji Nagar, Nagpur, Maharashtra 440010',
    borrowerName: 'Deepak Wankhede',
    borrowerRel: 'S/o',
    borrowerParent: 'Vitthal Wankhede',
    borrowerAge: '39',
    borrowerAddress: 'Flat 3, Laxmi Apartments, Dharampeth, Nagpur, Maharashtra 440010',
    place: 'Nagpur',
    date: '15/01/2026',
    witness1: 'Anand Kale\nRamdaspeth, Nagpur 440010',
    witness2: 'Sunita Bhoyar\nSitabuldi, Nagpur 440012',
  },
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
  sample: {
    issuer: 'Shree Ganesh Interiors',
    issuerDetails: 'Shop 4, MG Road, Indore, Madhya Pradesh 452001 | 98260 11223',
    receiptNo: '0142',
    from: 'Mr. Alok Tiwari',
    amount: '25000',
    mode: 'UPI',
    reference: '602413987654',
    towards: 'advance for modular kitchen work at Flat 501, Silver Oak Apartments, Vijay Nagar',
    stampBox: 'No',
    place: 'Indore',
    date: '15/01/2026',
  },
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
  sample: {
    toName: 'The Principal',
    toOrg: 'Delhi Public School',
    toAddress: 'Sector 45, Gurugram, Haryana 122003',
    salutation: 'Respected Madam',
    name: 'Aarav Singh',
    role: 'Class 8-A, Roll no. 21',
    fromDate: '19/01/2026',
    toDate: '21/01/2026',
    reason: 'I am suffering from viral fever and the doctor has advised me complete rest for three days',
    date: '19/01/2026',
  },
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
  sample: {
    toName: 'The HR Manager',
    toOrg: 'Bharat Logistics Pvt. Ltd.',
    toAddress: 'Marol, Andheri East, Mumbai, Maharashtra 400059',
    salutation: 'Dear Sir / Madam',
    name: 'Neha Kulkarni',
    role: 'Sales Executive',
    empId: 'BL-1043',
    lastDay: '14/02/2026',
    notice: '30 days',
    reason: 'to pursue a new opportunity',
    date: '15/01/2026',
  },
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
  sample: {
    toName: 'The Branch Manager',
    toOrg: 'State Bank of India',
    toAddress: 'Civil Lines Branch, Prayagraj, Uttar Pradesh 211001',
    salutation: 'Respected Sir',
    subject: 'Request to update the mobile number in my savings account',
    body: 'I hold savings account no. 32456789012 in your branch. My old mobile number 98390 12345 is no longer in use.\n\nKindly update my new mobile number 70070 45678 in the account, so that I continue to receive SMS alerts and OTPs. A self-attested copy of my Aadhaar card is enclosed for your reference.',
    name: 'Shalini Srivastava',
    details: '45, Tagore Town\nPrayagraj 211002',
    phone: '70070 45678',
    date: '15/01/2026',
  },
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
  sample: {
    toName: 'The Registrar',
    toOrg: 'University of Mumbai',
    toAddress: 'Fort, Mumbai, Maharashtra 400032',
    salutation: 'Respected Sir',
    name: 'Rohan Desai',
    address: 'B-12, Gokul Dham Society, Goregaon East, Mumbai 400063',
    phone: '98200 34567',
    agent: 'Kunal Desai',
    agentRel: 'my brother',
    agentId: 'Aadhaar ending 4821',
    task: 'collect my original degree certificate and final year marksheet',
    onDate: '31/01/2026',
    reason: 'I am out of station for work in Bengaluru',
    date: '15/01/2026',
  },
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

/* More affidavits */

const undertaking: AgreementDoc = {
  id: 'undertaking',
  group: 'affidavit',
  title: 'Undertaking',
  hint: 'Self-declaration or promise to a school, office or authority',
  icon: 'checkmark-done-circle',
  stamp: true,
  fields: [
    { key: 'format', label: 'Format', section: 'Undertaking', type: 'choice', options: ['Undertaking', 'Undertaking on affidavit'], hint: 'On affidavit adds a verification for the notary.' },
    { key: 'addressTo', label: 'Given to (optional)', section: 'Undertaking', placeholder: "The Principal, St. Xavier's College, Mumbai" },
    { key: 'purpose', label: 'In connection with', section: 'Undertaking', placeholder: 'my admission to B.Com first year for the session 2026-27' },
    {
      key: 'points',
      label: 'You undertake that',
      section: 'Undertaking',
      type: 'multiline',
      required: true,
      hint: 'One promise per line. Each becomes a numbered "That …" point.',
      placeholder: 'I shall submit my original migration certificate by 31/08/2026\nI shall follow all the rules of the institution',
    },
    { key: 'consequence', label: 'If you break it', section: 'Undertaking', placeholder: 'my admission may be cancelled without any refund of fees', hint: 'Leave empty for: the authority may take any action it deems fit.' },
    ...personFields('dep', 'About you', 'Your', { occupation: true }),
    ...placeDateFields(),
  ],
  sample: {
    format: 'Undertaking',
    addressTo: "The Principal, St. Xavier's College, Mahapalika Marg, Mumbai 400001",
    purpose: 'my admission to B.Com first year for the academic session 2026-27',
    points:
      'I shall submit my original Class XII marksheet and migration certificate to the college office on or before 31/08/2026\nI shall abide by the rules and regulations of the college and maintain at least 75% attendance in every subject\nI shall not indulge in ragging in any form, and I am aware that ragging is a punishable offence\nAll the information and documents given by me in my admission form are true and genuine',
    consequence: 'my provisional admission may be cancelled without any refund of the fees paid',
    depName: 'Sneha Pawar',
    depRel: 'D/o',
    depParent: 'Dilip Pawar',
    depAge: '18',
    depOccupation: 'Student',
    depAddress: 'Room 14, Shivshakti Chawl, Parel Village, Mumbai, Maharashtra 400012',
    place: 'Mumbai',
    date: '20/07/2026',
  },
  build: (v) => {
    const sworn = val(v, 'format') === 'Undertaking on affidavit';
    const to = val(v, 'addressTo');
    const authority = to ? escapeHtml(to.split(/,|\n/)[0].trim()) : 'the concerned authority';
    return {
      title: 'Undertaking',
      note: to ? undefined : 'To whomsoever it may concern',
      blocks: [
        ...(to ? [{ t: 'to' as const, lines: ['To,', ...to.split(/,|\n/).map((s) => escapeHtml(s.trim())).filter(Boolean)] }] : []),
        {
          t: 'p',
          html: `I, ${person(v, 'dep', true)}, do hereby solemnly undertake and declare${val(v, 'purpose') ? `, in connection with ${fragment(val(v, 'purpose'))},` : ''} as under:`,
        },
        {
          t: 'clauses',
          items: [
            ...(lines(v, 'points').length ? thatClauses(v, 'points') : [`That ${blank(130)}`, `That ${blank(130)}`]),
            `That if I fail to abide by this undertaking, or if any information given by me is found to be false, ${val(v, 'consequence') ? fragment(val(v, 'consequence')) : `${authority} shall be free to take any action against me as it deems fit`}, and I shall have no claim whatsoever in this regard.`,
            'That I am giving this undertaking voluntarily, in my full senses and without any pressure or coercion.',
          ],
        },
        ...(sworn
          ? [
              { t: 'sign' as const, signers: [{ label: 'DEPONENT', name: pf(v, 'depName', 40) }] },
              { t: 'verify' as const, html: verification(v).replace('above affidavit', 'above undertaking'), signer: 'DEPONENT' },
            ]
          : [
              { t: 'placeDate' as const, place: `Place: ${pf(v, 'place', 30)}`, date: `Date: ${pf(v, 'date', 30)}` },
              { t: 'sign' as const, signers: [{ label: 'SIGNATURE', name: pf(v, 'depName', 40) }] },
            ]),
      ],
    };
  },
};

const gapYear: AgreementDoc = {
  id: 'gap-year-affidavit',
  group: 'affidavit',
  title: 'Gap year affidavit',
  hint: 'For admission after a break in studies',
  icon: 'school',
  stamp: true,
  fields: [
    ...personFields('dep', 'Student (deponent)', 'Student'),
    { key: 'exam', label: 'Last exam passed', section: 'Last exam', required: true, placeholder: 'Class XII (Science)' },
    { key: 'board', label: 'Board / university', section: 'Last exam', placeholder: 'CBSE, New Delhi' },
    { key: 'passYear', label: 'Year of passing', section: 'Last exam', type: 'number', placeholder: '2025' },
    { key: 'rollNo', label: 'Roll no. (optional)', section: 'Last exam', placeholder: '1623458' },
    { key: 'gapFrom', label: 'Gap from', section: 'The gap', required: true, placeholder: 'April 2025' },
    { key: 'gapTo', label: 'Gap to', section: 'The gap', placeholder: 'the date of this affidavit', hint: 'Leave empty for: till the date of this affidavit.' },
    { key: 'reason', label: 'Reason for the gap', section: 'The gap', required: true, placeholder: 'preparation for the NEET (UG) examination' },
    { key: 'activity', label: 'What you did in the gap (optional)', section: 'The gap', type: 'multiline', placeholder: 'I attended a coaching institute in Kota for NEET preparation', hint: 'Write it as a sentence. It becomes its own point.' },
    { key: 'admission', label: 'Admission sought to', section: 'Admission', required: true, placeholder: 'MBBS first year for the session 2026-27' },
    { key: 'institution', label: 'College / university (optional)', section: 'Admission', placeholder: 'King George’s Medical University, Lucknow' },
    ...placeDateFields(),
  ],
  sample: {
    depName: 'Aman Verma',
    depRel: 'S/o',
    depParent: 'Sunil Kumar Verma',
    depAge: '19',
    depAddress: 'House no. 56, Rajendra Nagar, Bareilly, Uttar Pradesh 243122',
    exam: 'Class XII (Science)',
    board: 'Central Board of Secondary Education (CBSE), New Delhi',
    passYear: '2025',
    rollNo: '16234589',
    gapFrom: 'April 2025',
    gapTo: '',
    reason: 'preparation for the NEET (UG) examination',
    activity: 'During this period I attended a coaching institute in Kota for NEET preparation, and I was not employed anywhere',
    admission: 'MBBS first year for the academic session 2026-27',
    institution: '',
    place: 'Bareilly',
    date: '15/01/2026',
  },
  build: (v) => ({
    title: 'Affidavit for Gap in Studies',
    blocks: [
      { t: 'p', html: `I, ${person(v, 'dep')}, do hereby solemnly affirm and declare as under:` },
      {
        t: 'clauses',
        items: [
          `That I passed the ${f(v, 'exam', 40)} examination${val(v, 'board') ? ` from ${f(v, 'board')}` : ''} in the year ${f(v, 'passYear', 16)}${val(v, 'rollNo') ? ` under Roll No. ${f(v, 'rollNo')}` : ''}.`,
          `That after passing the said examination, I did not take admission in any school, college or institution, and there has been a gap in my studies from ${f(v, 'gapFrom', 28)} ${val(v, 'gapTo') ? `to ${f(v, 'gapTo')}` : 'till the date of this affidavit'}.`,
          `That the said gap in my studies was ${val(v, 'reason') ? escapeHtml(reasonPhrase(val(v, 'reason'))) : `due to ${blank(80)}`}.`,
          ...thatClauses(v, 'activity'),
          'That during the said period I was not involved in any criminal or anti-social activity, no FIR or criminal case is pending against me, and I have not been debarred or rusticated by any board, university or institution.',
          `That this affidavit is being made for the purpose of my admission to ${f(v, 'admission', 60)}${val(v, 'institution') ? ` in ${f(v, 'institution')}` : ''}.`,
          'That the above statements are true and correct to the best of my knowledge and belief.',
        ],
      },
      { t: 'sign', signers: [{ label: 'DEPONENT', name: pf(v, 'depName', 40) }] },
      { t: 'verify', html: verification(v), signer: 'DEPONENT' },
    ],
  }),
};

const lostDocument: AgreementDoc = {
  id: 'lost-document-affidavit',
  group: 'affidavit',
  title: 'Lost document affidavit',
  hint: 'Lost marksheet, RC or passbook, with indemnity for a duplicate',
  icon: 'document-attach',
  stamp: true,
  fields: [
    ...personFields('dep', 'Deponent (you)', 'Your', { occupation: true }),
    { key: 'docType', label: 'Lost document', section: 'Lost document', required: true, placeholder: 'original Class X marksheet / RC of my scooter / savings bank passbook' },
    { key: 'docNumber', label: 'Number / details', section: 'Lost document', placeholder: 'Roll no. 1623458 of 2019 / Reg. no. MH 12 AB 1234 / A/c no. 32456789012' },
    { key: 'issuedBy', label: 'Issued by', section: 'Lost document', required: true, placeholder: 'the Central Board of Secondary Education, Regional Office, Pune' },
    { key: 'lostOn', label: 'Lost on (date)', section: 'How it was lost', type: 'date' },
    { key: 'lostPlace', label: 'Lost at / near', section: 'How it was lost', placeholder: 'Swargate bus stand, Pune' },
    { key: 'circumstances', label: 'How it was lost (optional)', section: 'How it was lost', type: 'multiline', placeholder: 'It fell out of my bag while I was travelling by bus from Pune to Satara', hint: 'Write it as a sentence. It becomes its own point.' },
    { key: 'policeReport', label: 'Police / lost report (optional)', section: 'How it was lost', placeholder: 'Lost Report No. 10234/2026 dated 12/01/2026, Swargate Police Station' },
    { key: 'indemnity', label: 'Add indemnity bond', section: 'Duplicate', type: 'choice', options: ['Yes', 'No'], hint: 'Most offices ask for an indemnity before issuing a duplicate.' },
    ...placeDateFields(),
  ],
  sample: {
    depName: 'Rakesh Shinde',
    depRel: 'S/o',
    depParent: 'Balasaheb Shinde',
    depAge: '24',
    depOccupation: 'Private service',
    depAddress: 'Flat 9, Sai Krupa Building, Bibwewadi, Pune, Maharashtra 411037',
    docType: 'original Class XII marksheet',
    docNumber: 'Seat No. M123456, March 2019 examination',
    issuedBy: 'the Maharashtra State Board of Secondary and Higher Secondary Education, Pune Divisional Board',
    lostOn: '08/01/2026',
    lostPlace: 'Swargate bus stand, Pune',
    circumstances: 'It was kept in a file in my bag, which was stolen while I was boarding a bus to Satara',
    policeReport: 'Lost Report No. 10234/2026 dated 09/01/2026 at Swargate Police Station, Pune',
    indemnity: 'Yes',
    place: 'Pune',
    date: '15/01/2026',
  },
  build: (v) => {
    const indemnity = val(v, 'indemnity') !== 'No';
    const docType = val(v, 'docType');
    const docName = docType ? `<b>${escapeHtml(docType)}</b>` : blank(50);
    const duplicateName = docType ? `<b>${escapeHtml(docType.replace(/^(the\s+)?original\s+/i, ''))}</b>` : blank(50);
    const authority = f(v, 'issuedBy', 60);
    return {
      title: indemnity ? 'Affidavit cum Indemnity Bond' : 'Affidavit for Loss of Document',
      note: indemnity ? 'For the loss of an original document and issue of a duplicate' : undefined,
      blocks: [
        { t: 'p', html: `I, ${person(v, 'dep', true)}, do hereby solemnly affirm and declare as under:` },
        {
          t: 'clauses',
          items: [
            `That I am the lawful holder of the ${docName}${val(v, 'docNumber') ? `, bearing ${f(v, 'docNumber')}` : ''}, issued by ${authority}.`,
            `That the said document was lost on or about ${f(v, 'lostOn', 28)}${val(v, 'lostPlace') ? ` at or near ${f(v, 'lostPlace')}` : ''}.`,
            ...thatClauses(v, 'circumstances'),
            'That I have made a diligent search for the said document at all possible places, but it could not be traced.',
            ...(val(v, 'policeReport') ? [`That I have reported the loss to the police, vide ${f(v, 'policeReport')}.`] : []),
            'That the said document has not been pledged, sold, transferred or handed over to any person, and to the best of my knowledge it is not in the possession of any other person.',
            `That I request ${authority} to issue a duplicate ${duplicateName} in my name.`,
            ...(indemnity
              ? [
                  `That in consideration of the issue of the duplicate document, I hereby undertake to indemnify and keep indemnified ${authority} against all losses, claims, damages, costs and expenses that may arise on account of the issue of the duplicate document to me.`,
                ]
              : []),
            'That if the original document is found later, I shall surrender it to the issuing authority forthwith, and I shall not misuse either the original or the duplicate in any manner.',
            'That the above statements are true and correct to the best of my knowledge and belief.',
          ],
        },
        { t: 'sign', signers: [{ label: indemnity ? 'DEPONENT / INDEMNIFIER' : 'DEPONENT', name: pf(v, 'depName', 40) }] },
        { t: 'verify', html: verification(v), signer: 'DEPONENT' },
      ],
    };
  },
};

const incomeDeclaration: AgreementDoc = {
  id: 'income-declaration',
  group: 'affidavit',
  title: 'Income declaration',
  hint: 'Self-declaration of income for scholarship, EWS or fee concession',
  icon: 'wallet',
  stamp: true,
  fields: [
    { key: 'format', label: 'Format', section: 'Declaration', type: 'choice', options: ['Self-declaration', 'Affidavit'], hint: 'Affidavit adds a verification for the notary.' },
    { key: 'scope', label: 'Income of', section: 'Declaration', type: 'choice', options: ['My own income', 'My family (all members)'] },
    { key: 'income', label: 'Annual income (₹)', section: 'Declaration', type: 'number', required: true, placeholder: '180000' },
    { key: 'fy', label: 'Financial year', section: 'Declaration', placeholder: '2025-26' },
    { key: 'sources', label: 'Sources of income', section: 'Declaration', type: 'multiline', placeholder: 'Agriculture: ₹1,20,000\nDaily wage labour: ₹60,000', hint: 'One source per line.' },
    { key: 'members', label: 'Family members (optional)', section: 'Declaration', type: 'number', placeholder: '5' },
    { key: 'taxPayer', label: 'Income tax payer?', section: 'Declaration', type: 'choice', options: ['No', 'Yes'] },
    { key: 'purpose', label: 'Needed for', section: 'Declaration', required: true, placeholder: 'the Post-Matric Scholarship / EWS certificate / fee concession' },
    ...personFields('dep', 'About you', 'Your', { occupation: true }),
    ...placeDateFields(),
  ],
  sample: {
    format: 'Self-declaration',
    scope: 'My family (all members)',
    income: '180000',
    fy: '2025-26',
    sources: 'Agriculture on 2 acres of own land: ₹1,20,000\nDairy (sale of milk): ₹60,000',
    members: '5',
    taxPayer: 'No',
    purpose: 'the Post-Matric Scholarship application of my daughter, Kumari Anjali Meena',
    depName: 'Ramkishan Meena',
    depRel: 'S/o',
    depParent: 'Bhanwar Lal Meena',
    depAge: '47',
    depOccupation: 'Farmer',
    depAddress: 'Village & Post Bassi, Tehsil Bassi, District Jaipur, Rajasthan 303301',
    place: 'Bassi',
    date: '15/01/2026',
  },
  build: (v) => {
    const sworn = val(v, 'format') === 'Affidavit';
    const family = val(v, 'scope') === 'My family (all members)';
    const fy = val(v, 'fy') ? `the financial year ${f(v, 'fy')}` : `the financial year ${blank(20)}`;
    const sources = lines(v, 'sources');
    const members = num(v, 'members');
    const taxPayer = val(v, 'taxPayer') === 'Yes';
    const who = sworn ? 'DEPONENT' : 'DECLARANT';
    return {
      title: sworn ? 'Affidavit of Annual Income' : 'Self-Declaration of Income',
      blocks: [
        { t: 'p', html: `I, ${person(v, 'dep', true)}, do hereby solemnly ${sworn ? 'affirm' : 'declare'} as under:` },
        {
          t: 'clauses',
          items: [
            `That ${family ? 'the total annual income of my family, including all its members,' : 'my annual income'} from all sources for ${fy} is ${amt(v, 'income')}.`,
            ...(sources.length ? [`That the said income is from the following sources: ${sources.join('; ')}.`] : []),
            ...(members ? [`That my family consists of <b>${members}</b> member${members === 1 ? '' : 's'}, including myself.`] : []),
            taxPayer
              ? `That I have filed my income tax return for ${fy}, and the income shown above is as per that return.`
              : `That ${family ? 'neither I nor any member of my family is' : 'I am not'} an income tax payer, and no income tax return has been filed for ${fy}.`,
            `That this declaration is being made for ${f(v, 'purpose', 70)}.`,
            'That I am aware that if the above information is found to be false, the benefit granted on its basis shall be withdrawn and recovered, and I shall be liable for action under the Bharatiya Nyaya Sanhita, 2023 and other applicable laws.',
            'That the above statements are true and correct to the best of my knowledge and belief.',
          ],
        },
        ...(sworn
          ? [
              { t: 'sign' as const, signers: [{ label: who, name: pf(v, 'depName', 40) }] },
              { t: 'verify' as const, html: verification(v), signer: who },
            ]
          : [
              { t: 'placeDate' as const, place: `Place: ${pf(v, 'place', 30)}`, date: `Date: ${pf(v, 'date', 30)}` },
              { t: 'sign' as const, signers: [{ label: who, name: pf(v, 'depName', 40) }] },
            ]),
      ],
    };
  },
};

/* Special power of attorney */

const POA_ACTS: Record<string, string[]> = {
  'Property registration': [
    'To appear before the Sub-Registrar or any other registering officer having jurisdiction, and to present for registration the %DEED% in respect of the said property.',
    'To admit execution of the said document on my behalf, to sign the registers and forms, and to give photographs and thumb impressions as required.',
    'To pay the stamp duty, registration fee and other charges, and to obtain receipts for them.',
    'To receive back the registered document and all related papers from the office of the Sub-Registrar.',
  ],
  'Bank work': [
    'To deposit money into, and withdraw money from, the said account by signing withdrawal forms and cheques.',
    'To submit KYC documents, forms, applications and letters to the bank on my behalf.',
    'To collect cheque books, passbook entries, account statements and other papers relating to the said account.',
    'To sign all papers and do all acts that the bank may require for the above purposes.',
  ],
  'Vehicle transfer': [
    'To sign Form 29, Form 30 and all other forms and papers required for the transfer of ownership of the said vehicle.',
    'To appear before the Regional Transport Office, to pay the fees and taxes, and to obtain the registration certificate in the name of the transferee.',
    'To hand over the said vehicle, its keys and its papers to the transferee.',
  ],
  Other: [],
};

const specialPoa: AgreementDoc = {
  id: 'special-power-of-attorney',
  group: 'sale',
  title: 'Special power of attorney',
  hint: 'Let someone do one specific act: registration, bank work, RTO',
  icon: 'briefcase',
  stamp: true,
  fields: [
    ...personFields('principal', 'You (executant)', 'Your', { occupation: true }),
    ...personFields('attorney', 'Attorney (the person you appoint)', 'Attorney'),
    { key: 'attorneyRelation', label: 'Relation to you', section: 'Attorney (the person you appoint)', placeholder: 'my younger brother' },
    { key: 'act', label: 'For', section: 'The specific act', type: 'choice', options: ['Property registration', 'Bank work', 'Vehicle transfer', 'Other'] },
    { key: 'subject', label: 'Property / account / vehicle', section: 'The specific act', type: 'multiline', required: true, placeholder: 'Site no. 245, Vijayanagar 2nd Stage, Mysuru 570017 / SB A/c no. 32456789012, SBI Kothrud / Reg. no. KA 09 MA 1234' },
    { key: 'deed', label: 'Document to register', section: 'The specific act', placeholder: 'sale deed in favour of Smt. Lakshmi Devi', hint: 'Only for property registration.' },
    { key: 'acts', label: 'Other acts (optional)', section: 'The specific act', type: 'multiline', placeholder: 'collect the encumbrance certificate from the Sub-Registrar office', hint: 'One act per line. Added after the standard acts.' },
    { key: 'reason', label: 'Why you cannot do it yourself', section: 'The specific act', placeholder: 'I live in Bengaluru and cannot be present at Mysuru on the day' },
    { key: 'validity', label: 'Valid till', section: 'The specific act', placeholder: '31/03/2026', hint: 'Leave empty for: until the said work is completed.' },
    ...placeDateFields(),
    ...witnessFields,
  ],
  sample: {
    principalName: 'Venkatesh Rao',
    principalRel: 'S/o',
    principalParent: 'Narasimha Rao',
    principalAge: '56',
    principalOccupation: 'Service',
    principalAddress: 'No. 18, 4th Cross, Malleshwaram, Bengaluru, Karnataka 560003',
    attorneyName: 'Prakash Rao',
    attorneyRel: 'S/o',
    attorneyParent: 'Narasimha Rao',
    attorneyAge: '50',
    attorneyAddress: 'No. 245, Vijayanagar 2nd Stage, Mysuru, Karnataka 570017',
    attorneyRelation: 'my younger brother',
    act: 'Property registration',
    subject: 'Residential site no. 245, measuring 30 x 40 feet, Vijayanagar 2nd Stage, Mysuru, Karnataka 570017',
    deed: 'sale deed executed by me in favour of Smt. Lakshmi Devi, W/o Shri Ravi Kumar',
    acts: 'obtain the encumbrance certificate and the khata transfer papers for the said property',
    reason: 'I reside in Bengaluru and, due to my official duties, I am unable to be present before the Sub-Registrar at Mysuru',
    validity: '31/03/2026',
    place: 'Bengaluru',
    date: '15/01/2026',
    witness1: 'Girish Kumar\nNo. 7, Rajajinagar, Bengaluru 560010',
    witness2: 'Shobha Hegde\nNo. 32, Jayanagar 4th Block, Bengaluru 560011',
  },
  build: (v) => {
    const act = val(v, 'act') || 'Other';
    const deed = val(v, 'deed') ? `<b>${escapeHtml(val(v, 'deed'))}</b>` : `${blank(40)} (deed)`;
    const standard = (POA_ACTS[act] ?? []).map((item) => item.replace('%DEED%', deed));
    const extra = lines(v, 'acts').map((line) => `To ${line.replace(/^to\s+/i, '').replace(LOWER_FIRST, (c) => c.toLowerCase())}${/[.!?]$/.test(line) ? '' : '.'}`);
    const items = [...standard, ...extra];
    const subjectLabel = act === 'Bank work' ? 'said account' : act === 'Vehicle transfer' ? 'said vehicle' : act === 'Property registration' ? 'said property' : 'said matter';
    return {
      title: 'Special Power of Attorney',
      blocks: [
        { t: 'p', html: `<b>KNOW ALL MEN BY THESE PRESENTS</b> that I, ${person(v, 'principal', true)} (hereinafter called the "<b>EXECUTANT</b>"), do hereby send greetings.` },
        {
          t: 'p',
          html: `WHEREAS I am ${act === 'Bank work' ? 'the holder of the following account' : act === 'Other' ? 'concerned with the following' : 'the owner of the following'} (hereinafter called the "${subjectLabel}"): ${f(v, 'subject', 90)}.`,
        },
        ...(val(v, 'reason') ? [{ t: 'p' as const, html: `AND WHEREAS ${fragment(val(v, 'reason'))}, and it has become necessary for me to appoint a fit and proper person to do the specific acts mentioned below.` }] : []),
        {
          t: 'p',
          html: `NOW KNOW YE that I do hereby nominate, constitute and appoint ${person(v, 'attorney')}${val(v, 'attorneyRelation') ? `, ${pf(v, 'attorneyRelation')}` : ''} (hereinafter called the "<b>ATTORNEY</b>"), as my true and lawful attorney, to do the following specific acts, deeds and things in my name and on my behalf in respect of the ${subjectLabel}:`,
        },
        { t: 'clauses', items: items.length ? items : [`To ${blank(130)}`, `To ${blank(130)}`] },
        {
          t: 'p',
          html: 'AND I hereby agree that all acts, deeds and things lawfully done by my said Attorney within the scope of this power shall be construed as acts, deeds and things done by me personally, and I undertake to ratify and confirm the same.',
        },
        {
          t: 'p',
          html: `This power of attorney is limited to the specific acts mentioned above and does not authorise the Attorney to do any other act. It shall remain in force ${val(v, 'validity') ? `till ${f(v, 'validity')}` : 'until the said work is completed'}, after which it shall stand cancelled automatically.`,
        },
        { t: 'p', html: `IN WITNESS WHEREOF, I have signed this Special Power of Attorney at ${f(v, 'place', 30)} on ${f(v, 'date', 30)}, in the presence of the witnesses below.` },
        {
          t: 'sign',
          signers: [
            { label: 'ACCEPTED BY ATTORNEY', name: `${pf(v, 'attorneyName', 40)}<br/>(specimen signature)` },
            { label: 'EXECUTANT', name: pf(v, 'principalName', 40) },
          ],
        },
        { t: 'witnesses', rows: witnessRows(v) },
      ],
    };
  },
};

/* Police & RTI */

const RTI_MODES = ['Photocopies by post', 'Photocopies by hand', 'By email (soft copy)', 'Inspection of records'];

const rtiApplication: AgreementDoc = {
  id: 'rti-application',
  group: 'police',
  title: 'RTI application',
  hint: 'Ask a government office for information under the RTI Act, 2005',
  icon: 'information-circle',
  letter: true,
  stamp: false,
  selfSign: true,
  fields: [
    { key: 'toName', label: 'To', section: 'Public authority', placeholder: 'The Public Information Officer', hint: 'Leave empty for: The Public Information Officer.' },
    { key: 'toOrg', label: 'Office / department', section: 'Public authority', required: true, placeholder: 'Office of the Executive Engineer, PWD Division 2' },
    { key: 'toAddress', label: 'Address', section: 'Public authority', type: 'multiline', placeholder: 'Lucknow, Uttar Pradesh 226001' },
    {
      key: 'info',
      label: 'Information sought',
      section: 'Information sought',
      type: 'multiline',
      required: true,
      hint: 'One question per line. Each becomes a numbered point. Ask for documents and facts, not opinions.',
      placeholder: 'Certified copy of the work order for the road repair on Station Road\nTotal amount paid to the contractor till date',
    },
    { key: 'period', label: 'Period (optional)', section: 'Information sought', placeholder: '01/04/2025 to 31/12/2025' },
    { key: 'mode', label: 'Get the information as', section: 'Information sought', type: 'choice', options: RTI_MODES },
    { key: 'bpl', label: 'Below poverty line (BPL)?', section: 'Fee', type: 'choice', options: ['No', 'Yes'], hint: 'BPL applicants pay no fee (Section 7(5)). Attach a copy of the BPL card.' },
    { key: 'bplCard', label: 'BPL card no.', section: 'Fee', placeholder: 'Only if BPL' },
    { key: 'feeMode', label: 'Fee of ₹10 paid by', section: 'Fee', type: 'choice', options: ['Indian Postal Order', 'Demand draft', 'Court fee stamp', 'Cash (receipt attached)', 'Online'] },
    { key: 'feeRef', label: 'IPO / DD / receipt no. & date', section: 'Fee', placeholder: 'IPO no. 45F 123456 dated 14/01/2026' },
    { key: 'name', label: 'Your name', section: 'Applicant', required: true },
    { key: 'parent', label: "Father's / husband's name", section: 'Applicant' },
    { key: 'address', label: 'Address for correspondence', section: 'Applicant', type: 'multiline', required: true },
    { key: 'phone', label: 'Phone', section: 'Applicant', type: 'phone' },
    { key: 'email', label: 'Email', section: 'Applicant', placeholder: 'Optional' },
    ...placeDateFields('Applicant'),
  ],
  sample: {
    toName: 'The Public Information Officer',
    toOrg: 'Office of the Executive Engineer, Public Works Department, Provincial Division',
    toAddress: 'Kaiserbagh, Lucknow, Uttar Pradesh 226001',
    info: 'Certified copy of the sanction order and estimate for the repair of Faizabad Road, Lucknow\nName of the contractor and the date of the work order for the said work\nTotal amount paid to the contractor till date, with copies of the bills\nCopies of the quality inspection reports and the action taken for any delay',
    period: '01/04/2025 to 31/12/2025',
    mode: 'Photocopies by post',
    bpl: 'No',
    bplCard: '',
    feeMode: 'Indian Postal Order',
    feeRef: 'IPO no. 45F 123456 dated 14/01/2026',
    name: 'Vivek Tripathi',
    parent: 'Shri Om Prakash Tripathi',
    address: '2/115, Vikas Nagar, Lucknow, Uttar Pradesh 226022',
    phone: '94150 67890',
    email: 'vivek.tripathi@example.com',
    place: 'Lucknow',
    date: '15/01/2026',
  },
  build: (v, ctx) => {
    const bpl = val(v, 'bpl') === 'Yes';
    const feeMode = val(v, 'feeMode');
    const fee = bpl
      ? `Not payable (BPL applicant${val(v, 'bplCard') ? `, card no. ${f(v, 'bplCard')}` : ''}); a copy of the BPL card is enclosed.`
      : `₹10 paid by ${feeMode ? `<b>${escapeHtml(feeMode)}</b>` : blank(30)}${val(v, 'feeRef') ? `, ${f(v, 'feeRef')}` : ''}${feeMode === 'Indian Postal Order' || feeMode === 'Demand draft' ? ' (enclosed)' : ''}.`;
    const info = lines(v, 'info');
    return {
      title: '',
      blocks: [
        { t: 'to', lines: ['To,', ...[val(v, 'toName') || 'The Public Information Officer', val(v, 'toOrg'), val(v, 'toAddress')].flatMap((s) => s.split('\n')).map((s) => escapeHtml(s.trim())).filter(Boolean)] },
        { t: 'placeDate', place: `Place: ${pf(v, 'place', 30)}`, date: `Date: ${pf(v, 'date', 30)}` },
        { t: 'subject', html: 'Application under Section 6(1) of the Right to Information Act, 2005' },
        {
          t: 'kv',
          rows: [
            ['Name of the applicant', f(v, 'name', 50)],
            ["Father's / husband's name", f(v, 'parent', 50)],
            [
              'Address for correspondence',
              `${val(v, 'address') ? escapeHtml(val(v, 'address')).replace(/\n/g, ', ') : blank(60)}<br/>Ph: ${pf(v, 'phone', 25)}${val(v, 'email') ? `, Email: ${pf(v, 'email')}` : ''}`,
            ],
            ['Below poverty line (BPL)', bpl ? '<b>Yes</b>' : '<b>No</b>'],
            ['Application fee', fee],
            ['Information required as', val(v, 'mode') ? f(v, 'mode') : 'Photocopies by post'],
          ],
        },
        { t: 'p', html: `<b>Particulars of the information sought</b>${val(v, 'period') ? ` (for the period ${f(v, 'period')})` : ''}:` },
        { t: 'clauses', items: info.length ? info.map((line) => `${line}${/[.?]$/.test(line) ? '' : '.'}`) : [blank(130), blank(130), blank(130)] },
        {
          t: 'p',
          html: 'The information sought does not fall within Sections 8 and 9 of the Act and, to the best of my knowledge, pertains to your office. If any part of it is held by another public authority, kindly transfer it under Section 6(3) of the Act. I am a citizen of India.',
        },
        { t: 'close', lines: ['Yours faithfully,'], sig: ctx.signature },
        {
          t: 'p',
          html: `${f(v, 'name', 40)}<br/>(Applicant)`,
        },
      ],
    };
  },
};

const COMPLAINT_TYPES = ['Theft', 'Missing article / document', 'Harassment', 'Cheating / fraud', 'Other'];

const policeComplaint: AgreementDoc = {
  id: 'police-complaint',
  group: 'police',
  title: 'Police complaint',
  hint: 'To the SHO for theft, a lost article, harassment or fraud',
  icon: 'megaphone',
  letter: true,
  stamp: false,
  selfSign: true,
  fields: [
    { key: 'toName', label: 'To', section: 'Police station', placeholder: 'The Station House Officer', hint: 'Leave empty for: The Station House Officer.' },
    { key: 'toOrg', label: 'Police station', section: 'Police station', required: true, placeholder: 'Kotwali Police Station' },
    { key: 'toAddress', label: 'District / city', section: 'Police station', placeholder: 'Kanpur Nagar, Uttar Pradesh' },
    { key: 'kind', label: 'Complaint about', section: 'Incident', type: 'choice', options: COMPLAINT_TYPES },
    { key: 'subject', label: 'Subject (optional)', section: 'Incident', placeholder: 'Theft of my mobile phone at Bada Chauraha', hint: 'Leave empty to write it from the type and date.' },
    { key: 'incidentDate', label: 'Date of incident', section: 'Incident', type: 'date', required: true },
    { key: 'incidentTime', label: 'Time', section: 'Incident', placeholder: 'about 7:30 PM' },
    { key: 'incidentPlace', label: 'Place', section: 'Incident', required: true, placeholder: 'near Bada Chauraha, Mall Road, Kanpur' },
    { key: 'description', label: 'What happened', section: 'Incident', type: 'multiline', required: true, hint: 'In your own words, in order. A blank line starts a new paragraph.' },
    { key: 'articles', label: 'Articles stolen / lost (optional)', section: 'Incident', type: 'multiline', placeholder: 'Samsung Galaxy A54, black, IMEI 352345678901234, worth ₹28,000', hint: 'One article per line, with marks, numbers and value.' },
    { key: 'accused', label: 'Suspect / accused (optional)', section: 'Incident', type: 'multiline', placeholder: 'Name, address or description, if known' },
    ...personFields('complainant', 'Complainant (you)', 'Your'),
    { key: 'phone', label: 'Phone', section: 'Complainant (you)', type: 'phone', required: true },
    { key: 'enclosures', label: 'Enclosures (optional)', section: 'Complainant (you)', type: 'multiline', placeholder: 'Copy of the purchase bill\nCopy of my Aadhaar card' },
    { key: 'date', label: 'Date of complaint', section: 'Complainant (you)', type: 'date' },
  ],
  sample: {
    toName: 'The Station House Officer',
    toOrg: 'Kotwali Police Station',
    toAddress: 'Kanpur Nagar, Uttar Pradesh',
    kind: 'Theft',
    subject: 'Theft of my mobile phone near Bada Chauraha on 14/01/2026',
    incidentDate: '14/01/2026',
    incidentTime: 'about 7:30 PM',
    incidentPlace: 'the market near Bada Chauraha, Mall Road, Kanpur',
    description:
      'I was shopping in the market when I noticed that my mobile phone was missing from the pocket of my trousers. I searched the area and asked the nearby shopkeepers, but I could not find it. I suspect that it was stolen by an unknown person in the crowd. The phone has my banking apps and personal data, and I fear that it may be misused.',
    articles: 'Samsung Galaxy A54 5G mobile phone, black colour, IMEI 352345678901234, worth about ₹28,000\nJio SIM card, mobile number 98390 56789 (now blocked)',
    accused: '',
    complainantName: 'Mohit Saxena',
    complainantRel: 'S/o',
    complainantParent: 'Ravi Shankar Saxena',
    complainantAge: '31',
    complainantAddress: '117/45, Kakadeo, Kanpur, Uttar Pradesh 208025',
    phone: '70073 21456',
    enclosures: 'Copy of the mobile phone purchase bill\nCopy of my Aadhaar card',
    date: '15/01/2026',
  },
  build: (v, ctx) => {
    const kind = val(v, 'kind') || 'Other';
    const articles = lines(v, 'articles');
    const enclosures = lines(v, 'enclosures');
    const subject = val(v, 'subject')
      ? pf(v, 'subject')
      : `Complaint regarding ${kind === 'Other' ? 'an incident' : escapeHtml(kind.toLowerCase().replace(' / ', ' or '))}${val(v, 'incidentDate') ? ` on ${pf(v, 'incidentDate')}` : ''}`;
    const request =
      kind === 'Missing article / document'
        ? 'I therefore request you to kindly record my complaint about the lost article(s) and give me an acknowledgement / lost report, so that I can apply for duplicates and prevent their misuse. If the article(s) are found, kindly inform me.'
        : kind === 'Other'
          ? 'I therefore request you to kindly look into the matter and take appropriate action as per law.'
          : `I therefore request you to kindly register an FIR under the relevant sections of law, investigate the matter and take strict action against the person(s) responsible${kind === 'Harassment' ? ', and ensure the safety of me and my family' : ''}. Kindly also give me a copy of the FIR free of cost, as provided under Section 173 of the Bharatiya Nagarik Suraksha Sanhita, 2023.`;
    const description = val(v, 'description')
      ? val(v, 'description')
          .split(/\n\s*\n/)
          .map((para) => ({ t: 'p' as const, html: escapeHtml(para.trim()).replace(/\n/g, '<br/>') }))
      : [{ t: 'p' as const, html: `${blank(150)}<br/>${blank(150)}<br/>${blank(150)}<br/>${blank(150)}` }];
    return {
      title: '',
      blocks: [
        { t: 'to', lines: ['To,', ...[val(v, 'toName') || 'The Station House Officer', val(v, 'toOrg'), val(v, 'toAddress')].flatMap((s) => s.split('\n')).map((s) => escapeHtml(s.trim())).filter(Boolean)] },
        { t: 'placeDate', place: '', date: `Date: ${pf(v, 'date', 30)}` },
        { t: 'subject', html: subject },
        { t: 'p', html: 'Respected Sir / Madam,' },
        {
          t: 'p',
          html: `I, ${person(v, 'complainant')}, wish to report an incident that took place on ${f(v, 'incidentDate', 28)}${val(v, 'incidentTime') ? ` at ${f(v, 'incidentTime')}` : ` at about ${blank(20)}`}, at ${f(v, 'incidentPlace', 60)}. The details are as follows:`,
        },
        ...description,
        ...(articles.length
          ? [
              { t: 'p' as const, html: `<b>Details of the ${kind === 'Missing article / document' ? 'lost' : kind === 'Theft' ? 'stolen' : ''} article(s):</b>`.replace('  ', ' ') },
              { t: 'clauses' as const, items: articles },
            ]
          : []),
        ...(val(v, 'accused') ? [{ t: 'p' as const, html: `<b>Suspect / accused:</b> ${escapeHtml(val(v, 'accused')).replace(/\n/g, ', ')}` }] : []),
        { t: 'p', html: request },
        { t: 'p', html: 'I declare that the above facts are true to the best of my knowledge, and I shall cooperate fully in the investigation.' },
        { t: 'close', lines: ['Yours faithfully,'], sig: ctx.signature },
        { t: 'p', html: [f(v, 'complainantName', 40), ...val(v, 'complainantAddress').split('\n').map((s) => escapeHtml(s.trim())).filter(Boolean), val(v, 'phone') ? `Mobile: ${pf(v, 'phone')}` : ''].filter(Boolean).join('<br/>') },
        ...(enclosures.length ? [{ t: 'p' as const, html: `<b>Enclosures:</b> ${enclosures.map((e, i) => `(${i + 1}) ${e}`).join('; ')}.` }] : []),
      ],
    };
  },
};

/* More letters */

const CERTIFICATES = ['Bonafide certificate', 'Character certificate', 'Bonafide and character certificate'];

const certificateRequest: AgreementDoc = {
  id: 'certificate-request',
  group: 'letters',
  title: 'Bonafide / character certificate request',
  hint: 'Student application to the principal',
  icon: 'ribbon',
  letter: true,
  stamp: false,
  selfSign: true,
  fields: [
    ...toFields,
    { key: 'certificate', label: 'Certificate needed', section: 'Request', type: 'choice', options: CERTIFICATES },
    { key: 'status', label: 'You are a', section: 'Request', type: 'choice', options: ['Current student', 'Former student'] },
    { key: 'purpose', label: 'Needed for', section: 'Request', required: true, placeholder: 'applying for the Post-Matric Scholarship / a passport / a bank education loan' },
    { key: 'name', label: 'Student name', section: 'Student', required: true },
    { key: 'parentRel', label: 'Relation', section: 'Student', type: 'choice', options: ['S/o', 'D/o'] },
    { key: 'parentName', label: "Father's / mother's name", section: 'Student' },
    { key: 'course', label: 'Class / course & year', section: 'Student', required: true, placeholder: 'B.Sc. (Hons) Physics, 2nd year / Class 10-B' },
    { key: 'rollNo', label: 'Roll / enrolment no.', section: 'Student', placeholder: '24/PHY/1187' },
    { key: 'session', label: 'Session / years studied', section: 'Student', placeholder: '2025-26 / 2019 to 2024' },
    { key: 'phone', label: 'Phone', section: 'Student', type: 'phone' },
    { key: 'date', label: 'Date', section: 'Student', type: 'date' },
  ],
  sample: {
    toName: 'The Principal',
    toOrg: 'Hansraj College, University of Delhi',
    toAddress: 'Mahatma Hansraj Marg, Malka Ganj, Delhi 110007',
    salutation: 'Respected Sir',
    certificate: 'Bonafide certificate',
    status: 'Current student',
    purpose: 'applying for the Post-Matric Scholarship on the National Scholarship Portal',
    name: 'Priya Sharma',
    parentRel: 'D/o',
    parentName: 'Anil Kumar Sharma',
    course: 'B.Sc. (Hons) Physics, 2nd year',
    rollNo: '24/PHY/1187',
    session: '2025-26',
    phone: '98110 45678',
    date: '15/01/2026',
  },
  build: (v, ctx) => {
    const cert = val(v, 'certificate') || 'Bonafide certificate';
    const former = val(v, 'status') === 'Former student';
    const certText = escapeHtml(cert.charAt(0).toLowerCase() + cert.slice(1));
    const who = `${f(v, 'name', 40)}${val(v, 'parentName') ? `, ${val(v, 'parentRel') ? escapeHtml(val(v, 'parentRel')) : 'S/o / D/o'} ${f(v, 'parentName')}` : ''}`;
    const roll = val(v, 'rollNo') ? ` (Roll no. ${f(v, 'rollNo')})` : '';
    return {
      title: '',
      blocks: [
        { t: 'to', lines: toLines(v) },
        { t: 'placeDate', place: '', date: `Date: ${pf(v, 'date', 30)}` },
        { t: 'subject', html: `Request for issue of a ${certText}` },
        { t: 'p', html: `${salutation(v)},` },
        {
          t: 'p',
          html: former
            ? `With due respect, I, ${who}, was a student of your institution. I studied ${f(v, 'course', 40)}${roll}${val(v, 'session') ? ` during ${f(v, 'session')}` : ''}.`
            : `With due respect, I, ${who}, am a bonafide student of your institution, studying in ${f(v, 'course', 40)}${roll}${val(v, 'session') ? ` in the session ${f(v, 'session')}` : ''}.`,
        },
        { t: 'p', html: `I require a ${certText} for ${val(v, 'purpose') ? fragment(val(v, 'purpose')) : blank(80)}. I therefore request you to kindly issue me the same at the earliest.` },
        { t: 'p', html: 'I shall be very thankful to you.' },
        { t: 'close', lines: ['Thanking you,', 'Yours obediently,'], sig: ctx.signature },
        {
          t: 'p',
          html: [f(v, 'name', 40), val(v, 'course') ? pf(v, 'course') : '', val(v, 'rollNo') ? `Roll no. ${pf(v, 'rollNo')}` : '', val(v, 'phone') ? `Ph: ${pf(v, 'phone')}` : ''].filter(Boolean).join('<br/>'),
        },
      ],
    };
  },
};

export const AGREEMENT_DOCS: AgreementDoc[] = [
  rentAgreement,
  generalAffidavit,
  nameChange,
  addressAffidavit,
  undertaking,
  gapYear,
  lostDocument,
  incomeDeclaration,
  nocLandlord,
  nocEmployer,
  nocParent,
  vehicleSale,
  loanAgreement,
  specialPoa,
  moneyReceipt,
  rtiApplication,
  policeComplaint,
  leaveApplication,
  resignation,
  generalApplication,
  certificateRequest,
  authorityLetter,
];

export const AGREEMENT_GROUPS: { id: AgreementGroupId; title: string; icon: AppIconName }[] = [
  { id: 'affidavit', title: 'Affidavits & NOC', icon: 'shield-checkmark' },
  { id: 'sale', title: 'Sale, loan & receipts', icon: 'cash' },
  { id: 'rent', title: 'Rent', icon: 'home' },
  { id: 'police', title: 'Police & RTI', icon: 'shield' },
  { id: 'letters', title: 'Letters & applications', icon: 'mail' },
];

export function findAgreementDoc(id: string | undefined) {
  return AGREEMENT_DOCS.find((doc) => doc.id === id);
}

/** `premium` marks a Plus style: anyone can preview it, Plus and Business can choose it. */
export const AGREEMENT_STYLES: { value: AgreementStyle; label: string; hint: string; premium?: boolean; thumb: ThumbSpec; letterThumb: ThumbSpec }[] = [
  { value: 'classic', label: 'Classic', hint: 'Serif, centred', thumb: { header: 'center', layout: 'single' }, letterThumb: { header: 'none', layout: 'letter' } },
  { value: 'bordered', label: 'Bordered', hint: 'Double frame', thumb: { header: 'center', layout: 'single', border: 'double' }, letterThumb: { header: 'none', layout: 'letter', border: 'double' } },
  { value: 'modern', label: 'Modern', hint: 'Black title bar', thumb: { header: 'bar', layout: 'single', rules: true }, letterThumb: { header: 'bar', layout: 'letter' } },
  { value: 'minimal', label: 'Minimal', hint: 'Clean, airy', thumb: { header: 'left', layout: 'single' }, letterThumb: { header: 'none', layout: 'letter' } },
  { value: 'legal', label: 'Legal', hint: 'Margin line', thumb: { header: 'center', layout: 'single', rules: true, border: 'thin' }, letterThumb: { header: 'center', layout: 'letter', border: 'thin' } },
  { value: 'heritage', label: 'Heritage', hint: 'Ornate frame, corner flourishes', premium: true, thumb: { header: 'center', layout: 'single', border: 'ornate' }, letterThumb: { header: 'none', layout: 'letter', border: 'ornate' } },
  { value: 'court', label: 'Court', hint: 'Advocate format, guilloche band', premium: true, thumb: { header: 'band', layout: 'single', rules: true, border: 'thin' }, letterThumb: { header: 'band', layout: 'letter', border: 'thin' } },
];

/* ---------- rendering ---------- */

type StyleSpec = {
  side: number;
  left?: number;
  top: number;
  bottom: number;
  css: string;
  /** Fixed-position page furniture, repeated on every printed page. Keep it inside the top / side / bottom space. */
  frame?: string;
  /** Drawn under the title. */
  ornament?: string;
  /** A rule under the letterhead. */
  lhRule?: boolean;
  /** Signatures and witnesses as a ruled table. */
  sigTable?: boolean;
};

const SERIF = `"Times New Roman", Times, "Noto Serif", "Noto Serif Devanagari", Georgia, serif`;
const SANS = `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Devanagari", sans-serif`;

const BOOK_SERIF = `"Noto Serif", Cambria, Georgia, "Times New Roman", "Noto Serif Devanagari", serif`;

const SIG_TABLE_CSS = `
  table.sigt { width: 100%; border-collapse: collapse; margin-top: 8mm; page-break-inside: avoid; break-inside: avoid; }
  table.sigt td, table.sigt th { border: 1px solid #000; padding: 2mm 3mm; vertical-align: top; text-align: left; font-size: 10.5pt; }
  table.sigt th { font-weight: 700; text-transform: uppercase; font-size: 9.5pt; letter-spacing: 0.5px; }
  table.sigt .sigcell { height: 20mm; vertical-align: bottom; }
`;

/* Heritage: a thick and a thin frame, corner blocks with flourishes, and a centre knot on the top and bottom edges.
 * The corner art is drawn in mm (viewBox = 24mm box placed 4mm from the page edge), so the frame lines sit at 3 and 5.5. */
const HERITAGE_CORNER = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <rect x="1" y="1" width="6.6" height="6.6" fill="#fff" stroke="#000" stroke-width="0.45"/>
  <rect x="2.1" y="2.1" width="4.4" height="4.4" fill="none" stroke="#000" stroke-width="0.25"/>
  <path d="M4.3 2.6 L6 4.3 L4.3 6 L2.6 4.3 Z" fill="#000"/>
  <circle cx="4.3" cy="4.3" r="0.55" fill="#fff"/>
  <path d="M7.6 7.4 C10 7.4 11.5 8.6 13.5 8.6 C15.6 8.6 17.2 7.2 18.6 7.4 C20 7.6 20.2 9.4 19 9.8 C18 10.1 17.4 9.2 18 8.6" fill="none" stroke="#000" stroke-width="0.35" stroke-linecap="round"/>
  <path d="M7.4 7.6 C7.4 10 8.6 11.5 8.6 13.5 C8.6 15.6 7.2 17.2 7.4 18.6 C7.6 20 9.4 20.2 9.8 19 C10.1 18 9.2 17.4 8.6 18" fill="none" stroke="#000" stroke-width="0.35" stroke-linecap="round"/>
  <path d="M8 8 C10.2 8.6 12.2 10.6 12.8 12.8 C10.6 12.2 8.6 10.2 8 8 Z" fill="#000"/>
  <circle cx="13.9" cy="13.9" r="0.55" fill="#000"/>
  <circle cx="22" cy="7.6" r="0.4" fill="#000"/><circle cx="7.6" cy="22" r="0.4" fill="#000"/>
</svg>`;

const HERITAGE_KNOT = `<svg viewBox="0 0 30 7" xmlns="http://www.w3.org/2000/svg">
  <rect x="9" y="0.8" width="12" height="5.4" fill="#fff"/>
  <path d="M9.6 3.45 H12.1 M17.9 3.45 H20.4" stroke="#000" stroke-width="0.35"/>
  <circle cx="9.6" cy="3.45" r="0.7" fill="#000"/>
  <circle cx="20.4" cy="3.45" r="0.7" fill="#000"/>
  <path d="M15 0.6 L17.9 3.45 L15 6.3 L12.1 3.45 Z" fill="#fff" stroke="#000" stroke-width="0.45"/>
  <path d="M15 2 L16.45 3.45 L15 4.9 L13.55 3.45 Z" fill="#000"/>
</svg>`;

const HERITAGE_RULE = `<svg class="orn" viewBox="0 0 80 5" xmlns="http://www.w3.org/2000/svg">
  <path d="M2.6 2.5 H33.4 M46.6 2.5 H77.4" stroke="#000" stroke-width="0.35"/>
  <circle cx="2" cy="2.5" r="0.6"/><circle cx="78" cy="2.5" r="0.6"/>
  <circle cx="35" cy="2.5" r="0.8"/><circle cx="45" cy="2.5" r="0.8"/>
  <path d="M40 0.3 L42.2 2.5 L40 4.7 L37.8 2.5 Z"/>
</svg>`;

/** A guilloche-like band: phase-shifted sine waves braided between two rules (stretched to fit). */
function guilloche(width = 400, height = 24) {
  const mid = height / 2;
  const wave = (period: number, amp: number, phase: number) => {
    const points: string[] = [];
    for (let x = 0; x <= width; x += 1) points.push(`${x} ${(mid + amp * Math.sin((2 * Math.PI * x) / period + phase)).toFixed(1)}`);
    return `<path d="M${points.join(' L')}"/>`;
  };
  const amp = mid - 3.4;
  const waves = [0, 1, 2, 3].map((k) => wave(18, amp, (k * Math.PI) / 2)).join('') + [0, 1].map((k) => wave(36, amp * 0.55, k * Math.PI)).join('');
  const band = (inner: string) => `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  ${inner}
  <path d="M0 0.8 H${width} M0 ${height - 0.8} H${width}" stroke="#000" stroke-width="1.3"/>
  <path d="M0 2.4 H${width} M0 ${height - 2.4} H${width}" stroke="#000" stroke-width="0.4"/>
</svg>`;
  // The bottom band reuses the top band's waves, so the curve data is in the page once.
  return {
    top: band(`<g id="guilloche" fill="none" stroke="#000" stroke-width="0.55">${waves}</g>`),
    bottom: band('<use href="#guilloche"/>'),
  };
}

const GUILLOCHE = guilloche();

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
    lhRule: true,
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
      ${SIG_TABLE_CSS}
    `,
    sigTable: true,
  },
  heritage: {
    side: 27,
    top: 23,
    bottom: 22,
    frame: `<div class="hf hf1"></div><div class="hf hf2"></div>
<div class="hc tl">${HERITAGE_CORNER}</div><div class="hc tr">${HERITAGE_CORNER}</div><div class="hc bl">${HERITAGE_CORNER}</div><div class="hc br">${HERITAGE_CORNER}</div>
<div class="hk top">${HERITAGE_KNOT}</div><div class="hk bottom">${HERITAGE_KNOT}</div>`,
    ornament: HERITAGE_RULE,
    lhRule: true,
    css: `
      body { font-family: ${SERIF}; font-size: 12pt; line-height: 1.62; }
      .content { text-align: justify; }
      .hf { position: fixed; border: 2.4px solid #000; }
      .hf1 { top: 7mm; left: 7mm; right: 7mm; bottom: 7mm; }
      .hf2 { top: 9.5mm; left: 9.5mm; right: 9.5mm; bottom: 9.5mm; border-width: 0.9px; }
      .hc { position: fixed; width: 24mm; height: 24mm; }
      .hc svg, .hk svg { display: block; width: 100%; height: 100%; }
      .hc.tl { top: 4mm; left: 4mm; }
      .hc.tr { top: 4mm; right: 4mm; transform: scaleX(-1); }
      .hc.bl { bottom: 4mm; left: 4mm; transform: scaleY(-1); }
      .hc.br { bottom: 4mm; right: 4mm; transform: scale(-1, -1); }
      .hk { position: fixed; left: 50%; width: 30mm; height: 7mm; margin-left: -15mm; }
      .hk.top { top: 5mm; }
      .hk.bottom { bottom: 5mm; transform: scaleY(-1); }
      .title { text-align: center; font-weight: 700; font-size: 18pt; text-transform: uppercase; letter-spacing: 3px; line-height: 1.3; margin: 0; }
      .orn { display: block; width: 80mm; height: 5mm; margin: 1.5mm auto 1mm; }
      .note { text-align: center; font-style: italic; margin: 1mm 0 5mm; }
      .h { display: flex; align-items: center; justify-content: center; gap: 3mm; font-weight: 700; font-size: 11pt; text-transform: uppercase; letter-spacing: 1.5px; margin: 5mm 0 3mm; }
      .h::before, .h::after { content: ''; flex: 0 0 14mm; border-top: 0.8px solid #000; }
      .lh { text-align: center; margin-bottom: 6mm; }
      .lh .name { font-size: 19pt; font-weight: 700; text-transform: uppercase; letter-spacing: 2.5px; }
      .lh .rule { border-top: 3.5px double #000; margin-top: 3mm; }
      .amount { border: 4px double #000; }
      .sigline { letter-spacing: 1px; }
      .wit .head, .verify .vh { letter-spacing: 1.5px; }
    `,
  },
  court: {
    side: 18,
    left: 40,
    top: 24,
    bottom: 20,
    frame: `<div class="gb top">${GUILLOCHE.top}</div><div class="gb bottom">${GUILLOCHE.bottom}</div><div class="cm cm1"></div><div class="cm cm2"></div>`,
    lhRule: true,
    sigTable: true,
    css: `
      body { font-family: ${BOOK_SERIF}; font-size: 11.5pt; line-height: 1.72; }
      .content { text-align: justify; }
      .gb { position: fixed; left: 14mm; right: 14mm; }
      .gb svg { display: block; width: 100%; height: 100%; }
      .gb.top { top: 8mm; height: 9mm; }
      .gb.bottom { bottom: 8mm; height: 5mm; }
      .cm { position: fixed; top: 20mm; bottom: 16mm; border-left: 1.2px solid #000; }
      .cm1 { left: 30mm; }
      .cm2 { left: 31.4mm; border-left-width: 0.6px; }
      .title { text-align: center; font-weight: 700; font-size: 15.5pt; font-variant: small-caps; letter-spacing: 2.5px; line-height: 1.35; margin: 0 0 2mm; padding: 2.2mm 0; border-top: 3.5px double #000; border-bottom: 3.5px double #000; }
      .note { text-align: center; font-style: italic; margin-bottom: 5mm; }
      .h { text-align: center; font-weight: 700; font-size: 12pt; font-variant: small-caps; letter-spacing: 1.5px; margin: 5mm 0 3mm; }
      .h::after { content: ''; display: block; width: 24mm; margin: 1.2mm auto 0; border-top: 0.8px solid #000; }
      .lh { text-align: center; margin-bottom: 6mm; }
      .lh .name { font-size: 18pt; font-weight: 700; font-variant: small-caps; letter-spacing: 2px; }
      .lh .rule { border-top: 3.5px double #000; margin-top: 2.5mm; }
      .subject { font-variant: small-caps; letter-spacing: 0.3px; }
      ol.clauses { list-style: none; padding-left: 0; counter-reset: clause; }
      ol.clauses li { position: relative; counter-increment: clause; }
      ol.clauses li::before { content: counter(clause); position: absolute; left: -17.5mm; top: 0.25em; width: 6.4mm; height: 6.4mm; line-height: 6mm; border: 0.9px solid #000; border-radius: 50%; text-align: center; font-size: 8.5pt; font-weight: 700; }
      .amount { border: 3.5px double #000; }
      ${SIG_TABLE_CSS}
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
  .signs { display: flex; justify-content: space-between; align-items: flex-end; gap: 12mm; margin-top: 12mm; page-break-inside: avoid; break-inside: avoid; }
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
  if (STYLES[style].sigTable) {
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
  if (STYLES[style].sigTable) {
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
      return closeHtml(block);
  }
}

/** "Yours faithfully", the signature space and (when given) the signer's name lines, kept together on one page. */
function closeHtml(block: Extract<Block, { t: 'close' }>, signer?: string) {
  return `<div class="close">${block.lines.join('<br/>')}<div class="sigspace">${block.sig ?? ''}</div>${signer ? `<p>${signer}</p>` : ''}</div>`;
}

function blocksHtml(blocks: Block[], style: AgreementStyle) {
  const parts: string[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const next = blocks[i + 1];
    // The paragraph right after a letter's close is the signer's name: never let it fall onto a page of its own.
    if (block.t === 'close' && next?.t === 'p') {
      parts.push(closeHtml(block, next.html));
      i++;
    } else {
      parts.push(blockHtml(block, style));
    }
  }
  return parts.join('\n');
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
    ? `<div class="lh"><div class="name">${built.letterhead.name}</div>${built.letterhead.lines.map((line) => `<div class="line">${line}</div>`).join('')}${spec.lhRule ? '<div class="rule"></div>' : ''}</div>`
    : '';
  const title = built.title ? `<div class="title">${escapeHtml(built.title)}</div>${spec.ornament ?? ''}` : '';
  const note = built.note ? `<div class="note">${escapeHtml(built.note)}</div>` : built.title ? '<div style="height:4mm"></div>' : '';
  const stamp = options.stampSpace && doc.stamp ? '<div class="stamp-space"></div>' : '';
  const body = blocksHtml(built.blocks, options.style);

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
