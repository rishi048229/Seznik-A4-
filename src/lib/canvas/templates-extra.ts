/**
 * More prefilled templates for offices, advocates, police stations and schools: RTI, undertaking,
 * indemnity bond, cheque-bounce notice, complaint to the SHO, office memorandum, tender notice,
 * public notice, registers, certificates and letterheads. Every one carries realistic sample text
 * that the user edits; all of it is black on white so it prints solid on the thermal printer.
 */
import { laurelArt, scalesArt, sealArt, shieldArt, stampArt } from './ornaments';
import {
  art,
  BLACK,
  box,
  divider,
  doubleFrame,
  fill,
  GREY,
  guilloche,
  hline,
  INK2,
  make,
  makePages,
  ornateFrame,
  rbox,
  ruledHeading,
  signature,
  t,
  table,
  vline,
  WHITE,
  type CanvasTemplate,
} from './template-kit';
import type { El, TextEl } from './types';

const W = 210;
const H = 297;
const LW = 297;
const LH = 210;

type TextOpts = Partial<TextEl>;

/**
 * Height of a text block from a word-wrap estimate. Average glyph widths (in em) were measured for
 * Switzer and erred on the wide side for the serif (Noto Serif on Android is wider than Georgia);
 * the line pitch is lineHeight × size, as in both the Skia paragraph and the print HTML.
 */
function wrappedHeight(el: TextEl) {
  const mm = el.size * 0.3528;
  const em = el.font === 'serif' ? (el.bold ? 0.56 : 0.5) : el.font === 'casual' ? (el.bold ? 0.54 : 0.5) : el.font === 'mono' ? 0.6 : el.bold ? 0.5 : 0.47;
  const cw = mm * (em + el.letterSpacing);
  const room = el.w * 0.97;
  let lines = 0;
  for (const para of el.text.split('\n')) {
    let cur = 0;
    lines += 1;
    for (const word of para.split(' ')) {
      const ww = word.length * cw;
      if (cur > 0 && cur + cw + ww > room) {
        lines += 1;
        cur = ww;
      } else cur += (cur > 0 ? cw : 0) + ww;
    }
  }
  return lines * mm * el.lineHeight * 1.04;
}

/**
 * Stacks text blocks down the page: each block starts `gap` mm below the estimated bottom of the
 * one before, so paragraphs of any length never run into each other.
 */
export function flow(x: number, w: number, y: number) {
  const out: El[] = [];
  let cy = y;
  const api = {
    out,
    at: () => cy,
    skip(mm: number) {
      cy += mm;
      return api;
    },
    text(text: string, size: number, o: TextOpts = {}, gap = 3, indent = 0) {
      const el = t(text, x + indent, cy, w - indent, size, o);
      el.h = wrappedHeight(el);
      out.push(el);
      cy += el.h + gap;
      return api;
    },
    /** A numbered point with a hanging indent. */
    item(num: string, text: string, size: number, o: TextOpts = {}, gap = 2.5, indent = 8) {
      const n = t(num, x, cy, indent, size, { ...o, bold: o.bold ?? false });
      const el = t(text, x + indent, cy, w - indent, size, o);
      el.h = wrappedHeight(el);
      out.push(n, el);
      cy += el.h + gap;
      return api;
    },
    push(...els: El[]) {
      out.push(...els);
      return api;
    },
  };
  return api;
}

/** A two-column "label | value" table; a row can be taller for a two-line value. */
export function kvTable(x: number, y: number, w: number, labelW: number, rows: [string, string, number?][], o: { size?: number; rowH?: number; valueBold?: boolean } = {}): El[] {
  const size = o.size ?? 10.5;
  const rowH = o.rowH ?? 8;
  const total = rows.reduce((sum, r) => sum + (r[2] ?? rowH), 0);
  const out: El[] = [box(x, y, w, total, 0.6), vline(x + labelW, y, total, 0.35)];
  let ry = y;
  rows.forEach(([label, value, h = rowH], i) => {
    if (i) out.push(hline(x, ry, w, 0.3));
    const lines = value.split('\n').length;
    const lineMm = size * 0.3528 * 1.25;
    out.push(t(label, x + 2, ry + (h - lineMm) / 2, labelW - 3.5, size - 0.5, { bold: true }));
    out.push(t(value, x + labelW + 2.5, ry + (h - lineMm * lines) / 2, w - labelW - 4.5, size, { bold: o.valueBold, lineHeight: 1.05 }));
    ry += h;
  });
  return out;
}

/**
 * Text inside the body cells of a ruled table drawn with `table()`: one row per entry, each cell
 * vertically centred, the first column centred and the rest left aligned.
 */
export function cells(x: number, tableY: number, headerH: number, cols: number[], rowH: number, rows: string[][], size = 9, o: TextOpts = {}): El[] {
  const out: El[] = [];
  rows.forEach((row, r) => {
    let cx = x;
    row.forEach((value, c) => {
      const cw = cols[c] ?? 20;
      if (value) {
        const el = t(value, cx + 1.5, 0, cw - 3, size, { align: c === 0 ? 'center' : 'left', lineHeight: 1.05, color: INK2, ...o });
        el.h = wrappedHeight(el);
        el.y = tableY + headerH + r * rowH + (rowH - el.h) / 2;
        out.push(el);
      }
      cx += cw;
    });
  });
  return out;
}

/** Column numbers (1), (2)… under a register's header, as government registers print them. */
function colNumbers(x: number, y: number, cols: number[], h = 5.5): El[] {
  const out: El[] = [];
  let cx = x;
  cols.forEach((cw, i) => {
    out.push(t(`(${i + 1})`, cx, y + (h - 3.2) / 2, cw, 7.5, { align: 'center', color: INK2 }));
    cx += cw;
  });
  return out;
}

/** Advocate letterhead for notices: scales in a ring, serif name, chamber and contacts, double rule. */
function advocateHead(): El[] {
  return [
    art(stampArt(), 14, 11, 26, 26, { name: 'Ring' }),
    art(scalesArt(), 18.5, 15.5, 17, 17, { name: 'Scales of justice' }),
    t('ARJUN MEHTA', 45, 11, 80, 22, { bold: true, font: 'serif', letterSpacing: 0.08 }),
    t('B.A., LL.B.  ·  ADVOCATE', 45, 21.5, 80, 9.5, { bold: true, letterSpacing: 0.18, color: INK2 }),
    t('Delhi High Court & District Courts\nEnrolment No. D/1873/2011', 45, 26.5, 80, 9, { color: INK2, lineHeight: 1.3 }),
    t('Chamber No. 214, Western Wing,\nTis Hazari Courts, Delhi – 110054\n+91 98110 45678\narjun.mehta.adv@email.com', 128, 12, 68, 9, { align: 'right', lineHeight: 1.35 }),
    hline(14, 40, 182, 1.6),
    hline(14, 42.4, 182, 0.4),
  ];
}

export const EXTRA_TEMPLATES: CanvasTemplate[] = [
  /* ---------------- legal ---------------- */
  {
    id: 'rti-application',
    label: 'RTI application',
    category: 'Legal',
    audience: ['everyday', 'advocate', 'government'],
    presetId: 'a4',
    blurb: 'Request to the PIO under Section 6(1) of the RTI Act, 2005, with fee and the information sought',
    tags: ['right to information', 'rti act', 'pio', 'section 6', 'soochna ka adhikar', 'application'],
    build: () => {
      const f = flow(20, 170, 14);
      f.text('APPLICATION FOR INFORMATION', 17, { bold: true, align: 'center', letterSpacing: 0.12 }, 1);
      f.text('Under Section 6(1) of the Right to Information Act, 2005', 11, { align: 'center', italic: true, color: INK2 }, 2.5);
      f.push(hline(20, f.at(), 170, 1.2));
      f.skip(4);
      f.text('To,\nThe Public Information Officer,\nOffice of the Executive Engineer, Public Works Department,\nConstruction Division-2, Civil Lines, Lucknow – 226001', 11, { lineHeight: 1.3 }, 3);
      f.text('Subject:  Request for information under Section 6(1) of the RTI Act, 2005.', 11, { bold: true }, 3.5);
      const y1 = f.at();
      f.push(
        ...kvTable(20, y1, 170, 66, [
          ['1.  Full name of the applicant', 'Rahul Kumar Verma'],
          ["2.  Father's / husband's name", 'Shri Suresh Chandra Verma'],
          ['3.  Address for correspondence', 'H.No. 45, Sector 12, Indira Nagar,\nLucknow – 226016', 12],
          ['4.  Mobile / email', '98390 12345  ·  rahul.verma@email.com'],
          ['5.  Period of the information', '01.04.2025 to 31.03.2026'],
        ])
      );
      f.skip(44 + 5);
      f.text('6.  Particulars of the information required', 11, { bold: true }, 2);
      f.item('(a)', 'Certified copy of the estimate, technical sanction and work order for the repair of Faizabad Road from Polytechnic Crossing to Munshi Pulia.', 11, { lineHeight: 1.35 }, 2, 9);
      f.item('(b)', 'Name of the contractor, the agreement amount and the payments released so far, with dates.', 11, { lineHeight: 1.35 }, 2, 9);
      f.item('(c)', 'Copies of the measurement book entries and the quality test reports for the said work.', 11, { lineHeight: 1.35 }, 2, 9);
      f.item('(d)', 'Names and designations of the officers who inspected the work, with the dates of inspection.', 11, { lineHeight: 1.35 }, 5, 9);
      const y2 = f.at();
      f.push(
        ...kvTable(20, y2, 170, 66, [
          ['7.  Application fee', 'IPO No. 45F 238761 dated 10.12.2026 for ₹10'],
          ['8.  Below poverty line?', 'No'],
          ['9.  Mode of supply', 'Certified photocopies by Speed Post\n(I will pay the copying charges)', 12],
        ])
      );
      f.skip(28 + 5);
      f.text(
        'I state that I am a citizen of India. The information sought does not fall within the exemptions in Sections 8 and 9 of the Act and, to the best of my knowledge, it relates to your office.',
        10.5,
        { italic: true, lineHeight: 1.4 },
        12
      );
      const y3 = f.at();
      f.push(
        t('Place:  Lucknow\nDate:   12.12.2026', 20, y3, 70, 11, { lineHeight: 1.5 }),
        ...signature(128, y3 + 14, 62, 'Signature of the applicant', '(Rahul Kumar Verma)'),
        t('Enclosure: Indian Postal Order No. 45F 238761 for ₹10.', 20, y3 + 26, 170, 10, { color: INK2 }),
        hline(20, 277, 170, 0.3),
        t('Reply is due within 30 days (Section 7(1)). A first appeal lies to the First Appellate Authority within 30 days of the reply (Section 19).', 20, 279, 170, 8, { color: GREY, lineHeight: 1.3 })
      );
      return make('a4', 'RTI application', f.out);
    },
  },
  {
    id: 'undertaking',
    label: 'Undertaking',
    category: 'Legal',
    audience: ['student', 'everyday', 'teacher'],
    presetId: 'a4',
    blurb: 'Student undertaking for college admission and hostel: rules, attendance, anti-ragging',
    tags: ['shapath patra', 'admission', 'hostel', 'anti ragging', 'declaration', 'college'],
    build: () => {
      const f = flow(22, 166, 16);
      f.push(...ruledHeading('UNDERTAKING', 60, 16, 90, 20, { font: 'serif', letterSpacing: 0.35 }));
      f.skip(24);
      f.text(
        "I, Priya Sharma, D/o Shri Rakesh Sharma, aged 19 years, resident of 22/B, Shastri Nagar, Jaipur – 302016, a student of B.Com. (Hons.) Part II, Roll No. 2241056, St. Xavier's College, Jaipur, do hereby undertake that:",
        12,
        { lineHeight: 1.6 },
        6
      );
      const items = [
        'I shall abide by the rules and regulations of the college and the hostel, as amended from time to time.',
        'I shall keep at least 75% attendance in every paper, failing which I may not be allowed to sit for the university examination.',
        'I shall not take part in, or abet, ragging in any form, inside or outside the campus, as laid down in the UGC Regulations, 2009.',
        'I shall submit my original Migration Certificate to the college office on or before 31.08.2026.',
        'I shall pay all college and hostel dues on time and keep college property in good condition.',
        'If I break any of the above, the college may take disciplinary action against me, including the cancellation of my admission.',
      ];
      items.forEach((it, i) => f.item(`${i + 1}.`, it, 11.5, { lineHeight: 1.5 }, 4, 9));
      f.skip(3);
      f.text('I have read and understood the above, and I give this undertaking of my own free will.', 11.5, { italic: true }, 28);
      const y = f.at();
      f.push(
        ...signature(22, y, 64, 'Signature of the student', '(Priya Sharma)'),
        ...signature(124, y, 64, 'Signature of parent / guardian', '(Rakesh Sharma)'),
        t('Place:  Jaipur\nDate:   10.07.2026', 22, y + 16, 80, 11, { lineHeight: 1.5 }),
        rbox(22, y + 34, 166, 20, 2, 0.4, { dash: true }),
        t('FOR OFFICE USE', 26, y + 36, 80, 8.5, { bold: true, letterSpacing: 0.2, color: INK2 }),
        t('Received by ______________________     Date ____/____/20____     Seal', 26, y + 43, 158, 10, { color: INK2 })
      );
      return make('a4', 'Undertaking', f.out);
    },
  },
  {
    id: 'indemnity-bond',
    label: 'Indemnity bond',
    category: 'Legal',
    audience: ['advocate', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Bond for a lost bank FD receipt: stamp-paper space, recitals, witnesses and notary',
    tags: ['indemnity', 'bank', 'lost receipt', 'duplicate', 'stamp paper', 'kshatipurti'],
    build: () => {
      const f = flow(22, 166, 80);
      f.push(
        ...doubleFrame(W, H, 8, 1.4, 0.4, 1.6),
        rbox(22, 15, 166, 38, 3, 0.5, { dash: true }),
        t('Space for e-stamp paper / non-judicial stamp of ₹100', 22, 31, 166, 10.5, { align: 'center', color: GREY, italic: true }),
        ...ruledHeading('INDEMNITY BOND', 50, 58, 110, 18, { font: 'serif', letterSpacing: 0.3 })
      );
      f.text(
        [
          'This Indemnity Bond is executed at New Delhi on this 15th day of December, 2026 by Shri Anil Kumar Gupta, S/o Late Shri Ram Prakash Gupta, aged about 52 years, resident of C-118, Lajpat Nagar-II, New Delhi – 110024 (hereinafter called the “INDEMNIFIER”), in favour of the State Bank of India, Lajpat Nagar Branch, New Delhi – 110024 (hereinafter called the “BANK”).',
          'WHEREAS the Indemnifier holds Fixed Deposit Receipt No. FD 0045 78123 dated 10.03.2024 for ₹2,50,000 (Rupees Two Lakh Fifty Thousand only) issued by the Bank, and the said receipt has been lost and cannot be traced despite a diligent search;',
          'AND WHEREAS the Indemnifier has asked the Bank to issue a duplicate receipt, which the Bank has agreed to do on the Indemnifier executing this bond;',
          'NOW THIS BOND WITNESSETH that, in consideration of the Bank issuing the duplicate receipt, the Indemnifier shall indemnify and keep the Bank indemnified against all claims, demands, losses, costs and expenses that the Bank may suffer on account of the original receipt, and shall return the original receipt to the Bank at once if it is ever found.',
          'IN WITNESS WHEREOF the Indemnifier has signed this bond at the place and on the date first written above.',
        ].join('\n\n'),
        11,
        { font: 'serif', lineHeight: 1.45 },
        8
      );
      const y = f.at();
      f.push(
        t('WITNESSES', 22, y, 80, 10, { bold: true, letterSpacing: 0.2 }),
        t('1.  Signature ____________________\n     Rajiv Bansal\n     D-45, Defence Colony, New Delhi – 110024\n\n2.  Signature ____________________\n     Pooja Arora\n     B-12, Amar Colony, New Delhi – 110024', 22, y + 6, 92, 9.5, { lineHeight: 1.35 }),
        ...signature(128, y + 18, 60, 'INDEMNIFIER', '(Anil Kumar Gupta)'),
        art(stampArt(), 144, y + 32, 28, 28, { name: 'Notary seal' }),
        t('Attested /\nNotary', 144, y + 42, 28, 8.5, { align: 'center', color: INK2, lineHeight: 1.2 })
      );
      return make('a4', 'Indemnity bond', f.out);
    },
  },
  {
    id: 'cheque-bounce-notice',
    label: 'Cheque bounce notice',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Legal notice under Section 138 of the NI Act on an advocate letterhead, filled in',
    tags: ['legal notice', 'section 138', 'negotiable instruments', 'dishonour', 'cheque return', 'demand notice'],
    build: () => {
      const f = flow(18, 174, 47);
      f.push(...advocateHead());
      f.push(t('Ref. No. AM/LN/2026/118', 18, 47, 90, 10.5, { bold: true }), t('Date: 05.12.2026', 112, 47, 80, 10.5, { bold: true, align: 'right' }));
      f.skip(7);
      f.text('BY REGD. A.D. / SPEED POST / EMAIL', 9.5, { bold: true, letterSpacing: 0.14 }, 2);
      f.text('To,\nShri Vikas Malhotra,\nProprietor, M/s Malhotra Traders,\nShop No. 17, Chandni Chowk, Delhi – 110006', 10.5, { lineHeight: 1.3 }, 4);
      const hy = f.at();
      f.push(...ruledHeading('LEGAL NOTICE', 62, hy, 86, 14, { font: 'serif', letterSpacing: 0.3 }));
      f.skip(14.5);
      f.text('Under Section 138 of the Negotiable Instruments Act, 1881', 10, { italic: true, align: 'center', color: INK2 }, 4);
      const p = { lineHeight: 1.45 };
      f.text(
        'Sir,\nUnder instructions from and on behalf of my client, M/s Sharma Hardware Pvt. Ltd., 45, Nehru Place, New Delhi – 110019, acting through its Director Shri Sunil Sharma, I hereby serve you with the following legal notice:',
        11,
        p,
        4
      );
      f.item('1.', 'That you bought hardware goods from my client on credit and, towards part payment, issued cheque No. 004512 dated 02.11.2026 for ₹1,85,000 (Rupees One Lakh Eighty-Five Thousand only) drawn on Punjab National Bank, Chandni Chowk Branch, Delhi.', 11, p, 3);
      f.item('2.', 'That the said cheque, when presented by my client, was returned unpaid with the remark “Funds Insufficient” vide the return memo dated 20.11.2026, which my client received on 22.11.2026.', 11, p, 3);
      f.item('3.', 'That I therefore call upon you to pay the said sum of ₹1,85,000 to my client within 15 days of the receipt of this notice.', 11, p, 3);
      f.item('4.', 'That if you fail to do so, my client shall be constrained to file a complaint against you under Section 138 read with Section 142 of the Negotiable Instruments Act, 1881, at your risk as to costs and consequences.', 11, p, 4);
      f.text('A copy of this notice has been kept in my office for record and further action.', 11, { italic: true }, 4);
      const y = Math.max(f.at() + 14, 254);
      f.push(...signature(132, y, 60, '(Arjun Mehta)', 'Advocate for the client'), hline(14, 283, 182, 0.4), t('Without prejudice  ·  Reply, if any, to the above chamber address', 14, 285, 182, 8, { align: 'center', color: GREY, letterSpacing: 0.08 }));
      return make('a4', 'Cheque bounce notice', f.out);
    },
  },
  {
    id: 'police-complaint',
    label: 'Complaint to the SHO',
    category: 'Legal',
    audience: ['police', 'everyday'],
    presetId: 'a4',
    blurb: 'Complaint application to the Station House Officer to register an FIR, with vehicle details',
    tags: ['fir', 'police complaint', 'theft', 'thana', 'shikayat', 'station house officer', 'application'],
    build: () => {
      const f = flow(20, 170, 14);
      f.push(t('Date: 15.12.2026', 120, 14, 70, 11, { align: 'right', bold: true }));
      f.text('To,\nThe Station House Officer,\nPolice Station Kotwali,\nDistrict Kanpur Nagar, Uttar Pradesh', 11.5, { lineHeight: 1.35 }, 5);
      const sy = f.at();
      f.push(t('Subject:', 20, sy, 22, 11.5, { bold: true }));
      f.text('Complaint about the theft of my motorcycle (UP 78 FJ 4521) and request to register an FIR.', 11.5, { bold: true }, 5, 22);
      f.text('Respected Sir,', 11.5, {}, 3);
      const p = { lineHeight: 1.55 };
      f.text(
        'I, Mohit Yadav, S/o Shri Ramesh Yadav, aged 34 years, resident of 112/4, Govind Nagar, Kanpur – 208006, wish to report that on the night of 14.12.2026, at about 10:30 pm, I parked my motorcycle outside my house and locked its handle.',
        11.5,
        p,
        4
      );
      f.text(
        'At about 6:00 am on 15.12.2026 I found that the motorcycle was missing. I searched the nearby lanes and asked my neighbours, but could not find it. I believe it has been stolen by unknown persons. The details of the vehicle are:',
        11.5,
        p,
        4
      );
      const ty = f.at();
      f.push(
        ...kvTable(28, ty, 154, 46, [
          ['Vehicle', 'Hero Splendor Plus, black'],
          ['Registration no.', 'UP 78 FJ 4521'],
          ['Chassis no.', 'MBLHAW123NHK45678'],
          ['Engine no.', 'HA11EVN9K12345'],
          ['Approx. value', '₹55,000'],
        ], { size: 10.5, rowH: 7.4 })
      );
      f.skip(37 + 4);
      f.text('I therefore request you to kindly register an FIR, take the necessary action to trace my motorcycle, and give me a copy of the FIR for my insurance claim.', 11.5, p, 7);
      const y = f.at();
      f.push(
        t('Yours faithfully,', 128, y, 62, 11),
        ...signature(128, y + 17, 62, 'Mohit Yadav', 'Mob. 94150 12345'),
        t('Enclosures:\n1.  Copy of the RC\n2.  Copy of my Aadhaar card\n3.  Copy of the insurance policy', 20, y, 90, 10, { lineHeight: 1.35, color: INK2 }),
        rbox(20, 252, 170, 30, 2, 0.5, { dash: true }),
        t('FOR POLICE STATION USE', 24, 255, 100, 9, { bold: true, letterSpacing: 0.2 }),
        t('Received on ____/____/20____  at ______  ·  GD / CSR No. ____________\nFIR No. ____________  ·  Copy given to the complainant:  Yes / No', 24, 261, 120, 9.5, { lineHeight: 1.6, color: INK2 }),
        art(stampArt(), 160, 255, 24, 24, { name: 'Seal' }),
        t('Duty officer\nsign & seal', 160, 263.5, 24, 7, { align: 'center', color: INK2, lineHeight: 1.15 })
      );
      return make('a4', 'Complaint to the SHO', f.out);
    },
  },

  /* ---------------- notices & orders ---------------- */
  {
    id: 'office-memorandum',
    label: 'Office memorandum',
    category: 'Notices & orders',
    audience: ['government'],
    presetId: 'a4',
    blurb: 'Government of India OM format: file no., subject, numbered paras, signature and copy to',
    tags: ['om', 'memo', 'karyalaya gyapan', 'ministry', 'department', 'circular'],
    build: () => {
      const f = flow(20, 170, 14);
      f.text('No. H-11013/4/2026-Admn.', 11, { bold: true, align: 'center' }, 1.5);
      f.text('Government of India\nMinistry of Rural Development\nDepartment of Rural Development', 11.5, { align: 'center', lineHeight: 1.3 }, 0.5);
      f.text('* * *', 11, { align: 'center' }, 1.5);
      f.text('Krishi Bhawan, New Delhi\nDated the 18th December, 2026', 11, { align: 'right', lineHeight: 1.3 }, 5);
      const hy = f.at();
      f.push(t('OFFICE MEMORANDUM', 20, hy, 170, 14, { bold: true, align: 'center', letterSpacing: 0.2 }), hline(70, hy + 7, 70, 0.6));
      f.skip(12);
      const sy = f.at();
      f.push(t('Subject:', 20, sy, 22, 11, { bold: true }));
      f.text('Observance of Swachhata Pakhwada from 1st to 15th January, 2027 – regarding.', 11, { bold: true }, 5, 22);
      const p = { lineHeight: 1.55 };
      f.item('1.', 'The undersigned is directed to say that the Department will observe Swachhata Pakhwada from 1st to 15th January, 2027, as per the calendar circulated by the nodal Ministry.', 11.5, p, 4.5);
      f.item('2.', 'All Divisions and Sections are requested to weed out old files as per the record retention schedule, dispose of unserviceable items and keep their work areas clean. A cleanliness drive will be held every Friday at 4:00 pm during the Pakhwada.', 11.5, p, 4.5);
      f.item('3.', 'Shri Manish Tiwari, Deputy Secretary (Admn.), is the Nodal Officer. Divisions are requested to send him a short report of their activities, with photographs, by 16.01.2027.', 11.5, p, 4.5);
      f.item('4.', 'This issues with the approval of the competent authority.', 11.5, p, 22);
      const y = f.at();
      f.push(
        t('(Rajesh Kumar Singh)\nUnder Secretary to the Government of India\nTel: 011-2338 1234', 104, y, 86, 10.5, { align: 'center', lineHeight: 1.35 }),
        t('To\n     All Heads of Divisions / Sections,\n     Department of Rural Development.', 20, y + 18, 120, 10.5, { lineHeight: 1.4 }),
        t('Copy to:\n     1.  PS to Secretary (RD)\n     2.  NIC – with a request to upload on the website\n     3.  Guard file', 20, y + 38, 120, 10.5, { lineHeight: 1.4 })
      );
      return make('a4', 'Office memorandum', f.out);
    },
  },
  {
    id: 'tender-notice',
    label: 'Tender notice (NIT)',
    category: 'Notices & orders',
    audience: ['government'],
    premium: true,
    presetId: 'a4',
    blurb: 'Notice inviting e-tender: works table with cost and EMD, key dates and conditions',
    tags: ['nit', 'e-tender', 'quotation', 'bid', 'works', 'emd', 'nivida'],
    build: () => {
      const cols = [11, 77, 24, 24, 20, 26];
      const works = [
        ['1.', 'PCC road and drain from NH-82 to village Bhusunda, Block Gaya Town (2.10 km)', '148.62', '2,97,240', '10,000', '9 months'],
        ['2.', 'Strengthening of Manpur – Buniyadganj road under MMGSY (3.40 km)', '212.35', '4,24,700', '10,000', '12 months'],
        ['3.', 'Repair of six culverts on Bodh Gaya – Dobhi road', '36.80', '73,600', '5,000', '6 months'],
      ];
      const dates: [string, string][] = [
        ['Download of bid documents', '22.12.2026 (10:00 am) to 06.01.2027 (5:00 pm)'],
        ['Last date of online submission', '06.01.2027 up to 5:00 pm'],
        ['EMD and tender fee (hard copy)', '07.01.2027 up to 3:00 pm, in the office of the undersigned'],
        ['Opening of the technical bid', '08.01.2027 at 3:30 pm'],
      ];
      const els: El[] = [
        fill(0, 0, W, 36),
        art(stampArt(), 14, 6, 24, 24, { name: 'Emblem placeholder', invert: true }),
        t('LOGO', 14, 15.5, 24, 8, { align: 'center', color: WHITE, bold: true }),
        t('GOVERNMENT OF BIHAR', 42, 6, 154, 9.5, { color: WHITE, letterSpacing: 0.3, align: 'center' }),
        t('RURAL WORKS DEPARTMENT', 42, 11.5, 154, 19, { color: WHITE, bold: true, font: 'serif', align: 'center', letterSpacing: 0.06 }),
        t('Office of the Executive Engineer, Works Division, Gaya', 42, 21.5, 154, 10.5, { color: WHITE, align: 'center' }),
        t('NOTICE INVITING e-TENDER', 14, 42, 182, 20, { bold: true, align: 'center', letterSpacing: 0.12, font: 'serif' }),
        t('NIT No. RWD/GAYA/12/2026-27', 14, 52, 90, 10.5, { bold: true }),
        t('Dated: 18.12.2026', 106, 52, 90, 10.5, { bold: true, align: 'right' }),
        hline(14, 59, 182, 0.4),
        t(
          'The Executive Engineer, Rural Works Division, Gaya, on behalf of the Governor of Bihar, invites online percentage-rate bids in the single-stage, two-cover system from contractors registered with the Department in the appropriate class, for the following works:',
          14,
          62,
          182,
          10.5,
          { lineHeight: 1.4 }
        ),
        ...table(14, 82, cols, 15, 3, { header: ['No.', 'Name of the work', 'Estimated\ncost (₹ lakh)', 'EMD (₹)', 'Tender\nfee (₹)', 'Time for\ncompletion'], headerH: 12, size: 9.5, solid: true }),
        ...cells(14, 82, 12, cols, 15, works, 9.5, { color: BLACK }),
        t('KEY DATES', 14, 146, 80, 10.5, { bold: true, letterSpacing: 0.25 }),
        ...kvTable(14, 152, 182, 62, dates, { size: 10, rowH: 8 }),
        t('CONDITIONS', 14, 191, 80, 10.5, { bold: true, letterSpacing: 0.25 }),
        t(
          '1.  Bidders must hold a valid registration with the Department, PAN, GSTIN and EPF registration, and upload scanned copies with the bid.\n2.  EMD and tender fee are payable online (NEFT / RTGS) only; bids without them will be rejected.\n3.  Bid documents, the BOQ and corrigenda, if any, are available on the State e-procurement portal only.\n4.  The undersigned may reject any or all bids without assigning any reason.',
          14,
          197,
          182,
          9.5,
          { lineHeight: 1.4 }
        ),
        t('Memo No. 1452 (W)\nGaya, dated 18.12.2026', 14, 246, 80, 10, { lineHeight: 1.35 }),
        ...signature(126, 258, 70, 'Executive Engineer', 'Rural Works Division, Gaya'),
        hline(14, 278, 182, 1),
        t('PR No. 012345 (Works) 2026-27', 14, 280.5, 182, 8.5, { align: 'center', color: GREY, letterSpacing: 0.12 }),
      ];
      return make('a4', 'Tender notice', els);
    },
  },
  {
    id: 'public-notice',
    label: 'Public notice (newspaper)',
    category: 'Notices & orders',
    audience: ['advocate', 'everyday'],
    presetId: 'a5',
    blurb: 'Lost-document public notice for a newspaper, issued by an advocate; works for a name change too',
    tags: ['newspaper ad', 'lost documents', 'sale deed', 'share certificate', 'name change', 'claims', 'aam suchna'],
    build: () => {
      const f = flow(13, 122, 28);
      f.push(box(6, 6, 136, 198, 1.6), box(8.2, 8.2, 131.6, 193.6, 0.4), t('PUBLIC NOTICE', 10, 12, 128, 22, { bold: true, align: 'center', font: 'serif', letterSpacing: 0.18 }), hline(40, 24.5, 68, 0.8));
      const p = { lineHeight: 1.45 };
      f.text(
        'Notice is hereby given to the public at large that my client, Smt. Kavita Deshmukh, W/o Shri Sanjay Deshmukh, residing at Flat No. 302, Shree Ganesh Apartments, Kothrud, Pune – 411038, has lost the following original documents while travelling by auto-rickshaw from Kothrud to Swargate on 08.12.2026:',
        11,
        p,
        4
      );
      f.item('1.', 'Registered Sale Deed No. 4521/2009 dated 14.05.2009 (Sub-Registrar, Haveli No. 3), and', 11, { ...p, bold: true }, 2, 7);
      f.item('2.', 'Share Certificate No. 32 of Shree Ganesh Co-operative Housing Society Ltd.', 11, { ...p, bold: true }, 4, 7);
      f.text(
        'A missing report has been lodged at Kothrud Police Station (Lost Report No. 1834/2026). Anyone who finds these documents, or who has any claim, right or interest in the said flat by way of sale, mortgage, lien, gift or otherwise, should inform the undersigned in writing, with proof, within 15 days of this notice. After that, no claim will be entertained and my client will apply for certified copies.',
        11,
        p,
        14
      );
      const y = f.at();
      f.push(
        t('Place:  Pune\nDate:   18.12.2026', 13, y + 6, 46, 10.5, { lineHeight: 1.45 }),
        t('Adv. Nitin Kulkarni', 62, y, 73, 12, { bold: true, align: 'right' }),
        t('12, Shivaji Chambers, Deccan Gymkhana,\nPune – 411004\nMob. 98220 12345', 62, y + 6.5, 73, 9.5, { align: 'right', lineHeight: 1.3, color: INK2 })
      );
      return make('a5', 'Public notice', f.out);
    },
  },

  /* ---------------- forms & registers ---------------- */
  {
    id: 'movement-register',
    label: 'Movement register',
    category: 'Forms & registers',
    audience: ['government', 'police', 'teacher'],
    presetId: 'a4-land',
    blurb: 'Officers going out on duty: place, purpose, time out and time in, with sample entries',
    tags: ['movement', 'out register', 'tour', 'field visit', 'office register'],
    build: () => {
      const cols = [11, 22, 40, 34, 42, 52, 18, 18, 22, 18];
      const header = ['No.', 'Date', 'Name', 'Designation', 'Place of visit', 'Purpose', 'Time\nout', 'Time\nin', 'Signature', 'Remarks'];
      const rows = [
        ['1.', '16.12.2026', 'Smt. Rekha Kumari', 'Panchayat Secretary', 'Gram Panchayat Gonpura', 'MGNREGA work-site inspection', '11:15 am', '2:40 pm', '', ''],
        ['2.', '16.12.2026', 'Shri Amit Ranjan', 'Junior Engineer', 'Ward 7, Phulwari', 'Measurement of PCC road', '12:00 pm', '4:30 pm', '', ''],
        ['3.', '17.12.2026', 'Shri Deepak Sinha', 'Accountant', 'Treasury Office, Patna', 'Submission of salary bills', '10:30 am', '1:10 pm', '', ''],
      ];
      return make('a4-land', 'Movement register', [
        t('MOVEMENT REGISTER', 10, 8, 180, 19, { bold: true, letterSpacing: 0.15 }),
        t('Office of the Block Development Officer, Block Phulwari Sharif, District Patna', 10, 17.5, 200, 10.5, { color: INK2 }),
        t('Month:  December 2026', 197, 10, 90, 11, { bold: true, align: 'right' }),
        ...table(10, 26, cols, 11.5, 14, { header, headerH: 11, size: 9, solid: true }),
        ...cells(10, 26, 11, cols, 11.5, rows, 8.5),
        t('Staff leaving the office during working hours must enter their movement here before going and sign on return.          Verified by: __________________ (Head of Office)', 10, 199, 277, 8.5, { color: GREY }),
      ]);
    },
  },
  {
    id: 'leave-register',
    label: 'Leave register',
    category: 'Forms & registers',
    audience: ['government', 'teacher'],
    presetId: 'a4-land',
    blurb: 'Leave account of one employee: CL, EL and ML taken, balances and sanction',
    tags: ['leave account', 'casual leave', 'earned leave', 'service record', 'avkash'],
    build: () => {
      const cols = [11, 22, 23, 23, 13, 56, 23, 17, 17, 40, 32];
      const header = ['No.', 'Nature\nof leave', 'From', 'To', 'Days', 'Reason', 'Applied\non', 'CL\nbalance', 'EL\nbalance', 'Sanctioned by\n(sign & date)', 'Remarks'];
      const rows = [
        ['1.', 'CL', '13.01.2026', '13.01.2026', '1', 'Family function', '12.01.2026', '14', '112', '', ''],
        ['2.', 'CL', '26.02.2026', '27.02.2026', '2', 'Illness of mother', '25.02.2026', '12', '112', '', ''],
        ['3.', 'ML', '06.08.2026', '15.08.2026', '10', 'Viral fever (medical certificate attached)', '06.08.2026', '12', '112', '', 'Fitness cert. given'],
      ];
      return make('a4-land', 'Leave register', [
        t('LEAVE ACCOUNT REGISTER', 10, 8, 180, 19, { bold: true, letterSpacing: 0.15 }),
        t('Govt. Upper Primary School, Kherwara, District Udaipur', 10, 17.5, 180, 10.5, { color: INK2 }),
        t('Year:  2026', 197, 10, 90, 11, { bold: true, align: 'right' }),
        rbox(10, 25, 277, 15, 2, 0.6),
        t('Name:  Smt. Sunita Meena', 14, 27.5, 90, 10.5, { bold: true }),
        t('Designation:  Teacher (Level-1)', 104, 27.5, 90, 10.5),
        t('Employee ID:  RJUD201845', 200, 27.5, 84, 10.5),
        t('Date of joining:  12.07.2018', 14, 33.5, 90, 10),
        t('Opening balance:  CL 15  ·  EL 112', 104, 33.5, 90, 10, { bold: true }),
        t('Pay level:  L-10', 200, 33.5, 84, 10),
        ...table(10, 44, cols, 11, 13, { header, headerH: 11, size: 8.5, solid: true }),
        ...cells(10, 44, 11, cols, 11, rows, 8.5),
        t('CL – casual leave  ·  EL – earned leave  ·  ML – medical leave  ·  HPL – half-pay leave  ·  CCL – child care leave  ·  Balances are after the leave.', 10, 200, 277, 8.5, { color: GREY }),
      ]);
    },
  },
  {
    id: 'dak-register',
    label: 'Inward / outward dak register',
    category: 'Forms & registers',
    audience: ['government', 'police', 'advocate'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Two pages: letters received and letters sent, with column numbers and sample entries',
    tags: ['dak', 'inward register', 'outward register', 'dispatch', 'receipt', 'diary register', 'post'],
    build: () => {
      const head = (title: string, sub: string): El[] => [
        art(stampArt(), 10, 7, 20, 20, { name: 'Emblem placeholder' }),
        t('LOGO', 10, 14.6, 20, 7, { align: 'center', bold: true, color: INK2 }),
        t('Office of the District Magistrate, Gaya', 34, 7, 160, 15, { bold: true, font: 'serif' }),
        t('General Section  ·  Collectorate, Gaya – 823001', 34, 14.5, 160, 9.5, { color: INK2 }),
        rbox(205, 7, 82, 14, 7, 0, { fill: BLACK, stroke: '' }),
        t(title, 205, 10, 82, 12, { bold: true, color: WHITE, align: 'center', letterSpacing: 0.12 }),
        t(sub, 205, 22.5, 82, 8.5, { align: 'center', color: INK2 }),
        hline(10, 29.5, 277, 1.2),
        hline(10, 31.3, 277, 0.35),
      ];
      const inCols = [11, 23, 42, 52, 70, 26, 31, 22];
      const outCols = [11, 23, 30, 58, 64, 40, 21, 30];
      const inRows = [
        ['1.', '15.12.2026', '1452/RWD\ndt. 12.12.2026', 'Executive Engineer, RWD, Gaya', 'Release of the second instalment for rural roads', 'Accounts', 'F.12/2026', ''],
        ['2.', '15.12.2026', 'D.O. 88/Comm.\ndt. 14.12.2026', 'Divisional Commissioner, Magadh', 'Arrangements for Republic Day 2027', 'Admn.', 'F.3/2027', ''],
        ['3.', '16.12.2026', 'Email\ndt. 16.12.2026', 'Bihar Public Service Commission', 'Nomination of invigilators for the exam', 'Establishment', 'F.7/2026', ''],
      ];
      const outRows = [
        ['1.', '16.12.2026', '2210/Admn.', 'Commissioner, Magadh Division, Gaya', 'Monthly progress report, November 2026', 'Speed Post\nEU 123456789 IN', '41.30', ''],
        ['2.', '17.12.2026', '2215/Estt.', 'All Block Development Officers', 'Training on e-Office on 22.12.2026', 'Email', '—', ''],
        ['3.', '17.12.2026', '2218/Acc.', 'Treasury Officer, Gaya', 'Pay bill for December 2026', 'By hand', '—', ''],
      ];
      return makePages('a4-land', 'Dak register', [
        [
          ...head('INWARD DAK', 'Letters received'),
          ...table(10, 35, inCols, 5.5, 1, { header: ['No.', 'Date of\nreceipt', 'Letter no.\n& date', 'Received from', 'Subject', 'Marked to', 'Action /\nfile no.', 'Sign of\nreceiver'], headerH: 11, size: 9, solid: true }),
          ...table(10, 51.5, inCols, 12, 12),
          ...colNumbers(10, 46, inCols),
          ...cells(10, 51.5, 0, inCols, 12, inRows, 8.5),
          t('Every letter is entered on the day it is received and marked to the section the same day.', 10, 201, 277, 8.5, { color: GREY, italic: true }),
        ],
        [
          ...head('OUTWARD DAK', 'Letters sent'),
          ...table(10, 35, outCols, 5.5, 1, { header: ['No.', 'Date of\ndispatch', 'Letter no.', 'Addressed to', 'Subject', 'Mode of dispatch', 'Postage\n(₹)', 'Sign of\ndispatcher'], headerH: 11, size: 9, solid: true }),
          ...table(10, 51.5, outCols, 12, 12),
          ...colNumbers(10, 46, outCols),
          ...cells(10, 51.5, 0, outCols, 12, outRows, 8.5),
          t('Keep the postage receipts with this register.  Stamp account balance carried forward: ₹ ________', 10, 201, 277, 8.5, { color: GREY, italic: true }),
        ],
      ]);
    },
  },
  {
    id: 'lost-article-report',
    label: 'Lost article report',
    category: 'Forms & registers',
    audience: ['police', 'everyday'],
    presetId: 'a4',
    blurb: 'Police lost report for a phone, licence or documents: complainant, articles, place and declaration',
    tags: ['lost report', 'gum shuda', 'missing mobile', 'lost documents', 'police', 'lar', 'imei'],
    build: () => {
      const cols = [11, 40, 113, 18];
      return make('a4', 'Lost article report', [
        art(shieldArt(), 14, 10, 20, undefined, { name: 'Badge' }),
        t('POLICE STATION SECTOR 20, NOIDA', 38, 11, 158, 15, { bold: true, letterSpacing: 0.06 }),
        t('Commissionerate Gautam Buddh Nagar, Uttar Pradesh  ·  Phone 0120-2444 100', 38, 18.5, 158, 9.5, { color: INK2 }),
        hline(14, 34, 182, 1.4),
        hline(14, 36.2, 182, 0.4),
        t('LOST ARTICLE REPORT', 14, 41, 182, 18, { bold: true, align: 'center', letterSpacing: 0.25, font: 'serif' }),
        t('Report No.  LAR/2026/04512', 14, 50.5, 90, 10.5, { bold: true }),
        t('Date of report:  17.12.2026', 106, 50.5, 90, 10.5, { bold: true, align: 'right' }),
        t('A.  COMPLAINANT', 14, 60, 120, 10.5, { bold: true, letterSpacing: 0.15 }),
        ...kvTable(14, 66, 182, 58, [
          ['Name', 'Anjali Mishra'],
          ["Father's / husband's name", 'Shri Alok Mishra'],
          ['Address', 'B-204, Supertech Capetown, Sector 74, Noida – 201301'],
          ['Mobile / email', '98111 23456  ·  anjali.m@email.com'],
          ['ID proof', 'Aadhaar card (XXXX XXXX 4821)'],
        ]),
        t('B.  ARTICLES LOST', 14, 111, 120, 10.5, { bold: true, letterSpacing: 0.15 }),
        ...table(14, 117, cols, 10, 3, { header: ['No.', 'Article', 'Description / identification number', 'Qty'], headerH: 8, size: 9.5, solid: true }),
        ...cells(14, 117, 8, cols, 10, [
          ['1.', 'Mobile phone', 'Samsung Galaxy A35 5G, navy blue; IMEI 1: 356789 10 123456 7', '1'],
          ['2.', 'Driving licence', 'DL No. UP16 20190012345', '1'],
          ['3.', 'Wallet', 'Brown leather, with about ₹1,200 cash and two bank cards', '1'],
        ], 10, { color: BLACK }),
        t('C.  PLACE AND TIME', 14, 160, 120, 10.5, { bold: true, letterSpacing: 0.15 }),
        ...kvTable(14, 166, 182, 58, [
          ['Place of loss', 'Between Sector 18 Metro Station and Atta Market, Noida'],
          ['Date and time', '16.12.2026, at about 7:30 pm'],
          ['How it was lost', 'Fell from my bag while getting off an e-rickshaw (no theft suspected)'],
        ]),
        t('DECLARATION', 14, 198, 120, 10.5, { bold: true, letterSpacing: 0.15 }),
        t(
          'I declare that the articles above were lost and not stolen, and that the information given is true. I will inform this police station at once if they are found. I understand that a false report is punishable under the law.',
          14,
          204,
          182,
          10,
          { lineHeight: 1.45, italic: true }
        ),
        ...signature(14, 258, 64, 'Signature of the complainant', '(Anjali Mishra)'),
        art(stampArt(), 102, 232, 26, 26, { name: 'Police station seal' }),
        t('PS seal', 102, 242.5, 26, 8, { align: 'center', color: INK2 }),
        ...signature(132, 258, 64, 'Duty officer', 'Name, rank & belt no.'),
        hline(14, 280, 182, 0.3),
        t('This report only records the loss. Keep a copy to apply for a duplicate SIM, licence or other documents.', 14, 282, 182, 8, { color: GREY, align: 'center' }),
      ]);
    },
  },

  /* ---------------- certificates ---------------- */
  {
    id: 'bonafide-certificate',
    label: 'Bonafide certificate',
    category: 'Certificates',
    audience: ['teacher', 'student', 'government'],
    presetId: 'a4',
    blurb: 'School bonafide certificate with date of birth and purpose, ready to sign and seal',
    tags: ['bonafide', 'study certificate', 'school', 'scholarship', 'student certificate', 'pramaan patra'],
    build: () => {
      const f = flow(24, 162, 96);
      f.push(
        ...doubleFrame(W, H, 9, 1.4, 0.4, 1.6),
        art(stampArt(), 20, 18, 26, 26, { name: 'Logo placeholder' }),
        t('SCHOOL\nLOGO', 20, 26.5, 26, 7.5, { align: 'center', bold: true, color: INK2, lineHeight: 1.1 }),
        t('GOVT. SENIOR SECONDARY SCHOOL', 50, 18, 142, 17, { bold: true, font: 'serif', align: 'center' }),
        t('Rajouri Garden, New Delhi – 110027', 50, 26.5, 142, 11, { align: 'center' }),
        t('School ID 1515028  ·  Affiliated to CBSE  ·  Phone 011-2510 3456', 50, 32.5, 142, 9, { align: 'center', color: GREY }),
        hline(18, 49, 174, 1),
        t('Ref. No.  GSSS/RG/2026/347', 24, 54, 80, 10.5, { bold: true }),
        t('Date:  10.12.2026', 106, 54, 80, 10.5, { bold: true, align: 'right' }),
        ...ruledHeading('BONAFIDE CERTIFICATE', 40, 68, 130, 19, { font: 'serif', letterSpacing: 0.18 })
      );
      f.text(
        [
          'This is to certify that Master Aditya Singh, S/o Shri Manoj Kumar Singh, is a bonafide student of this school. He is studying in Class X, Section B (Admission No. 4521) during the academic session 2026–27.',
          'His date of birth, as recorded in the school admission register, is 14.07.2011 (Fourteenth July, Two Thousand Eleven).',
          'This certificate is issued at the request of his parent for applying for the National Means-cum-Merit Scholarship.',
          'To the best of my knowledge, he bears a good moral character.',
        ].join('\n\n'),
        13,
        { font: 'serif', lineHeight: 1.7 },
        0
      );
      f.push(
        art(stampArt(), 30, 226, 34, 34, { name: 'School seal' }),
        t('School seal', 30, 240.5, 34, 9, { align: 'center', color: INK2 }),
        ...signature(120, 248, 66, 'Principal', '(Dr. Meenakshi Arora)'),
        t('Not valid without the school seal and the Principal’s signature.', 18, 276, 174, 8.5, { align: 'center', color: GREY, italic: true })
      );
      return make('a4', 'Bonafide certificate', f.out);
    },
  },
  {
    id: 'character-certificate',
    label: 'Character certificate',
    category: 'Certificates',
    audience: ['teacher', 'student', 'government'],
    premium: true,
    presetId: 'a4',
    blurb: 'College character certificate with a guilloche border, crest and seal',
    tags: ['character', 'conduct', 'college', 'tc', 'leaving', 'charitra praman patra'],
    build: () => {
      const f = flow(30, 150, 110);
      f.push(
        guilloche(W, H, 9, 6),
        art(stampArt(), 92, 26, 26, 26, { name: 'Logo placeholder' }),
        art(laurelArt(), 89, 23, 32, 32, { name: 'Laurel' }),
        t('LOGO', 92, 36, 26, 8, { align: 'center', bold: true, color: INK2 }),
        t('GOVERNMENT DEGREE COLLEGE', 26, 58, 158, 17, { bold: true, align: 'center', letterSpacing: 0.12 }),
        t('Hazaribagh, Jharkhand – 825301  ·  Affiliated to Vinoba Bhave University', 26, 66, 158, 9.5, { align: 'center', color: INK2 }),
        t('Character Certificate', 26, 78, 158, 28, { bold: true, align: 'center', font: 'serif', italic: true }),
        divider(105, 91, 76),
        t('Sl. No.  0187', 30, 99, 70, 10, { bold: true }),
        t('Date:  20.12.2026', 110, 99, 70, 10, { bold: true, align: 'right' })
      );
      f.text(
        [
          'This is to certify that Ms. Neha Kumari, D/o Shri Rajendra Prasad, was a bonafide student of this college from 2022 to 2025. She passed the B.Sc. (Honours) Mathematics examination held in 2025 under University Roll No. 22BSM0412, in the First Division.',
          'During her stay in the college she bore a good moral character. To the best of my knowledge, she has not taken part in any activity against the discipline of the college or the State.',
          'I wish her every success in life.',
        ].join('\n\n'),
        12.5,
        { font: 'serif', lineHeight: 1.7, align: 'center' },
        0
      );
      f.push(
        art(sealArt(), 89, 212, 32, undefined, { name: 'Seal' }),
        ...signature(30, 238, 52, 'Head Clerk', 'Checked by'),
        ...signature(128, 238, 52, 'Principal', '(Dr. S. K. Pandey)'),
        t('Not valid without the college seal.', 26, 268, 158, 8.5, { align: 'center', color: GREY, italic: true })
      );
      return make('a4', 'Character certificate', f.out);
    },
  },
  {
    id: 'internship-certificate',
    label: 'Internship certificate',
    category: 'Certificates',
    audience: ['everyday', 'student'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Ornate internship completion certificate with laurel seal, ID and two signatures',
    tags: ['internship', 'training', 'company', 'college', 'completion', 'intern'],
    build: () =>
      make('a4-land', 'Internship certificate', [
        ...ornateFrame(LW, LH, 8, 30),
        t('BRIGHTWAVE TECHNOLOGIES PVT. LTD.', 40, 24, 217, 12, { bold: true, align: 'center', letterSpacing: 0.3 }),
        t('Koramangala, Bengaluru – 560034  ·  CIN U72900KA2019PTC123456', 40, 30.5, 217, 8.5, { align: 'center', color: INK2 }),
        t('CERTIFICATE', 40, 39, 217, 34, { bold: true, align: 'center', font: 'serif', letterSpacing: 0.4 }),
        t('of Internship', 40, 53.5, 217, 22, { italic: true, align: 'center', font: 'serif' }),
        divider(148.5, 66, 80),
        t('This is to certify that', 40, 76, 217, 12.5, { italic: true, align: 'center', color: INK2 }),
        t('Kavya Reddy', 40, 82.5, 217, 32, { bold: true, align: 'center', font: 'serif' }),
        hline(78, 97.5, 141, 0.5),
        t(
          'a student of B.Tech. (Computer Science and Engineering), R.V. College of Engineering, Bengaluru, has successfully completed an internship with our Web Development team from 1st June 2026 to 31st July 2026. During this period she built a React dashboard for client reports and showed sincerity, curiosity and a strong sense of responsibility.',
          50,
          103,
          197,
          12,
          { align: 'center', lineHeight: 1.45, font: 'serif' }
        ),
        t('We wish her every success in her career.', 40, 134, 217, 12, { align: 'center', italic: true, font: 'serif' }),
        art(sealArt(), 133.5, 145, 30, undefined, { name: 'Seal' }),
        t('Date:  31.07.2026', 50, 152, 76, 10, { align: 'center', color: INK2 }),
        t('Certificate ID:  BWT/INT/2026/0457', 171, 152, 76, 10, { align: 'center', color: INK2 }),
        ...signature(50, 172, 76, 'Ramesh Iyer', 'Head – Human Resources'),
        ...signature(171, 172, 76, 'Sneha Kulkarni', 'Project Mentor'),
      ]),
  },

  /* ---------------- letterheads ---------------- */
  {
    id: 'do-letter',
    label: 'D.O. letter (government)',
    category: 'Letterheads & office',
    audience: ['government'],
    premium: true,
    presetId: 'a4',
    blurb: 'Demi-official letter: emblem placeholder, officer’s name, D.O. number, date and addressee',
    tags: ['do letter', 'demi official', 'letterhead', 'collector', 'ias', 'official letter', 'patra'],
    build: () => {
      const f = flow(22, 166, 69);
      f.push(
        art(stampArt(), 93, 9, 24, 24, { name: 'Emblem placeholder' }),
        t('EMBLEM', 93, 19, 24, 7.5, { align: 'center', bold: true, color: INK2, letterSpacing: 0.1 }),
        t('Dr. Ritu Saxena, IAS', 16, 11, 74, 15, { bold: true, font: 'serif' }),
        t('District Magistrate & Collector\nLucknow', 16, 18, 74, 10.5, { lineHeight: 1.3 }),
        t('D.O. No. 1245/DM/2026', 120, 11, 74, 11, { bold: true, align: 'right' }),
        t('Phone 0522-2623456 (O)\ndm-lucknow@example.gov.in', 120, 17.5, 74, 9.5, { align: 'right', lineHeight: 1.35, color: INK2 }),
        t('Collectorate, Kaiserbagh, Lucknow – 226001', 14, 36, 182, 9.5, { align: 'center', color: INK2, letterSpacing: 0.06 }),
        hline(14, 42, 182, 0.4),
        hline(14, 44, 182, 1.4),
        t('Dated:  18th December, 2026', 120, 50, 74, 11, { align: 'right' }),
        t('Dear Shri Verma ji,', 22, 58, 120, 13, { font: 'serif', italic: true })
      );
      f.text(
        [
          'I am writing to request your personal attention to the pending proposal for the construction of 12 additional classrooms in the Government Inter Colleges of Lucknow district. The proposal was sent to your office on 14.10.2026 vide letter no. 3321/Edu/2026.',
          'As the new session begins in April 2027, an early sanction would allow the work to be finished before admissions open. The district has already identified the land, and the Public Works Department has prepared detailed estimates.',
          'I would be grateful for your kind help in the matter.',
        ].join('\n\n'),
        12,
        { font: 'serif', lineHeight: 1.7 },
        12,
        8
      );
      const y = f.at();
      f.push(
        t('With regards,', 128, y, 60, 12, { font: 'serif', align: 'center' }),
        t('Yours sincerely,', 128, y + 7, 60, 12, { font: 'serif', align: 'center' }),
        t('(Ritu Saxena)', 128, y + 30, 60, 12, { font: 'serif', align: 'center', bold: true }),
        t('Shri Alok Verma,\nDirector of Secondary Education,\nShiksha Bhawan, Park Road,\nLucknow – 226001', 22, y + 44, 110, 11.5, { lineHeight: 1.45 }),
        hline(14, 281, 182, 0.4),
        t('Please quote the D.O. number in your reply.', 14, 283, 182, 8.5, { align: 'center', color: GREY, italic: true })
      );
      return make('a4', 'D.O. letter', f.out);
    },
  },
  {
    id: 'advocate-letterhead',
    label: 'Advocate letterhead',
    category: 'Letterheads & office',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Centred advocate letterhead: scales crest, chamber and office addresses, courts of practice',
    tags: ['letter pad', 'advocate', 'lawyer', 'chamber', 'legal opinion', 'vakil'],
    build: () =>
      make('a4', 'Advocate letterhead', [
        art(stampArt(), 93, 9, 24, 24, { name: 'Ring' }),
        art(scalesArt(), 97.5, 13, 15, 15, { name: 'Scales of justice' }),
        t('KAVITA RAO', 20, 35, 170, 24, { bold: true, align: 'center', font: 'serif', letterSpacing: 0.18 }),
        t('B.A., LL.B., LL.M.', 20, 45, 170, 10.5, { align: 'center', italic: true, font: 'serif' }),
        t('ADVOCATE  ·  HIGH COURT OF KARNATAKA', 20, 50.5, 170, 9, { align: 'center', bold: true, letterSpacing: 0.25 }),
        divider(105, 57, 64),
        t('CHAMBER', 16, 63, 62, 8, { bold: true, letterSpacing: 0.25 }),
        t("No. 14, Advocates' Association,\nHigh Court Buildings,\nBengaluru – 560001", 16, 67.5, 62, 8.5, { lineHeight: 1.3, color: INK2 }),
        t('+91 98450 12345\nkavita.rao.law@email.com\nEnrolment No. KAR/1422/2009', 74, 67.5, 62, 8.5, { align: 'center', lineHeight: 1.3, color: INK2 }),
        t('OFFICE', 132, 63, 62, 8, { bold: true, letterSpacing: 0.25, align: 'right' }),
        t('#45, 3rd Main Road,\nJayanagar 4th Block,\nBengaluru – 560011', 132, 67.5, 62, 8.5, { align: 'right', lineHeight: 1.3, color: INK2 }),
        hline(14, 84, 182, 1.4),
        hline(14, 86.2, 182, 0.4),
        t('Ref. No.  KR/2026/____', 20, 91, 90, 10.5, { bold: true }),
        t('Date:  18.12.2026', 110, 91, 80, 10.5, { bold: true, align: 'right' }),
        t('To,\nThe Branch Manager,\nCanara Bank, Jayanagar Branch,\nBengaluru – 560011', 20, 101, 120, 11, { lineHeight: 1.35 }),
        t('Sub:  Title scrutiny of Sy. No. 45/2, Uttarahalli Hobli, Bengaluru\n          South Taluk, owned by Shri Mahesh Gowda – reg.', 20, 126, 170, 11, { bold: true, lineHeight: 1.3 }),
        t('Sir,', 20, 139, 60, 11),
        t(
          'With reference to your letter dated 02.12.2026, I have examined the title documents of the above property for the past 30 years. My report and opinion on the title are enclosed.',
          20,
          146,
          170,
          11,
          { lineHeight: 1.55 }
        ),
        hline(20, 172, 170, 0.2),
        hline(20, 180, 170, 0.2),
        hline(20, 188, 170, 0.2),
        hline(20, 196, 170, 0.2),
        hline(20, 204, 170, 0.2),
        t('Yours faithfully,', 128, 214, 62, 11, { align: 'center' }),
        ...signature(128, 236, 62, '(Kavita Rao)', 'Advocate'),
        hline(14, 278, 182, 1.2),
        t('Practising in:  High Court  ·  City Civil Court  ·  Consumer Commission  ·  RERA', 14, 281, 182, 8.5, { align: 'center', letterSpacing: 0.08, color: INK2 }),
      ]),
  },
];

