/** A6 sample content: sections grouped by what you start from, and the real A4 affidavit page. */
import { motion } from 'motion/react';
import type { ComponentType } from 'react';

import {
  LCanvas, LCompress, LConvert, LDoc, LIdPhoto, LKids, LLabel, LLegal, LMerge, LOcr, LOffice, LScan, LStamp,
  LStudy, LTattoo, LTemplates, type LProps,
} from './icons';

export type Tone = 'lilac' | 'sky' | 'sun' | 'peach' | 'mint' | 'dark' | 'green';

export interface Item {
  name: string;
  hint: string;
  demo?: boolean;
  plus?: boolean;
  Icon?: ComponentType<LProps>;
}

export interface Section {
  id: string;
  group: string;
  name: string;
  count: string;
  tone: Tone;
  Icon: ComponentType<LProps>;
  wide?: boolean;
  items: Item[];
}

export const GROUPS = ['Write a page', 'Start from a file', 'Use the camera', 'Design'] as const;

export const SECTIONS: Section[] = [
  {
    id: 'legal',
    group: 'Write a page',
    name: 'Legal & government',
    count: '22 documents',
    tone: 'lilac',
    Icon: LLegal,
    wide: true,
    items: [
      { name: 'Address affidavit', hint: 'Bank KYC, passport, school', demo: true, Icon: LStamp },
      { name: 'Rent agreement', hint: '11 months, landlord and tenant' },
      { name: 'Name change affidavit', hint: 'After marriage or by choice' },
      { name: 'Police complaint to the SHO', hint: 'Theft, loss, nuisance' },
      { name: 'RTI application', hint: 'Under the RTI Act, 2005' },
      { name: 'NOC', hint: 'No objection certificate' },
      { name: 'Undertaking', hint: 'College, office, society' },
      { name: 'Special power of attorney', hint: 'One task, one person' },
      { name: 'Gap year affidavit', hint: 'For admission' },
      { name: 'Lost document affidavit', hint: 'Marksheet, ID, RC' },
      { name: 'Income affidavit', hint: 'Self-declared income' },
      { name: 'Legal notice', hint: 'Plus template', plus: true },
    ],
  },
  {
    id: 'office',
    group: 'Write a page',
    name: 'Office forms',
    count: '9 forms',
    tone: 'sky',
    Icon: LOffice,
    items: [
      { name: 'Rent receipt', hint: 'With revenue stamp box' },
      { name: 'Salary slip', hint: 'Earnings, deductions, net pay' },
      { name: 'Certificate', hint: 'Experience, character, award' },
      { name: 'Visiting cards', hint: '10 on one A4' },
      { name: 'Letterhead', hint: 'Logo, address, GSTIN' },
      { name: 'Attendance register', hint: '31 days × 30 names' },
      { name: 'Visitor register', hint: 'Name, phone, purpose' },
    ],
  },
  {
    id: 'study',
    group: 'Write a page',
    name: 'Study pages',
    count: '14 pages',
    tone: 'sun',
    Icon: LStudy,
    items: [
      { name: 'Worksheet', hint: 'Maths, English, Hindi, EVS' },
      { name: 'Timetable', hint: 'School week, 8 periods' },
      { name: 'Revision sheet', hint: 'One chapter, one page' },
      { name: 'Exam planner', hint: 'Countdown to boards' },
      { name: 'Lined, grid, Cornell', hint: 'Note pages' },
    ],
  },
  {
    id: 'kids',
    group: 'Write a page',
    name: 'Kids sheets',
    count: '12 sheets',
    tone: 'peach',
    Icon: LKids,
    wide: true,
    items: [
      { name: 'Tracing A–Z', hint: 'Capital and small' },
      { name: 'Tracing अ–ज्ञ', hint: 'Hindi varnamala' },
      { name: 'Colouring', hint: 'Animals, fruits, festivals' },
      { name: 'Charts', hint: 'Tables, shapes, months' },
      { name: 'Stickers', hint: 'Name and star stickers' },
    ],
  },
  {
    id: 'pdf',
    group: 'Start from a file',
    name: 'PDF & Convert',
    count: '41 tools',
    tone: 'dark',
    Icon: LConvert,
    wide: true,
    items: [
      { name: 'Edit PDF', hint: 'Add text, sign, white-out', Icon: LDoc },
      { name: 'Merge', hint: 'Many PDFs into one', Icon: LMerge },
      { name: 'Split', hint: 'Pick pages out', Icon: LDoc },
      { name: 'Compress', hint: 'Smaller file for WhatsApp', Icon: LCompress },
      { name: 'Word to PDF', hint: '.doc and .docx', Icon: LConvert },
      { name: 'Excel / PowerPoint to PDF', hint: 'Sheets and slides', Icon: LConvert },
      { name: 'Image to PDF', hint: 'Photos into pages', Icon: LConvert },
      { name: 'PDF to Word', hint: 'Edit the text again', Icon: LConvert },
      { name: 'OCR', hint: 'Make scans searchable', Icon: LOcr },
      { name: 'Resize to A4', hint: 'Letter, legal to A4', Icon: LDoc },
      { name: '2 or 4 pages per sheet', hint: 'Save paper', Icon: LDoc },
      { name: 'Darken for thermal', hint: 'Light scans print bold', Icon: LDoc },
      { name: 'Rotate', hint: 'Fix sideways pages', Icon: LDoc },
      { name: 'Protect / Unlock', hint: 'Add or remove a password', Icon: LDoc },
    ],
  },
  {
    id: 'ocr',
    group: 'Start from a file',
    name: 'Text from photo',
    count: 'English · हिन्दी',
    tone: 'dark',
    Icon: LOcr,
    wide: true,
    items: [
      { name: 'Photo to text', hint: 'Then edit and print' },
      { name: 'Hindi OCR', hint: 'Devanagari text' },
    ],
  },
  {
    id: 'scan',
    group: 'Use the camera',
    name: 'Scan & sign',
    count: 'Camera to A4',
    tone: 'mint',
    Icon: LScan,
    items: [
      { name: 'Scan a page', hint: 'Auto edges, clean white' },
      { name: 'Sign a document', hint: 'Draw your signature' },
    ],
  },
  {
    id: 'id',
    group: 'Use the camera',
    name: 'ID & passport photos',
    count: '35 × 45 mm',
    tone: 'mint',
    Icon: LIdPhoto,
    items: [
      { name: 'Passport photo sheet', hint: '8 photos on A4' },
      { name: 'Stamp size', hint: '20 × 25 mm' },
    ],
  },
  {
    id: 'canvas',
    group: 'Design',
    name: 'Canvas',
    count: 'Design freely',
    tone: 'lilac',
    Icon: LCanvas,
    items: [{ name: 'Blank A4', hint: 'Text, shapes, photos' }],
  },
  {
    id: 'templates',
    group: 'Design',
    name: 'Templates',
    count: '108 · 50 Plus',
    tone: 'green',
    Icon: LTemplates,
    items: [{ name: 'All templates', hint: 'With real previews' }],
  },
  {
    id: 'labels',
    group: 'Design',
    name: 'Labels',
    count: 'Address, file, jar',
    tone: 'sun',
    Icon: LLabel,
    items: [
      { name: 'Address labels', hint: '14 per sheet' },
      { name: 'File labels', hint: 'Spine and front' },
      { name: 'Book and jar labels', hint: 'Round and square' },
    ],
  },
  {
    id: 'tattoo',
    group: 'Design',
    name: 'Tattoo stencils',
    count: '72 designs',
    tone: 'peach',
    Icon: LTattoo,
    items: [{ name: 'Flash sheet', hint: 'Mirror and print' }],
  },
];

export const TEMPLATES = [
  { name: 'Rent receipt', tone: 'sky' as Tone, plus: false, kind: 'receipt' },
  { name: 'Wedding biodata', tone: 'peach' as Tone, plus: true, kind: 'bio' },
  { name: 'Weekly timetable', tone: 'sun' as Tone, plus: false, kind: 'grid' },
  { name: 'Legal notice', tone: 'lilac' as Tone, plus: true, kind: 'letter' },
  { name: 'Tracing अ', tone: 'peach' as Tone, plus: false, kind: 'trace' },
  { name: 'Salary slip · Pro', tone: 'sky' as Tone, plus: true, kind: 'receipt' },
];

/* ----------------------------------------------------------- affidavit page */

export interface AffidavitData {
  name: string;
  relation: 'S/o' | 'D/o' | 'W/o';
  parent: string;
  age: string;
  address: string;
  since: string;
  purpose: string;
  place: string;
  date: string;
}

export const AFFIDAVIT: AffidavitData = {
  name: 'Meera Sharma',
  relation: 'D/o',
  parent: 'Rajesh Sharma',
  age: '29',
  address: 'Flat 3B, Shanti Apartments, Saket, New Delhi – 110017',
  since: '2021',
  purpose: 'Passport',
  place: 'New Delhi',
  date: '26 December 2026',
};

function F({ v, empty }: { v: string; empty: string }) {
  return (
    <motion.span key={v} className={v ? 'a6-f' : 'a6-f a6-f-empty'} initial={{ backgroundColor: 'rgba(43,217,122,0.45)' }} animate={{ backgroundColor: 'rgba(43,217,122,0)' }} transition={{ duration: 1.2 }}>
      {v || empty}
    </motion.span>
  );
}

export function A4Page({ d, width }: { d: AffidavitData; width: number }) {
  const s = width / 420;
  return (
    <div className="a6-paper-wrap" style={{ width, height: 594 * s }}>
      <div className="a6-paper" style={{ transform: `scale(${s})` }}>
        <div className="a6-paper-top">
          <span>Space for ₹10 stamp paper / e-stamp</span>
        </div>
        <h3>AFFIDAVIT</h3>
        <h4>Proof of residential address</h4>
        <p>
          I, <F v={d.name} empty="__________" />, {d.relation} <F v={d.parent} empty="__________" />, aged <F v={d.age} empty="__" /> years, resident of{' '}
          <F v={d.address} empty="____________________" />, do hereby solemnly affirm and state as follows:
        </p>
        <ol>
          <li>
            That I am a citizen of India and have been living at the above address since <F v={d.since} empty="____" />.
          </li>
          <li>
            That this affidavit is being made for the purpose of <F v={d.purpose} empty="__________" />.
          </li>
          <li>That the contents of this affidavit are true and correct to the best of my knowledge and belief and nothing has been concealed.</li>
        </ol>
        <h5>VERIFICATION</h5>
        <p>
          Verified at <F v={d.place} empty="______" /> on <F v={d.date} empty="__________" /> that the contents of the above affidavit are true and correct and nothing
          material has been concealed.
        </p>
        <div className="a6-paper-foot">
          <i>Notary / Oath Commissioner</i>
          <div>
            <span />
            DEPONENT
          </div>
        </div>
      </div>
    </div>
  );
}
