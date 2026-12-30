import { Directory, File, Paths } from 'expo-file-system';
import * as Linking from 'expo-linking';
import * as Print from 'expo-print';
import * as XLSX from 'xlsx';
import { shareBridge } from 'thermal-printer';

import { balanceDue, billHtml, billTitle, stateLabel } from '@/lib/bills/bill-html';
import { billTotals, formatDate, rupees, upiLink } from '@/lib/bills/gst';
import type { Bill, BusinessProfile } from '@/lib/bills/types';
import { saveFileToPhone } from '@/lib/extract/save';

export { balanceDue, billHtml, billTitle, type CopyLabel } from '@/lib/bills/bill-html';

function folder() {
  const dir = new Directory(Paths.cache, 'bills');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/** The bill as a PDF in the cache, named after its number (e.g. "INV-25-26-001.pdf"). */
export async function billPdf(bill: Bill, profile: BusinessProfile, withQr = true) {
  const { uri } = await Print.printToFileAsync({ html: billHtml(bill, profile, { withQr }), width: 595, height: 842 });
  const name = `${billTitle(bill).replace(/\s+/g, '-')}-${bill.number.replace(/[^\w-]+/g, '-')}.pdf`;
  const target = new File(folder(), name);
  if (target.exists) target.delete();
  await new File(uri).copy(target);
  return target.uri;
}

/** "91" + 10 digits for an Indian mobile, or '' if the number looks wrong. */
export function whatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits.length > 10 ? digits : '';
}

export function billMessage(bill: Bill, profile: BusinessProfile) {
  const totals = billTotals(bill, profile.state);
  const due = balanceDue(bill, totals);
  const lines = [
    `${billTitle(bill)} ${bill.number} from ${profile.name || 'us'}`,
    `Amount: ${rupees(totals.total)}`,
    due > 0 && bill.status === 'partial' ? `Balance due: ${rupees(due)}` : '',
    due > 0 && profile.upiId ? `Pay by UPI: ${profile.upiId}` : '',
    'Thank you!',
  ];
  return lines.filter(Boolean).join('\n');
}

/** Sends the PDF straight to WhatsApp (to the customer's chat when we have a number). */
export async function sendBillOnWhatsApp(bill: Bill, profile: BusinessProfile, withQr = true) {
  const uri = await billPdf(bill, profile, withQr);
  return shareBridge.shareFile({
    uri,
    mimeType: 'application/pdf',
    text: billMessage(bill, profile),
    title: `${billTitle(bill)} ${bill.number}`,
    target: 'whatsapp',
    phone: whatsAppNumber(bill.customer.phone) || undefined,
  });
}

export async function shareBillPdf(bill: Bill, profile: BusinessProfile, withQr = true) {
  const uri = await billPdf(bill, profile, withQr);
  return shareBridge.shareFile({ uri, mimeType: 'application/pdf', title: `${billTitle(bill)} ${bill.number}`, target: 'any' });
}

/** The bill as a PDF in Download/A4 Seznik. Resolves to where it went, or null if cancelled. */
export async function saveBillPdf(bill: Bill, profile: BusinessProfile, withQr = true) {
  const uri = await billPdf(bill, profile, withQr);
  return saveFileToPhone(uri, new File(uri).name, 'application/pdf');
}

/** A polite payment reminder in the customer's WhatsApp chat, with a UPI pay link. */
export async function sendReminder(bill: Bill, profile: BusinessProfile) {
  const totals = billTotals(bill, profile.state);
  const due = balanceDue(bill, totals);
  const text = [
    `Namaste ${bill.customer.name || ''},`.trim(),
    `A gentle reminder: ${rupees(due)} is due for bill ${bill.number} dated ${formatDate(bill.date)}.`,
    profile.upiId ? `Pay by UPI: ${upiLink({ upiId: profile.upiId, name: profile.name, amount: due, note: bill.number })}` : '',
    `Thank you, ${profile.name || ''}`.trim(),
  ]
    .filter(Boolean)
    .join('\n');
  const phone = whatsAppNumber(bill.customer.phone);
  await Linking.openURL(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`);
}

/** Sales register for a period, for the accountant (GSTR-1 friendly columns). */
export function salesRegisterXlsx(bills: Bill[], profile: BusinessProfile) {
  const header = [
    'Date', 'Number', 'Type', 'Customer', 'Customer GSTIN', 'Place of supply', 'Taxable value', 'CGST', 'SGST', 'IGST', 'Round off', 'Total', 'Status', 'Paid',
  ];
  const rows: (string | number)[][] = [header];
  const items: (string | number)[][] = [['Date', 'Number', 'Item', 'HSN/SAC', 'Qty', 'Unit', 'Rate', 'Discount %', 'GST %', 'Taxable value', 'Tax', 'Amount']];
  for (const bill of bills) {
    const t = billTotals(bill, profile.state);
    rows.push([
      bill.date, bill.number, billTitle(bill), bill.customer.name, bill.customer.gstin, stateLabel(bill.placeOfSupply),
      t.taxable, t.cgst, t.sgst, t.igst, t.roundOff, t.total, bill.status, bill.status === 'paid' ? t.total : bill.paid,
    ]);
    bill.lines.forEach((line, index) => {
      const lt = t.lines[index];
      items.push([
        bill.date, bill.number, line.name, line.hsn, line.qty, line.unit, line.rate, line.discount, line.gstRate,
        Math.round(lt.taxable * 100) / 100, Math.round(lt.tax * 100) / 100, Math.round(lt.amount * 100) / 100,
      ]);
    });
  }
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), 'Bills');
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(items), 'Items');
  const data = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Uint8Array(data);
}
