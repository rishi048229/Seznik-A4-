import { escapeHtml, pageCss, wrapPrintHtml } from '@/lib/documents/html';
import { amountInWords, billTotals, formatDate, money, rupees, stateName, upiLink } from '@/lib/bills/gst';
import type { Bill, BillTemplate, BillTotals, BusinessProfile } from '@/lib/bills/types';
import { qrSvg } from '@/lib/printables/codes';
import { signatureSvg } from '@/lib/signature-svg';

/* The printed bill (pure HTML, no React Native), shared by printing and PDF sharing. */

export type CopyLabel = 'original' | 'duplicate' | 'triplicate';

const COPY_TEXT: Record<CopyLabel, string> = {
  original: 'Original for recipient',
  duplicate: 'Duplicate for transporter',
  triplicate: 'Triplicate for supplier',
};

export function billTitle(bill: Bill) {
  if (bill.type === 'estimate') return 'Estimate';
  if (bill.type === 'supply') return 'Bill of Supply';
  return 'Tax Invoice';
}

export function balanceDue(bill: Bill, totals: BillTotals) {
  if (bill.type === 'estimate') return 0;
  if (bill.status === 'paid') return 0;
  if (bill.status === 'partial') return Math.max(0, totals.total - bill.paid);
  return totals.total;
}

const e = (value: string | undefined | null) => escapeHtml(value ?? '');

export function stateLabel(code: string) {
  const name = stateName(code);
  return name ? `${name} (${code})` : '';
}

export const BILL_TEMPLATES: BillTemplate[] = ['classic', 'modern', 'billbook', 'minimal', 'elegant', 'compact'];

/** Header arrangement each design uses: classic black title bar, side-by-side, or centred bill-book style. */
const HEAD: Record<BillTemplate, 'bar' | 'side' | 'center'> = {
  classic: 'bar',
  compact: 'bar',
  modern: 'side',
  minimal: 'side',
  billbook: 'center',
  elegant: 'center',
};

function onePage(bill: Bill, profile: BusinessProfile, totals: BillTotals, copy: CopyLabel | null, withQr: boolean, template: BillTemplate) {
  const taxed = bill.type !== 'supply';
  const due = balanceDue(bill, totals);
  const rows = bill.lines
    .map((line, index) => {
      const t = totals.lines[index];
      return `<tr>
        <td class="c">${index + 1}</td>
        <td><b>${e(line.name)}</b></td>
        <td class="c">${e(line.hsn)}</td>
        <td class="r">${line.qty} ${e(line.unit)}</td>
        <td class="r">${money(line.rate)}</td>
        ${line.discount ? `<td class="r">${line.discount}%</td>` : '<td class="r">–</td>'}
        <td class="r">${money(t.taxable)}</td>
        ${taxed ? `<td class="c">${line.gstRate}%</td><td class="r">${money(t.tax)}</td>` : ''}
        <td class="r"><b>${money(t.amount)}</b></td>
      </tr>`;
    })
    .join('');

  const hsnRows = taxed
    ? totals.byRate
        .map(
          (row) => `<tr><td>${e(row.hsn) || '–'}</td><td class="r">${money(row.taxable)}</td><td class="c">${row.rate}%</td>${
            totals.interState
              ? `<td class="r">${money(row.igst)}</td>`
              : `<td class="r">${money(row.cgst)}</td><td class="r">${money(row.sgst)}</td>`
          }</tr>`
        )
        .join('')
    : '';

  const upi =
    withQr && profile.upiId && due > 0
      ? `<div class="upi">${qrSvg(upiLink({ upiId: profile.upiId, name: profile.name, amount: due, note: bill.number }), 104)}
          <div><b>Scan to pay ${rupees(due)}</b><br/>Any UPI app<br/><span class="mono">${e(profile.upiId)}</span></div></div>`
      : '';

  const bank =
    profile.bankName || profile.accountNo
      ? `<div class="box small"><b>Bank details</b><br/>${e(profile.bankName)}${profile.accountNo ? `<br/>A/c ${e(profile.accountNo)}` : ''}${
          profile.ifsc ? `<br/>IFSC ${e(profile.ifsc)}` : ''
        }</div>`
      : '';

  const stamp =
    bill.type === 'estimate'
      ? ''
      : bill.status === 'paid'
        ? '<div class="stamp">PAID</div>'
        : bill.status === 'partial'
          ? `<div class="stamp">PART PAID</div>`
          : '';

  const sign = profile.signature.length ? signatureSvg(profile.signature, 38) : '<div style="height:16mm"></div>';

  const seller = `<div class="seller">
        <div class="biz">${e(profile.name) || 'Your business'}</div>
        ${profile.address ? `<div>${e(profile.address).replaceAll('\n', '<br/>')}</div>` : ''}
        ${profile.gstin ? `<div><b>GSTIN</b> ${e(profile.gstin)}</div>` : ''}
        ${profile.state ? `<div>State: ${e(stateLabel(profile.state))}</div>` : ''}
        ${[profile.phone, profile.email].filter(Boolean).length ? `<div>${[profile.phone, profile.email].filter(Boolean).map(e).join(' · ')}</div>` : ''}
      </div>`;
  const meta: [string, string][] = [
    [bill.type === 'estimate' ? 'Estimate No.' : 'Invoice No.', `<b>${e(bill.number)}</b>`],
    ['Date', `<b>${e(formatDate(bill.date))}</b>`],
  ];
  if (bill.placeOfSupply) meta.push(['Place of supply', e(stateLabel(bill.placeOfSupply))]);
  if (taxed && bill.type === 'tax') meta.push(['Reverse charge', 'No']);
  const metaTable = `<table class="meta">${meta.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>`;
  const title = billTitle(bill).toUpperCase();
  const copyHtml = copy ? `<span class="copy">${COPY_TEXT[copy]}</span>` : '';

  let top: string;
  if (HEAD[template] === 'side') {
    top = `<div class="mhead">${seller}<div class="mtitle"><div class="title">${title}</div>${copyHtml}${metaTable}</div></div>`;
  } else if (HEAD[template] === 'center') {
    top = `<div class="chead">${seller}</div>
    <div class="ctitle"><span class="title">${title}</span>${copyHtml}</div>
    <table class="hmeta"><tr>${meta.map(([k, v]) => `<td><span class="label">${k}</span><br/>${v}</td>`).join('')}</tr></table>`;
  } else {
    top = `<div class="titlebar">
      <span class="title">${title}</span>
      ${copyHtml}
    </div>
    <div class="head">
      ${seller}
      ${metaTable}
    </div>`;
  }

  return `<section class="bill t-${template}">
    ${top}
    <div class="party">
      <div class="label">${bill.type === 'estimate' ? 'Estimate for' : 'Bill to'}</div>
      <div class="pname">${e(bill.customer.name) || 'Cash customer'}</div>
      ${bill.customer.address ? `<div>${e(bill.customer.address).replaceAll('\n', '<br/>')}</div>` : ''}
      ${bill.customer.gstin ? `<div><b>GSTIN</b> ${e(bill.customer.gstin)}</div>` : ''}
      ${bill.customer.phone ? `<div>Phone ${e(bill.customer.phone)}</div>` : ''}
      ${stamp}
    </div>
    <table class="items">
      <thead><tr>
        <th class="c">#</th><th>Item</th><th class="c">HSN/SAC</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Disc</th>
        <th class="r">Taxable</th>${taxed ? '<th class="c">GST</th><th class="r">Tax</th>' : ''}<th class="r">Amount</th>
      </tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr>
        <td></td><td><b>Total</b></td><td></td><td class="r">${totals.qty}</td><td></td><td class="r">${totals.discount ? money(totals.discount) : ''}</td>
        <td class="r"><b>${money(totals.taxable)}</b></td>${taxed ? `<td></td><td class="r"><b>${money(totals.tax)}</b></td>` : ''}
        <td class="r"><b>${money(totals.taxable + totals.tax)}</b></td>
      </tr></tfoot>
    </table>
    <div class="bottom">
      <div class="left">
        <div class="box"><span class="label">Amount in words</span><br/><b>${amountInWords(totals.total)}</b></div>
        ${
          hsnRows
            ? `<table class="hsn"><thead><tr><th>HSN/SAC</th><th class="r">Taxable</th><th class="c">Rate</th>${
                totals.interState ? '<th class="r">IGST</th>' : '<th class="r">CGST</th><th class="r">SGST</th>'
              }</tr></thead><tbody>${hsnRows}</tbody></table>`
            : ''
        }
        <div class="pay">${upi}${bank}</div>
      </div>
      <table class="sum">
        <tr><td>Taxable value</td><td class="r">${money(totals.taxable)}</td></tr>
        ${
          taxed
            ? totals.interState
              ? `<tr><td>IGST</td><td class="r">${money(totals.igst)}</td></tr>`
              : `<tr><td>CGST</td><td class="r">${money(totals.cgst)}</td></tr><tr><td>SGST</td><td class="r">${money(totals.sgst)}</td></tr>`
            : ''
        }
        ${totals.roundOff ? `<tr><td>Round off</td><td class="r">${totals.roundOff > 0 ? '+' : ''}${money(totals.roundOff)}</td></tr>` : ''}
        <tr class="grand"><td>${bill.type === 'estimate' ? 'Estimated total' : 'Grand total'}</td><td class="r">${rupees(totals.total)}</td></tr>
        ${bill.status === 'partial' ? `<tr><td>Paid</td><td class="r">${money(bill.paid)}</td></tr><tr><td><b>Balance due</b></td><td class="r"><b>${money(due)}</b></td></tr>` : ''}
      </table>
    </div>
    <div class="foot">
      <div class="terms">
        ${profile.composition && bill.type === 'supply' ? '<div><b>Composition taxable person, not eligible to collect tax on supplies.</b></div>' : ''}
        ${bill.notes ? `<div>${e(bill.notes).replaceAll('\n', '<br/>')}</div>` : ''}
        ${profile.terms ? `<div class="label">Terms</div><div>${e(profile.terms).replaceAll('\n', '<br/>')}</div>` : ''}
      </div>
      <div class="sign">
        <div>For <b>${e(profile.name) || 'the business'}</b></div>
        ${sign}
        <div class="line">Authorised signatory</div>
      </div>
    </div>
    <div class="generated">Thank you for your business · Made with Seznik A4</div>
  </section>`;
}

/* A bill fills the page width; a long bill continues on the next page with its frame and table header repeated. */
const CSS = `
  ${pageCss()}
  body { padding: 0; font-size: 9.5pt; line-height: 1.35; color: #000; }
  .bill { border: 1.4pt solid #000; padding: 0; page-break-after: always; position: relative; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
  .bottom, .foot, .generated { break-inside: avoid; }
  .items td:nth-child(2), .seller, .party, .terms { overflow-wrap: anywhere; }
  .bill:last-child { page-break-after: auto; }
  .titlebar { display: flex; justify-content: space-between; align-items: center; background: #000; color: #fff; padding: 2.2mm 4mm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .title { font-weight: 900; font-size: 13pt; letter-spacing: 1.5pt; }
  .copy { font-size: 8pt; text-transform: uppercase; letter-spacing: 0.6pt; }
  .head { display: flex; gap: 4mm; padding: 3mm 4mm; border-bottom: 1pt solid #000; }
  .seller { flex: 1; }
  .biz { font-size: 17pt; font-weight: 900; line-height: 1.1; margin-bottom: 1mm; }
  table { border-collapse: collapse; width: 100%; }
  td, th { border: none; padding: 1mm 1.4mm; vertical-align: top; }
  .meta { width: 72mm; border: 1pt solid #000; }
  .meta td { border-bottom: 0.6pt solid #000; font-size: 9pt; }
  .meta td:first-child { width: 28mm; }
  .party { padding: 3mm 4mm; border-bottom: 1pt solid #000; position: relative; min-height: 18mm; }
  .label { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.8pt; font-weight: 700; }
  .pname { font-size: 12pt; font-weight: 800; }
  .stamp { position: absolute; right: 8mm; top: 4mm; border: 2.2pt solid #000; padding: 1mm 4mm; font-weight: 900; font-size: 15pt; letter-spacing: 2pt; transform: rotate(-8deg); }
  .items th { border-top: none; border-bottom: 1pt solid #000; font-size: 8pt; text-transform: uppercase; background: #e6e6e6; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .items td { border-bottom: 0.5pt solid #777; font-size: 9pt; }
  /* The total comes once, after the last item, not at the foot of every page. */
  .items tfoot { display: table-row-group; }
  .items tfoot td { border-top: 1pt solid #000; border-bottom: 1pt solid #000; }
  .items th, .items td { border-right: 0.5pt solid #777; }
  .items th:last-child, .items td:last-child { border-right: none; }
  .c { text-align: center; } .r { text-align: right; white-space: nowrap; }
  .bottom { display: flex; gap: 4mm; padding: 3mm 4mm; border-bottom: 1pt solid #000; }
  .left { flex: 1; display: flex; flex-direction: column; gap: 2.5mm; }
  .box { border: 0.8pt solid #000; padding: 1.6mm 2.4mm; }
  .small { font-size: 8.5pt; }
  .hsn th, .hsn td { border: 0.5pt solid #000; font-size: 8pt; padding: 0.8mm 1.2mm; }
  .hsn th { background: #e6e6e6; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pay { display: flex; gap: 3mm; align-items: flex-start; }
  .upi { display: flex; gap: 2.5mm; align-items: center; border: 0.8pt solid #000; padding: 1.6mm; font-size: 8.5pt; }
  .mono { font-family: monospace; }
  .sum { width: 66mm; align-self: flex-start; border: 1pt solid #000; }
  .sum td { border-bottom: 0.5pt solid #000; }
  .sum .grand td { background: #000; color: #fff; font-weight: 900; font-size: 12pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .foot { display: flex; gap: 6mm; padding: 3mm 4mm; min-height: 30mm; }
  .terms { flex: 1; font-size: 8.5pt; display: flex; flex-direction: column; gap: 1.5mm; }
  .sign { width: 62mm; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: space-between; font-size: 9pt; }
  .sign .line { border-top: 0.8pt solid #000; width: 100%; padding-top: 1mm; }
  .generated { text-align: center; font-size: 7.5pt; border-top: 0.5pt solid #000; padding: 1mm; }
`;

export function billHtml(
  bill: Bill,
  profile: BusinessProfile,
  options: { copies?: CopyLabel[]; withQr?: boolean; template?: BillTemplate } = {}
) {
  const totals = billTotals(bill, profile.state);
  const template = options.template ?? profile.billTemplate ?? 'classic';
  const copies: (CopyLabel | null)[] = bill.type === 'estimate' ? [null] : options.copies?.length ? options.copies : ['original'];
  const pages = copies.map((copy) => onePage(bill, profile, totals, copy, options.withQr ?? true, template)).join('');
  return wrapPrintHtml(pages, CSS + TEMPLATE_CSS);
}

const SERIF = 'Georgia, "Noto Serif", "Times New Roman", serif';
const EXACT = '-webkit-print-color-adjust: exact; print-color-adjust: exact;';

/* Other designs: overrides on top of the classic sheet. Black only, no light grey fills. */
const TEMPLATE_CSS = `
  .mhead { display: flex; justify-content: space-between; gap: 6mm; padding: 4mm 4mm 3mm; }
  .mtitle { width: 76mm; display: flex; flex-direction: column; align-items: flex-end; gap: 1mm; }
  .mtitle .meta { width: 100%; margin-top: 1.5mm; }
  .chead { text-align: center; padding: 3mm 4mm 2mm; }
  .chead .biz { font-size: 20pt; }
  .ctitle { display: flex; flex-direction: column; align-items: center; gap: 0.6mm; padding-bottom: 2mm; }
  .hmeta td { border: 0.6pt solid #000; font-size: 9pt; text-align: center; padding: 1.2mm; }

  .t-modern { border: none; }
  .t-modern .mhead { border-bottom: 3pt solid #000; padding: 0 0 3mm; }
  .t-modern .biz { font-size: 20pt; }
  .t-modern .title { font-size: 21pt; letter-spacing: 3pt; line-height: 1; }
  .t-modern .copy { font-weight: 700; }
  .t-modern .meta { border: none; }
  .t-modern .meta td { border-bottom: 0.5pt solid #000; }
  .t-modern .party { padding: 3mm 0; border-bottom: none; }
  .t-modern .items th { background: #000; color: #fff; border: none; ${EXACT} }
  .t-modern .items td { border-right: none; border-bottom: 0.5pt solid #000; }
  .t-modern .items tfoot td { border-top: 1.6pt solid #000; border-bottom: none; }
  .t-modern .bottom { padding: 3mm 0; border-bottom: 1pt solid #000; }
  .t-modern .hsn th { background: none; border: none; border-bottom: 1pt solid #000; }
  .t-modern .hsn td { border: none; border-bottom: 0.5pt solid #000; }
  .t-modern .sum { border: none; }
  .t-modern .foot { padding: 3mm 0; }
  .t-modern .generated { border-top: 3pt solid #000; padding-top: 1.5mm; }

  .t-minimal { border: none; }
  .t-minimal .mhead { padding: 0 0 4mm; border-bottom: 0.5pt solid #000; }
  .t-minimal .biz { font-weight: 700; font-size: 16pt; }
  .t-minimal .title { font-weight: 300; font-size: 20pt; letter-spacing: 4pt; line-height: 1; }
  .t-minimal .meta { border: none; }
  .t-minimal .meta td { border: none; padding: 0.4mm 1.4mm; }
  .t-minimal .party { padding: 3mm 0; border-bottom: none; }
  .t-minimal .items th { background: none; border: none; border-bottom: 0.8pt solid #000; font-weight: 600; letter-spacing: 0.6pt; }
  .t-minimal .items td { border-right: none; border-bottom: 0.3pt solid #000; }
  .t-minimal .items tfoot td { border-top: 0.8pt solid #000; border-bottom: none; }
  .t-minimal .bottom { padding: 3mm 0; border-bottom: none; }
  .t-minimal .box, .t-minimal .upi { border: none; padding-left: 0; }
  .t-minimal .hsn th { background: none; border: none; border-bottom: 0.5pt solid #000; }
  .t-minimal .hsn td { border: none; }
  .t-minimal .sum { border: none; }
  .t-minimal .sum td { border-bottom: none; }
  .t-minimal .sum .grand td { background: none; color: #000; border-top: 0.8pt solid #000; border-bottom: 3pt double #000; }
  .t-minimal .stamp { border-width: 1.2pt; }
  .t-minimal .foot { padding: 3mm 0; }
  .t-minimal .sign .line { border-top-width: 0.5pt; }
  .t-minimal .generated { border-top: 0.5pt solid #000; }

  .t-billbook { border-width: 1.6pt; }
  .t-billbook .chead { border-bottom: 1pt solid #000; }
  .t-billbook .biz { font-size: 22pt; letter-spacing: 1pt; text-transform: uppercase; }
  .t-billbook .ctitle { padding: 2mm 0; border-bottom: 1pt solid #000; }
  .t-billbook .ctitle .title { border: 1.4pt solid #000; padding: 0.6mm 6mm; border-radius: 4mm; font-size: 11pt; }
  .t-billbook .hmeta td { border-top: none; }
  .t-billbook .hmeta td:first-child { border-left: none; }
  .t-billbook .hmeta td:last-child { border-right: none; }
  .t-billbook .items th { background: none; border: 0.8pt solid #000; border-top: none; }
  .t-billbook .items td { border: 0.6pt solid #000; height: 6mm; }
  .t-billbook .items th:first-child, .t-billbook .items td:first-child { border-left: none; }
  .t-billbook .items th:last-child, .t-billbook .items td:last-child { border-right: none; }
  .t-billbook .items tfoot td { border-top: 1.2pt solid #000; border-bottom: 1pt solid #000; }
  .t-billbook .hsn th { background: none; }
  .t-billbook .sum td { border: 0.6pt solid #000; }

  .t-elegant { font-family: ${SERIF}; border: 3.5pt double #000; }
  .t-elegant .chead { padding-top: 5mm; }
  .t-elegant .biz { font-weight: 700; font-variant: small-caps; letter-spacing: 1.5pt; font-size: 22pt; }
  .t-elegant .ctitle { margin: 0 4mm; border-top: 3pt double #000; border-bottom: 3pt double #000; padding: 1.5mm 0; }
  .t-elegant .ctitle .title { font-style: italic; font-weight: 400; letter-spacing: 3pt; font-size: 13pt; }
  .t-elegant .hmeta { margin: 0 auto; width: calc(100% - 8mm); }
  .t-elegant .hmeta td { border: none; }
  .t-elegant .party { border-top: 0.5pt solid #000; margin: 0 4mm; padding: 3mm 0; }
  .t-elegant .label { font-variant: small-caps; text-transform: none; font-size: 10pt; letter-spacing: 1pt; font-weight: 400; font-style: italic; }
  .t-elegant .items th { background: none; border: none; border-top: 0.8pt solid #000; border-bottom: 0.8pt solid #000; font-variant: small-caps; text-transform: none; font-size: 9.5pt; }
  .t-elegant .items td { border-right: none; border-bottom: 0.3pt solid #000; }
  .t-elegant .items tfoot td { border-top: 0.8pt solid #000; border-bottom: 3pt double #000; }
  .t-elegant .hsn th { background: none; font-variant: small-caps; }
  .t-elegant .sum .grand td { background: none; color: #000; border-top: 3pt double #000; font-variant: small-caps; }
  .t-elegant .box { border-width: 0.5pt; }
  .t-elegant .sign .line { border-top-width: 0.5pt; font-style: italic; }
  .t-elegant .generated { font-style: italic; }

  .t-compact { font-size: 8pt; }
  .t-compact .titlebar { padding: 1.2mm 3mm; }
  .t-compact .title { font-size: 10.5pt; }
  .t-compact .head, .t-compact .party, .t-compact .bottom, .t-compact .foot { padding: 2mm 3mm; }
  .t-compact .biz { font-size: 13pt; }
  .t-compact .pname { font-size: 10pt; }
  .t-compact .party { min-height: 0; }
  .t-compact td, .t-compact th { padding: 0.5mm 1.2mm; }
  .t-compact .items th { background: none; border-bottom: 1pt solid #000; font-size: 7pt; }
  .t-compact .items td { font-size: 8pt; }
  .t-compact .hsn th { background: none; }
  .t-compact .meta td { font-size: 8pt; }
  .t-compact .sum .grand td { font-size: 10pt; }
  .t-compact .foot { min-height: 22mm; }
  .t-compact .stamp { font-size: 12pt; top: 2mm; }
`;
