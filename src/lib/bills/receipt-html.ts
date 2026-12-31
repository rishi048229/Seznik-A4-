import { balanceDue, billTitle } from '@/lib/bills/bill-html';
import { billTotals, formatDate, money, upiLink } from '@/lib/bills/gst';
import type { Bill, BusinessProfile } from '@/lib/bills/types';
import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { qrSvg } from '@/lib/printables/codes';

/**
 * A bill as a shop receipt on a 58 or 80 mm roll. The print head is A4 wide, so the page stays 210 mm wide and the
 * receipt is one narrow column on it, under the place where the guide holds the roll.
 */
export type ReceiptWidth = 58 | 80;
/** Where the roll sits under the head. TO CHECK on a real A4 HD: 'center' is assumed until then. */
export type RollPlace = 'left' | 'center' | 'right';

/** What prints: the paper less a margin on each side. */
const PRINT_MM: Record<ReceiptWidth, number> = { 58: 48, 80: 72 };

export function receiptHtml(bill: Bill, profile: BusinessProfile, { width, place = 'center', withQr = true }: { width: ReceiptWidth; place?: RollPlace; withQr?: boolean }) {
  const e = (value: string | undefined | null) => escapeHtml(value ?? '');
  const totals = billTotals(bill, profile.state);
  const due = balanceDue(bill, totals);
  const edge = (width - PRINT_MM[width]) / 2;
  const left = place === 'left' ? edge : place === 'right' ? 210 - width + edge : (210 - PRINT_MM[width]) / 2;
  const row = (name: string, value: string, strong = false) => `<div class="row${strong ? ' strong' : ''}"><span>${name}</span><span>${value}</span></div>`;
  const lines = bill.lines
    .map((line, i) => `<div class="item"><b>${e(line.name)}</b>${row(`${line.qty} ${e(line.unit)} × ${money(line.rate)}${line.discount ? ` −${line.discount}%` : ''}`, money(totals.lines[i].amount))}</div>`)
    .join('');
  const pay = withQr && profile.upiId && due > 0 ? `<div class="qr">${qrSvg(upiLink({ upiId: profile.upiId, name: profile.name, amount: due, note: bill.number }))}</div><p class="c">Scan to pay by UPI</p>` : '';
  return wrapPrintHtml(
    `<main>
      <h1>${e(profile.name) || 'Receipt'}</h1>
      ${profile.address ? `<p class="c">${e(profile.address)}</p>` : ''}
      ${profile.phone ? `<p class="c">Ph ${e(profile.phone)}</p>` : ''}
      ${profile.gstin ? `<p class="c">GSTIN ${e(profile.gstin)}</p>` : ''}
      <hr />
      <p class="c"><b>${billTitle(bill)}</b></p>
      ${row(`No. ${e(bill.number)}`, formatDate(bill.date))}
      ${bill.customer.name ? `<p>${e(bill.customer.name)}</p>` : ''}
      <hr />
      ${lines}
      <hr />
      ${totals.discount ? row('Discount', `−${money(totals.discount)}`) : ''}
      ${totals.tax ? row('Taxable', money(totals.taxable)) : ''}
      ${totals.cgst ? row('CGST', money(totals.cgst)) : ''}
      ${totals.sgst ? row('SGST', money(totals.sgst)) : ''}
      ${totals.igst ? row('IGST', money(totals.igst)) : ''}
      ${totals.roundOff ? row('Round off', money(totals.roundOff)) : ''}
      ${row('TOTAL', money(totals.total), true)}
      ${due > 0 && due < totals.total ? row('To pay', money(due)) : ''}
      ${pay}
      <hr />
      <p class="c">Thank you</p>
    </main>`,
    `@page { size: A4; margin: 0; }
     body { margin: 0; padding: 0; }
     main { width: ${PRINT_MM[width]}mm; margin: 0 0 0 ${left}mm; padding: 2mm 0 4mm; font: 500 ${width === 58 ? 8.5 : 10}pt/1.35 Arial, sans-serif; color: #000; }
     h1 { margin: 0 0 1mm; font-size: 1.45em; line-height: 1.15; text-align: center; }
     p { margin: 0 0 0.6mm; }
     .c { text-align: center; }
     hr { margin: 1.6mm 0; border: 0; border-top: 0.35mm dashed #000; }
     .item { margin-bottom: 1.2mm; break-inside: avoid; }
     .row { display: flex; justify-content: space-between; gap: 2mm; }
     .row span:last-child { white-space: nowrap; }
     .strong { margin: 1mm 0; font-size: 1.35em; font-weight: 800; }
     .qr { margin: 2mm auto 1mm; width: 28mm; }
     .qr svg { display: block; width: 28mm; height: 28mm; }`,
  );
}
