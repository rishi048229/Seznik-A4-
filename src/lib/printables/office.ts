import { amountInWords, money, rupees, upiLink } from '@/lib/bills/gst';
import { escapeHtml, pageCss, printableBox, wrapPrintHtml } from '@/lib/documents/html';
import { qrSvg } from '@/lib/printables/codes';
import { signatureSvg } from '@/lib/signature-svg';

/* Office forms: rent receipts, salary slips, certificates and visiting cards. Black only. */

/** Printable area of A4 with 8 mm margins, from the shared A4 page system. */
const { width: PAGE_W, height: PAGE_H } = printableBox();

const e = (value: string) => escapeHtml(value.trim());

const BASE_CSS = `
  ${pageCss()}
  html, body { padding: 0; margin: 0; }
  body { font-family: system-ui, "Noto Sans Devanagari", sans-serif; color: #000; line-height: 1.35; }
  .page { width: ${PAGE_W}mm; height: ${PAGE_H}mm; box-sizing: border-box; position: relative; overflow: hidden; page-break-after: always; break-after: page; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  table { border-collapse: collapse; width: 100%; }
`;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-01" → "January 2026". */
export function monthLabel(month: string) {
  const [y, m] = month.split('-').map(Number);
  if (!y || !m) return month;
  return `${MONTHS[m - 1]} ${y}`;
}

/** This month as "2026-01". */
export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/** "2026-01" moved by a number of months. */
export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split('-').map(Number);
  const index = y * 12 + (m - 1) + by;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** Every month from start to end, inclusive ("2026-01" … "2026-03"); at most 24. */
export function monthRange(start: string, end: string) {
  const [y1, m1] = start.split('-').map(Number);
  const [y2, m2] = (end || start).split('-').map(Number);
  if (!y1 || !m1) return [];
  const out: string[] = [];
  let y = y1;
  let m = m1;
  const lastY = y2 || y1;
  const lastM = m2 || m1;
  while ((y < lastY || (y === lastY && m <= lastM)) && out.length < 24) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out.length ? out : [`${y1}-${String(m1).padStart(2, '0')}`];
}

function lastDayOf(month: string) {
  const [y, m] = month.split('-').map(Number);
  const day = new Date(y, m, 0).getDate();
  return `${String(day).padStart(2, '0')} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
}

/* Rent receipts */

export type RentTemplate = 'classic' | 'modern' | 'minimal' | 'boxed' | 'elegant' | 'counterfoil';
export const RENT_TEMPLATES: RentTemplate[] = ['classic', 'modern', 'minimal', 'boxed', 'elegant', 'counterfoil'];

export type RentReceiptInput = {
  tenant: string;
  landlord: string;
  landlordPan: string;
  address: string;
  rent: number;
  start: string;
  end: string;
  mode: 'Cash' | 'UPI' | 'Bank transfer' | 'Cheque';
  perPage: 2 | 3;
  stampBox: boolean;
  signature?: string[];
  template?: RentTemplate;
};

const BLANK = '________________';

export function rentReceiptHtml(input: RentReceiptInput) {
  const template = input.template ?? 'classic';
  const months = monthRange(input.start, input.end);
  const sigWidth = template === 'counterfoil' ? 30 : 34;
  const sig = input.signature?.length ? signatureSvg(input.signature, sigWidth) : '<div style="height:12mm"></div>';
  const height = input.perPage === 3 ? 90 : 135;
  const tenant = e(input.tenant) || BLANK;
  const address = e(input.address) || BLANK;
  const landlord = e(input.landlord) || BLANK;
  const pan = input.landlordPan.trim() ? e(input.landlordPan.toUpperCase()) : '';
  const amount = rupees(input.rent);
  const words = escapeHtml(amountInWords(input.rent));
  const mode = escapeHtml(input.mode);
  const stamp = input.stampBox ? '<div class="stamp">Revenue<br/>stamp</div>' : '';
  const signBlock = `<div class="rright">${stamp}<div class="sign">${sig}<div class="line">Signature of landlord</div></div></div>`;
  const landlordBlock = `<div><div>Landlord: <b>${landlord}</b></div>${pan ? `<div>PAN: <b>${pan}</b></div>` : ''}</div>`;
  const foot = `<div class="rfoot">${landlordBlock}${signBlock}</div>`;

  const receipts = months.map((month, index) => {
    const no = index + 1;
    const date = escapeHtml(lastDayOf(month));
    const forMonth = escapeHtml(monthLabel(month));
    const sentence = `Received with thanks from <b>${tenant}</b> a sum of <b>${amount}</b> (<i>${words}</i>) by <b>${mode}</b> towards the rent for the month of <b>${forMonth}</b> for the premises at <b>${address}</b>.`;
    const style = `height:${height}mm`;
    switch (template) {
      case 'modern':
        return `<div class="receipt" style="${style}">
          <div class="mhead"><span class="rtitle">RENT RECEIPT</span><span>No. ${no} · ${date}</span></div>
          <div class="mbody">
            <p>Received with thanks from <b>${tenant}</b> by <b>${mode}</b> towards the rent for <b>${forMonth}</b> for the premises at <b>${address}</b>.</p>
            <div class="amt"><div class="lbl">AMOUNT</div><div class="v">${amount}</div><div class="w">${words}</div></div>
          </div>
          ${foot}
        </div>`;
      case 'minimal':
        return `<div class="receipt" style="${style}">
          <div class="nhead"><span class="cap">Rent receipt</span><span>No. ${no}</span><span>${date}</span></div>
          <div class="big">${amount}</div>
          <p>${sentence}</p>
          ${foot}
        </div>`;
      case 'boxed':
        return `<div class="receipt" style="${style}">
          <div class="btitle">RENT RECEIPT</div>
          <table class="form">
            <tr><th>Receipt no.</th><td>${no}</td><th>Date</th><td>${date}</td></tr>
            <tr><th>Received from</th><td colspan="3"><b>${tenant}</b></td></tr>
            <tr><th>Amount</th><td><b>${amount}</b></td><th>Paid by</th><td>${mode}</td></tr>
            <tr><th>In words</th><td colspan="3"><i>${words}</i></td></tr>
            <tr><th>Rent for</th><td><b>${forMonth}</b></td><th>Landlord PAN</th><td>${pan || '–'}</td></tr>
            <tr><th>Premises</th><td colspan="3">${address}</td></tr>
          </table>
          <div class="rfoot"><div>Landlord: <b>${landlord}</b></div>${signBlock}</div>
        </div>`;
      case 'elegant':
        return `<div class="receipt" style="${style}"><div class="einner">
          <div class="etitle"><span>Rent Receipt</span></div>
          <div class="emeta">No. ${no} &nbsp;·&nbsp; ${date}</div>
          <p>${sentence}</p>
          ${foot}
        </div></div>`;
      case 'counterfoil':
        return `<div class="receipt" style="${style}">
          <div class="stub">
            <div class="stitle">COUNTERFOIL</div>
            <div>No. <b>${no}</b></div>
            <div>${date}</div>
            <div class="sk">Rent for</div><div><b>${forMonth}</b></div>
            <div class="sk">From</div><div><b>${tenant}</b></div>
            <div class="sk">Amount</div><div class="samt">${amount}</div>
            <div>${mode}</div>
          </div>
          <div class="main">
            <div class="rhead"><span class="rtitle">RENT RECEIPT</span><span>No. ${no} · ${date}</span></div>
            <p>${sentence}</p>
            ${foot}
          </div>
        </div>`;
      default:
        return `<div class="receipt" style="${style}">
          <div class="rhead"><span class="rtitle">RENT RECEIPT</span><span>No. ${no} · ${date}</span></div>
          <p>${sentence}</p>
          ${foot}
        </div>`;
    }
  });
  const pages: string[] = [];
  for (let i = 0; i < receipts.length; i += input.perPage) {
    pages.push(`<div class="page t-${template}">${receipts.slice(i, i + input.perPage).join('')}</div>`);
  }
  return wrapPrintHtml(pages.join(''), `${BASE_CSS}${RENT_CSS}`);
}

const RENT_CSS = `
  body { font-size: 11pt; }
  .receipt { box-sizing: border-box; border: 0.5mm solid #000; padding: 6mm 8mm; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; }
  .receipt + .receipt { border-top: 0.5mm dashed #000; }
  .rhead { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 0.4mm solid #000; padding-bottom: 1.5mm; }
  .rtitle { font-weight: 900; font-size: 14pt; letter-spacing: 1.5pt; }
  p { margin: 3mm 0; line-height: 1.6; }
  .rfoot { display: flex; justify-content: space-between; align-items: flex-end; gap: 6mm; }
  .rright { display: flex; align-items: flex-end; gap: 6mm; }
  .stamp { width: 20mm; height: 22mm; border: 0.4mm dashed #000; font-size: 8pt; display: flex; align-items: center; justify-content: center; text-align: center; flex: none; }
  .sign { width: 55mm; text-align: center; }
  .sign .line { border-top: 0.4mm solid #000; padding-top: 1mm; font-size: 9pt; }

  /* Modern: black header strip and an amount panel. */
  .t-modern .receipt { padding: 0; border-width: 0.6mm; }
  .t-modern .receipt + .receipt { border-top: 0.6mm solid #000; margin-top: 4mm; }
  .t-modern .mhead { display: flex; justify-content: space-between; align-items: center; background: #000; color: #fff; padding: 2.2mm 6mm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .t-modern .mbody { display: flex; gap: 6mm; padding: 0 6mm; align-items: center; }
  .t-modern .mbody p { flex: 1; }
  .t-modern .amt { width: 54mm; border: 0.6mm solid #000; padding: 2mm 3mm; flex: none; }
  .t-modern .amt .lbl { font-size: 7.5pt; font-weight: 800; letter-spacing: 1.2pt; }
  .t-modern .amt .v { font-size: 17pt; font-weight: 900; }
  .t-modern .amt .w { font-size: 7.5pt; font-style: italic; line-height: 1.3; }
  .t-modern .rfoot { padding: 0 6mm 4mm; }

  /* Minimal: hairlines only, big amount. */
  .t-minimal .receipt { border: none; border-bottom: 0.3mm dashed #000; padding: 5mm 4mm; }
  .t-minimal .receipt + .receipt { border-top: none; }
  .t-minimal .nhead { display: flex; gap: 6mm; font-size: 9pt; border-bottom: 0.25mm solid #000; padding-bottom: 1.2mm; }
  .t-minimal .nhead .cap { font-weight: 800; text-transform: uppercase; letter-spacing: 2pt; flex: 1; }
  .t-minimal .big { font-size: 20pt; font-weight: 300; margin-top: 2mm; }
  .t-minimal p { margin: 1mm 0 2mm; font-size: 10pt; }
  .t-minimal .stamp { border-width: 0.25mm; }
  .t-minimal .sign .line { border-top-width: 0.25mm; }

  /* Boxed: a filled-in form grid. */
  .t-boxed .receipt { padding: 4mm 6mm; border-width: 0.7mm; }
  .t-boxed .receipt + .receipt { margin-top: 0; border-top: 0.5mm dashed #000; }
  .t-boxed .btitle { text-align: center; font-weight: 900; letter-spacing: 3pt; font-size: 12.5pt; border: 0.5mm solid #000; align-self: center; padding: 0.6mm 6mm; }
  .t-boxed .form { table-layout: fixed; }
  .t-boxed .form th, .t-boxed .form td { border: 0.35mm solid #000; padding: 1mm 2mm; font-size: 9.5pt; vertical-align: top; }
  .t-boxed .form th { width: 28mm; text-align: left; font-size: 8pt; text-transform: uppercase; letter-spacing: 0.4pt; }

  /* Elegant: serif, double frame, centred title. */
  .t-elegant { font-family: Georgia, "Noto Serif", "Times New Roman", serif; }
  .t-elegant .receipt { border: 1.4mm double #000; padding: 1.4mm; }
  .t-elegant .receipt + .receipt { border-top: 1.4mm double #000; margin-top: 3mm; }
  .t-elegant .einner { height: 100%; box-sizing: border-box; border: 0.25mm solid #000; padding: 4mm 7mm; display: flex; flex-direction: column; justify-content: space-between; }
  .t-elegant .etitle { display: flex; align-items: center; gap: 4mm; font-style: italic; font-size: 16pt; }
  .t-elegant .etitle::before, .t-elegant .etitle::after { content: ''; flex: 1; border-top: 0.3mm solid #000; }
  .t-elegant .emeta { text-align: center; font-size: 9pt; letter-spacing: 1pt; }
  .t-elegant p { text-align: center; margin: 2mm 0; }

  /* Counterfoil: a stub the landlord keeps, like a receipt book. */
  .t-counterfoil .receipt { flex-direction: row; padding: 0; }
  .t-counterfoil .stub { width: 44mm; flex: none; border-right: 0.5mm dashed #000; padding: 4mm 3mm; font-size: 8.5pt; line-height: 1.3; display: flex; flex-direction: column; gap: 0.4mm; overflow: hidden; }
  .t-counterfoil .stitle { font-weight: 900; letter-spacing: 1pt; border-bottom: 0.4mm solid #000; padding-bottom: 1mm; margin-bottom: 1mm; }
  .t-counterfoil .sk { font-size: 7pt; text-transform: uppercase; letter-spacing: 0.6pt; margin-top: 1mm; }
  .t-counterfoil .samt { font-size: 12pt; font-weight: 900; }
  .t-counterfoil .main { flex: 1; padding: 4mm 6mm; display: flex; flex-direction: column; justify-content: space-between; min-width: 0; }
  .t-counterfoil p { font-size: 10pt; line-height: 1.5; }
  .t-counterfoil .sign { width: 46mm; }
  .t-counterfoil .stamp { width: 17mm; height: 19mm; }
`;

/* Salary slip */

export type SlipRow = { label: string; amount: number };

export type SlipTemplate = 'classic' | 'modern' | 'minimal' | 'boxed' | 'elegant' | 'twin';
export const SLIP_TEMPLATES: SlipTemplate[] = ['classic', 'modern', 'minimal', 'boxed', 'elegant', 'twin'];

export type SalarySlipInput = {
  company: string;
  companyAddress: string;
  month: string;
  employee: string;
  employeeId: string;
  designation: string;
  department: string;
  pan: string;
  bank: string;
  daysPaid: string;
  earnings: SlipRow[];
  deductions: SlipRow[];
  signature?: string[];
  template?: SlipTemplate;
};

export const DEFAULT_EARNINGS = ['Basic', 'HRA', 'Conveyance', 'Special allowance', 'Other'];
export const DEFAULT_DEDUCTIONS = ['Provident fund (PF)', 'ESI', 'Professional tax', 'TDS', 'Advance'];

export function salarySlipHtml(input: SalarySlipInput) {
  const template = input.template ?? 'classic';
  const earn = input.earnings.filter((row) => row.label.trim() && row.amount > 0);
  const ded = input.deductions.filter((row) => row.label.trim() && row.amount > 0);
  const gross = earn.reduce((sum, row) => sum + row.amount, 0);
  const totalDed = ded.reduce((sum, row) => sum + row.amount, 0);
  const net = gross - totalDed;
  const rows = Math.max(earn.length, ded.length, 1);
  const lines = Array.from({ length: rows }, (_, i) => {
    const a = earn[i];
    const b = ded[i];
    return `<tr><td>${a ? e(a.label) : ''}</td><td class="r">${a ? money(a.amount) : ''}</td><td>${b ? e(b.label) : ''}</td><td class="r">${b ? money(b.amount) : ''}</td></tr>`;
  }).join('');
  const info: [string, string][] = [
    ['Employee', input.employee],
    ['Employee ID', input.employeeId],
    ['Designation', input.designation],
    ['Department', input.department],
    ['PAN', input.pan.toUpperCase()],
    ['Bank A/c', input.bank],
    ['Days paid', input.daysPaid],
  ];
  const infoRows = info.filter(([, v]) => v.trim());
  const half = Math.ceil(infoRows.length / 2);
  const infoHtml = Array.from({ length: half }, (_, i) => {
    const a = infoRows[i];
    const b = infoRows[i + half];
    return `<tr><td class="k">${a[0]}</td><td>${e(a[1])}</td>${b ? `<td class="k">${b[0]}</td><td>${e(b[1])}</td>` : '<td></td><td></td>'}</tr>`;
  }).join('');
  const twin = template === 'twin';
  const sig = input.signature?.length ? signatureSvg(input.signature, twin ? 28 : 36) : `<div style="height:${twin ? 9 : 14}mm"></div>`;
  const company = e(input.company) || 'Company name';
  const address = input.companyAddress.trim() ? e(input.companyAddress).replaceAll('\n', ', ') : '';
  const monthText = escapeHtml(monthLabel(input.month).toUpperCase());
  const netText = rupees(net);
  const words = escapeHtml(amountInWords(Math.max(0, net)));
  const foot = (note = 'This is a computer generated salary slip.') =>
    `<div class="foot"><div class="note">${note}</div><div class="sign">${sig}<div class="line">Authorised signatory</div></div></div>`;
  const moneyTable = `<table class="money">
    <thead><tr><th>Earnings</th><th class="r">Amount (₹)</th><th>Deductions</th><th class="r">Amount (₹)</th></tr></thead>
    <tbody>${lines}</tbody>
    <tfoot><tr><td><b>Gross earnings</b></td><td class="r"><b>${money(gross)}</b></td><td><b>Total deductions</b></td><td class="r"><b>${money(totalDed)}</b></td></tr></tfoot>
  </table>`;

  const classicSlip = (copy?: string) => `<div class="slip">
    <div class="co">${company}</div>
    ${address ? `<div class="center">${address}</div>` : ''}
    <div class="bar">SALARY SLIP · ${monthText}${copy ? ` · ${copy}` : ''}</div>
    <table class="info">${infoHtml}</table>
    ${moneyTable}
    <div class="net"><span>NET PAY</span><span>${netText}</span></div>
    <div class="words">${words}</div>
    ${foot(copy ? 'Computer generated. Cut along the dashed line.' : undefined)}
  </div>`;

  let body: string;
  if (template === 'modern') {
    const col = (title: string, list: SlipRow[], total: number, totalLabel: string) =>
      `<table class="col"><thead><tr><th>${title}</th><th class="r">₹</th></tr></thead><tbody>${
        list.length ? list.map((row) => `<tr><td>${e(row.label)}</td><td class="r">${money(row.amount)}</td></tr>`).join('') : '<tr><td>–</td><td></td></tr>'
      }</tbody><tfoot><tr><td>${totalLabel}</td><td class="r">${money(total)}</td></tr></tfoot></table>`;
    body = `<div class="slip">
      <div class="mhead">
        <div><div class="co">${company}</div>${address ? `<div>${address}</div>` : ''}</div>
        <div class="ptitle"><div class="pt">PAYSLIP</div><div>${monthText}</div></div>
      </div>
      <table class="info">${infoHtml}</table>
      <div class="two">${col('Earnings', earn, gross, 'Gross earnings')}${col('Deductions', ded, totalDed, 'Total deductions')}</div>
      <div class="net"><span>NET PAY</span><span>${netText}</span></div>
      <div class="words">${words}</div>
      ${foot()}
    </div>`;
  } else if (twin) {
    body = `<div class="half">${classicSlip('EMPLOYEE COPY')}</div><div class="cut">cut here</div><div class="half">${classicSlip('OFFICE COPY')}</div>`;
  } else {
    body = classicSlip();
  }

  // One slip flows onto a second page when it holds more than fits; the twin halves are fixed.
  return wrapPrintHtml(`<div class="page t-${template}${twin ? '' : ' flow'}">${body}</div>`, `${BASE_CSS}${SLIP_CSS}`);
}

const SLIP_CSS = `
  body { font-size: 10.5pt; }
  .page.flow { height: auto; overflow: visible; }
  .slip { border: 0.6mm solid #000; padding: 8mm; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
  .money tr, .net, .words, .foot { break-inside: avoid; }
  .co { text-align: center; font-size: 18pt; font-weight: 900; }
  .center { text-align: center; }
  .bar { margin: 4mm -8mm; background: #000; color: #fff; text-align: center; font-weight: 800; letter-spacing: 1.5pt; padding: 2mm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td, th { border: none; padding: 1.2mm 1.6mm; text-align: left; vertical-align: top; }
  .info td.k { font-weight: 700; width: 30mm; }
  .money { margin-top: 4mm; border: 0.5mm solid #000; }
  .money th { border-bottom: 0.5mm solid #000; text-transform: uppercase; font-size: 9pt; }
  .money th:nth-child(2), .money td:nth-child(2) { border-right: 0.5mm solid #000; }
  .money tfoot td { border-top: 0.5mm solid #000; }
  .r { text-align: right; white-space: nowrap; }
  .net { display: flex; justify-content: space-between; border: 0.8mm solid #000; margin-top: 4mm; padding: 3mm 4mm; font-size: 15pt; font-weight: 900; }
  .words { margin-top: 2mm; font-style: italic; }
  .foot { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 14mm; }
  .note { font-size: 8.5pt; }
  .sign { width: 60mm; text-align: center; }
  .sign .line { border-top: 0.4mm solid #000; padding-top: 1mm; }

  /* Modern: left-aligned header, separate earning/deduction columns, black net bar. */
  .t-modern .slip { border: none; padding: 4mm 2mm; }
  .t-modern .mhead { display: flex; justify-content: space-between; align-items: flex-end; gap: 6mm; border-bottom: 1.6mm solid #000; padding-bottom: 3mm; margin-bottom: 4mm; }
  .t-modern .co { text-align: left; font-size: 20pt; line-height: 1.1; }
  .t-modern .ptitle { text-align: right; font-weight: 700; letter-spacing: 1pt; }
  .t-modern .pt { font-size: 24pt; font-weight: 900; letter-spacing: 4pt; line-height: 1; }
  .t-modern .info td { border-bottom: 0.25mm solid #000; }
  .t-modern .info td.k { font-size: 8pt; text-transform: uppercase; letter-spacing: 0.6pt; }
  .t-modern .two { display: flex; gap: 6mm; margin-top: 5mm; align-items: flex-start; }
  .t-modern .col th { background: #000; color: #fff; text-transform: uppercase; font-size: 8.5pt; letter-spacing: 0.8pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .t-modern .col td { border-bottom: 0.25mm solid #000; }
  .t-modern .col tfoot td { border-top: 0.6mm solid #000; border-bottom: none; font-weight: 800; }
  .t-modern .net { background: #000; color: #fff; border: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

  /* Minimal: no frame, light rules. */
  .t-minimal .slip { border: none; padding: 4mm 2mm; }
  .t-minimal .co { font-weight: 700; letter-spacing: 1pt; }
  .t-minimal .bar { margin: 4mm 0; background: none; color: #000; border-top: 0.25mm solid #000; border-bottom: 0.25mm solid #000; font-weight: 600; letter-spacing: 3pt; font-size: 9.5pt; padding: 1.5mm; }
  .t-minimal .money { border: none; }
  .t-minimal .money th { border-bottom: 0.25mm solid #000; font-weight: 600; letter-spacing: 1pt; }
  .t-minimal .money th:nth-child(2), .t-minimal .money td:nth-child(2) { border-right: none; padding-right: 8mm; }
  .t-minimal .money tfoot td { border-top: 0.25mm solid #000; }
  .t-minimal .net { border: none; border-top: 0.25mm solid #000; border-bottom: 1.2mm double #000; padding: 2.5mm 1.6mm; font-weight: 700; }
  .t-minimal .sign .line { border-top-width: 0.25mm; }

  /* Boxed: every cell ruled, like a printed register. */
  .t-boxed .slip { border-width: 0.8mm; padding: 6mm; }
  .t-boxed .bar { margin: 4mm 0 0; }
  .t-boxed .info { border: 0.4mm solid #000; border-top: none; }
  .t-boxed .info td { border: 0.3mm solid #000; }
  .t-boxed .money { margin-top: 0; border-width: 0.4mm; border-top: none; }
  .t-boxed .money th, .t-boxed .money td { border: 0.3mm solid #000; }
  .t-boxed .money tfoot td { border-top: 0.6mm solid #000; }
  .t-boxed .net { margin-top: 0; border-width: 0.6mm; border-top: none; }
  .t-boxed .words { border: 0.3mm solid #000; border-top: none; margin-top: 0; padding: 1.5mm 4mm; }

  /* Elegant: serif, double rules, centred. */
  .t-elegant { font-family: Georgia, "Noto Serif", "Times New Roman", serif; }
  .t-elegant .slip { border: 1.6mm double #000; padding: 9mm 10mm; }
  .t-elegant .co { font-weight: 700; font-size: 20pt; letter-spacing: 2pt; font-variant: small-caps; }
  .t-elegant .bar { margin: 4mm 0; background: none; color: #000; font-style: italic; font-weight: 400; letter-spacing: 1pt; border-top: 1.2mm double #000; border-bottom: 1.2mm double #000; font-size: 12pt; }
  .t-elegant .money { border: none; border-top: 0.3mm solid #000; border-bottom: 0.3mm solid #000; }
  .t-elegant .money th { font-variant: small-caps; text-transform: none; font-size: 10.5pt; border-bottom: 0.3mm solid #000; }
  .t-elegant .money th:nth-child(2), .t-elegant .money td:nth-child(2) { border-right: 0.3mm solid #000; }
  .t-elegant .money tfoot td { border-top: 0.3mm solid #000; }
  .t-elegant .net { border: 1.2mm double #000; font-weight: 700; font-variant: small-caps; }
  .t-elegant .sign .line { border-top-width: 0.3mm; font-style: italic; }

  /* Twin: an employee copy and an office copy, cut in half. */
  .t-twin { display: flex; flex-direction: column; }
  .t-twin .half { height: 136mm; overflow: hidden; }
  .t-twin .cut { border-top: 0.4mm dashed #000; text-align: center; font-size: 7pt; letter-spacing: 2pt; text-transform: uppercase; height: ${PAGE_H - 2 * 136}mm; line-height: 4mm; }
  .t-twin { font-size: 8.5pt; }
  .t-twin .slip { height: 100%; box-sizing: border-box; padding: 4mm 6mm; }
  .t-twin .co { font-size: 13pt; }
  .t-twin .bar { margin: 2mm -6mm; padding: 1.2mm; font-size: 8.5pt; }
  .t-twin td, .t-twin th { padding: 0.6mm 1.4mm; }
  .t-twin .money { margin-top: 2mm; }
  .t-twin .money th { font-size: 7.5pt; }
  .t-twin .net { margin-top: 2mm; padding: 1.6mm 3mm; font-size: 11.5pt; }
  .t-twin .words { margin-top: 1mm; }
  .t-twin .foot { margin-top: 3mm; }
  .t-twin .note { font-size: 7pt; }
  .t-twin .sign { width: 48mm; font-size: 8pt; }
`;

/* Certificate */

export const CERTIFICATE_TITLES = ['Appreciation', 'Participation', 'Achievement', 'Completion', 'Excellence', 'Merit'] as const;

export type CertificateTemplate = 'classic' | 'ornate' | 'royal' | 'modern' | 'corners' | 'minimal';
export const CERTIFICATE_TEMPLATES: CertificateTemplate[] = ['classic', 'ornate', 'royal', 'modern', 'corners', 'minimal'];

export type CertificateInput = {
  title: string;
  recipient: string;
  forText: string;
  date: string;
  issuer: string;
  leftSigner: string;
  rightSigner: string;
  signature?: string[];
  template?: CertificateTemplate;
};

/** Landscape canvas size in mm (the page turned a quarter). */
const LW = PAGE_H;
const LH = PAGE_W;
const r1 = (v: number) => Math.round(v * 100) / 100;

function frameSvg(inner: string) {
  return `<svg class="art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LW} ${LH}" width="${LW}mm" height="${LH}mm">${inner}</svg>`;
}

/** Double rule with a band of diamonds and dots, plus round corner rosettes. */
function ornateFrame() {
  const parts: string[] = [
    `<rect x="4" y="4" width="${LW - 8}" height="${LH - 8}" fill="none" stroke="#000" stroke-width="1.3"/>`,
    `<rect x="6.5" y="6.5" width="${LW - 13}" height="${LH - 13}" fill="none" stroke="#000" stroke-width="0.35"/>`,
    `<rect x="14.5" y="14.5" width="${LW - 29}" height="${LH - 29}" fill="none" stroke="#000" stroke-width="0.35"/>`,
    `<rect x="16.5" y="16.5" width="${LW - 33}" height="${LH - 33}" fill="none" stroke="#000" stroke-width="0.9"/>`,
  ];
  const band = 10.5;
  const diamond = (x: number, y: number) => `<path d="M${r1(x)} ${r1(y - 2.2)} L${r1(x + 2.2)} ${r1(y)} L${r1(x)} ${r1(y + 2.2)} L${r1(x - 2.2)} ${r1(y)} Z" fill="#000"/>`;
  const dot = (x: number, y: number) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="0.7" fill="#000"/>`;
  const step = 6;
  for (let x = 24, i = 0; x <= LW - 24; x += step, i += 1) {
    parts.push(i % 2 ? dot(x, band) + dot(x, LH - band) : diamond(x, band) + diamond(x, LH - band));
  }
  for (let y = 24, i = 0; y <= LH - 24; y += step, i += 1) {
    parts.push(i % 2 ? dot(band, y) + dot(LW - band, y) : diamond(band, y) + diamond(LW - band, y));
  }
  for (const [cx, cy] of [
    [band, band],
    [LW - band, band],
    [band, LH - band],
    [LW - band, LH - band],
  ]) {
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="6.5" fill="#fff" stroke="#000" stroke-width="0.9"/><circle cx="${cx}" cy="${cy}" r="4.4" fill="none" stroke="#000" stroke-width="0.35"/><circle cx="${cx}" cy="${cy}" r="2.2" fill="#000"/>`
    );
  }
  return frameSvg(parts.join(''));
}

/** Scalloped edge and a heavy rule. */
function royalFrame() {
  const parts: string[] = [
    `<rect x="9" y="9" width="${LW - 18}" height="${LH - 18}" fill="none" stroke="#000" stroke-width="2.2"/>`,
    `<rect x="12.5" y="12.5" width="${LW - 25}" height="${LH - 25}" fill="none" stroke="#000" stroke-width="0.4"/>`,
  ];
  const r = 2.5;
  const arcs: string[] = [];
  for (let x = 9; x < LW - 9 - 0.1; x += r * 2) {
    arcs.push(`M${r1(x)} 9 A${r} ${r} 0 0 1 ${r1(x + 2 * r)} 9`);
    arcs.push(`M${r1(x)} ${LH - 9} A${r} ${r} 0 0 0 ${r1(x + 2 * r)} ${LH - 9}`);
  }
  for (let y = 9; y < LH - 9 - 0.1; y += r * 2) {
    arcs.push(`M9 ${r1(y)} A${r} ${r} 0 0 0 9 ${r1(y + 2 * r)}`);
    arcs.push(`M${LW - 9} ${r1(y)} A${r} ${r} 0 0 1 ${LW - 9} ${r1(y + 2 * r)}`);
  }
  // The arcs bulge outward from the heavy rule.
  parts.push(`<path d="${arcs.join(' ')}" fill="none" stroke="#000" stroke-width="0.6"/>`);
  for (const [cx, cy] of [
    [9, 9],
    [LW - 9, 9],
    [9, LH - 9],
    [LW - 9, LH - 9],
  ]) {
    parts.push(`<rect x="${cx - 4}" y="${cy - 4}" width="8" height="8" fill="#000" transform="rotate(45 ${cx} ${cy})"/>`);
  }
  return frameSvg(parts.join(''));
}

/** Solid black triangles in two corners, outlines in the other two. */
function cornersFrame() {
  const leg = 58;
  return frameSvg(`
    <rect x="7" y="7" width="${LW - 14}" height="${LH - 14}" fill="none" stroke="#000" stroke-width="0.5"/>
    <path d="M0 0 H${leg} L0 ${leg} Z" fill="#000"/>
    <path d="M${LW} ${LH} H${LW - leg} L${LW} ${LH - leg} Z" fill="#000"/>
    <path d="M${LW} 0 H${LW - leg * 0.6} L${LW} ${leg * 0.6} Z" fill="none" stroke="#000" stroke-width="0.8"/>
    <path d="M0 ${LH} H${leg * 0.6} L0 ${LH - leg * 0.6} Z" fill="none" stroke="#000" stroke-width="0.8"/>
    <path d="M${leg + 6} 0 L0 ${leg + 6}" stroke="#000" stroke-width="0.5"/>
    <path d="M${LW - leg - 6} ${LH} L${LW} ${LH - leg - 6}" stroke="#000" stroke-width="0.5"/>`);
}

/** A starburst seal; with ribbons for the royal look. */
function rosette(size: number, ribbons: boolean) {
  const points: string[] = [];
  const n = 28;
  for (let i = 0; i < n * 2; i += 1) {
    const a = (Math.PI * i) / n;
    const rad = i % 2 ? 42 : 50;
    points.push(`${r1(50 + rad * Math.cos(a))},${r1(50 + rad * Math.sin(a))}`);
  }
  const tails = ribbons
    ? `<path d="M34 78 L22 122 L32 114 L40 124 L48 82 Z" fill="#000"/><path d="M66 78 L78 122 L68 114 L60 124 L52 82 Z" fill="#000"/>`
    : '';
  const h = ribbons ? 126 : 100;
  return `<svg class="rosette" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${h}" style="width:${size}mm;height:${r1((size * h) / 100)}mm">${tails}<polygon points="${points.join(' ')}" fill="#000"/><circle cx="50" cy="50" r="34" fill="#fff"/><circle cx="50" cy="50" r="30" fill="none" stroke="#000" stroke-width="1.6"/><path d="M50 30 L55.9 43.9 L70.9 45.3 L59.5 55.2 L62.9 69.9 L50 62.2 L37.1 69.9 L40.5 55.2 L29.1 45.3 L44.1 43.9 Z" fill="#000"/></svg>`;
}

export function certificateHtml(input: CertificateInput) {
  const template = input.template ?? 'classic';
  const sig = input.signature?.length ? signatureSvg(input.signature, 40) : '<div style="height:14mm"></div>';
  const title = e(input.title) || 'Appreciation';
  const left = `<div class="s"><div class="space"></div><div class="line">${e(input.leftSigner) || 'Date'}${input.date.trim() && !input.leftSigner.trim() ? `: ${e(input.date)}` : ''}</div></div>`;
  const right = `<div class="s">${sig}<div class="line">${e(input.rightSigner) || 'Signature'}</div></div>`;
  const seal =
    template === 'ornate' ? rosette(24, false) : template === 'royal' ? rosette(26, true) : template === 'classic' ? '<div class="seal">★</div>' : '<div class="gap"></div>';
  const content = `
    ${input.issuer.trim() ? `<div class="issuer">${e(input.issuer)}</div>` : ''}
    <div class="cert">CERTIFICATE</div>
    <div class="of">of ${title}</div>
    <div class="pre">This certificate is proudly presented to</div>
    <div class="who">${e(input.recipient) || '____________________'}</div>
    ${input.forText.trim() ? `<div class="for">${e(input.forText).replaceAll('\n', '<br/>')}</div>` : ''}
    <div class="signs">${left}${seal}${right}</div>
    ${input.date.trim() && input.leftSigner.trim() ? `<div class="date">${e(input.date)}</div>` : ''}`;

  let inner: string;
  switch (template) {
    case 'ornate':
      inner = `${ornateFrame()}<div class="area">${content}</div>`;
      break;
    case 'royal':
      inner = `${royalFrame()}<div class="area">${content}</div>`;
      break;
    case 'corners':
      inner = `${cornersFrame()}<div class="area">${content}</div>`;
      break;
    case 'modern':
      inner = `<div class="band"><div class="vt">CERTIFICATE</div></div><div class="area">${content}</div>`;
      break;
    case 'minimal':
      inner = `<div class="hair"></div><div class="area">${content}</div>`;
      break;
    default:
      inner = `<div class="frame"><div class="frame2">${content}</div></div>`;
  }
  return wrapPrintHtml(`<div class="page t-${template}"><div class="turn">${inner}</div></div>`, `${BASE_CSS}${CERT_CSS}`);
}

const SERIF = 'Georgia, "Noto Serif", "Times New Roman", serif';

const CERT_CSS = `
  .turn { position: absolute; left: 0; top: 0; width: ${LW}mm; height: ${LH}mm; transform-origin: top left; transform: translateX(${LH}mm) rotate(90deg); }
  .art { position: absolute; left: 0; top: 0; }
  .frame { position: absolute; inset: 4mm; border: 2.2mm double #000; padding: 3mm; }
  .frame2, .area { height: 100%; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 8mm 18mm; }
  .frame2 { border: 0.5mm solid #000; }
  .area { position: absolute; inset: 0; }
  .issuer { font-size: 14pt; font-weight: 700; letter-spacing: 1pt; margin-bottom: 4mm; }
  .cert { font-size: 40pt; font-weight: 900; letter-spacing: 8pt; line-height: 1; }
  .of { font-size: 18pt; font-style: italic; margin-top: 2mm; }
  .pre { margin-top: 9mm; font-size: 12pt; }
  .who { margin-top: 4mm; font-size: 30pt; font-weight: 800; border-bottom: 0.5mm solid #000; padding: 0 10mm 1mm; min-width: 140mm; }
  .for { margin-top: 5mm; font-size: 13pt; max-width: 200mm; line-height: 1.5; }
  .signs { margin-top: 12mm; width: 100%; display: flex; justify-content: space-between; align-items: flex-end; }
  .s { width: 70mm; text-align: center; }
  .s .space { height: 14mm; }
  .s .line { border-top: 0.5mm solid #000; padding-top: 1.5mm; font-weight: 600; }
  .seal { width: 26mm; height: 26mm; border: 1mm double #000; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 22pt; }
  .gap { width: 20mm; }
  .date { margin-top: 3mm; }

  /* Ornate: diamond band frame, serif lettering. */
  .t-ornate .area { padding: 22mm 30mm 20mm; font-family: ${SERIF}; }
  .t-ornate .cert { font-weight: 400; letter-spacing: 10pt; font-size: 36pt; }
  .t-ornate .of { font-size: 22pt; }
  .t-ornate .pre { font-style: italic; margin-top: 6mm; }
  .t-ornate .who { font-weight: 700; font-style: italic; border-bottom-width: 0.3mm; }
  .t-ornate .issuer { font-variant: small-caps; letter-spacing: 2pt; }
  .t-ornate .signs { margin-top: 8mm; }
  .t-ornate .s .line { border-top-width: 0.3mm; font-weight: 400; font-style: italic; }

  /* Royal: scalloped frame, ribbon seal. */
  .t-royal .area { padding: 22mm 30mm 18mm; font-family: ${SERIF}; }
  .t-royal .issuer { font-size: 12pt; letter-spacing: 4pt; text-transform: uppercase; }
  .t-royal .cert { font-size: 44pt; letter-spacing: 12pt; font-weight: 700; }
  .t-royal .of { font-size: 16pt; text-transform: uppercase; letter-spacing: 6pt; font-style: normal; border-top: 0.3mm solid #000; border-bottom: 0.3mm solid #000; padding: 1mm 8mm; margin-top: 3mm; }
  .t-royal .pre { margin-top: 6mm; font-style: italic; }
  .t-royal .who { font-style: italic; font-weight: 700; border-bottom: 1.2mm double #000; }
  .t-royal .signs { margin-top: 6mm; align-items: flex-end; }

  /* Modern: black side band, left-aligned. */
  .t-modern .band { position: absolute; left: 0; top: 0; bottom: 0; width: 58mm; background: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .t-modern .vt { position: absolute; left: 29mm; top: 50%; transform: translate(-50%, -50%) rotate(-90deg); color: #fff; font-size: 34pt; font-weight: 900; letter-spacing: 10pt; white-space: nowrap; }
  .t-modern .area { left: 58mm; align-items: flex-start; text-align: left; padding: 16mm 18mm 14mm 20mm; }
  .t-modern .cert { display: none; }
  .t-modern .issuer { font-size: 11pt; text-transform: uppercase; letter-spacing: 3pt; border-bottom: 1.2mm solid #000; padding-bottom: 2mm; }
  .t-modern .of { font-style: normal; font-weight: 900; font-size: 30pt; text-transform: uppercase; letter-spacing: 2pt; }
  .t-modern .who { font-size: 34pt; min-width: 0; padding: 0 0 1mm; border-bottom-width: 1mm; }
  .t-modern .for { max-width: 170mm; }
  .t-modern .signs { justify-content: flex-start; gap: 16mm; }
  .t-modern .s { width: 62mm; text-align: left; }

  /* Corners: geometric black corners. */
  .t-corners .area { padding: 18mm 40mm; }
  .t-corners .cert { font-size: 44pt; letter-spacing: 6pt; }
  .t-corners .of { font-style: normal; font-weight: 600; text-transform: uppercase; letter-spacing: 6pt; font-size: 14pt; }
  .t-corners .who { border-bottom-width: 1mm; }

  /* Minimal: one hairline, lots of white. */
  .t-minimal .hair { position: absolute; inset: 10mm; border: 0.25mm solid #000; }
  .t-minimal .area { align-items: flex-start; text-align: left; padding: 22mm 30mm; }
  .t-minimal .issuer { font-size: 10pt; font-weight: 600; letter-spacing: 3pt; text-transform: uppercase; }
  .t-minimal .cert { font-size: 13pt; letter-spacing: 6pt; font-weight: 600; margin-top: 8mm; }
  .t-minimal .of { font-style: normal; font-size: 13pt; letter-spacing: 6pt; text-transform: uppercase; margin-top: 0; }
  .t-minimal .pre { margin-top: 12mm; font-size: 11pt; }
  .t-minimal .who { font-size: 40pt; font-weight: 300; border-bottom: none; padding: 0; min-width: 0; margin-top: 1mm; }
  .t-minimal .for { font-size: 12pt; }
  .t-minimal .signs { justify-content: flex-start; gap: 20mm; margin-top: auto; }
  .t-minimal .s { width: 60mm; text-align: left; }
  .t-minimal .s .line { border-top-width: 0.25mm; font-weight: 400; }
`;

/* Visiting cards */

export type CardLayout = 'classic' | 'centered' | 'bold' | 'header' | 'monogram' | 'minimal';

/** Layouts with room for a UPI QR. */
export function cardLayoutHasQr(layout: CardLayout) {
  return layout === 'classic' || layout === 'bold' || layout === 'header' || layout === 'minimal';
}

export type VisitingCardInput = {
  name: string;
  title: string;
  business: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  upiId: string;
  showQr: boolean;
  layout: CardLayout;
};

export function visitingCardsHtml(input: VisitingCardInput) {
  const qr = input.showQr && cardLayoutHasQr(input.layout) && input.upiId.trim() ? qrSvg(upiLink({ upiId: input.upiId, name: input.business || input.name }), 64) : '';
  const contact = [input.phone, input.email, input.website, input.address].map((v) => v.trim()).filter(Boolean);
  const stacked = contact.map((c) => `<div>${escapeHtml(c)}</div>`).join('');
  const initials = (input.business || input.name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  const name = e(input.name) || 'Your name';
  const title = input.title.trim() ? `<div class="tt">${e(input.title)}</div>` : '';
  const biz = input.business.trim() ? `<div class="biz">${e(input.business)}</div>` : '';

  let card: string;
  switch (input.layout) {
    case 'centered':
      card = `<div class="card centered">${biz}<div class="nm">${name}</div>${title}<div class="rule"></div><div class="ct">${contact.map(escapeHtml).join(' · ')}</div></div>`;
      break;
    case 'bold':
      card = `<div class="card bold">
        <div class="band">${escapeHtml(initials || 'A4')}</div>
        <div class="body"><div class="nm">${name}</div>${title}${biz}<div class="ct">${stacked}</div></div>
        ${qr ? `<div class="qr">${qr}</div>` : ''}
      </div>`;
      break;
    case 'header':
      card = `<div class="card header">
        <div class="hb">${e(input.business) || name}</div>
        <div class="hbody">
          <div class="hmain">${input.business.trim() ? `<div class="nm">${name}</div>` : ''}${title}<div class="ct">${stacked}</div></div>
          ${qr ? `<div class="qr">${qr}</div>` : ''}
        </div>
      </div>`;
      break;
    case 'monogram':
      card = `<div class="card monogram">
        <div class="ring">${escapeHtml(initials || 'A4')}</div>
        <div class="vr"></div>
        <div class="mbody"><div class="nm">${name}</div>${title}${biz}<div class="ct">${stacked}</div></div>
      </div>`;
      break;
    case 'minimal':
      card = `<div class="card minimal">
        <div class="mtop"><div class="ct">${stacked}</div>${qr ? `<div class="qr">${qr}</div>` : ''}</div>
        <div class="mbot"><div class="nm">${name}</div><div class="tt">${[input.title, input.business].map((v) => v.trim()).filter(Boolean).map(escapeHtml).join(' · ')}</div></div>
      </div>`;
      break;
    default:
      card = `<div class="card classic">
        <div class="top"><div><div class="nm">${name}</div>${title}</div>${biz}</div>
        <div class="bottom"><div class="ct">${stacked}</div>${qr ? `<div class="qr">${qr}<div class="qrl">Pay by UPI</div></div>` : ''}</div>
      </div>`;
  }

  return wrapPrintHtml(
    `<div class="page"><div class="grid">${Array.from({ length: 10 }, () => `<div class="cell">${card}</div>`).join('')}</div></div>`,
    `${BASE_CSS}
    .grid { display: grid; grid-template-columns: 90mm 90mm; grid-auto-rows: 50mm; justify-content: center; align-content: center; height: 100%; }
    .cell { position: relative; border: 0.2mm dashed #000; box-sizing: border-box; }
    .card { position: absolute; inset: 0; padding: 5mm 6mm; box-sizing: border-box; font-size: 8pt; overflow: hidden; }
    .nm { font-size: 13pt; font-weight: 900; line-height: 1.1; }
    .tt { font-size: 8.5pt; margin-top: 0.6mm; }
    .biz { font-weight: 800; font-size: 9.5pt; }
    .ct { line-height: 1.45; }
    .qr svg { width: 17mm; height: 17mm; display: block; }
    .qrl { font-size: 6pt; text-align: center; }

    .classic { display: flex; flex-direction: column; justify-content: space-between; }
    .classic .top { display: flex; justify-content: space-between; gap: 3mm; }
    .classic .top .biz { text-align: right; max-width: 34mm; }
    .classic .bottom { display: flex; justify-content: space-between; align-items: flex-end; gap: 3mm; border-top: 0.4mm solid #000; padding-top: 1.6mm; }

    .centered { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .centered .biz { letter-spacing: 1.2pt; text-transform: uppercase; margin-bottom: 1.5mm; }
    .centered .rule { width: 20mm; border-top: 0.5mm solid #000; margin: 2mm 0; }

    .bold { display: flex; padding: 0; }
    .bold .band { width: 20mm; background: #000; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 17pt; font-weight: 900; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .bold .body { flex: 1; padding: 4.5mm 4mm; display: flex; flex-direction: column; gap: 0.8mm; min-width: 0; }
    .bold .ct { margin-top: auto; }
    .bold .qr { align-self: flex-end; padding: 0 3mm 3mm 0; }

    .header { padding: 0; display: flex; flex-direction: column; }
    .header .hb { background: #000; color: #fff; font-weight: 900; font-size: 11pt; letter-spacing: 1.5pt; text-transform: uppercase; padding: 2.6mm 6mm; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .header .hbody { flex: 1; display: flex; justify-content: space-between; align-items: flex-end; gap: 3mm; padding: 3mm 6mm 3.5mm; min-height: 0; }
    .header .hmain { display: flex; flex-direction: column; height: 100%; min-width: 0; }
    .header .nm { font-size: 12pt; }
    .header .ct { margin-top: auto; }

    .monogram { display: flex; align-items: center; gap: 4mm; padding: 4mm 5mm; }
    .monogram .ring { width: 19mm; height: 19mm; flex: none; border: 0.7mm solid #000; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 15pt; font-weight: 900; letter-spacing: 0.5pt; box-shadow: inset 0 0 0 0.9mm #fff, inset 0 0 0 1.2mm #000; }
    .monogram .vr { align-self: stretch; border-left: 0.35mm solid #000; margin: 2mm 0; }
    .monogram .mbody { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.5mm; }
    .monogram .ct { margin-top: 1.4mm; font-size: 7.5pt; }

    .minimal { display: flex; flex-direction: column; justify-content: space-between; padding: 5mm 6mm; }
    .minimal .mtop { display: flex; justify-content: space-between; align-items: flex-start; gap: 3mm; }
    .minimal .ct { font-size: 7pt; line-height: 1.4; }
    .minimal .qr svg { width: 14mm; height: 14mm; }
    .minimal .mbot { border-top: 0.25mm solid #000; padding-top: 1.6mm; }
    .minimal .nm { font-weight: 300; font-size: 15pt; letter-spacing: 0.5pt; }
    .minimal .tt { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 1.4pt; }
    `
  );
}
