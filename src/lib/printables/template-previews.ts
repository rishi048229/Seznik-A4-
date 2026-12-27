/**
 * Real template previews. Each design picker shows the actual document, rendered by its own
 * renderer with realistic sample data, instead of a drawn sketch.
 *   - The website renders `previewDoc()` live in a scaled frame.
 *   - The phone shows WebP thumbnails made from the same HTML by scripts/template-previews
 *     (see assets/template-previews), and renders the HTML in a WebView for the large preview.
 * Shared by the app and the website, so both always show the same thing.
 */
import { billHtml } from '@/lib/bills/bill-html';
import type { Bill, BillTemplate, BusinessProfile } from '@/lib/bills/types';
import { AGREEMENT_DOCS, AGREEMENT_STYLES, agreementHtml, findAgreementDoc, sampleValues, type AgreementStyle } from '@/lib/printables/agreements';
import { marriageBiodataHtml, type BiodataData, type BiodataTemplate } from '@/lib/printables/biodata';
import { CARD_STYLES, cardHtml, cardOccasion, defaultCardMessage, type CardStyle } from '@/lib/printables/cards';
import {
  CERTIFICATE_TEMPLATES,
  RENT_TEMPLATES,
  SLIP_TEMPLATES,
  certificateHtml,
  rentReceiptHtml,
  salarySlipHtml,
  visitingCardsHtml,
  type CardLayout,
  type CertificateTemplate,
  type RentTemplate,
  type SlipTemplate,
} from '@/lib/printables/office';
import { buildLabelsHtml, LABEL_STARTERS, resolveLayout, starterJob } from '@/lib/printables/labels';
import { resumeHtml, type ResumeData, type ResumeTemplate } from '@/lib/printables/resume';
import { BIODATA_OPTIONS, BILL_OPTIONS, CARD_OPTIONS, RESUME_OPTIONS } from '@/lib/printables/template-options';
import { TEMPLATES as BLANK_TEMPLATES, templateHtml, type TemplateId } from '@/lib/printables/templates';

export type PreviewKind = 'rent' | 'slip' | 'certificate' | 'card' | 'bill' | 'biodata' | 'resume' | 'greeting' | 'agreement' | 'agreement-letter' | 'agreement-doc' | 'blank' | 'label';

/**
 * A preview: the document HTML, the width it is laid out at (mm) and how much of its top is shown
 * (mm). A sheet of ten visiting cards shows its top two cards; a rent receipt sheet its first slip.
 */
export type PreviewDoc = { html: string; width: number; height: number };

const A4 = { width: 210, height: 297 };

/** A short signature stroke in the SignaturePad format. */
const SIGNATURE = ['M10 40 C 20 10, 32 10, 40 34 S 60 50, 75 20 S 100 14, 130 36'];

/** A neutral portrait placeholder (no real face), drawn as a grey silhouette. */
const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50"><rect width="40" height="50" fill="#9a9a9a"/><circle cx="20" cy="18" r="9" fill="#3a3a3a"/><rect x="6" y="30" width="28" height="22" rx="11" fill="#3a3a3a"/></svg>'
)}`;

/* ---------- sample data ---------- */

/** A worked example people can start from and edit (also the preview sample). */
export const SAMPLE_BIODATA: BiodataData = {
  header: '|| श्री गणेशाय नमः ||',
  name: 'Priyanka Sharma',
  dob: '14 March 1997',
  birthTime: '06:45 AM',
  birthPlace: 'Jaipur, Rajasthan',
  height: '5\' 4"',
  complexion: 'Fair',
  religion: 'Hindu',
  caste: 'Brahmin (Gaur)',
  gotra: 'Bharadwaj',
  rashi: 'Meen (Pisces)',
  nakshatra: 'Revati',
  manglik: 'No',
  education: 'M.Tech (Computer Science), IIT Delhi',
  occupation: 'Senior Software Engineer',
  company: 'Infosys Ltd., Pune',
  income: '₹ 24 lakh per annum',
  fatherName: 'Shri Ramesh Chandra Sharma',
  fatherOccupation: 'Retired Deputy Collector',
  motherName: 'Smt. Sunita Sharma',
  motherOccupation: 'Homemaker',
  brothers: '1 elder (married), engineer in Bengaluru',
  sisters: 'None',
  nativePlace: 'Sikar, Rajasthan',
  address: 'C-42, Vaishali Nagar, Jaipur 302021',
  phone: '+91 94140 56789',
  email: 'sharma.family.jaipur@gmail.com',
  about: 'Cheerful and family-oriented, fond of classical music and travel.',
};

/** A worked example people can start from and edit (also the preview sample). */
export const SAMPLE_RESUME: ResumeData = {
  name: 'Rohit Kulkarni',
  title: 'Project Manager, Infrastructure',
  phone: '+91 98220 33445',
  email: 'rohit.kulkarni@gmail.com',
  city: 'Pune, Maharashtra',
  summary: 'Civil engineer and PMP-certified project manager with 10 years on highway, metro and smart-city projects for state and central government clients.',
  experience: [
    {
      role: 'Senior Project Manager',
      company: 'Larsen & Toubro, Pune Metro',
      from: 'Apr 2021',
      to: 'Present',
      points: 'Lead 140 engineers on a ₹950 crore elevated corridor\nCut schedule slippage from 11% to 3%',
    },
    { role: 'Project Engineer', company: 'Afcons Infrastructure, Mumbai', from: 'Jun 2017', to: 'Mar 2021', points: 'Planned 18 km of the Coastal Road package\nDrone surveys saved ₹2.4 crore in rework' },
    { role: 'Site Engineer', company: 'PWD, Government of Maharashtra', from: 'Jul 2014', to: 'May 2017', points: 'Supervised 42 km of district roads under PMGSY' },
  ],
  education: [
    { course: 'M.Tech, Construction Management', school: 'COEP, Pune', year: '2014', score: 'CGPA 8.7' },
    { course: 'B.E., Civil Engineering', school: 'Walchand College, Sangli', year: '2012', score: '74%' },
  ],
  skills: 'Primavera P6, MS Project, AutoCAD, Contract management, Quantity surveying, Team leadership',
  languages: 'English, Hindi, Marathi',
};

const PROFILE: BusinessProfile = {
  name: 'Sharma Electronics',
  address: 'Shop 4, MG Road, Pune 411001',
  state: '27',
  gstin: '27ABCPS1234F1Z5',
  phone: '98765 43210',
  email: 'sales@sharmaelectronics.in',
  upiId: 'sharmaelec@okaxis',
  bankName: 'State Bank of India',
  accountNo: '30123456789',
  ifsc: 'SBIN0001234',
  terms: 'Goods once sold will not be taken back.\nSubject to Pune jurisdiction.',
  prefix: 'INV',
  counters: {},
  signature: SIGNATURE,
  composition: false,
};

const BILL: Bill = {
  id: 'sample',
  type: 'tax',
  number: 'INV/25-26/0142',
  date: '2026-01-15',
  customer: { name: 'Mehta Traders', phone: '98220 11223', gstin: '27AAFFM5678K1Z2', address: 'Laxmi Road, Pune 411030', state: '27' },
  placeOfSupply: '27',
  lines: [
    { name: 'LED TV 43 inch', hsn: '8528', qty: 1, unit: 'pcs', rate: 24990, discount: 5, gstRate: 18 },
    { name: 'Wall mount bracket', hsn: '8302', qty: 1, unit: 'pcs', rate: 899, discount: 0, gstRate: 18 },
    { name: 'HDMI cable 2 m', hsn: '8544', qty: 2, unit: 'pcs', rate: 349, discount: 0, gstRate: 18 },
    { name: 'Installation', hsn: '9987', qty: 1, unit: 'job', rate: 500, discount: 0, gstRate: 18 },
  ],
  taxIncluded: false,
  notes: 'Warranty: 1 year from the date of bill.',
  status: 'unpaid',
  paid: 0,
  createdAt: 0,
  updatedAt: 0,
};

/* ---------- the previews ---------- */

function rent(template: RentTemplate): PreviewDoc {
  const html = rentReceiptHtml({
    tenant: 'Kavitha Iyer',
    landlord: 'Rajendra Prasad Choudhary',
    landlordPan: 'ABCPC1234D',
    address: 'Flat 302, Shree Ganesh Apartments, Malleshwaram, Bengaluru 560003',
    rent: 18500,
    start: '2026-04',
    end: '2026-06',
    mode: 'UPI',
    perPage: 3,
    stampBox: true,
    signature: SIGNATURE,
    template,
  });
  return { html, width: A4.width, height: 100 };
}

function slip(template: SlipTemplate): PreviewDoc {
  const html = salarySlipHtml({
    company: 'Shree Balaji Textiles Pvt. Ltd.',
    companyAddress: 'Plot 47, GIDC Estate, Sachin, Surat 394230',
    month: '2026-11',
    employee: 'Mohammed Irfan Shaikh',
    employeeId: 'SBT-2041',
    designation: 'Accounts Executive',
    department: 'Finance',
    pan: 'BPQPS4821K',
    bank: 'SBI ••••4821',
    daysPaid: '30 / 30',
    earnings: [
      { label: 'Basic', amount: 32500 },
      { label: 'HRA', amount: 13000 },
      { label: 'Conveyance', amount: 1600 },
      { label: 'Special allowance', amount: 8750 },
    ],
    deductions: [
      { label: 'Provident fund (PF)', amount: 3900 },
      { label: 'Professional tax', amount: 200 },
      { label: 'TDS', amount: 2150 },
    ],
    signature: SIGNATURE,
    template,
  });
  return { html, ...A4 };
}

/** The certificate prints turned on a portrait sheet; the preview shows it the right way up. */
const UNTURN = `<style>.page{width:${A4.height - 16}mm!important;height:${A4.width - 16}mm!important}.turn{transform:none!important}</style>`;

/**
 * On screen the print margins (`@page`) do not apply, so a preview would sit against the paper's
 * edge. Pad the screen view by the same margin so it looks like the printed sheet.
 */
function withPaperMargin(html: string) {
  const page = /@page\s*\{[^}]*\}/.exec(html)?.[0];
  const margin = page ? Number(/margin:\s*([\d.]+)mm/.exec(page)?.[1] ?? 0) : 14;
  if (!margin) return html;
  return html.replace('</head>', `<style>@media screen{html{padding:${margin}mm!important}body{margin:0!important}}</style></head>`);
}

function certificate(template: CertificateTemplate): PreviewDoc {
  const html = certificateHtml({
    title: 'Excellence',
    recipient: 'Ananya Subramanian',
    forText: 'for securing the first position in the State Level Inter-School Science Exhibition 2026',
    date: '15 August 2026',
    issuer: 'Government Senior Secondary School, Bhopal',
    leftSigner: 'Principal',
    rightSigner: 'District Education Officer',
    signature: SIGNATURE,
    template,
  });
  return { html: html.replace('</head>', `${UNTURN}</head>`), width: A4.height, height: A4.width };
}

function card(layout: CardLayout): PreviewDoc {
  const html = visitingCardsHtml({
    name: 'Adv. Suresh Mishra',
    title: 'Advocate, High Court',
    business: 'Mishra & Associates',
    phone: '+91 98390 12345',
    email: 'suresh.mishra@gmail.com',
    address: 'Chamber 214, Civil Lines, Prayagraj',
    website: 'mishralaw.in',
    upiId: 'sureshmishra@okicici',
    showQr: true,
    layout,
  });
  return { html, width: A4.width, height: 72 };
}

function bill(template: BillTemplate): PreviewDoc {
  return { html: billHtml(BILL, PROFILE, { template, withQr: true }), ...A4 };
}

function biodata(template: BiodataTemplate): PreviewDoc {
  return { html: marriageBiodataHtml(SAMPLE_BIODATA, { template, language: 'en', photo: PHOTO }), ...A4 };
}

function resume(template: ResumeTemplate): PreviewDoc {
  return { html: resumeHtml(SAMPLE_RESUME, { template, photo: PHOTO }), ...A4 };
}

function greeting(style: CardStyle): PreviewDoc {
  const occasion = cardOccasion('diwali');
  const html = cardHtml({ occasion: occasion.id, language: 'en', format: 'flat', heading: occasion.en, headingHi: occasion.hi, message: defaultCardMessage(occasion, 'en'), from: 'The Sharma Family', style });
  return { html, ...A4 };
}

/** A document of the agreements section with its sample filled in. `docId` picks the document. */
function agreement(style: AgreementStyle, docId: string): PreviewDoc {
  const doc = findAgreementDoc(docId) ?? AGREEMENT_DOCS[0];
  return { html: agreementHtml(doc, sampleValues(doc), { style }), ...A4 };
}

/** The document the agreement style picker shows when it does not know the open document. */
const STYLE_DOC = { agreement: 'general-affidavit', 'agreement-letter': 'leave-application' } as const;

/**
 * The preview of one picker entry. `context` refines it where the picker knows more, e.g. the
 * agreement being edited (its id), so the style picker shows that very document.
 */
export function previewDoc(kind: PreviewKind, value: string, context?: string): PreviewDoc {
  const doc = buildPreview(kind, value, context);
  return { ...doc, html: withPaperMargin(doc.html) };
}

function buildPreview(kind: PreviewKind, value: string, context?: string): PreviewDoc {
  switch (kind) {
    case 'rent':
      return rent(value as RentTemplate);
    case 'slip':
      return slip(value as SlipTemplate);
    case 'certificate':
      return certificate(value as CertificateTemplate);
    case 'card':
      return card(value as CardLayout);
    case 'bill':
      return bill(value as BillTemplate);
    case 'biodata':
      return biodata(value as BiodataTemplate);
    case 'resume':
      return resume(value as ResumeTemplate);
    case 'greeting':
      return greeting(value as CardStyle);
    case 'agreement':
    case 'agreement-letter':
      return agreement(value as AgreementStyle, context ?? STYLE_DOC[kind]);
    case 'agreement-doc':
      return agreement('classic', value);
    case 'blank':
      return { html: templateHtml(value as TemplateId), ...A4 };
    case 'label': {
      const starter = LABEL_STARTERS.find((item) => item.id === value) ?? LABEL_STARTERS[0];
      const job = starterJob(starter);
      // The top of the sheet (a few rows of real labels), or the whole sheet for one or two big labels.
      return { html: buildLabelsHtml(job), width: A4.width, height: resolveLayout(job.layout).perPage <= 2 ? A4.height : 128 };
    }
  }
}

/** The file name (without extension) of an entry's pre-made thumbnail. */
export function previewKey(kind: PreviewKind, value: string) {
  return `${kind}--${value}`;
}

/** Every entry that gets a pre-made thumbnail (the phone's pickers), for the generator script. */
export function allPreviewEntries(): { kind: PreviewKind; value: string }[] {
  const list = (kind: PreviewKind, values: readonly string[]) => values.map((value) => ({ kind, value }));
  const styles = AGREEMENT_STYLES.map((s) => s.value);
  return [
    ...list('rent', RENT_TEMPLATES),
    ...list('slip', SLIP_TEMPLATES),
    ...list('certificate', CERTIFICATE_TEMPLATES),
    ...list(
      'card',
      CARD_OPTIONS.map((o) => o.value)
    ),
    ...list(
      'bill',
      BILL_OPTIONS.map((o) => o.value)
    ),
    ...list(
      'biodata',
      BIODATA_OPTIONS.map((o) => o.value)
    ),
    ...list(
      'resume',
      RESUME_OPTIONS.map((o) => o.value)
    ),
    ...list(
      'greeting',
      CARD_STYLES.map((s) => s.id)
    ),
    ...list('agreement', styles),
    ...list('agreement-letter', styles),
    ...list(
      'agreement-doc',
      AGREEMENT_DOCS.map((d) => d.id)
    ),
    ...list(
      'blank',
      BLANK_TEMPLATES.map((t) => t.id)
    ),
    ...list(
      'label',
      LABEL_STARTERS.map((l) => l.id)
    ),
  ];
}
