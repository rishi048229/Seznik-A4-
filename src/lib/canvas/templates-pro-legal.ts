/**
 * Professional templates: Legal. Court formats, deeds, agreements and chamber stationery, filled
 * with invented sample details. The small layout kit at the top measures text with real letter
 * widths and spreads each page's paragraphs evenly, so the pages come out full and never overlap.
 * templates-pro-notices.ts uses the same kit.
 */
import { scalesArt, stampArt } from './ornaments';
import {
  art,
  box,
  divider,
  doubleFrame,
  fill,
  guilloche,
  hline,
  make,
  makePages,
  ornateFrame,
  rbox,
  signature,
  t,
  vline,
  WHITE,
  type CanvasTemplate,
} from './template-kit';
import type { El, TextEl } from './types';

/* ------------------------------------------------------------------ layout kit */

const PT = 0.3528;
/** Width of each printable ASCII letter: (code − 40) × 2% of the text size. */
const WIDTHS = {
  sans: "28<KEPN388:E4=49EEEEEEEEEE44EEECYKHKKFELK5CHDTKNGNHGGKK]IGG999E>EEEDEE6EE44C4TEEEE;B8EBQCCA:5:E",
  sansB: '29?OERO5;;=E5;5<EEEEEEEEEE55EEEDZLIKLFFLL7EJDULNHNIHHKL]JHH<<<E?FFFEFF8FF55E5UFFFF=D:FETEEC=6=E',
  serif: '59=IGQL3;;@I6;6@G>DDECEBFE88III@WJIINIFMQ<BKGWONGNLEGNJYLGG;@;IIABE?EA9BF77C7UFCED=>:EAMBA?>;>I',
  serifB: '5;BLITP6??AL9;9@LAHHIFIDJI;;LLLDYNNLRMJQV?FQK\\RQLQPIKROaQMK?@?LLAFICJE<EJ::H:[KHIICB<JETFECA<AL',
};

type TO = Partial<TextEl>;

function charW(c: number, o: TO) {
  if (c >= 0x900 && c < 0x980) return c <= 0x902 || (c >= 0x941 && c <= 0x948) || c === 0x94d ? 0 : c === 0x93e || c === 0x940 || c === 0x93f ? 0.3 : 0.62;
  if (o.font === 'mono') return 0.61;
  if (c < 32 || c > 126) return c === 0x2014 || c === 0x2026 ? 0.95 : 0.6;
  const serif = o.font === 'serif';
  const row = serif ? (o.bold ? WIDTHS.serifB : WIDTHS.serif) : o.bold ? WIDTHS.sansB : WIDTHS.sans;
  return (row.charCodeAt(c - 32) - 40) * 0.02 * (o.font === 'condensed' ? 0.9 : serif ? 1.02 : 1);
}

/** Width in mm of one line of text. */
export function textW(text: string, size: number, o: TO = {}) {
  let w = 0;
  for (let i = 0; i < text.length; i += 1) w += charW(text.charCodeAt(i), o) + (o.letterSpacing ?? 0);
  return w * size * PT;
}

function countLines(text: string, w: number, size: number, o: TO = {}) {
  const space = textW(' ', size, o);
  let n = 0;
  for (const line of text.split('\n')) {
    n += 1;
    let at = 0;
    for (const word of line.split(' ')) {
      const ww = textW(word, size, o);
      if (at > 0 && at + space + ww > w) {
        n += 1;
        at = ww;
      } else at += (at > 0 ? space : 0) + ww;
      if (ww > w) n += Math.floor(ww / w);
    }
  }
  return n;
}

export function textH(text: string, w: number, size: number, o: TO = {}) {
  return countLines(text, w, size, o) * size * PT * (o.lineHeight ?? 1.2);
}

/** Text whose box is as tall as its lines really are. */
export function tx(text: string, x: number, y: number, w: number, size: number, o: TO = {}): TextEl {
  return t(text, x, y, w, size, { color: '#000000', lineHeight: 1.2, ...o, h: textH(text, w, size, o) });
}

type Part = { h: number; els: (y: number) => El[] };
type GridO = { size?: number; style?: 'full' | 'lines' | 'solid'; align?: ('left' | 'center' | 'right')[]; pad?: number; minH?: number; boldFirst?: boolean; font?: TextEl['font']; boldLast?: boolean };

/** A table that sizes its rows to their text. `cols` are shares of the width. */
export function grid(x: number, w: number, cols: number[], header: string[] | null, rows: string[][], o: GridO = {}): Part {
  const sum = cols.reduce((a, b) => a + b, 0);
  const cw = cols.map((c) => (c / sum) * w);
  const size = o.size ?? 10.5;
  const pad = o.pad ?? 1.4;
  const style = o.style ?? 'full';
  const all = header ? [header, ...rows] : rows;
  const opt = (r: number, c: number): TO => ({
    font: o.font,
    bold: (header !== null && r === 0) || (o.boldFirst && c === 0) || (o.boldLast && r === all.length - 1),
    align: header && r === 0 && style !== 'lines' && !o.align ? 'center' : (o.align?.[c] ?? 'left'),
    color: header && r === 0 && style === 'solid' ? WHITE : '#000000',
  });
  const hs = all.map((row, r) => Math.max(o.minH ?? 0, ...row.map((cell, c) => textH(cell, cw[c] - 3, size, opt(r, c)) + pad * 2)));
  const h = hs.reduce((a, b) => a + b, 0);
  return {
    h,
    els: (y) => {
      const g = { locked: true };
      const out: El[] = [];
      if (header && style === 'solid') out.push(fill(x, y, w, hs[0], '#000000', g));
      if (style !== 'lines') {
        out.push(box(x, y, w, h, 0.6, g));
        let cx = x;
        for (let c = 0; c < cw.length - 1; c += 1) {
          cx += cw[c];
          out.push(vline(cx, y, h, 0.35, g));
        }
      } else out.push(hline(x, y, w, 0.9, g), hline(x, y + h, w, 0.9, g));
      let ry = y;
      all.forEach((row, r) => {
        if (r > 0) out.push(hline(x, ry, w, header && r === 1 ? 0.6 : 0.35, g));
        let cx = x;
        row.forEach((cell, c) => {
          const op = opt(r, c);
          if (cell) out.push(tx(cell, cx + 1.5, ry + (hs[r] - textH(cell, cw[c] - 3, size, op)) / 2, cw[c] - 3, size, op));
          cx += cw[c];
        });
        ry += hs[r];
      });
      return out;
    },
  };
}

type Block = { h: (lh: number) => number; els: (y: number, lh: number) => El[]; gap: number };
type ColO = { size?: number; font?: TextEl['font']; lh?: [number, number]; stretch?: number };

/**
 * A column of text blocks. `fit(top, bottom)` opens up the line spacing first and then the gaps
 * between blocks, so the column fills its space.
 */
export function column(x: number, w: number, co: ColO = {}) {
  const size = co.size ?? 11;
  const font = co.font;
  const [lo, hi] = co.lh ?? [1.25, 1.75];
  const blocks: Block[] = [];
  const self = {
    p(text: string, o: TO & { gap?: number; in?: number } = {}) {
      const { gap = 3, in: ind = 0, ...rest } = o;
      const s = rest.size ?? size;
      const op = { font, ...rest };
      blocks.push({ gap, h: (lh) => textH(text, w - ind, s, { lineHeight: lh, ...op }), els: (y, lh) => [tx(text, x + ind, y, w - ind, s, { lineHeight: lh, ...op })] });
      return self;
    },
    /** A numbered (or lettered) paragraph with a hanging indent. */
    n(num: string, text: string, o: TO & { gap?: number; in?: number; hang?: number } = {}) {
      const { gap = 2.4, in: ind = 0, hang = 8, ...rest } = o;
      const s = rest.size ?? size;
      const op = { font, ...rest };
      const tw = w - ind - hang;
      blocks.push({
        gap,
        h: (lh) => textH(text, tw, s, { lineHeight: lh, ...op }),
        els: (y, lh) => [tx(num, x + ind, y, hang, s, { lineHeight: lh, ...op }), tx(text, x + ind + hang, y, tw, s, { lineHeight: lh, ...op })],
      });
      return self;
    },
    /** Numbered paragraphs in one go. */
    list(items: string[], o: TO & { gap?: number; in?: number; hang?: number; from?: number; mark?: (i: number) => string } = {}) {
      const { from = 1, mark = (i: number) => `${i}.`, ...rest } = o;
      items.forEach((item, i) => self.n(mark(i + from), item, rest));
      return self;
    },
    h(text: string, o: TO & { gap?: number } = {}) {
      return self.p(text, { bold: true, lineHeight: 1.2, gap: 2, ...o });
    },
    raw(h: number, els: (y: number) => El[], gap = 3) {
      blocks.push({ gap, h: () => h, els });
      return self;
    },
    part(part: Part, gap = 3) {
      return self.raw(part.h, part.els, gap);
    },
    fit(top: number, bottom: number): El[] {
      const room = bottom - top;
      const gaps = blocks.slice(0, -1).reduce((a, b) => a + b.gap, 0);
      let lh = hi;
      const total = () => blocks.reduce((a, b) => a + b.h(lh), 0) + gaps;
      while (lh > lo && total() > room) lh -= 0.02;
      const spare = room - total();
      const k = gaps > 0 ? Math.max(0, Math.min(co.stretch ?? 2.4, spare / gaps)) : 0;
      let y = top;
      const out: El[] = [];
      for (const b of blocks) {
        out.push(...b.els(y, lh));
        y += b.h(lh) + b.gap * (1 + k);
      }
      return out;
    },
  };
  return self;
}

/** "Monday, 15 March 2027". */
export function day(y: number, m: number, d: number, short = false) {
  const date = new Date(Date.UTC(y, m - 1, d));
  const week = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][date.getUTCDay()];
  const month = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1];
  return short ? `${week.slice(0, 3)}, ${d} ${month.slice(0, 3)}` : `${week}, ${d} ${month} ${y}`;
}

/* ------------------------------------------------------------------ court headings */

const SE = 'serif' as const;
const C = { align: 'center' as const };
const R = { align: 'right' as const };
const B = { bold: true };

type Case = { court: string; no: string; a: string; aRole: string; b: string; bRole: string };

/** The classic centred cause title. */
function causeTitle(x: number, w: number, c: Case, size = 11.5, font: TextEl['font'] = SE): Part {
  const ch = textH(c.court, w, size + 1, { ...B, font });
  const aw = w * 0.66;
  const ah = textH(c.a, aw, size, { font, lineHeight: 1.3 });
  const bh = textH(c.b, aw, size, { font, lineHeight: 1.3 });
  const line = size * PT * 1.3;
  return {
    h: ch + line * 2 + ah + bh + line + 8,
    els: (y) => {
      const y1 = y + ch + 1.5;
      const y2 = y1 + line + 3;
      const y3 = y2 + ah + 1;
      const y4 = y3 + line + 1;
      return [
        tx(c.court, x, y, w, size + 1, { ...B, ...C, font }),
        tx(c.no, x, y1, w, size, { ...C, font, bold: true }),
        tx(c.a, x, y2, aw, size, { font, lineHeight: 1.3 }),
        tx(`… ${c.aRole}`, x + aw, y2 + ah - line, w - aw, size, { ...R, font, italic: true, lineHeight: 1.3 }),
        tx('VERSUS', x, y3, w, size, { ...B, ...C, font, letterSpacing: 0.15, lineHeight: 1.3 }),
        tx(c.b, x, y4, aw, size, { font, lineHeight: 1.3 }),
        tx(`… ${c.bRole}`, x + aw, y4 + bh - line, w - aw, size, { ...R, font, italic: true, lineHeight: 1.3 }),
      ];
    },
  };
}

/** Court on top, then a ruled box: parties on the left, case particulars on the right. */
function causeBox(x: number, w: number, c: Case, facts: [string, string][], size = 10.5): Part {
  const lw = w * 0.56;
  const rw = w - lw;
  const left = `${c.a}\n… ${c.aRole}\n\n${c.b}\n… ${c.bRole}`;
  const lh = textH(left, lw - 8, size, { lineHeight: 1.3 });
  const facts2 = facts.map(([k, v]) => ({ k, v, h: textH(v, rw - 34, size, { bold: true }) + 2.2 }));
  const rh = facts2.reduce((a, f) => a + f.h, 0);
  const h = Math.max(lh, rh) + 7;
  const top = textH(c.court, w, 13, B) + 3;
  return {
    h: top + h,
    els: (y) => {
      const by = y + top;
      const out: El[] = [tx(c.court, x, y, w, 13, { ...B, ...C }), box(x, by, w, h, 0.9), vline(x + lw, by, h, 0.5), tx(left, x + 4, by + 3.5, lw - 8, size, { lineHeight: 1.3 })];
      let fy = by + 3.5;
      for (const f of facts2) {
        out.push(tx(f.k, x + lw + 3, fy, 28, size), tx(f.v, x + lw + 31, fy, rw - 34, size, B));
        fy += f.h;
      }
      return out;
    },
  };
}

/** Application title in bold capitals, underlined the way court typists do. */
function title(x: number, w: number, text: string, size = 11.5, font: TextEl['font'] = SE): Part {
  const h = textH(text, w, size, { ...B, font, lineHeight: 1.3 });
  return { h: h + 2, els: (y) => [tx(text, x, y, w, size, { ...B, ...C, font, lineHeight: 1.3 }), hline(x + w * 0.35, y + h + 1.5, w * 0.3, 0.6)] };
}

/** Place and date on the left, the signing party on the right. */
function endBlock(x: number, w: number, left: string, name: string, sub: string, size = 10.5, font: TextEl['font'] = SE): Part {
  const sw = 72;
  const sh = textH(sub, sw, size, { font, lineHeight: 1.3 });
  return {
    h: 12 + size * PT * 1.3 + 1 + sh,
    els: (y) => [
      tx(left, x, y + 12, w - sw - 4, size, { font, lineHeight: 1.35 }),
      hline(x + w - sw, y + 10.5, sw, 0.4),
      tx(name, x + w - sw, y + 12, sw, size, { ...B, ...C, font }),
      tx(sub, x + w - sw, y + 12.5 + size * PT * 1.3, sw, size, { ...C, font, lineHeight: 1.3 }),
    ],
  };
}

/** Signature lines side by side. */
function signRow(x: number, w: number, people: [string, string][], size = 10.5, up = 13): Part {
  const gap = 8;
  const sw = (w - gap * (people.length - 1)) / people.length;
  const sh = Math.max(...people.map(([, s]) => textH(s, sw, size - 0.5, { lineHeight: 1.25 })));
  return {
    h: up + 2 + size * PT * 1.2 + sh + 1,
    els: (y) =>
      people.flatMap(([name, sub], i) => {
        const sx = x + i * (sw + gap);
        return [hline(sx, y + up, sw, 0.4), tx(name, sx, y + up + 1.5, sw, size, { ...B, ...C }), tx(sub, sx, y + up + 2.2 + size * PT * 1.2, sw, size - 0.5, { ...C, lineHeight: 1.25 })];
      }),
  };
}

/** The tall double margin rule of legal paper. */
function marginRule(x: number): El[] {
  return [vline(x, 8, 281, 0.35), vline(x + 1.3, 8, 281, 0.35)];
}

function pageNo(text: string): El {
  return tx(text, 20, 285, 170, 9, { ...C, font: SE });
}

const ADV = 'Advocate for the Applicant\nEnrolment No. MP/1482/2014\nCh. No. 27, District Court, Sundarpur\nMob. 98765 43210';

/* ------------------------------------------------------------------ templates */

export const PRO_LEGAL: CanvasTemplate[] = [
  {
    id: 'pro-rent-agreement',
    label: 'Rent agreement (11 months)',
    category: 'Legal',
    audience: ['advocate', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two pages: stamp space, parties, rent table, clauses, fittings list and witnesses',
    tags: ['kirayanama', 'rent deed', 'makan kiraya', 'lease', 'tenant', 'landlord'],
    build: () => {
      const a = column(20, 170, { font: SE, size: 11 });
      a.p('This Rent Agreement is made at Jaipur on this 1st day of April 2027 between:')
        .raw(42, (y) => [
          box(20, y, 82, 40, 0.5),
          box(108, y, 82, 40, 0.5),
          tx('THE LANDLORD', 24, y + 3, 74, 10, { ...B, letterSpacing: 0.12 }),
          tx('Shri Mahesh Chand Gupta\nS/o Late Shri Ram Niwas Gupta\n18, Vidhyut Nagar, Jaipur – 302021\nAadhaar (last 4 digits): 4471', 24, y + 9.5, 74, 10.5, { font: SE, lineHeight: 1.4 }),
          tx('THE TENANT', 112, y + 3, 74, 10, { ...B, letterSpacing: 0.12 }),
          tx('Ms. Ritika Saxena\nD/o Shri Alok Saxena\n5/210, Civil Lines, Bareilly – 243001\nAadhaar (last 4 digits): 8820', 112, y + 9.5, 74, 10.5, { font: SE, lineHeight: 1.4 }),
        ])
        .p('The Landlord is the owner of Flat No. 304, Third Floor, Shanti Residency, Malviya Nagar, Jaipur – 302017 (“the Premises”) and agrees to let it to the Tenant for living purposes only, on these terms:')
        .part(
          grid(20, 170, [44, 41, 44, 41], null, [
            ['Period', '11 months', 'Security deposit', '₹36,000'],
            ['From – to', '01.04.2027 – 28.02.2028', 'Rent due by', '7th of each month'],
            ['Monthly rent', '₹18,000', 'Notice to vacate', 'One month, in writing'],
            ['Maintenance', '₹1,500, paid by Tenant', 'Increase on renewal', '5%'],
          ], { size: 10.5, pad: 1.7 })
        )
        .list([
          'The Tenant shall pay electricity and water charges as per the meter reading and bills.',
          'The security deposit carries no interest. It shall be returned on vacating, after deducting unpaid dues and damage beyond normal wear.',
          'The Tenant shall not sublet the Premises or any part of it.',
        ]);
      const b = column(20, 170, { font: SE, size: 11 });
      b.list(
        [
          'The Tenant shall keep the Premises clean and shall not make any addition or alteration without the written consent of the Landlord.',
          'Minor day-to-day repairs shall be done by the Tenant. Structural repairs, seepage and wiring faults shall be attended to by the Landlord.',
          'The Landlord may inspect the Premises at a reasonable hour after giving 24 hours’ notice.',
          'The Tenant shall follow the rules of the housing society and complete the tenant verification of the local police station.',
          'If rent remains unpaid for two months in a row, the Landlord may end this agreement by written notice.',
          'On expiry the agreement may be renewed by both parties through a fresh agreement.',
        ],
        { from: 4 }
      )
        .h('SCHEDULE OF FITTINGS HANDED OVER', { font: 'switzer', size: 10.5, letterSpacing: 0.08 })
        .part(
          grid(20, 170, [60, 20, 60, 20], ['Item', 'Nos.', 'Item', 'Nos.'], [
            ['Ceiling fans', '4', 'Geyser, 15 litre', '1'],
            ['LED tube lights', '6', 'Modular kitchen with chimney', '1'],
            ['Wardrobes', '2', 'Keys: main door / rooms', '2 / 3'],
          ], { align: ['left', 'center', 'left', 'center'], size: 10.5 })
        )
        .p('IN WITNESS WHEREOF the parties have signed this agreement on the day and year written above, in the presence of the witnesses.')
        .part(signRow(20, 170, [['LANDLORD', 'Mahesh Chand Gupta'], ['TENANT', 'Ritika Saxena']], 11, 15), 6)
        .p('WITNESSES', { bold: true })
        .part(signRow(20, 170, [['1.  Name and signature', 'Address: ______________________'], ['2.  Name and signature', 'Address: ______________________']], 10.5, 13));
      return makePages('a4', 'Rent agreement', [
        [
          rbox(20, 12, 170, 62, 3, 0.45, { dash: true }),
          tx('Space for e-stamp / stamp paper', 20, 40, 170, 11, { ...C, italic: true, font: SE }),
          tx('RENT AGREEMENT', 20, 81, 170, 24, { ...B, ...C, font: SE, letterSpacing: 0.12 }),
          divider(105, 92.5, 70),
          ...a.fit(103, 279),
          pageNo('Page 1 of 2'),
        ],
        [...b.fit(16, 279), pageNo('Page 2 of 2')],
      ]);
    },
  },
  {
    id: 'pro-bail-application',
    label: 'Regular bail application',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two-page bail application under section 480 BNSS with FIR details, grounds and prayer',
    tags: ['bail', 'jamanat', 'zamanat', 'bnss 480', 'criminal', 'court'],
    build: () => {
      const c: Case = { court: 'IN THE COURT OF THE JUDICIAL MAGISTRATE FIRST CLASS, SUNDARPUR', no: '', a: 'Imran Qureshi, S/o Shri Salim Qureshi\nAge 26 years, R/o 41, Ramnagari, Sundarpur\n(in judicial custody)', aRole: 'Applicant / Accused', b: 'State of Madhya Pradesh\nthrough P.S. Ramnagari, Sundarpur', bRole: 'Respondent' };
      const a = column(24, 166, { font: SE, size: 11.5 });
      a.part(causeBox(24, 166, c, [['Bail appl. no.', '______ / 2027'], ['FIR no.', '112 / 2027'], ['Police station', 'Ramnagari'], ['Offence', 'S. 303(2) BNS, 2023'], ['Arrested on', '04.03.2027'], ['Next date', '15.03.2027']]), 5)
        .part(title(24, 166, 'FIRST APPLICATION UNDER SECTION 480 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA, 2023 FOR GRANT OF REGULAR BAIL'), 5)
        .p('MOST RESPECTFULLY SHOWETH:', B)
        .list([
          'That this is the first bail application of the Applicant. No other bail application is pending before or has been decided by this Hon’ble Court or any other court.',
          'That the Applicant was arrested on 04.03.2027 in the above FIR and has been in judicial custody since 05.03.2027.',
          'That as per the FIR, a mobile phone was found missing from the complainant’s shop on 02.03.2027. The Applicant is not named in the FIR.',
          'That the alleged recovery has already been made. Nothing remains to be recovered from the Applicant and he is not required for further interrogation.',
          'That the Applicant works as an electrician, is a permanent resident of Sundarpur and is the only earning member of his family.',
          'That the sections applied in the FIR carry a maximum punishment of less than seven years, and the detention of the Applicant before trial would serve no useful purpose.',
          'That the family of the Applicant has no means to support itself while he is in custody. His aged mother is under medical treatment.',
          'That the Applicant, therefore, seeks bail on the grounds given on the next page, among others.',
        ]);
      const b = column(24, 166, { font: SE, size: 11.5 });
      b.h('GROUNDS', { ...C, letterSpacing: 0.2, gap: 4 })
        .list(
          [
            'Because the Applicant is innocent and has been falsely implicated on mere suspicion.',
            'Because the alleged offence is triable by a Magistrate and the trial is likely to take time.',
            'Because the Applicant has no previous conviction or other criminal case against him.',
            'Because the Applicant has deep roots in society. There is no likelihood of his absconding or tampering with the evidence.',
          ],
          { mark: (i) => `${'ABCD'[i - 1]}.` }
        )
        .p('That the Applicant undertakes to join the investigation whenever called, to attend the Court on every date, and to abide by every condition that may be imposed. He is ready to furnish a bail bond with surety to the satisfaction of this Hon’ble Court.')
        .h('PRAYER', { ...C, letterSpacing: 0.2, gap: 4 })
        .p('It is, therefore, most respectfully prayed that this Hon’ble Court may be pleased to release the Applicant on bail in FIR No. 112/2027, P.S. Ramnagari, Sundarpur, in the interest of justice, and pass any other order that it deems fit in the facts of the case.')
        .part(endBlock(24, 166, 'Place: Sundarpur\nDate:  10.03.2027', 'Applicant / Accused', 'through Counsel'), 5)
        .part(endBlock(24, 166, '', 'ADV. SANDEEP TIWARI', ADV), 5)
        .part(
          grid(24, 166, [12, 118, 36], ['', 'Documents enclosed', 'Page'], [
            ['1', 'Copy of FIR No. 112/2027', '3 – 5'],
            ['2', 'Copy of remand order dated 05.03.2027', '6'],
            ['3', 'Vakalatnama', '7'],
          ], { align: ['center', 'left', 'center'], font: SE, pad: 1.1 })
        );
      return makePages('a4', 'Regular bail application', [
        [...a.fit(18, 280), pageNo('1')],
        [...b.fit(18, 280), pageNo('2')],
      ]);
    },
  },
  {
    id: 'pro-anticipatory-bail',
    label: 'Anticipatory bail application',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Section 482 BNSS application on margin-ruled legal paper, one page',
    tags: ['agrim jamanat', 'anticipatory bail', 'bnss 482', 'sessions court', 'arrest'],
    build: () => {
      const a = column(40, 154, { font: SE, size: 11 });
      a.part(
        causeTitle(40, 154, {
          court: 'IN THE COURT OF THE SESSIONS JUDGE, RATANPURA',
          no: 'Criminal Bail Application No. ______ of 2027',
          a: 'Deepak Wankhede, S/o Shri Ashok Wankhede\nAge 38 years, Occ. Business\nR/o 12, Station Road, Ratanpura',
          aRole: 'Applicant',
          b: 'State of Maharashtra\nthrough P.S. Motibagh, Ratanpura',
          bRole: 'Respondent',
        }),
        5
      )
        .part(title(40, 154, 'APPLICATION UNDER SECTION 482 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA, 2023 FOR DIRECTION TO RELEASE ON BAIL IN THE EVENT OF ARREST'), 5)
        .p('THE APPLICANT ABOVE NAMED MOST RESPECTFULLY SUBMITS:', B)
        .list([
          'That the Applicant apprehends his arrest in FIR No. 208/2027 registered at P.S. Motibagh on 12.02.2027 for offences alleged under sections 316(2) and 318(4) of the Bharatiya Nyaya Sanhita, 2023.',
          'That the dispute arises from a business account between the Applicant and the complainant. It is of a civil nature and a criminal colour has been given to it to press for payment.',
          'That the whole of the transaction is through bank transfer. The record is with the bank, and no custodial interrogation is required.',
          'That the Applicant is a resident of Ratanpura for 30 years, has no criminal antecedents and shall co-operate with the investigation.',
          'That no other application for the same relief has been filed or is pending before any other court.',
        ])
        .h('PRAYER', { ...C, letterSpacing: 0.25, gap: 3 })
        .p('It is, therefore, prayed that in the event of his arrest in the above FIR, the Applicant may be released on bail on such terms as this Hon’ble Court deems fit, and that interim protection may be granted till the final hearing of this application.')
        .part(endBlock(40, 154, 'Ratanpura\nDated: 18.02.2027', 'ADV. MEENAL DESHPANDE', 'Counsel for the Applicant\nEnrolment No. MAH/3310/2011', 11));
      return make('a4', 'Anticipatory bail application', [...marginRule(33), ...a.fit(16, 284)]);
    },
  },
  {
    id: 'pro-exemption-application',
    label: 'Exemption from appearance',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'One-day exemption under section 355 BNSS with a space for the court’s order',
    tags: ['hajri mafi', 'exemption', 'personal appearance', 'bnss 355', 'peshi'],
    build: () => {
      const a = column(18, 124, { size: 11.5 });
      a.part(title(18, 124, 'APPLICATION UNDER SECTION 355 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA, 2023 FOR EXEMPTION FROM PERSONAL APPEARANCE FOR TODAY ONLY', 12, 'switzer'), 6)
        .p('Most respectfully showeth:', B)
        .list([
          'That the above case is fixed for today for prosecution evidence.',
          'That the applicant / accused is suffering from viral fever since 19.04.2027 and has been advised rest for three days. A copy of the medical certificate is attached.',
          'That the applicant has attended the Court regularly on all previous dates. His absence today is neither intentional nor deliberate.',
          'That the applicant is duly represented by his counsel, who has no objection if the proceedings continue in his absence. The identity of the applicant is not disputed.',
        ])
        .h('Prayer', { size: 12.5 })
        .p('It is, therefore, prayed that the personal appearance of the applicant may kindly be exempted for today only, in the interest of justice.')
        .raw(36, (y) => [
          tx('Chandanpura\n21.04.2027', 18, y + 14, 40, 11, { lineHeight: 1.35 }),
          ...signature(70, y + 14, 72, 'Adv. Harpreet Kaur', 'Counsel for the applicant', 11),
          tx('Enrl. No. D/2045/2012  ·  98765 43210', 70, y + 26, 72, 10, C),
        ]);
      return make('a4', 'Exemption from appearance', [
        tx('IN THE COURT OF THE METROPOLITAN MAGISTRATE-04', 18, 16, 174, 14, { ...B, ...C }),
        tx('District Courts, Chandanpura', 18, 23, 174, 12, C),
        hline(18, 31, 174, 1.2),
        ...grid(18, 174, [30, 58, 30, 56], null, [
          ['Case no.', 'CC 1874 / 2025', 'Police station', 'Ramnagari'],
          ['State vs', 'Rajan Malhotra', 'Under section', '______________'],
          ['FIR no.', '65 / 2025', 'Date fixed', '21.04.2027'],
        ], { size: 11, pad: 1.8 }).els(35),
        vline(148, 68, 214, 0.5),
        tx('ORDER OF\nTHE COURT', 152, 68, 42, 11, { ...B, ...C, letterSpacing: 0.1, lineHeight: 1.3 }),
        ...Array.from({ length: 19 }, (_, i) => hline(152, 92 + i * 9, 42, 0.35)),
        tx('Judge’s initials', 152, 271, 42, 9.5, C),
        ...a.fit(68, 282),
      ]);
    },
  },
  {
    id: 'pro-vakalatnama',
    label: 'Vakalatnama (full text)',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Complete one-page vakalatnama with powers, acceptance and welfare stamp boxes',
    tags: ['vakalat', 'power', 'advocate appointment', 'court', 'wakalatnama'],
    build: () => {
      const a = column(22, 166, { font: SE, size: 10.5, lh: [1.3, 1.6] });
      a.p('KNOW ALL to whom these presents shall come that I / We, Smt. Kamla Devi, W/o Shri Bhanwar Lal, R/o 7, Station Road, Kamalpura, the above named Plaintiff, do hereby appoint and retain')
        .p('ADV. NARENDRA SINGH HADA, Enrolment No. R/1120/2009', { ...B, ...C, size: 12, gap: 3 })
        .p('(hereinafter called “the Advocate”) to be my / our advocate in the above noted case and authorise him:')
        .list(
          [
            'to act, appear and plead in the case in this Court, or in any other court where it may be tried or heard, and in appeal, revision, review or execution;',
            'to sign, file, verify and present pleadings, applications, affidavits, replies and other documents as may be necessary for the case;',
            'to file and take back documents, and to deposit, draw and receive money, cheques and cash and give receipts for them;',
            'to withdraw or compromise the case, or refer it to arbitration or mediation, upon my / our instructions;',
            'to take execution proceedings, and to engage any other legal practitioner to exercise these powers.',
          ],
          { mark: (i) => `(${'abcde'[i - 1]})`, in: 4, hang: 9, gap: 1.8 }
        )
        .p('I / We agree to ratify all acts done by the Advocate in pursuance of this authority, and to attend the Court or arrange for a representative whenever the case is called. I / We shall pay the agreed fee; if it is not paid, the Advocate may withdraw from the case after notice.')
        .p('IN WITNESS WHEREOF I / We set my / our hand to these presents, the contents of which have been read over and understood by me / us, on this 14th day of June 2027.')
        .part(signRow(22, 166, [['Accepted', 'Narendra Singh Hada, Advocate'], ['Client', 'Signature or thumb impression']], 10.5, 14));
      return make('a4', 'Vakalatnama', [
        ...doubleFrame(210, 297, 9, 1.2, 0.4, 1.6),
        ...[0, 1].flatMap((i) => [box(148 + i * 21, 17, 19, 24, 0.4, { dash: true }), tx(i ? 'Court fee stamp' : 'Welfare stamp', 149 + i * 21, 25, 17, 9, C)]),
        art(scalesArt(), 22, 17, 20),
        tx('VAKALATNAMA', 46, 20, 100, 27, { ...B, font: SE, letterSpacing: 0.06 }),
        tx('In the Court of the Civil Judge (Senior Division), Kamalpura', 46, 32, 100, 11, { font: SE, italic: true }),
        ...grid(22, 166, [60, 46, 60], ['Plaintiff', 'Suit / Case no.', 'Defendant'], [['Smt. Kamla Devi', 'C.S. ______ / 2027', 'M/s Hadoti Traders']], { font: SE, size: 11, style: 'lines', align: ['left', 'center', 'right'] }).els(48),
        ...a.fit(72, 276),
      ]);
    },
  },
  {
    id: 'pro-vakalatnama-hindi',
    label: 'Vakalatnama in Hindi',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'हिन्दी वकालतनामा: court, parties, powers and client signature',
    tags: ['वकालतनामा', 'hindi vakalatnama', 'adhivakta', 'nyayalaya', 'vakalat'],
    build: () => {
      const a = column(20, 170, { size: 12, lh: [1.45, 1.75] });
      a.p('मैं / हम ____________________________ पुत्र / पुत्री / पत्नी ____________________________ निवासी ____________________________________________ उक्त वाद में अपनी ओर से')
        .raw(12, (y) => [fill(20, y, 170, 12), tx('श्री राकेश कुमार मिश्र, अधिवक्ता', 20, y + 2.6, 170, 14, { ...B, ...C, color: WHITE })], 4)
        .p('को अपना अधिवक्ता नियुक्त करता / करती हूँ और उन्हें निम्नलिखित अधिकार देता / देती हूँ:')
        .list(
          [
            'इस वाद में न्यायालय के समक्ष मेरी ओर से उपस्थित होना, पैरवी और बहस करना।',
            'वाद-पत्र, जवाब, प्रार्थना-पत्र, शपथ-पत्र और अन्य कागज़ात प्रस्तुत करना तथा वापस लेना।',
            'न्यायालय में धनराशि जमा करना, प्राप्त करना और उसकी रसीद देना।',
            'मेरे निर्देश पर समझौता करना, वाद वापस लेना या मध्यस्थता के लिए भेजना।',
            'आवश्यकता होने पर किसी अन्य अधिवक्ता को अपने साथ या अपने स्थान पर नियुक्त करना।',
          ],
          { mark: (i) => `${'१२३४५'[i - 1]}.`, in: 4 }
        )
        .p('अधिवक्ता द्वारा इस अधिकार के अन्तर्गत की गई समस्त कार्यवाही मुझे / हमें मान्य होगी। मैं / हम प्रत्येक पेशी की जानकारी रखेंगे और तय शुल्क का भुगतान करेंगे। यह वकालतनामा पढ़कर, समझकर हस्ताक्षर कर दिया ताकि समय पर काम आवे।')
        .p('स्थान: ____________________          दिनांक: ____ / ____ / 20____')
        .part(signRow(20, 170, [['स्वीकृत', 'हस्ताक्षर अधिवक्ता'], ['हस्ताक्षर / अंगूठा निशानी', 'वादी / प्रतिवादी']], 12, 16));
      return make('a4', 'Vakalatnama in Hindi', [
        tx('न्यायालय श्रीमान ______________________________ महोदय, ______________', 20, 15, 170, 12, { ...C }),
        tx('वकालतनामा', 20, 26, 170, 34, { ...B, ...C }),
        hline(20, 44, 170, 1.4),
        hline(20, 46, 170, 0.4),
        ...grid(20, 170, [1, 1], null, [
          ['वाद संख्या: ____________ / 20____', 'थाना / तहसील: ____________________'],
          ['वादी: ____________________', 'प्रतिवादी: ____________________'],
          ['धारा: ____________________', 'पेशी दिनांक: ____ / ____ / 20____'],
        ], { size: 11.5, pad: 2.2 }).els(51),
        ...a.fit(83, 280),
      ]);
    },
  },
  {
    id: 'pro-written-statement',
    label: 'Written statement (parawise)',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Defendant’s reply in a two-column table: plaint para against reply',
    tags: ['jawab dava', 'reply', 'defendant', 'civil suit', 'parawise reply'],
    build: () => {
      const a = column(18, 174, { font: SE, size: 11 });
      a.part(causeTitle(18, 174, { court: 'IN THE COURT OF THE CIVIL JUDGE (JUNIOR DIVISION), MADHAVPURA', no: 'Regular Civil Suit No. 418 of 2026', a: 'Shri Vasant Kulkarni', aRole: 'Plaintiff', b: 'M/s Sahyadri Interiors, through its Proprietor Shri Nilesh Jadhav', bRole: 'Defendant' }, 11), 5)
        .part(title(18, 174, 'WRITTEN STATEMENT ON BEHALF OF THE DEFENDANT'), 4)
        .h('A.  PRELIMINARY OBJECTIONS', { size: 11 })
        .list(['That the suit is barred by limitation, as the last payment was made on 06.01.2022.', 'That the plaint does not disclose any cause of action against the Defendant.'], { in: 6 })
        .h('B.  REPLY ON MERITS', { size: 11 })
        .part(
          grid(18, 174, [20, 30, 124], ['Plaint para', 'Stand', 'Reply of the Defendant'], [
            ['1 – 2', 'Admitted', 'The description of the parties and the address of the flat are not disputed.'],
            ['3', 'Partly admitted', 'The work order dated 10.08.2021 is admitted. It is denied that the work was to be finished within 30 days; the order gave 60 days.'],
            ['4', 'Denied', 'It is wrong and denied that inferior plywood was used. The bills of the material are filed as Annexure D-1.'],
            ['5', 'Denied', 'It is denied that the Plaintiff paid ₹3,40,000. Only ₹2,60,000 was received; the bank statement is Annexure D-2.'],
            ['6 – 7', 'Denied', 'No loss was caused to the Plaintiff. The alleged notice was never received by the Defendant.'],
            ['8 – 9', 'Legal', 'Matters of valuation and jurisdiction call for no reply.'],
          ], { font: SE, size: 11, align: ['center', 'left', 'left'], pad: 2.6 })
        )
        .p('It is, therefore, prayed that the suit of the Plaintiff be dismissed with costs.', { bold: true })
        .part(endBlock(18, 174, 'Verification: Verified at Madhavpura on 22.02.2027 that\nthe contents of parts A and B are true to my\nknowledge and nothing material is concealed.', 'DEFENDANT', 'through Adv. Sneha Gokhale\nMAH/5127/2015'));
      return make('a4', 'Written statement', a.fit(15, 284));
    },
  },
  {
    id: 'pro-recovery-suit',
    label: 'Recovery suit (plaint)',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two-page money recovery plaint with claim table, valuation, prayer and verification',
    tags: ['dava', 'plaint', 'civil suit', 'vasooli', 'money recovery', 'vaad patra'],
    build: () => {
      const a = column(24, 166, { font: SE, size: 11.5 });
      a.part(causeTitle(24, 166, { court: 'IN THE COURT OF THE CIVIL JUDGE (SENIOR DIVISION), KAMALPURA', no: 'Civil Suit No. ______ of 2027', a: 'M/s Guru Nanak Yarns, through its Partner\nShri Balwinder Singh, Industrial Area-B, Kamalpura', aRole: 'Plaintiff', b: 'M/s Royal Knitwears, through its Proprietor\nShri Ankit Jain, Sunder Nagar, Kamalpura', bRole: 'Defendant' }), 6)
        .part(title(24, 166, 'SUIT FOR RECOVERY OF ₹4,86,200 WITH INTEREST'), 5)
        .p('The Plaintiff respectfully states as under:')
        .list([
          'That the Plaintiff is a partnership firm dealing in cotton yarn. Shri Balwinder Singh is its partner and is competent to sign and file this suit.',
          'That the Defendant purchased yarn from the Plaintiff on credit between April and August 2026. The goods were received without any complaint.',
          'That the following amount is due as per the account books of the Plaintiff:',
        ])
        .part(
          grid(34, 146, [32, 34, 40, 40], ['Invoice no.', 'Date', 'Amount (₹)', 'Balance (₹)'], [
            ['GNY/214', '18.04.2026', '2,10,500', '1,10,500'],
            ['GNY/287', '02.06.2026', '1,64,200', '1,64,200'],
            ['GNY/341', '11.08.2026', '2,11,500', '2,11,500'],
            ['', '', 'Total due', '4,86,200'],
          ], { font: SE, size: 11, align: ['center', 'center', 'right', 'right'], boldLast: true, pad: 2 })
        )
        .list(['That the Defendant issued a balance confirmation on 30.09.2026 but did not pay in spite of repeated requests and a legal notice dated 15.11.2026.', 'That the cause of action arose on the dates of the invoices, on 30.09.2026, and continues as the amount is still unpaid.'], { from: 4 });
      const b = column(24, 166, { font: SE, size: 11.5 });
      b.list(
        [
          'That both parties carry on business at Kamalpura and the goods were delivered there. This Hon’ble Court has jurisdiction to try the suit.',
          'That the suit is within limitation. It is valued at ₹4,86,200 for court fee and jurisdiction, and the proper court fee is affixed.',
          'That no other suit between the parties on the same cause of action is pending or has been decided.',
        ],
        { from: 6 }
      )
        .h('PRAYER', { ...C, letterSpacing: 0.25, gap: 3 })
        .p('It is, therefore, prayed that a decree may be passed in favour of the Plaintiff and against the Defendant:')
        .list(['for recovery of ₹4,86,200;', 'for interest at 12% per annum from the date of the suit till realisation;', 'for the costs of the suit; and', 'for any other relief that this Hon’ble Court deems fit.'], { mark: (i) => `(${'abcd'[i - 1]})`, in: 8, gap: 1.2 })
        .part(endBlock(24, 166, 'Kamalpura\nDated: 08.01.2027', 'PLAINTIFF', 'through Adv. Gurleen Sidhu\nP/2210/2013'), 5)
        .raw(42, (y) => [
          box(24, y, 166, 42, 0.5),
          tx('VERIFICATION', 24, y + 3, 166, 11, { ...B, ...C, font: SE, letterSpacing: 0.2 }),
          tx('Verified at Kamalpura on this 8th day of January 2027 that the contents of paras 1 to 5 are true to my knowledge and those of paras 6 to 8 are true as per legal advice received and believed to be correct.', 29, y + 10, 156, 11, { font: SE, lineHeight: 1.35 }),
          tx('PLAINTIFF', 130, y + 35, 55, 11, { ...B, ...R, font: SE }),
        ]);
      return makePages('a4', 'Recovery suit', [
        [...a.fit(20, 276), pageNo('– 1 –')],
        [...b.fit(20, 278), pageNo('– 2 –')],
      ]);
    },
  },
  {
    id: 'pro-stay-application',
    label: 'Stay / injunction application',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Order 39 Rules 1 & 2 CPC, built around the three tests for an interim stay',
    tags: ['stay', 'injunction', 'order 39', 'sthagan', 'property dispute', 'status quo'],
    build: () => {
      const tests: [string, string][] = [
        ['Prima facie case', 'The Applicant holds a registered sale deed dated 09.05.2014 and the house tax is in her name.'],
        ['Balance of convenience', 'She is in possession. If construction goes on, the boundary itself will be lost.'],
        ['Irreparable loss', 'A demolished wall and a covered passage cannot be made good by money.'],
      ];
      const a = column(20, 170, { font: SE, size: 11.5 });
      a.part(causeTitle(20, 170, { court: 'IN THE COURT OF THE CIVIL JUDGE, RAMNAGARI', no: 'I.A. No. ______ of 2027  in  Original Suit No. 96 of 2027', a: 'Smt. Shakuntala Tyagi', aRole: 'Plaintiff / Applicant', b: 'Shri Rajbir Singh and another', bRole: 'Defendants' }), 5)
        .part(title(20, 170, 'APPLICATION UNDER ORDER XXXIX RULES 1 AND 2 READ WITH SECTION 151 OF THE CODE OF CIVIL PROCEDURE, 1908 FOR TEMPORARY INJUNCTION'), 5)
        .list([
          'That the Applicant has filed the accompanying suit for permanent injunction. The contents of the plaint may be read as part of this application.',
          'That on 03.02.2027 the Defendants brought building material to the site and started breaking the eastern boundary wall of the Applicant’s house No. C-41, Shanti Vihar.',
          'That the Applicant satisfies the three tests for the grant of an interim order:',
        ])
        .raw(50, (y) =>
          tests.flatMap(([h, body], i) => {
            const x = 20 + i * 58;
            return [
              box(x, y, 54, 50, 0.6),
              tx(`${i + 1}`, x + 4, y + 2.5, 12, 24, { ...B, font: SE }),
              tx(h, x + 14, y + 4, 38, 11, { ...B, font: SE }),
              hline(x + 4, y + 15, 46, 0.35),
              tx(body, x + 4, y + 18, 47, 10, { font: SE, lineHeight: 1.3 }),
            ];
          })
        )
        .h('PRAYER', { ...C, letterSpacing: 0.25 })
        .p('It is, therefore, prayed that the Defendants, their agents and workmen be restrained from raising any construction on, or interfering with, the suit property till the disposal of the suit, and that an ex parte ad interim order be passed in view of the urgency.')
        .part(endBlock(20, 170, 'Ramnagari\nDated: 05.02.2027\n(Supported by affidavit)', 'APPLICANT', 'through Adv. Mohit Bansal\nUP/6092/2010'));
      return make('a4', 'Stay application', a.fit(18, 282));
    },
  },
  {
    id: 'pro-caveat-petition',
    label: 'Caveat petition',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Section 148A CPC caveat with expected suit details and proof of service',
    tags: ['caveat', '148a', 'cpc', 'civil court', 'ex parte'],
    build: () => {
      const a = column(26, 158, { font: SE, size: 11.5 });
      a.part(title(26, 158, 'CAVEAT UNDER SECTION 148A, CODE OF CIVIL PROCEDURE, 1908'), 5)
        .p('The Caveator above named respectfully submits as under:')
        .list([
          'That the Caveator has reason to believe that the Respondent is likely to file a suit or application against him before this Hon’ble Court in the matter described below.',
          'That the Caveator has a right to appear before the Court on the hearing of any such application.',
        ])
        .part(
          grid(26, 158, [48, 110], null, [
            ['Subject matter', 'Shop No. 14, Sadar Bazar, Nandanpura, ground floor'],
            ['Nature of the case', 'Suit for possession with an application for interim injunction'],
            ['Likely to be filed by', 'Shri Manoj Agarwal, R/o 22, Shanti Vihar, Nandanpura'],
            ['Order challenged', 'Not applicable'],
          ], { font: SE, size: 11, boldFirst: true, pad: 2 })
        )
        .list(['That a copy of this caveat has been sent to the Respondent by registered post with acknowledgement due; the postal receipt is annexed.', 'That no order may be passed on any such application without notice to the Caveator and an opportunity of hearing.'], { from: 3 })
        .p('It is, therefore, prayed that this caveat be taken on record and that nothing be done in the matter without hearing the Caveator.')
        .part(endBlock(26, 158, 'Nandanpura\nDated: 19.07.2027', 'CAVEATOR', 'through Adv. Pooja Chaturvedi'), 5)
        .raw(25, (y) => [
          box(26, y, 158, 25, 0.5, { dash: true }),
          tx('PROOF OF SERVICE', 30, y + 3, 80, 10, { ...B, letterSpacing: 0.12 }),
          tx('Registered A.D. receipt no. ____________________   dated ____ / ____ / 2027\nA caveat stays in force for 90 days from the date it is lodged.', 30, y + 10, 150, 10.5, { font: SE, lineHeight: 1.5 }),
        ]);
      return make('a4', 'Caveat petition', [
        box(12, 12, 186, 273, 0.4),
        fill(20, 18, 170, 15),
        tx('CAVEAT', 20, 20.2, 170, 24, { ...B, ...C, color: WHITE, font: SE, letterSpacing: 0.35 }),
        tx('IN THE COURT OF THE CIVIL JUDGE (SENIOR DIVISION), NANDANPURA', 20, 38, 170, 12, { ...B, ...C, font: SE }),
        tx('Caveat No. ______ of 2027', 20, 45, 170, 11.5, { ...C, font: SE }),
        tx('Shri Yogesh Garg, S/o Shri Hari Om Garg\nR/o 9, Purana Bazar, Nandanpura', 26, 55, 78, 11, { font: SE, lineHeight: 1.3 }),
        tx('… Caveator', 26, 66, 78, 11, { font: SE, italic: true }),
        tx('vs', 100, 60, 10, 13, { ...B, ...C, font: SE }),
        tx('Shri Manoj Agarwal\nR/o 22, Shanti Vihar, Nandanpura', 112, 55, 72, 11, { ...R, font: SE, lineHeight: 1.3 }),
        tx('… Respondent', 112, 66, 72, 11, { ...R, font: SE, italic: true }),
        hline(26, 75, 158, 0.4),
        ...a.fit(80, 279),
      ]);
    },
  },
  {
    id: 'pro-adjournment-slip',
    label: 'Adjournment application',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a5',
    blurb: 'Half-sheet application for a next date with tick-box reasons',
    tags: ['tarikh', 'adjournment', 'next date', 'sthagan', 'court slip'],
    build: () => {
      const reasons = ['Counsel is on his legs in another court', 'Counsel is unwell', 'Party / witness is out of station', 'Documents are awaited', 'Settlement talks are in progress'];
      return make('a5', 'Adjournment application', [
        box(7, 7, 134, 196, 0.7),
        tx('In the Court of ________________________________', 13, 13, 122, 11, { font: SE }),
        ...grid(13, 122, [1, 1], null, [
          ['Case no. ________ / 20__', 'Item no. __________'],
          ['_________ vs _________', 'Stage: ______________'],
        ], { size: 10.5, font: SE, pad: 2 }).els(21),
        tx('APPLICATION FOR ADJOURNMENT', 13, 46, 122, 14, { ...B, ...C, font: SE }),
        tx('Respectfully submitted that the above case is listed today. The matter cannot be taken up for the following reason:', 13, 56, 122, 11, { font: SE, lineHeight: 1.35 }),
        ...reasons.flatMap((r, i) => [box(16, 73 + i * 9, 5, 5, 0.5), tx(r, 25, 73 + i * 9, 108, 11, { font: SE })]),
        box(16, 118, 5, 5, 0.5),
        tx('Other: ______________________________', 25, 118, 108, 11, { font: SE }),
        tx('It is prayed that the case may kindly be adjourned to', 13, 129, 122, 11, { font: SE }),
        ...['DATE', 'TIME'].flatMap((l, i) => [rbox(13 + i * 72, 136, i ? 50 : 66, 14, 2, 0.6), tx(l, 16 + i * 72, 137.5, 20, 9, B)]),
        tx('or any other date convenient to the Court, in the interest of justice.', 13, 154, 122, 11, { font: SE }),
        ...signature(79, 176, 56, 'Counsel for the ____________', 'Name and enrolment no.', 10.5),
        tx('Date: ____ / ____ / 20____', 13, 177, 60, 10.5, { font: SE }),
        hline(13, 190, 122, 0.4),
        tx('No objection by the other side:  ________________________', 13, 193, 122, 10.5, { font: SE }),
      ]);
    },
  },
  {
    id: 'pro-delay-condonation',
    label: 'Condonation of delay',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Section 5 Limitation Act application with a day-by-day delay table',
    tags: ['limitation', 'delay', 'appeal', 'section 5', 'vilamb mafi'],
    build: () => {
      const a = column(20, 170, { font: SE, size: 11.5 });
      const big: [string, string][] = [['30', 'days allowed'], ['68', 'days taken'], ['38', 'days of delay']];
      a.part(causeTitle(20, 170, { court: 'IN THE COURT OF THE DISTRICT JUDGE, SHYAMDANGA', no: 'Misc. Application No. ______ of 2027  in  Civil Appeal No. ______ of 2027', a: 'Shri Sukhdeo Mahto', aRole: 'Appellant / Applicant', b: 'Smt. Parvati Devi and others', bRole: 'Respondents' }), 5)
        .part(title(20, 170, 'APPLICATION UNDER SECTION 5 OF THE LIMITATION ACT, 1963 FOR CONDONATION OF DELAY OF 38 DAYS IN FILING THE APPEAL'), 5)
        .raw(22, (y) => big.flatMap(([n, l], i) => [rbox(20 + i * 58, y, 54, 22, 2, i === 2 ? 1.4 : 0.5), tx(n, 20 + i * 58, y + 2, 54, 26, { ...B, ...C, font: SE }), tx(l, 20 + i * 58, y + 14.5, 54, 10.5, { ...C, font: SE })]), 5)
        .list(['That the accompanying appeal is filed against the judgment and decree dated 04.01.2027 passed in Title Suit No. 77 of 2023.', 'That the delay is not intentional. It is explained as under:'])
        .part(
          grid(20, 170, [54, 16, 100], ['Period', 'Days', 'Reason'], [
            ['04.01.2027 – 03.02.2027', '30', 'Period of limitation for the appeal'],
            ['04.02.2027 – 16.02.2027', '13', 'Applicant was admitted to hospital with typhoid; discharge card annexed'],
            ['17.02.2027 – 05.03.2027', '17', 'Bed rest advised by the doctor; medical certificate annexed'],
            ['06.03.2027 – 13.03.2027', '8', 'Collecting the papers and drafting the appeal'],
          ], { font: SE, size: 11, align: ['left', 'center', 'left'], pad: 1.7 })
        )
        .list(['That the Applicant has a good case on merits and will suffer serious loss if the appeal is rejected on the ground of delay alone.'], { from: 3 })
        .p('It is, therefore, prayed that the delay of 38 days in filing the appeal may kindly be condoned in the interest of justice.')
        .part(endBlock(20, 170, 'Shyamdanga\nDated: 13.03.2027\n(Supported by affidavit)', 'APPLICANT', 'through Adv. Anjali Oraon\nJH/874/2016'));
      return make('a4', 'Condonation of delay', a.fit(18, 282));
    },
  },
  {
    id: 'pro-consumer-complaint',
    label: 'Consumer complaint',
    category: 'Legal',
    audience: ['advocate', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two pages for the District Commission: facts, timeline, relief claimed and verification',
    tags: ['upbhokta', 'consumer court', 'defective product', 'refund', 'grahak shikayat'],
    build: () => {
      const a = column(20, 170, { size: 11.5, lh: [1.25, 1.7] });
      a.part(
        causeBox(20, 170, { court: 'BEFORE THE DISTRICT CONSUMER DISPUTES REDRESSAL COMMISSION, SUNDARPUR', no: '', a: 'Smt. Lata Joshi, W/o Shri Hemant Joshi\n64, Shastri Marg, Sundarpur', aRole: 'Complainant', b: 'M/s Cool Point Electronics\nthrough its Proprietor, M.G. Road, Sundarpur', bRole: 'Opposite Party' }, [
          ['Complaint no.', '______ / 2027'],
          ['Filed under', 'S. 35, Consumer Protection Act, 2019'],
          ['Goods', 'Refrigerator, 260 L'],
          ['Price paid', '₹28,500'],
        ], 11),
        5
      )
        .h('COMPLAINT FOR DEFECT IN GOODS AND DEFICIENCY IN SERVICE', { ...C, size: 12.5, gap: 4 })
        .list([
          'That the Complainant purchased the above refrigerator for home use on 14.05.2027 vide bill no. 2271. It carries a one-year warranty.',
          'That the cooling stopped within nine days. The steps taken by the Complainant are given below.',
        ])
        .part(
          grid(20, 170, [30, 92, 48], ['Date', 'What happened', 'Proof'], [
            ['14.05.2027', 'Refrigerator purchased and delivered', 'Bill, Annexure C-1'],
            ['23.05.2027', 'Cooling stopped; complaint made by phone', 'SMS, Annexure C-2'],
            ['27.05.2027', 'Mechanic visited and said the compressor is faulty', 'Job sheet, C-3'],
            ['15.06.2027', 'Written request for replacement given at the shop', 'Received copy, C-4'],
            ['30.06.2027', 'Legal notice sent; no reply till date', 'Postal receipt, C-5'],
          ], { size: 11, style: 'lines', pad: 2.1 })
        )
        .list(['That medicines and food worth ₹2,300 were spoiled, and the family had to manage without a refrigerator in peak summer.', 'That selling defective goods and refusing to repair or replace them is a defect in goods and a deficiency in service.', 'That the Complainant resides at Sundarpur and the price paid is within the limit of this Commission, which therefore has jurisdiction.', 'That the complaint is filed within two years of the cause of action.'], { from: 3 });
      const b = column(20, 170, { size: 11.5, lh: [1.25, 1.7] });
      b.list(['That no case on the same facts is pending before any other court or commission.'], { from: 7 })
        .h('RELIEF CLAIMED', { size: 12.5, gap: 3 })
        .part(
          grid(20, 170, [12, 118, 40], ['', 'Relief', 'Amount (₹)'], [
            ['(a)', 'Refund of the price of the refrigerator', '28,500'],
            ['(b)', 'Loss of food and medicines', '2,300'],
            ['(c)', 'Compensation for harassment and mental agony', '15,000'],
            ['(d)', 'Cost of this complaint', '5,000'],
            ['', 'Total', '50,800'],
          ], { size: 11.5, style: 'solid', align: ['center', 'left', 'right'], boldLast: true, pad: 2.2 })
        )
        .p('with interest at 9% per annum on the price from the date of purchase till payment, and any other relief that the Commission finds just.')
        .part(endBlock(20, 170, 'Sundarpur\nDated: 02.08.2027', 'COMPLAINANT', 'Smt. Lata Joshi', 11, 'switzer'), 6)
        .raw(44, (y) => [
          rbox(20, y, 170, 44, 3, 0.6),
          tx('VERIFICATION', 26, y + 4, 100, 11.5, { ...B, letterSpacing: 0.12 }),
          tx('I, Lata Joshi, verify that the contents of this complaint are true to my knowledge and belief, that no part of it is false and that nothing material has been concealed. Verified at Sundarpur on 2nd August 2027.', 26, y + 11, 158, 11, { lineHeight: 1.4 }),
          tx('COMPLAINANT', 120, y + 36, 64, 11, { ...B, ...R }),
        ])
        .p('Enclosures: Annexures C-1 to C-5, supporting affidavit, proof of address, postal order / online fee receipt.', { size: 10.5 });
      return makePages('a4', 'Consumer complaint', [
        [...a.fit(18, 278), pageNo('Page 1 of 2')],
        [...b.fit(20, 278), pageNo('Page 2 of 2')],
      ]);
    },
  },
  {
    id: 'pro-tenant-notice',
    label: 'Notice to vacate (tenant)',
    category: 'Legal',
    audience: ['advocate', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Landlord’s notice ending a monthly tenancy, with arrears box and side letterhead',
    tags: ['makan khali', 'eviction', 'kirayedar', 'section 106', 'arrears of rent'],
    build: () => {
      const a = column(68, 128, { font: SE, size: 11.5, lh: [1.3, 1.75] });
      a.p('NOTICE TO QUIT AND VACATE', { ...B, size: 17, gap: 2, lineHeight: 1.15 })
        .p('Under section 106 of the Transfer of Property Act, 1882', { italic: true, gap: 5 })
        .p('To,\nShri Prakash Nair\nShop No. 3, Lakshmi Complex, M.G. Road, Nandihalli', { lineHeight: 1.35 })
        .p('Sir,\nUnder instructions from my client Shri Thomas Varghese, owner of the above shop, I give you this notice:', { lineHeight: 1.4 })
        .list([
          'That you are a monthly tenant of my client at a rent of ₹22,000 per month. The tenancy begins on the first day of each English calendar month.',
          'That you have not paid the rent from February 2027 to May 2027.',
        ])
        .raw(24, (y) => [
          box(68, y, 128, 24, 1),
          vline(132, y, 24, 0.5),
          tx('ARREARS OF RENT', 72, y + 3.5, 58, 9.5, { ...B, letterSpacing: 0.08 }),
          tx('₹88,000', 72, y + 9, 58, 24, B),
          tx('VACATE ON OR BEFORE', 136, y + 3.5, 58, 9.5, { ...B, letterSpacing: 0.08 }),
          tx('30 June 2027', 136, y + 10, 58, 18, B),
        ])
        .list(['That my client does not wish to continue the tenancy. It is hereby terminated with effect from the end of 30 June 2027.', 'That you are called upon to pay the arrears and hand over vacant and peaceful possession by that date. If you do not, my client shall file a suit for eviction, arrears and damages at your cost.'], { from: 3 })
        .p('A copy of this notice is kept in my office for further action.')
        .raw(26, (y) => signature(132, y + 14, 64, 'Adv. Anitha Menon', 'Counsel for Shri Thomas Varghese', 11));
      return make('a4', 'Notice to vacate', [
        vline(60, 14, 269, 1.2),
        art(scalesArt(), 20, 18, 26),
        tx('ANITHA\nMENON', 14, 50, 40, 17, { ...B, font: SE, lineHeight: 1.1 }),
        tx('Advocate', 14, 65, 40, 11, { font: SE, italic: true }),
        hline(14, 74, 38, 0.6),
        tx('B.A., LL.B.\nK/1187/2008', 14, 78, 40, 10, { lineHeight: 1.5 }),
        tx('CHAMBER\n2nd Floor, Lawyers’ Building, Near District Court, Nandihalli', 14, 96, 40, 10, { lineHeight: 1.45 }),
        tx('PHONE\n98765 43210', 14, 132, 40, 10, { lineHeight: 1.45 }),
        tx('EMAIL\nanitha@example.com', 14, 148, 42, 10, { lineHeight: 1.45 }),
        hline(14, 168, 38, 0.6),
        tx('REF. NO.\nAM / 41 / 2027', 14, 172, 40, 10.5, { ...B, lineHeight: 1.45 }),
        tx('DATE\n7 June 2027', 14, 188, 40, 10.5, { ...B, lineHeight: 1.45 }),
        tx('SENT BY\nRegistered A.D.\nand courier', 14, 204, 40, 10.5, { ...B, lineHeight: 1.45 }),
        ...a.fit(18, 282),
      ]);
    },
  },
  {
    id: 'pro-notice-reply',
    label: 'Reply to legal notice',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Without-prejudice reply that answers each para of the notice side by side',
    tags: ['notice ka jawab', 'reply notice', 'advocate', 'without prejudice'],
    build: () => {
      const a = column(18, 174, { size: 11.5, lh: [1.3, 1.65] });
      a.p('To,\nShri Devendra Rathore, Advocate\nChamber No. 88, District Court, Ratanpura', { lineHeight: 1.35 })
        .raw(13, (y) => [hline(18, y, 174, 0.4), tx('Subject:  Reply to your notice dated 03.05.2027 sent for Shri Kishore Bhadoria', 18, y + 3.2, 174, 11.5, B), hline(18, y + 12, 174, 0.4)])
        .p('Sir,\nI have been instructed by my client, Shri Abhishek Trivedi of Civil Lines, Ratanpura, to reply to your notice as under:')
        .part(
          grid(18, 174, [14, 72, 88], ['Para', 'What your notice says', 'Reply of my client'], [
            ['1', 'A loan of ₹2,00,000 was given on 10.01.2025.', 'Admitted. The amount was received by bank transfer.'],
            ['2', 'No part of the loan has been repaid.', 'Denied. ₹1,50,000 was returned in three UPI payments on 05.08.2025, 11.11.2025 and 02.02.2026.'],
            ['3', 'Interest at 24% per year was agreed.', 'Denied. It was a friendly loan and no interest was ever agreed, orally or in writing.'],
            ['4', 'The full amount must be paid in 15 days.', 'Only ₹50,000 remains. My client is ready to pay it by 30.06.2027 against a receipt in full and final settlement.'],
          ], { size: 11, style: 'solid', align: ['center', 'left', 'left'], pad: 2.8 })
        )
        .p('Your client is advised to check his account before taking any step. If a case is still filed, it shall be contested at his risk as to costs. This reply is sent without prejudice to the rights of my client.')
        .raw(28, (y) => [
          tx('Enclosed: bank statement with the\nthree payments marked', 18, y + 15, 90, 10.5, { lineHeight: 1.35 }),
          ...signature(124, y + 13, 68, 'Adv. Shweta Parihar', 'Counsel for Shri Abhishek Trivedi', 11),
        ]);
      return make('a4', 'Reply to legal notice', [
        tx('SHWETA PARIHAR', 18, 15, 110, 21, { ...B, font: SE, letterSpacing: 0.05 }),
        tx('Advocate, High Court Bench and District Court, Ratanpura', 18, 25, 110, 11, { font: SE, italic: true }),
        tx('12, Shastri Marg, Ratanpura\n98765 43210\nEnrl. No. MP/2066/2013', 130, 15, 62, 10, { ...R, lineHeight: 1.45 }),
        hline(18, 34, 174, 2),
        tx('REPLY NOTICE', 18, 40, 80, 14, { ...B, letterSpacing: 0.14 }),
        tx('WITHOUT PREJUDICE  ·  By Regd. A.D.  ·  14.05.2027', 92, 41.5, 100, 10, { ...R, ...B }),
        ...a.fit(53, 281),
      ]);
    },
  },
  {
    id: 'pro-rti-appeal',
    label: 'RTI first appeal',
    category: 'Legal',
    audience: ['everyday', 'advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'First appeal under section 19(1) of the RTI Act with tick-box grounds',
    tags: ['rti', 'soochna ka adhikar', 'first appeal', 'pratham apeel', 'cpio'],
    build: () => {
      const grounds: [string, boolean][] = [
        ['No reply received within 30 days', true],
        ['Information given is incomplete', false],
        ['Information refused without a proper reason', false],
        ['Fee demanded is unreasonable', false],
        ['Information given is wrong or misleading', false],
        ['Other: ______________________', false],
      ];
      const a = column(18, 174, { size: 11.5, lh: [1.3, 1.6] });
      a.p('To,\nThe First Appellate Authority under the RTI Act, 2005\nMunicipal Corporation, Nandanpura', { lineHeight: 1.35 })
        .h('1.  Details of the appellant and of the RTI application', { size: 12 })
        .part(
          grid(18, 174, [54, 120], null, [
            ['Name of appellant', 'Shri Vikram Negi'],
            ['Address and phone', '31/2, Station Road, Nandanpura  ·  98765 43210'],
            ['Public Information Officer', 'PIO, Works Section, Municipal Corporation, Nandanpura'],
            ['Date of RTI application', '05.04.2027   (Regn. no. RTI/2027/318)'],
            ['Date of PIO’s reply', 'No reply received'],
          ], { size: 11, boldFirst: true, pad: 1.9 })
        )
        .h('2.  Information asked for', { size: 12 })
        .p('Copies of the work order, the measurement book and the bills passed for the repair of the lane between house nos. 25 and 60, Station Road, during 2026-27.')
        .h('3.  Grounds of appeal (tick what applies)', { size: 12 })
        .raw(29, (y) =>
          grounds.flatMap(([g, on], i) => {
            const x = 20 + (i % 2) * 94;
            const yy = y + Math.floor(i / 2) * 9.5;
            return [box(x, yy, 5.5, 5.5, 0.5), ...(on ? [tx('X', x, yy + 0.3, 5.5, 12, { ...B, ...C })] : []), tx(g, x + 9, yy + 0.3, 78, 11)];
          })
        )
        .h('4.  Prayer', { size: 12 })
        .p('The PIO may kindly be directed to give the complete information free of cost, as the time limit under section 7(1) is over, and the appeal may be decided within the time fixed by the Act. I request a personal hearing before the order is passed.')
        .raw(25, (y) => [
          tx('Place: Nandanpura\nDate: 19.05.2027', 18, y + 13, 70, 11, { lineHeight: 1.4 }),
          ...signature(128, y + 13, 64, 'Vikram Negi', 'Appellant', 11),
        ])
        .p('Enclosed: copy of the RTI application, fee receipt and postal proof.', { size: 10.5 });
      return make('a4', 'RTI first appeal', [
        fill(18, 14, 22, 22),
        tx('RTI', 18, 20, 22, 20, { ...B, ...C, color: WHITE }),
        tx('FIRST APPEAL', 46, 14, 146, 25, { ...B, letterSpacing: 0.04 }),
        tx('Under section 19(1) of the Right to Information Act, 2005', 46, 26, 146, 12),
        hline(46, 35.2, 146, 0.8),
        ...a.fit(43, 283),
      ]);
    },
  },
  {
    id: 'pro-cheque-complaint',
    label: 'Cheque bounce complaint',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Section 138 court complaint with a drawn timeline of cheque, memo and notice',
    tags: ['138', 'ni act', 'cheque dishonour', 'parivad', 'check bounce case'],
    build: () => {
      const steps: [string, string][] = [
        ['05.01.2027', 'Cheque\ndate'],
        ['12.01.2027', 'Returned\nunpaid'],
        ['25.01.2027', 'Notice\nsent'],
        ['28.01.2027', 'Notice\nreceived'],
        ['12.02.2027', '15 days\nover'],
        ['26.02.2027', 'Complaint\nfiled'],
      ];
      const a = column(20, 170, { font: SE, size: 11.5, lh: [1.25, 1.65] });
      a.part(causeTitle(20, 170, { court: 'IN THE COURT OF THE CHIEF JUDICIAL MAGISTRATE, CHANDANPURA', no: 'Complaint Case No. ______ of 2027', a: 'Shri Harish Sahu, S/o Shri Dwarka Sahu\nR/o Gandhi Ward, Chandanpura', aRole: 'Complainant', b: 'Shri Nitin Chandrakar, Prop. Chandrakar Agencies\nMain Bazar, Chandanpura', bRole: 'Accused' }), 4)
        .part(title(20, 170, 'COMPLAINT UNDER SECTION 138 READ WITH SECTION 142 OF THE NEGOTIABLE INSTRUMENTS ACT, 1881'), 5)
        .list(['That in discharge of his liability for goods supplied, the Accused issued the following cheque to the Complainant:'])
        .part(grid(28, 162, [32, 32, 56, 42], ['Cheque no.', 'Date', 'Bank', 'Amount'], [['000731', '05.01.2027', 'Mahanadi Gramin Bank, Main Bazar', '₹1,20,000']], { font: SE, size: 11, align: ['center', 'center', 'center', 'center'], pad: 1.8 }))
        .list(['That the events took place on these dates:'], { from: 2 })
        .raw(30, (y) => [
          hline(30, y + 11, 150, 0.9),
          ...steps.flatMap(([d, l], i) => {
            const cx = 32 + i * 29.2;
            return [tx(d, cx - 14, y, 28, 10, { ...B, ...C, font: SE }), { ...rbox(cx - 2.6, y + 8.4, 5.2, 5.2, 2.6, 0.8, { fill: i === 5 ? '#000000' : WHITE }), kind: 'ellipse' } as El, tx(l, cx - 14, y + 17, 28, 10, { ...C, font: SE, lineHeight: 1.2 })];
          }),
        ])
        .list(['That the cheque was returned with the remark “Funds Insufficient”. In spite of the notice, the Accused has not paid the amount within 15 days of receiving it.', 'That the Accused has thereby committed an offence under section 138 of the Act. The complaint is filed within one month of the cause of action.'], { from: 3 })
        .p('It is, therefore, prayed that the Accused be summoned, tried and punished according to law, and that compensation be awarded to the Complainant.')
        .part(endBlock(20, 170, 'Chandanpura\nDated: 26.02.2027\nList of documents and witnesses annexed', 'COMPLAINANT', 'through Adv. Ritu Dewangan'));
      return make('a4', 'Cheque bounce complaint', a.fit(16, 283));
    },
  },
  {
    id: 'pro-will',
    label: 'Will (Vasiyatnama)',
    category: 'Legal',
    audience: ['everyday', 'advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two framed pages: declaration, who gets what, executor and two attesting witnesses',
    tags: ['vasiyat', 'vasiyatnama', 'last will', 'testament', 'property', 'inheritance'],
    build: () => {
      const a = column(26, 158, { font: SE, size: 12, lh: [1.35, 1.75] });
      a.p('I, Shri Gopal Krishna Iyer, S/o Late Shri V. Krishna Iyer, aged 71 years, resident of 15, Third Cross, Malleswaram, Bengaluru – 560003, make this my last Will on the 9th day of September 2027.')
        .list([
          'I revoke all my earlier wills and codicils, if any.',
          'I am in sound health and of sound mind. I make this Will of my own free will, without any pressure or influence.',
          'My family consists of my wife Smt. Saroja Iyer, my son Shri Karthik Iyer and my daughter Smt. Divya Raman.',
          'I appoint my brother-in-law Shri N. Subramaniam, R/o Basavanagudi, Bengaluru, as the Executor of this Will.',
          'All the property listed in the Schedule was acquired from my own earnings, and I have full right to dispose of it.',
          'My wife shall have the right to live in the house for her lifetime.',
          'The Executor shall pay my debts and funeral expenses, if any, out of my bank deposits before dividing the rest.',
          'This Will shall take effect after my death. Until then I keep full right over my property.',
        ])
        .raw(24, (y) => [art(scalesArt(), 26, y + 2, 20), ...signature(118, y + 15, 66, 'TESTATOR', 'Gopal Krishna Iyer', 11)]);
      const b = column(26, 158, { font: SE, size: 11.5, lh: [1.3, 1.7] });
      b.h('SCHEDULE: I GIVE MY PROPERTY AS FOLLOWS', { ...C, size: 12, gap: 3, letterSpacing: 0.04 })
        .part(
          grid(26, 158, [10, 88, 60], ['', 'Property', 'To'], [
            ['1', 'House No. 15, Third Cross, Malleswaram, Bengaluru', 'Shri Karthik Iyer (son), subject to para 6'],
            ['2', 'Fixed deposits in the bank, as per list attached', 'Smt. Saroja Iyer (wife)'],
            ['3', 'Flat No. B-204, Jayanagar, Bengaluru', 'Smt. Divya Raman (daughter)'],
            ['4', 'Gold ornaments in the bank locker', 'Son and daughter in equal shares'],
            ['5', 'Everything else that I own on my death', 'Smt. Saroja Iyer (wife)'],
          ], { font: SE, size: 11.5, align: ['center', 'left', 'left'], pad: 3 })
        )
        .p('I have signed this Will at Bengaluru on the date first written above, after reading and understanding it fully.')
        .raw(23, (y) => signature(118, y + 14, 66, 'TESTATOR', 'Gopal Krishna Iyer', 11), 5)
        .h('ATTESTATION', { ...C, letterSpacing: 0.2 })
        .p('Signed by the above named Testator in our presence, and signed by each of us as a witness in the presence of the Testator.')
        .raw(50, (y) =>
          [0, 1].flatMap((i) => {
            const x = 26 + i * 82;
            return [box(x, y, 76, 50, 0.5), tx(`WITNESS ${i + 1}`, x + 4, y + 3, 60, 10.5, { ...B, font: SE, letterSpacing: 0.1 }), ...['Signature', 'Name', 'Age', 'Address'].flatMap((l, k) => [tx(l, x + 4, y + 12 + k * 9, 20, 10.5, { font: SE }), hline(x + 24, y + 16.2 + k * 9, 48, 0.35, { locked: true })])];
          })
        );
      return makePages('a4', 'Will', [
        [...ornateFrame(210, 297, 9, 24), tx('LAST WILL', 26, 24, 158, 32, { ...B, ...C, font: SE, letterSpacing: 0.08 }), tx('AND TESTAMENT', 26, 38, 158, 15, { ...C, font: SE, letterSpacing: 0.3 }), divider(105, 48, 80), ...a.fit(60, 262), tx('1 / 2', 85, 274, 40, 10, { ...C, font: SE })],
        [...doubleFrame(210, 297, 9), ...b.fit(20, 268), tx('2 / 2', 85, 274, 40, 10, { ...C, font: SE })],
      ]);
    },
  },
  {
    id: 'pro-power-of-attorney',
    label: 'Special power of attorney',
    category: 'Legal',
    audience: ['advocate', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'One-task authority with photo boxes, powers list and validity date',
    tags: ['mukhtarnama', 'spa', 'attorney', 'adhikar patra', 'property registration'],
    build: () => {
      const a = column(18, 174, { font: SE, size: 11.5, lh: [1.3, 1.7] });
      a.p('I, the Principal named above, am unable to be present at Lucknow in person. I therefore appoint the Attorney named above to do the following acts in my name for Plot No. 118, Sector-H, Jankipuram, Lucknow (“the Property”):')
        .list([
          'to sign and submit applications for mutation of the Property before the municipal authority;',
          'to appear before the Sub-Registrar and other offices, and to present and receive documents relating to the Property;',
          'to pay house tax, water tax and other charges and collect receipts;',
          'to apply for and receive certified copies of records.',
        ])
        .raw(20, (y) => [
          box(18, y, 174, 20, 0.8),
          tx('NOT INCLUDED IN THIS AUTHORITY', 23, y + 3, 120, 10, { ...B, letterSpacing: 0.08 }),
          tx('The Attorney has no power to sell, gift, mortgage or let out the Property, or to receive any sale money.', 23, y + 9, 164, 11, { font: SE }),
        ])
        .p('This authority is valid up to 31 December 2027, or till it is cancelled by me in writing, whichever is earlier. I agree to ratify all lawful acts done by the Attorney under this deed.')
        .p('Signed at Mumbai on this 21st day of June 2027.')
        .part(signRow(18, 174, [['PRINCIPAL', 'Arvind Srivastava'], ['ATTORNEY (accepted)', 'Rohit Srivastava']], 11, 14), 5)
        .part(signRow(18, 174, [['Witness 1', 'Name and address'], ['Witness 2', 'Name and address'], ['Notary', 'Seal and registration no.']], 10.5, 14));
      const person = (x: number, role: string, name: string, lines: string): El[] => [
        box(x, 40, 84, 50, 0.6),
        box(x + 54, 44, 26, 32, 0.4, { dash: true }),
        tx('Photo', x + 54, 57, 26, 10, C),
        tx(role, x + 4, 44, 48, 9.5, { ...B, letterSpacing: 0.14 }),
        tx(name, x + 4, 50, 48, 13, { ...B, font: SE, lineHeight: 1.15 }),
        tx(lines, x + 4, 62, 49, 10, { font: SE, lineHeight: 1.35 }),
      ];
      return make('a4', 'Special power of attorney', [
        hline(18, 15, 174, 1.4),
        tx('SPECIAL POWER OF ATTORNEY', 18, 19, 174, 21, { ...B, ...C, font: SE, letterSpacing: 0.05 }),
        tx('for one property and the acts listed below only', 18, 29, 174, 11, { ...C, font: SE, italic: true }),
        ...person(18, 'PRINCIPAL', 'Shri Arvind Srivastava', 'S/o Late Shri B.N. Srivastava, age 58\nA-602, Sea Breeze, Borivali West, Mumbai'),
        ...person(108, 'ATTORNEY', 'Shri Rohit Srivastava', 'S/o Shri Anil Srivastava, age 34\n9, Mahanagar, Lucknow'),
        ...a.fit(97, 283),
      ]);
    },
  },
  {
    id: 'pro-agreement-to-sell',
    label: 'Agreement to sell (property)',
    category: 'Legal',
    audience: ['advocate', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two pages: price schedule, terms, and a boundary plan of the plot drawn to fill in',
    tags: ['ikrarnama', 'bayana', 'sale agreement', 'plot', 'property deal', 'earnest money'],
    build: () => {
      const a = column(22, 166, { font: SE, size: 11.5, lh: [1.3, 1.7] });
      a.p('This Agreement to Sell is made at Karnal on this 11th day of October 2027 between Shri Jagdish Chaudhary, S/o Shri Mehar Singh, R/o Village Uchana, District Karnal (“the Seller”), and Smt. Neelam Arora, W/o Shri Vipin Arora, R/o 232, Sector-13, Karnal (“the Purchaser”).')
        .p('The Seller is the sole owner in possession of the plot described in the Schedule and has agreed to sell it to the Purchaser for a total price of:')
        .raw(20, (y) => [fill(22, y, 166, 20), tx('₹42,00,000', 27, y + 4.5, 66, 26, { ...B, color: WHITE, font: SE }), tx('Rupees Forty-Two Lakh only', 92, y + 7, 92, 12, { ...R, color: WHITE, font: SE, italic: true })])
        .part(
          grid(22, 166, [66, 34, 66], ['Payment', 'Amount (₹)', 'Date and mode'], [
            ['Earnest money (bayana)', '4,00,000', '11.10.2027, by cheque no. 120045'],
            ['Second instalment', '10,00,000', 'by 30.11.2027, by RTGS'],
            ['Balance at registration', '28,00,000', 'by 31.01.2028, by demand draft'],
          ], { font: SE, size: 11, align: ['left', 'right', 'left'], pad: 2 })
        )
        .list([
          'The sale deed shall be registered on or before 31 January 2028.',
          'Stamp duty and registration charges shall be borne by the Purchaser. All dues up to the date of registration shall be cleared by the Seller.',
          'The Seller declares that the plot is free from any loan, mortgage, court case or other charge.',
          'If the Purchaser fails to pay in time, the earnest money may be forfeited. If the Seller backs out, he shall return double the earnest money, or the Purchaser may seek specific performance through the court.',
          'Vacant possession shall be handed over at the time of registration along with all original papers.',
        ]);
      const b = column(22, 166, { font: SE, size: 11.5, lh: [1.3, 1.7] });
      b.h('SCHEDULE OF THE PROPERTY', { ...C, letterSpacing: 0.1, gap: 3 })
        .raw(104, (y) => [
          box(22, y, 166, 104, 0.6),
          box(66, y + 27, 78, 48, 1.4),
          tx('PLOT NO. 47', 66, y + 41, 78, 16, { ...B, ...C, font: SE }),
          tx('200 sq. yards', 66, y + 50, 78, 12, { ...C, font: SE }),
          tx('60 ft', 66, y + 20, 78, 11, { ...C, font: SE, bold: true }),
          tx('60 ft', 66, y + 77, 78, 11, { ...C, font: SE, bold: true }),
          tx('30 ft', 52, y + 48.5, 13, 11, { ...R, font: SE, bold: true }),
          tx('30 ft', 146, y + 48.5, 14, 11, { font: SE, bold: true }),
          tx('NORTH: plot of Shri Ram Kumar', 46, y + 9, 118, 11, { ...C, font: SE }),
          hline(22, y + 84, 166, 0.5),
          hline(22, y + 99, 166, 0.5, { dash: true }),
          tx('SOUTH: 20 ft wide road', 46, y + 89, 118, 11, { ...C, font: SE }),
          tx('WEST:\nvacant land', 26, y + 46, 26, 11, { font: SE, lineHeight: 1.3 }),
          tx('EAST:\nhouse no. 46', 160, y + 46, 26, 11, { font: SE, lineHeight: 1.3 }),
          art('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50"><path d="M20 2 L32 40 L20 32 L8 40Z" fill="#000"/><path d="M20 8 L20 29 L12 35Z" fill="#fff"/></svg>', 171, y + 11, 10, undefined, { name: 'North arrow' }),
          tx('N', 171, y + 4, 10, 13, { ...B, ...C, font: SE }),
          tx('Khasra no. 118//7/2, Village Uchana', 24, y + 3, 90, 10, { font: SE }),
        ])
        .list(['This agreement binds the legal heirs of both parties. Any change shall be made in writing and signed by both.', 'Any dispute shall be decided by the courts at Karnal.'], { from: 6 })
        .p('Signed by both parties after reading and understanding the terms, in the presence of the witnesses.')
        .part(signRow(22, 166, [['SELLER', 'Jagdish Chaudhary'], ['PURCHASER', 'Neelam Arora']], 11, 14), 5)
        .part(signRow(22, 166, [['Witness 1', 'Name and address'], ['Witness 2', 'Name and address']], 10.5, 13));
      return makePages('a4', 'Agreement to sell', [
        [tx('AGREEMENT TO SELL', 22, 18, 166, 26, { ...B, ...C, font: SE, letterSpacing: 0.08 }), hline(22, 32, 166, 1.2), hline(22, 34, 166, 0.4), ...a.fit(42, 278), pageNo('Page 1 of 2   ·   Initials: ________  ________')],
        [...b.fit(18, 279), pageNo('Page 2 of 2')],
      ]);
    },
  },
  {
    id: 'pro-possession-letter',
    label: 'Flat possession letter',
    category: 'Legal',
    audience: ['everyday', 'advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Handover of a flat with meter readings, keys count and room condition checklist',
    tags: ['kabza', 'possession', 'handover', 'flat', 'keys', 'builder'],
    build: () => {
      const a = column(18, 174, { size: 11.5, lh: [1.3, 1.55] });
      const stats: [string, string, string][] = [
        ['ELECTRICITY', '004182', 'units on meter'],
        ['WATER', '0317', 'kilolitres on meter'],
        ['PIPED GAS', '00092', 'SCM on meter'],
      ];
      const rooms = ['Living room', 'Bedroom 1', 'Bedroom 2', 'Kitchen', 'Bathrooms (2)', 'Balcony'];
      a.p('I, Smt. Rekha Bansal, owner of the flat named above, have today handed over its vacant and peaceful possession to Shri Aman Khurana, who has inspected it and taken it over in the condition noted here.')
        .raw(30, (y) =>
          stats.flatMap(([l, v, s], i) => {
            const x = 18 + i * 59;
            return [rbox(x, y, 56, 30, 2.5, 0.6), tx(l, x, y + 4, 56, 9.5, { ...B, ...C, letterSpacing: 0.14 }), tx(v, x, y + 9, 56, 24, { ...B, ...C, font: 'mono' }), tx(s, x, y + 21.5, 56, 10, C)];
          })
        )
        .part(
          grid(18, 174, [44, 26, 26, 78], ['Room', 'Good', 'Repair', 'Remarks'], rooms.map((r, i) => [r, i === 4 ? '' : 'Yes', i === 4 ? 'Yes' : '', i === 4 ? 'One tap leaking; owner to replace by 20.08.2027' : '']), { size: 11, style: 'solid', align: ['left', 'center', 'center', 'left'], pad: 2 })
        )
        .part(
          grid(18, 174, [44, 43, 44, 43], null, [
            ['Main door keys', '3', 'Bedroom keys', '2 + 2'],
            ['Letter box key', '1', 'Parking sticker / slot', 'No. B-17'],
          ], { size: 11, pad: 2 })
        )
        .p('Both sides confirm that no amount is pending against the other up to the date of handover, except: ____________________________.')
        .part(signRow(18, 174, [['HANDED OVER BY', 'Rekha Bansal'], ['TAKEN OVER BY', 'Aman Khurana'], ['WITNESS', 'Secretary, Green Park CHS']], 10.5, 16));
      return make('a4', 'Possession letter', [
        box(10, 10, 190, 277, 0.5),
        tx('POSSESSION\nLETTER', 18, 18, 90, 27, { ...B, lineHeight: 1.05 }),
        tx('Date of handover', 118, 18, 74, 10, R),
        tx('12 August 2027', 110, 23, 82, 17, { ...B, ...R }),
        tx('at 11:30 am', 118, 31.5, 74, 11, R),
        hline(18, 44, 174, 1.6),
        tx('Flat No. 1102, Tower B, Green Park Co-operative Housing Society, Sector 78, Noida', 18, 48, 174, 12, B),
        ...a.fit(59, 279),
      ]);
    },
  },
  {
    id: 'pro-partnership-deed',
    label: 'Partnership deed',
    category: 'Legal',
    audience: ['advocate', 'shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two pages: partner table with capital and profit share, banking, exit and disputes',
    tags: ['saajhedari', 'partnership', 'firm', 'business', 'partners', 'deed'],
    build: () => {
      const a = column(24, 162, { font: SE, size: 11.5, lh: [1.3, 1.7] });
      a.p('THIS DEED OF PARTNERSHIP is made at Surat on this 1st day of April 2027 between the following persons, each called a “Partner”:')
        .part(
          grid(24, 162, [10, 76, 38, 38], ['', 'Partner', 'Capital (₹)', 'Profit / loss'], [
            ['1', 'Shri Chirag Patel, S/o Shri Mukesh Patel\nAdajan, Surat', '6,00,000', '50%'],
            ['2', 'Smt. Hetal Shah, W/o Shri Jignesh Shah\nAthwalines, Surat', '3,60,000', '30%'],
            ['3', 'Shri Farhan Memon, S/o Shri Yusuf Memon\nRander, Surat', '2,40,000', '20%'],
            ['', 'Total', '12,00,000', '100%'],
          ], { font: SE, size: 11, align: ['center', 'left', 'right', 'center'], boldLast: true, pad: 2 })
        )
        .list([
          'NAME AND PLACE.  The firm shall be called “Tapi Textiles” with its office at 21, Ring Road, Surat. Branches may be opened by mutual consent.',
          'BUSINESS.  Wholesale and retail trade in sarees and dress material, and any other business agreed by all Partners.',
          'DURATION.  The partnership starts on 1 April 2027 and is at will.',
          'WORKING PARTNERS.  Shri Chirag Patel and Smt. Hetal Shah shall look after the daily business. Each shall draw a salary of ₹20,000 per month, subject to income-tax limits.',
          'INTEREST.  Interest at 10% per annum shall be paid on capital.',
          'BANK ACCOUNT.  The account of the firm shall be operated by any two Partners jointly.',
          'ACCOUNTS.  Proper books shall be kept at the office and closed on 31 March every year. Every Partner may inspect them at any time.',
        ]);
      const b = column(24, 162, { font: SE, size: 11.5, lh: [1.3, 1.7] });
      b.list(
        [
          'NOT WITHOUT CONSENT.  No Partner shall, without the written consent of the others, take a loan in the name of the firm, stand surety, or sell the assets of the firm other than its stock.',
          'NEW PARTNER AND RETIREMENT.  A new Partner may be admitted only with the consent of all. A Partner may retire after giving three months’ written notice.',
          'DEATH.  The firm shall not be dissolved by the death of a Partner. The legal heirs shall be paid the share standing to the credit of the deceased.',
          'DISPUTES.  Any dispute shall be referred to a sole arbitrator under the Arbitration and Conciliation Act, 1996. The seat shall be Surat.',
          'GOOD FAITH.  Every Partner shall be just and faithful to the others, and shall not carry on a competing business while he or she is a Partner.',
          'CHANGES.  Any change in this deed shall be made in writing and signed by all the Partners.',
          'LAW.  Matters not covered here shall be governed by the Indian Partnership Act, 1932.',
        ],
        { from: 8 }
      )
        .p('IN WITNESS WHEREOF the Partners have signed this deed on the date first written above.')
        .part(signRow(24, 162, [['PARTNER 1', 'Chirag Patel'], ['PARTNER 2', 'Hetal Shah'], ['PARTNER 3', 'Farhan Memon']], 10.5, 15), 6)
        .part(signRow(24, 162, [['Witness 1', 'Name and address'], ['Witness 2', 'Name and address']], 10.5, 13));
      return makePages('a4', 'Partnership deed', [
        [...doubleFrame(210, 297, 9, 0.5, 1.4, 1.2), tx('DEED OF PARTNERSHIP', 24, 21, 162, 23, { ...B, ...C, font: SE, letterSpacing: 0.1 }), tx('TAPI TEXTILES, SURAT', 24, 32, 162, 12, { ...C, font: SE, letterSpacing: 0.25 }), divider(105, 39, 70), ...a.fit(50, 272), tx('1', 95, 277, 20, 10, { ...C, font: SE })],
        [...doubleFrame(210, 297, 9, 0.5, 1.4, 1.2), ...b.fit(22, 272), tx('2', 95, 277, 20, 10, { ...C, font: SE })],
      ]);
    },
  },
  {
    id: 'pro-mou',
    label: 'MoU between two parties',
    category: 'Legal',
    audience: ['advocate', 'government', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Clean modern memorandum: purpose, who does what in two columns, dates and signatures',
    tags: ['mou', 'memorandum of understanding', 'samjhauta', 'college', 'ngo', 'tie-up'],
    build: () => {
      const duty = (x: number, name: string, items: string[]): El[] => {
        const c = column(x + 5, 73, { size: 11, lh: [1.3, 1.4] });
        c.list(items, { mark: () => '–', hang: 5, gap: 2 });
        return [fill(x, 113, 83, 10), tx(name, x + 5, 115.4, 73, 11.5, { ...B, color: WHITE }), box(x, 113, 83, 66, 0.6), ...c.fit(128, 176)];
      };
      const a = column(18, 174, { size: 11.5, lh: [1.25, 1.5] });
      a.part(
        grid(18, 174, [1, 1, 1], ['Starts on', 'Valid for', 'Ending it early'], [['1 August 2027', 'Two years', '30 days’ written notice by either party']], { size: 11, style: 'lines', align: ['left', 'left', 'left'], pad: 1.6 }),
        5
      )
        .p('Money: each party bears its own expenses. Any shared cost shall be agreed in writing in advance.')
        .p('This MoU records the understanding of the parties in good faith. It is not meant to create a legally binding contract, except for the duty to keep each other’s private information confidential. Differences shall be settled by discussion between the heads of both parties.')
        .part(signRow(18, 174, [['For Vidya Jyoti College', 'Dr. Sumitra Rao, Principal\nDate: ____ / ____ / 2027'], ['For Nayi Disha Foundation', 'Shri Imtiaz Ansari, Secretary\nDate: ____ / ____ / 2027']], 11.5, 17));
      return make('a4', 'MoU', [
        tx('MoU', 18, 13, 60, 54, { ...B, letterSpacing: -0.02 }),
        tx('MEMORANDUM OF UNDERSTANDING', 82, 19, 110, 12, { ...B, letterSpacing: 0.08 }),
        tx('signed at Hyderabad on 26 July 2027', 82, 26.5, 110, 11),
        hline(18, 40, 174, 1),
        tx('BETWEEN', 18, 46, 60, 9.5, { ...B, letterSpacing: 0.2 }),
        tx('Vidya Jyoti Degree College', 18, 52, 83, 15, B),
        tx('Himayat Nagar, Hyderabad', 18, 60, 83, 11),
        tx('AND', 109, 46, 60, 9.5, { ...B, letterSpacing: 0.2 }),
        tx('Nayi Disha Foundation', 109, 52, 83, 15, B),
        tx('a registered society, Secunderabad', 109, 60, 83, 11),
        hline(18, 70, 174, 0.4),
        tx('PURPOSE', 18, 76, 60, 9.5, { ...B, letterSpacing: 0.2 }),
        tx('To run a free evening computer course for 120 girl students of nearby bastis, using the college computer lab after class hours.', 18, 82, 174, 15, { lineHeight: 1.35 }),
        tx('WHO DOES WHAT', 18, 105, 90, 9.5, { ...B, letterSpacing: 0.2 }),
        ...duty(18, 'The College', ['Give Lab 2 from 5 pm to 7 pm, Monday to Friday', 'Provide 30 working computers and internet', 'Issue identity cards to the students', 'Name one teacher as coordinator']),
        ...duty(109, 'The Foundation', ['Select students and keep attendance', 'Appoint and pay two trained instructors', 'Supply course books free of cost', 'Share a progress report every quarter']),
        ...a.fit(186, 283),
      ]);
    },
  },
  {
    id: 'pro-nda',
    label: 'Confidentiality agreement (NDA)',
    category: 'Legal',
    audience: ['advocate', 'shop', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Compact two-column NDA for staff, vendors and freelancers on a single page',
    tags: ['nda', 'non disclosure', 'gopniyata', 'employee', 'freelancer', 'secrecy'],
    build: () => {
      const cl = (x: number, items: [string, string][]) => {
        const c = column(x, 82, { size: 11.5, lh: [1.3, 1.6], stretch: 3.4 });
        items.forEach(([h, body]) => c.h(h, { size: 11, gap: 1.2 }).p(body, { gap: 4.2 }));
        return c.fit(96, 232);
      };
      return make('a4', 'NDA', [
        tx('NON-DISCLOSURE\nAGREEMENT', 18, 15, 120, 27, { ...B, lineHeight: 1.05 }),
        tx('CONFIDENTIAL', 142, 20.5, 50, 12, { ...B, ...C, letterSpacing: 0.1 }),
        box(142, 17, 50, 11.5, 1),
        tx('Date: 5 May 2027', 142, 32, 50, 11, C),
        ...grid(18, 174, [1, 1], ['Discloser', 'Receiver'], [['Bluepeak Packaging Pvt. Ltd.\nPeenya Industrial Area, Bengaluru\nthrough Shri Rohan Shetty, Director', 'Shri Manish Kulkarni\nFreelance product designer\nVidyaranyapura, Bengaluru']], { size: 11, pad: 2.4, style: 'lines', align: ['left', 'left'] }).els(45),
        tx('The Receiver is designing a new packing box for the Discloser and will see private business information for that work. The parties agree as follows.', 18, 77, 174, 11.5, { lineHeight: 1.4 }),
        vline(105, 96, 136, 0.35),
        ...cl(18, [
          ['1.  What is confidential', 'Drawings, samples, prices, customer lists, costing, passwords and any other information marked or told to be private.'],
          ['2.  What the Receiver must do', 'Keep the information safe, use it only for this work, and not show or send it to anyone without written permission.'],
          ['3.  What is not covered', 'Information that is already public, was known to the Receiver earlier, or must be disclosed by order of a court or authority.'],
          ['4.  How long', 'This duty starts today and continues for three years after the work ends.'],
        ]),
        ...cl(110, [
          ['5.  Return of material', 'All files, samples and copies shall be returned or deleted within 7 days of a request.'],
          ['6.  Ownership', 'The information remains the property of the Discloser. No licence or right is given.'],
          ['7.  Breach and law', 'The Discloser may seek an injunction and damages for a breach. Indian law applies and the courts at Bengaluru have jurisdiction.'],
        ]),
        hline(18, 239, 174, 0.8),
        ...signRow(18, 174, [['For the Discloser', 'Rohan Shetty, Director'], ['Receiver', 'Manish Kulkarni']], 11, 17).els(242),
        tx('Witness: ______________________________', 18, 275, 174, 10.5, C),
      ]);
    },
  },
  {
    id: 'pro-promissory-note',
    label: 'Promissory note',
    category: 'Legal',
    audience: ['everyday', 'advocate', 'shop'],
    premium: true,
    presetId: 'greeting',
    blurb: 'Banknote-style on-demand promissory note with a revenue stamp box; 2 or more on a sheet',
    tags: ['pronote', 'rukka', 'udhaar', 'loan', 'hundi', 'parchi'],
    build: () =>
      make('greeting', 'Promissory note', [
        guilloche(148, 105, 5, 4),
        tx('PROMISSORY NOTE', 14, 14, 84, 17, { ...B, font: SE, letterSpacing: 0.03 }),
        tx('No. 014', 14, 23, 40, 10, { font: 'mono' }),
        rbox(100, 14, 34, 12, 1.5, 0.9),
        tx('₹50,000/-', 100, 16.4, 34, 15, { ...B, ...C }),
        hline(14, 30, 120, 0.5),
        tx('Nashik,  3 March 2027', 84, 32.5, 50, 10, { ...R, font: SE }),
        tx('On demand, I, Santosh Pawar, S/o Shri Baban Pawar, R/o Panchavati, Nashik, promise to pay to Smt. Usha Kale or order the sum of Rupees Fifty Thousand only, with interest at 12% per annum from this date, for value received in cash.', 14, 39, 120, 11.5, { font: SE, lineHeight: 1.5 }),
        box(102, 70, 30, 20, 0.5, { dash: true }),
        tx('Affix revenue\nstamp and sign\nacross it', 102, 74, 30, 9, { ...C, lineHeight: 1.25 }),
        tx('Witness:  ____________________', 14, 74, 80, 10.5, { font: SE }),
        tx('Phone:    98765 43210', 14, 83, 80, 10.5, { font: SE }),
      ]),
  },
  {
    id: 'pro-name-change-affidavit',
    label: 'Name change affidavit',
    category: 'Legal',
    audience: ['everyday', 'advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Old name and new name in large type, sworn paras, verification and notary space',
    tags: ['naam parivartan', 'name change', 'gazette', 'halafnama', 'affidavit', 'marriage'],
    build: () => {
      const a = column(20, 170, { size: 11.5, lh: [1.3, 1.65] });
      a.p('I, the deponent named above, aged 29 years, W/o Shri Saurabh Mathur, resident of 77, Shastri Nagar, Jodhpur – 342003, do hereby solemnly affirm and state as under:')
        .list([
          'That my name was recorded as KAVITA BHATI in my school certificates and other papers before my marriage.',
          'That I was married to Shri Saurabh Mathur on 22 November 2026 at Jodhpur.',
          'That after my marriage I have changed my name to KAVITA MATHUR, and I shall be known by this name for all purposes.',
          'That KAVITA BHATI and KAVITA MATHUR are the names of one and the same person, that is, myself.',
          'That this affidavit is made to have my new name entered in my Aadhaar, PAN, bank account and other records.',
        ])
        .raw(20, (y) => [tx('Jodhpur, 16 February 2027', 20, y + 13, 80, 11), ...signature(128, y + 12, 62, 'DEPONENT', undefined, 11)])
        .raw(62, (y) => [
          box(20, y, 108, 62, 0.5),
          tx('VERIFICATION', 25, y + 4, 98, 11, { ...B, letterSpacing: 0.15 }),
          tx('Verified at Jodhpur on 16 February 2027 that the contents of this affidavit are true and correct to my knowledge, that no part of it is false and that nothing material has been concealed.', 25, y + 11, 98, 11, { lineHeight: 1.45 }),
          ...signature(70, y + 50, 52, 'DEPONENT', undefined, 11),
          box(132, y, 58, 62, 0.5, { dash: true }),
          art(stampArt(), 145, y + 8, 32, 32, { name: 'Notary seal' }),
          tx('Notary / Oath\nCommissioner', 145, y + 19, 32, 9.5, { ...C, lineHeight: 1.25 }),
          tx('Sworn before me\nRegister no. ________', 132, y + 46, 58, 10, { ...C, lineHeight: 1.45 }),
        ]);
      return make('a4', 'Name change affidavit', [
        tx('AFFIDAVIT', 20, 16, 170, 26, { ...B, ...C, letterSpacing: 0.2 }),
        tx('FOR CHANGE OF NAME AFTER MARRIAGE', 20, 28, 170, 11, { ...C, letterSpacing: 0.14 }),
        box(20, 40, 76, 30, 0.6),
        tx('OLD NAME', 20, 44.5, 76, 9.5, { ...C, ...B, letterSpacing: 0.2 }),
        tx('KAVITA BHATI', 20, 52, 76, 18, { ...C, ...B }),
        { ...fill(99, 51, 12, 8), kind: 'arrow' } as El,
        box(114, 40, 76, 30, 1.6),
        tx('NEW NAME', 114, 44.5, 76, 9.5, { ...C, ...B, letterSpacing: 0.2 }),
        tx('KAVITA MATHUR', 114, 52, 76, 18, { ...C, ...B }),
        ...a.fit(79, 283),
      ]);
    },
  },
  {
    id: 'pro-digital-evidence',
    label: 'Electronic evidence certificate',
    category: 'Legal',
    audience: ['advocate', 'police'],
    premium: true,
    presetId: 'a4',
    blurb: 'Section 63(4) BSA certificate: Part A by the party and Part B by the expert, with hash boxes',
    tags: ['65b', '63(4)', 'bsa', 'cctv', 'whatsapp chat', 'hash value', 'digital evidence'],
    build: () => {
      const tick = (x: number, y: number, label: string, w = 40): El[] => [box(x, y, 4.6, 4.6, 0.5), tx(label, x + 7, y, w, 10.5)];
      const page = (part: 'A' | 'B'): El[] => {
        const party = part === 'A';
        const a = column(20, 170, { size: 10.5, lh: [1.3, 1.65] });
        a.p('I, ______________________________ (name), son / daughter / spouse of ______________________________, residing / employed at ____________________________________________________, do hereby solemnly affirm and sincerely state and submit as follows:', { lineHeight: 1.7 })
          .p(party ? '1.  I have produced the electronic record / output of the digital record taken from the following device or source (tick):' : '1.  The electronic record / output of the digital record has been obtained from the following device or source (tick):')
          .raw(15, (y) => ['Computer / storage', 'DVR', 'Mobile', 'Flash drive', 'CD / DVD', 'Server', 'Cloud', 'Other: __________'].flatMap((l, i) => tick(26 + (i % 4) * 41, y + Math.floor(i / 4) * 8, l, 33)))
          .part(
            grid(20, 170, [38, 47, 38, 47], null, [
              ['Make and model', '', 'Colour', ''],
              ['Serial number', '', 'IMEI / UIN / UID / MAC / Cloud ID', ''],
              ['Record described as', '', 'File name and size', ''],
            ], { size: 10, minH: 11 })
          );
        if (party) {
          a.p('2.  The device or source was under lawful control for regularly creating, storing or processing information for the purposes of carrying out regular activities. During this period it was working properly and the relevant information was regularly fed into it in the ordinary course of business. If it was at any time not working properly or out of operation, this has not affected the record or its accuracy.')
            .p('3.  The device or the source of the record is (tick):')
            .raw(6, (y) => ['Owned by me', 'Maintained by me', 'Managed by me', 'Operated by me'].flatMap((l, i) => tick(26 + i * 41, y, l, 33)));
        }
        a.p(`${party ? 4 : 2}.  The hash value of the electronic / digital record is:`)
          .raw(13, (y) => Array.from({ length: 2 }, (_, r) => Array.from({ length: 32 }, (_, i) => box(20 + i * 5.3125, y + r * 6.5, 5.3125, 6.5, 0.35, { locked: true }))).flat())
          .p('obtained through the following algorithm (hash report to be enclosed):')
          .raw(6, (y) => ['SHA1', 'SHA256', 'MD5', 'Other: __________'].flatMap((l, i) => tick(26 + i * 41, y, l, 33)));
        if (!party) a.raw(44, (y) => [box(20, y, 170, 44, 0.5), tx('METHOD USED AND OBSERVATIONS OF THE EXPERT', 24, y + 3, 150, 10, { ...B, letterSpacing: 0.06 }), ...[0, 1, 2, 3].map((i) => hline(24, y + 15 + i * 7.6, 162, 0.35))]);
        a.raw(28, (y) => [
          tx('Date (DD/MM/YYYY): ____ / ____ / ________\nTime (IST, 24 hours): ______ : ______ hours\nPlace: ________________________', 20, y + 5, 90, 10.5, { lineHeight: 1.75 }),
          ...signature(120, y + 15, 70, party ? '(Name and signature)' : '(Name, designation and signature)', undefined, 10.5),
        ]);
        return [
          box(20, 16, 24, 24, 1.2),
          tx(part, 20, 18.5, 24, 44, { ...B, ...C }),
          tx('CERTIFICATE', 50, 15, 140, 21, { ...B, letterSpacing: 0.12 }),
          tx('Section 63(4)(c), Bharatiya Sakshya Adhiniyam, 2023', 50, 25, 140, 11.5),
          tx(party ? 'PART A: to be filled by the party' : 'PART B: to be filled by the expert', 50, 33, 140, 12, B),
          ...a.fit(48, 274),
          hline(20, 280, 170, 0.4),
          tx(`FIR / Case no. ______________   ·   Police station / Court ____________________   ·   Page ${party ? 1 : 2} of 2`, 20, 282, 170, 9.5, C),
        ];
      };
      return makePages('a4', 'Electronic evidence certificate', [page('A'), page('B')]);
    },
  },
  {
    id: 'pro-hearing-tracker',
    label: 'Case hearing tracker',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Wide chamber register: case, court, stage, last date, next date and work to do',
    tags: ['peshi register', 'case diary', 'next date', 'chamber', 'tarikh register'],
    build: () =>
      make('a4-land', 'Case hearing tracker', [
        tx('CASE HEARING TRACKER', 12, 11, 150, 22, { ...B, letterSpacing: 0.03 }),
        tx('Chamber of ______________________________', 12, 21.5, 150, 11.5),
        ...['Month', 'Junior', 'Sheet no.'].flatMap((l, i) => [rbox(168 + i * 40, 11, 37, 15, 2, 0.5), tx(l, 171 + i * 40, 12.5, 32, 9, B)]),
        ...grid(12, 273, [10, 44, 52, 32, 27, 27, 54, 27], ['#', 'Case no. and court', 'Parties', 'Stage', 'Last date', 'Next date', 'To do before next date', 'Fee due ₹'], [
          ['1', 'CS 418/26\nCivil Judge JD, Madhavpura', 'Kulkarni vs Sahyadri Interiors', 'Reply filed', '04.02.27', '11.03.27', 'Draft issues; call client for bills', '5,000'],
          ['2', 'CC 1874/25\nMM-04, Chandanpura', 'State vs Rajan Malhotra', 'Evidence', '21.04.27', '18.05.27', 'Cross-examination notes for PW-2', '–'],
          ...Array.from({ length: 10 }, (_, i) => [`${i + 3}`, '', '', '', '', '', '', '']),
        ], { size: 10, style: 'solid', align: ['center', 'left', 'left', 'left', 'center', 'center', 'left', 'right'], minH: 12.2 }).els(31),
        tx('Stages:  Notice  ·  Reply  ·  Issues  ·  Evidence  ·  Arguments  ·  Order reserved  ·  Disposed', 12, 194, 180, 10),
        tx('Mark the next date in the court diary the same day.', 195, 194, 90, 10, { ...R, italic: true }),
      ]),
  },
  {
    id: 'pro-advocate-receipt',
    label: 'Advocate fee receipt',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'greeting',
    blurb: 'Half-sheet receipt with counterfoil, fee heads and balance due',
    tags: ['fees', 'raseed', 'receipt', 'vakil fees', 'counterfoil'],
    build: () =>
      make('greeting', 'Advocate fee receipt', [
        vline(41, 5, 95, 0.4, { dash: true }),
        tx('COUNTERFOIL', 6, 8, 32, 10, { ...B, letterSpacing: 0.05 }),
        tx('No. 207\n\nDate\n____________\n\nClient\n____________\n\nCase\n____________\n\nAmount\n₹ __________\n\nBalance\n₹ __________', 6, 16, 33, 10, { lineHeight: 1.3 }),
        art(scalesArt(), 46, 7, 14),
        tx('Adv. Sunita Barua', 63, 7, 50, 14, { ...B, font: SE }),
        tx('District Court, Shyamdanga\n98765 43210', 63, 14, 62, 9, { lineHeight: 1.3 }),
        fill(121, 7, 22, 9),
        tx('RECEIPT', 121, 9, 22, 10, { ...B, ...C, color: WHITE }),
        tx('No. 207', 121, 17.5, 22, 10, { ...C, font: 'mono' }),
        hline(46, 25, 97, 0.9),
        tx('Received with thanks from Shri Dipen Kalita the sum of Rupees Seven Thousand Five Hundred only, in Title Suit No. 140/2026.', 46, 28, 97, 10.5, { font: SE, lineHeight: 1.35 }),
        ...grid(46, 97, [62, 35], ['Towards', 'Amount ₹'], [
          ['Drafting of written statement', '5,000'],
          ['Appearance, 12.06.2027', '2,000'],
          ['Typing, stamps and copies', '500'],
          ['Total received (UPI)', '7,500'],
        ], { size: 10, align: ['left', 'right'], boldLast: true, pad: 1.1 }).els(45),
        tx('Date: 12.06.2027\nBalance: ₹ 4,000', 46, 86, 44, 10.5, { ...B, lineHeight: 1.35 }),
        ...signature(98, 91, 45, 'Signature', undefined, 10),
      ]),
  },
  {
    id: 'pro-engagement-letter',
    label: 'Client engagement letter',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Scope of work, fee stages and client duties, with an acceptance strip to sign',
    tags: ['retainer', 'fee agreement', 'client letter', 'vakil', 'fees terms'],
    build: () => {
      const a = column(24, 162, { font: SE, size: 11.5, lh: [1.3, 1.65] });
      a.p('18 January 2027\n\nShri Joseph D’Souza\nAltinho, Panaji, Goa – 403001', { lineHeight: 1.3 })
        .p('Re:  Probate of the Will of Late Smt. Maria D’Souza', B)
        .p('Dear Mr. D’Souza,\nThank you for choosing our chamber. This letter sets out what we shall do for you, what it will cost and what we need from you.')
        .h('What we shall do')
        .p('Prepare and file the petition, attend all hearings in the trial court, and keep you informed after every date. An appeal or any other case is not included.')
        .h('Fees')
        .part(
          grid(24, 162, [80, 40, 42], ['Stage', 'Fee (₹)', 'Payable'], [
            ['Drafting and filing', '25,000', 'On signing'],
            ['Each effective hearing', '3,500', 'Before the date'],
            ['Final arguments', '20,000', 'Before the date'],
          ], { font: SE, size: 11, style: 'lines', align: ['left', 'right', 'right'], pad: 1.9 })
        )
        .p('Court fee, typing, travel and certified copies are charged at actual cost. The fee does not depend on the result of the case.')
        .h('What we need from you')
        .p('True and complete facts, original papers when asked, and your presence in court when required. All that you tell us is confidential.')
        .p('Yours sincerely,')
        .raw(22, (y) => [hline(24, y + 11, 62, 0.4), tx('Adv. Priya Naik', 24, y + 12.5, 80, 11.5, { ...B, font: SE })]);
      return make('a4', 'Engagement letter', [
        tx('NAIK & ASSOCIATES', 24, 15, 162, 20, { ...C, font: SE, letterSpacing: 0.22 }),
        tx('ADVOCATES', 24, 24.5, 162, 10.5, { ...C, letterSpacing: 0.5 }),
        hline(24, 35.5, 70, 0.5),
        art(scalesArt(), 99.5, 30, 11),
        hline(116, 35.5, 70, 0.5),
        tx('3rd Floor, Dempo Arcade, Panaji  ·  98765 43210  ·  office@example.com', 24, 44, 162, 10, C),
        ...a.fit(55, 249),
        rbox(18, 253, 174, 30, 2, 0.9),
        tx('ACCEPTANCE', 24, 257, 60, 10.5, { ...B, letterSpacing: 0.15 }),
        tx('I have read and understood this letter\nand agree to its terms.', 24, 264, 90, 11, { font: SE, lineHeight: 1.35 }),
        ...signature(122, 270, 64, 'Signature of the client', 'Date: ____ / ____ / 2027', 10.5),
      ]);
    },
  },
  {
    id: 'pro-legal-heir-affidavit',
    label: 'Legal heir affidavit',
    category: 'Legal',
    audience: ['advocate', 'everyday', 'government'],
    premium: true,
    presetId: 'a4',
    blurb: 'Affidavit with a family tree chart (vanshavali) and heirs table',
    tags: ['vanshavali', 'varis', 'family tree', 'heirship', 'succession', 'halafnama'],
    build: () => {
      const node = (x: number, y: number, w: number, name: string, sub: string, sw = 0.6): El[] => [box(x, y, w, 15, sw), tx(name, x + 1, y + 2.6, w - 2, 10.5, { ...B, ...C }), tx(sub, x + 1, y + 8.4, w - 2, 9.5, C)];
      const a = column(18, 174, { font: SE, size: 11.5, lh: [1.3, 1.65] });
      a.part(
        grid(18, 174, [10, 54, 34, 18, 58], ['', 'Name of heir', 'Relation', 'Age', 'Address'], [
          ['1', 'Smt. Phoolmati Devi', 'Widow', '62', 'Village Rampur, Gaya'],
          ['2', 'Shri Anil Prasad', 'Son', '41', 'Village Rampur, Gaya'],
          ['3', 'Smt. Sunita Kumari', 'Daughter', '38', 'Boring Road, Patna'],
          ['4', 'Shri Sunil Prasad', 'Son', '34', 'Village Rampur, Gaya'],
        ], { size: 10.5, align: ['center', 'left', 'left', 'center', 'left'], pad: 1.9 })
      )
        .list(
          ['That Late Shri Bhola Prasad died on 02.03.2027 at Gaya. A copy of the death certificate is annexed.', 'That the persons shown above are his only legal heirs and no heir has been left out.', 'That if this statement is found false, I shall be responsible under the law and shall make good any loss caused.'],
          { from: 2 }
        )
        .raw(22, (y) => [tx('Gaya, 24 April 2027', 18, y + 14, 80, 11, { font: SE }), ...signature(128, y + 13, 64, 'DEPONENT', 'Anil Prasad', 11)])
        .p('Verification: Verified at Gaya on 24 April 2027 that the above contents are true to my knowledge and nothing has been concealed.')
        .raw(20, (y) => [...signature(18, y + 11, 64, 'Identified by', 'Advocate', 10.5), ...signature(128, y + 11, 64, 'DEPONENT', undefined, 10.5)]);
      return make('a4', 'Legal heir affidavit', [
        tx('AFFIDAVIT OF LEGAL HEIRS', 18, 15, 174, 20, { ...B, ...C, font: SE, letterSpacing: 0.05 }),
        hline(50, 26, 110, 0.5),
        tx('I, Anil Prasad, S/o Late Shri Bhola Prasad, aged 41 years, R/o Village Rampur, District Gaya, Bihar, do solemnly affirm and state:\n1.  That the family of the deceased is as shown in this chart.', 18, 31, 174, 11.5, { font: SE, lineHeight: 1.45 }),
        rbox(18, 52, 174, 74, 3, 0.5, { dash: true }),
        tx('FAMILY TREE', 24, 56, 60, 9.5, { ...B, letterSpacing: 0.18 }),
        ...node(42, 65, 56, 'Late Bhola Prasad', 'died 02.03.2027', 1.4),
        ...node(112, 65, 56, 'Phoolmati Devi', 'widow'),
        hline(98, 72.5, 14, 0.6),
        vline(105, 72.5, 20.5, 0.6),
        hline(50, 93, 110, 0.6),
        ...[50, 105, 160].map((x) => vline(x, 93, 8, 0.6)),
        ...node(25, 101, 50, 'Anil Prasad', 'son, 41'),
        ...node(80, 101, 50, 'Sunita Kumari', 'daughter, 38'),
        ...node(135, 101, 50, 'Sunil Prasad', 'son, 34'),
        ...a.fit(133, 283),
      ]);
    },
  },
  {
    id: 'pro-annexure-dividers',
    label: 'Annexure divider pages',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Three separator sheets for a court file: annexure, exhibit and true copy',
    tags: ['annexure', 'separator', 'exhibit', 'paper book', 'true copy', 'court file'],
    build: () => {
      const SEP: [string, string, string][] = [
        ['ANNEXURE', 'P-1', 'Copy of the sale deed dated 09.05.2014'],
        ['EXHIBIT', 'A', 'Photographs of the site taken on 03.02.2027'],
        ['ANNEXURE', 'P-2', 'Copy of the legal notice dated 15.11.2026'],
      ];
      return makePages(
        'a4',
        'Annexure dividers',
        SEP.map(([kind, no, desc], i) => {
          const common = [
            tx('(Colly. ________ pages)', 30, 205, 150, 12, { ...C, font: SE }),
            tx('Certified to be a true copy of the original', 30, 232, 150, 12, { ...C, font: SE, italic: true }),
            ...signature(73, 256, 64, 'ADVOCATE', undefined, 11),
          ];
          if (i === 0)
            return [...ornateFrame(210, 297, 12, 30), tx(kind, 30, 66, 150, 34, { ...B, ...C, font: SE, letterSpacing: 0.15 }), divider(105, 88, 90), tx(no, 30, 102, 150, 120, { ...B, ...C, font: SE }), tx(desc, 40, 170, 130, 16, { ...C, font: SE, lineHeight: 1.4 }), ...common];
          if (i === 1)
            return [box(14, 14, 182, 269, 0.8), { ...rbox(50, 54, 110, 110, 55, 2.4), kind: 'ellipse' } as El, { ...rbox(54, 58, 102, 102, 51, 0.5), kind: 'ellipse' } as El, tx(kind, 50, 71, 110, 20, { ...B, ...C, letterSpacing: 0.25 }), tx(no, 50, 84, 110, 130, { ...B, ...C }), tx(desc, 40, 174, 130, 16, { ...C, lineHeight: 1.4 }), ...common];
          return [hline(14, 60, 182, 2.4), hline(14, 64, 182, 0.5), tx(kind, 14, 76, 182, 30, { ...C, letterSpacing: 0.4 }), tx(no, 14, 90, 182, 130, { ...B, ...C }), hline(14, 158, 182, 0.5), hline(14, 162, 182, 2.4), tx(desc, 30, 174, 150, 16, { ...C, lineHeight: 1.4 }), ...common];
        })
      );
    },
  },
  {
    id: 'pro-court-docket',
    label: 'Court docket (back sheet)',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Folds in half lengthwise: docket on the outside, filing checklist and dates inside',
    tags: ['docket', 'back sheet', 'filing', 'outer cover', 'petition cover'],
    build: () =>
      make('a4', 'Court docket', [
        vline(105, 8, 281, 0.4, { dash: true }),
        tx('fold here', 90, 9, 13, 9, { ...R, italic: true }),
        /* left: office side */
        tx('FILING CHECKLIST', 12, 18, 84, 12, { ...B, letterSpacing: 0.08 }),
        ...['Index with page numbers', 'Petition signed on every page', 'Affidavit attested', 'Annexures marked true copy', 'Vakalatnama with stamp', 'Court fee paid', 'Process fee and envelopes', 'Advance copy served'].flatMap((l, i) => [box(12, 29 + i * 8.5, 4.6, 4.6, 0.5), tx(l, 20, 29 + i * 8.5, 78, 11)]),
        tx('DATES', 12, 106, 84, 12, { ...B, letterSpacing: 0.08 }),
        ...grid(12, 84, [28, 56], ['Date', 'What happened'], Array.from({ length: 12 }, () => ['', '']), { size: 10.5, minH: 9 }).els(114),
        tx('Filing / diary no. ________________________\n\nDefects removed on ______________________', 12, 244, 86, 11, { lineHeight: 1.45 }),
        tx('Filing clerk: ____________________________', 12, 270, 86, 11),
        /* right: docket side */
        box(113, 18, 86, 261, 1.2),
        box(115.4, 20.4, 81.2, 256.2, 0.4),
        tx('IN THE HIGH COURT AT NANDIHALLI', 119, 27, 74, 13, { ...B, ...C, font: SE, lineHeight: 1.35 }),
        tx('Writ Petition No. ________ of 2027', 119, 46, 74, 11, { ...C, font: SE }),
        hline(125, 55, 62, 0.4),
        tx('IN THE MATTER OF', 119, 60, 74, 10, { ...C, font: SE, letterSpacing: 0.1 }),
        tx('Smt. Radhika Hegde', 119, 69, 74, 13, { ...B, ...C, font: SE }),
        tx('… Petitioner', 119, 76, 74, 11, { ...R, font: SE, italic: true }),
        tx('Versus', 119, 84, 74, 12, { ...C, font: SE }),
        tx('The State and others', 119, 93, 74, 13, { ...B, ...C, font: SE }),
        tx('… Respondents', 119, 100, 74, 11, { ...R, font: SE, italic: true }),
        art(scalesArt(), 141, 115, 30),
        fill(119, 156, 74, 27),
        tx('WRIT PETITION', 119, 160, 74, 17, { ...B, ...C, color: WHITE, font: SE, letterSpacing: 0.04 }),
        tx('with affidavit and annexures', 119, 171, 74, 11, { ...C, color: WHITE, font: SE, italic: true }),
        tx('On behalf of:  the Petitioner\n\nFiled on:  ____ / ____ / 2027', 121, 196, 72, 11.5, { font: SE, lineHeight: 1.35 }),
        hline(125, 225, 62, 0.4),
        tx('ADV. SHREYAS BHAT', 119, 233, 74, 14, { ...B, ...C, font: SE }),
        tx('Counsel for the Petitioner\nEnrl. No. KAR/2291/2012\n44, Lawyers’ Chambers, Nandihalli\n98765 43210', 119, 243, 74, 11, { ...C, font: SE, lineHeight: 1.6 }),
      ]),
  },
  {
    id: 'pro-memo-of-parties',
    label: 'Memo of parties',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Full addresses of every petitioner and respondent with email and phone',
    tags: ['array of parties', 'memo', 'petitioner', 'respondent', 'high court filing'],
    build: () => {
      const a = column(22, 166, { font: SE, size: 12, lh: [1.35, 1.75] });
      const party = (no: string, text: string) => a.n(no, text, { hang: 10, gap: 4, in: 14 });
      a.p('IN THE HIGH COURT OF JUDICATURE AT SUNDARPUR', { ...B, ...C, size: 14, gap: 1.5, lineHeight: 1.3 })
        .p('(Civil Writ Jurisdiction)', { ...C, italic: true, gap: 1.5, lineHeight: 1.3 })
        .p('C.W.J.C. No. ________ of 2027', { ...C, ...B, gap: 7, lineHeight: 1.3 })
        .raw(14, (y) => [hline(22, y, 166, 0.9), tx('MEMO OF PARTIES', 22, y + 3.2, 166, 17, { ...B, ...C, font: SE, letterSpacing: 0.18 }), hline(22, y + 13.5, 166, 0.9)], 6);
      party('1.', 'Shri Mithilesh Kumar Jha, S/o Shri Ramanand Jha\nR/o Mohalla Purani Bazar, P.O. Ramnagari, Kamalpura\nEmail: mithilesh@example.com  ·  Mob. 98765 43210');
      party('2.', 'Smt. Ranjana Jha, W/o Shri Mithilesh Kumar Jha\nR/o as above');
      a.p('… Petitioners', { ...R, italic: true }).p('VERSUS', { ...B, ...C, letterSpacing: 0.3, gap: 4 });
      party('1.', 'The State of Bihar\nthrough the Principal Secretary, Revenue Department, Sundarpur');
      party('2.', 'The District Magistrate, Kamalpura\nCollectorate, Station Road, Kamalpura');
      party('3.', 'The Circle Officer, Sadar, Kamalpura');
      a.p('… Respondents', { ...R, italic: true }).part(endBlock(22, 166, 'Sundarpur\nDated: 28.06.2027', 'ADV. ALOK RANJAN', 'Counsel for the Petitioners\nEnrl. No. BR/1655/2010\nCh. No. 112, High Court, Sundarpur', 11.5));
      return make('a4', 'Memo of parties', [...marginRule(16), vline(194, 8, 281, 0.35), ...a.fit(18, 280)]);
    },
  },
  {
    id: 'pro-mutual-divorce',
    label: 'Mutual divorce petition',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Section 13B Hindu Marriage Act joint petition with a his-and-hers facts table',
    tags: ['talaq', 'divorce', 'mutual consent', '13b', 'family court', 'vivah vichhed'],
    build: () => {
      const a = column(20, 170, { font: SE, size: 11, lh: [1.25, 1.6] });
      a.p('IN THE COURT OF THE PRINCIPAL JUDGE, FAMILY COURT, CHANDANPURA', { ...B, ...C, size: 12.5, gap: 1.5, lineHeight: 1.25 })
        .p('H.M.A. Petition No. ______ of 2027', { ...C, ...B, lineHeight: 1.25 })
        .p('JOINT PETITION UNDER SECTION 13B(1) OF THE HINDU MARRIAGE ACT, 1955\nFOR DISSOLUTION OF MARRIAGE BY MUTUAL CONSENT', { ...B, ...C, lineHeight: 1.3, gap: 4 })
        .part(
          grid(20, 170, [40, 65, 65], ['', 'Petitioner No. 1 (Husband)', 'Petitioner No. 2 (Wife)'], [
            ['Name', 'Shri Gaurav Sethi', 'Smt. Nidhi Kapoor'],
            ['Parent', 'S/o Shri Ravi Sethi', 'D/o Shri Naresh Kapoor'],
            ['Age and work', '34 years, bank officer', '32 years, teacher'],
            ['Present address', '1210, Sector 22-B, Chandanpura', '88, Sector 44-A, Chandanpura'],
          ], { font: SE, size: 11, boldFirst: true, pad: 1.8 })
        )
        .list([
          'That the marriage of the parties was solemnised at Chandanpura on 06.12.2020 according to Hindu rites. There is no child from the marriage.',
          'That due to differences of temperament the parties have been living separately since 15.01.2025, that is, for more than one year, and have not been able to live together.',
          'That efforts of the families to bring them together have failed. The parties have mutually agreed that the marriage should be dissolved.',
          'That all claims have been settled on these terms:',
        ])
        .part(
          grid(30, 160, [52, 108], null, [
            ['Permanent alimony', '₹8,00,000: half at the first motion and half at the second motion'],
            ['Stridhan and jewellery', 'Already returned; nothing remains due'],
            ['Pending cases', 'Both parties shall withdraw all complaints against each other'],
          ], { font: SE, size: 10.5, boldFirst: true, pad: 1.6, style: 'lines' })
        )
        .list(['That the consent of neither party has been obtained by force, fraud or undue influence, and there is no collusion between them.'], { from: 5 })
        .p('It is, therefore, prayed that the marriage between the parties be dissolved by a decree of divorce by mutual consent.')
        .part(signRow(20, 170, [['PETITIONER NO. 1', 'through Adv. Karan Bedi'], ['PETITIONER NO. 2', 'through Adv. Simran Gill']], 10.5, 14))
        .p('Verification: Verified at Chandanpura on 17.03.2027 that the contents of paras 1 to 5 are true to our knowledge and nothing has been concealed.', { size: 10.5 });
      return make('a4', 'Mutual divorce petition', a.fit(16, 283));
    },
  },
  {
    id: 'pro-case-file-cover',
    label: 'Case file cover',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Front sheet for the client’s folder: big case number, contacts and next dates',
    tags: ['file cover', 'folder', 'chamber file', 'case file', 'brief'],
    build: () =>
      make('a4', 'Case file cover', [
        box(10, 10, 190, 277, 1),
        fill(10, 10, 24, 277),
        t('SHARMA  vs  CITY BUILDERS', -87, 138, 220, 20, { ...B, ...C, color: WHITE, rot: 270, letterSpacing: 0.06, h: 9 }),
        tx('CASE FILE', 42, 18, 90, 13, { ...B, letterSpacing: 0.25 }),
        tx('File no. 2027 / 036', 130, 18, 62, 13, { ...R, font: 'mono', bold: true }),
        hline(42, 27, 150, 1.4),
        tx('CASE NUMBER', 42, 33, 100, 10, { ...B, letterSpacing: 0.15 }),
        tx('C.S. 236 / 2027', 42, 38, 150, 40, { ...B, letterSpacing: -0.01 }),
        tx('Civil Judge (Senior Division), Ramnagari  ·  Court Room 11', 42, 57, 150, 12),
        ...grid(42, 150, [38, 112], null, [
          ['Client', 'Shri Om Prakash Sharma (Plaintiff)'],
          ['Phone', '98765 43210'],
          ['Opposite party', 'M/s City Builders, Ramnagari'],
          ['Their counsel', 'Adv. ____________________'],
          ['Nature of case', 'Specific performance, flat booking'],
          ['Limitation up to', '____ / ____ / 20____'],
        ], { size: 11.5, boldFirst: true, pad: 2.3 }).els(70),
        tx('NEXT DATES', 42, 133, 100, 12, { ...B, letterSpacing: 0.15 }),
        ...grid(42, 150, [30, 54, 66], ['Date', 'Stage', 'Work to do'], [['14.07.2027', 'First hearing', 'File process fee'], ...Array.from({ length: 9 }, () => ['', '', ''])], { size: 11, minH: 9.6 }).els(140),
        tx('ORIGINALS KEPT INSIDE', 42, 250, 100, 10, { ...B, letterSpacing: 0.15 }),
        ...['Agreement', 'Receipts', 'Photos', 'ID proof'].flatMap((l, i) => [box(42 + i * 38, 257, 5, 5, 0.5), tx(l, 50 + i * 38, 257, 29, 11)]),
        hline(42, 268, 150, 0.4),
        tx('Adv. Rakesh Dagar  ·  Chamber 19, District Courts, Ramnagari  ·  98765 43210', 42, 272, 150, 10.5, C),
      ]),
  },
  {
    id: 'pro-court-day-sheet',
    label: 'Court day sheet',
    category: 'Legal',
    audience: ['advocate'],
    premium: true,
    presetId: 'a5',
    blurb: 'Pocket cause list for the day: item number, court room, case and result',
    tags: ['cause list', 'daily board', 'diary', 'aaj ki peshi', 'court room'],
    build: () =>
      make('a5', 'Court day sheet', [
        rbox(8, 8, 30, 32, 3, 1.2),
        tx('WED', 8, 11, 30, 11, { ...B, ...C, letterSpacing: 0.2 }),
        tx('12', 8, 15.5, 30, 38, { ...B, ...C }),
        tx('May 2027', 8, 32, 30, 10, C),
        tx('TODAY IN COURT', 44, 10, 96, 20, B),
        tx('District Courts, Sector 12  ·  Adv. ______________', 44, 20, 96, 10.5),
        tx('First call 10:00 am', 44, 31, 46, 12, B),
        tx('Cases today:  3', 92, 31, 48, 12, { ...B, ...R }),
        ...grid(8, 132, [15, 15, 54, 24, 24], ['Court', 'Item', 'Case and purpose', 'Result', 'Next date'], [
          ['11', '4', 'Sharma vs City Builders\nFirst hearing', '', ''],
          ['7', '19', 'State vs Irfan\nCharge', '', ''],
          ['23', '32', 'Gupta vs Gupta\nEvidence of PW-1', '', ''],
          ...Array.from({ length: 5 }, () => ['', '', '', '', '']),
        ], { size: 10, style: 'solid', align: ['center', 'center', 'left', 'left', 'center'], minH: 12.4, pad: 1 }).els(44),
        tx('CARRY TODAY', 8, 162, 60, 10, { ...B, letterSpacing: 0.1 }),
        ...['Brief files', 'Gown and band', 'Court fee stamps', 'Witness summons', 'Photocopies', 'Diary'].flatMap((l, i) => [box(8 + (i % 3) * 45, 168 + Math.floor(i / 3) * 8, 4.5, 4.5, 0.5), tx(l, 15 + (i % 3) * 45, 168 + Math.floor(i / 3) * 8, 37, 10)]),
        hline(8, 185, 132, 0.4),
        tx('Call the clients about the new date before 6 pm:', 8, 188, 132, 10.5, B),
        hline(8, 201, 132, 0.35),
      ]),
  },
];

