import type { Bill, BillLine, BillTotals, TaxRow } from '@/lib/bills/types';

/** GST state codes, as printed on GSTINs. */
export const STATES: { code: string; name: string }[] = [
  { code: '01', name: 'Jammu & Kashmir' },
  { code: '02', name: 'Himachal Pradesh' },
  { code: '03', name: 'Punjab' },
  { code: '04', name: 'Chandigarh' },
  { code: '05', name: 'Uttarakhand' },
  { code: '06', name: 'Haryana' },
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '10', name: 'Bihar' },
  { code: '11', name: 'Sikkim' },
  { code: '12', name: 'Arunachal Pradesh' },
  { code: '13', name: 'Nagaland' },
  { code: '14', name: 'Manipur' },
  { code: '15', name: 'Mizoram' },
  { code: '16', name: 'Tripura' },
  { code: '17', name: 'Meghalaya' },
  { code: '18', name: 'Assam' },
  { code: '19', name: 'West Bengal' },
  { code: '20', name: 'Jharkhand' },
  { code: '21', name: 'Odisha' },
  { code: '22', name: 'Chhattisgarh' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '24', name: 'Gujarat' },
  { code: '26', name: 'Dadra & Nagar Haveli and Daman & Diu' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '30', name: 'Goa' },
  { code: '31', name: 'Lakshadweep' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '34', name: 'Puducherry' },
  { code: '35', name: 'Andaman & Nicobar Islands' },
  { code: '36', name: 'Telangana' },
  { code: '37', name: 'Andhra Pradesh' },
  { code: '38', name: 'Ladakh' },
  { code: '97', name: 'Other Territory' },
];

export function stateName(code: string) {
  return STATES.find((state) => state.code === code)?.name ?? '';
}

/** Common GST slabs after the September 2025 rate change; others can be typed in. */
export const GST_RATES = [0, 5, 18, 40] as const;
export const UNITS = ['pcs', 'kg', 'g', 'L', 'ml', 'm', 'box', 'pack', 'dozen', 'hr', 'job'] as const;

const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Checks the pattern and the check digit. */
export function isValidGstin(value: string) {
  const gstin = value.trim().toUpperCase();
  if (!GSTIN_PATTERN.test(gstin)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const product = GSTIN_CHARS.indexOf(gstin[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  const check = GSTIN_CHARS[(36 - (sum % 36)) % 36];
  return check === gstin[14];
}

/** The state code a GSTIN belongs to ('' if it is not a GSTIN). */
export function gstinState(value: string) {
  const code = value.trim().slice(0, 2);
  return /^\d{2}$/.test(code) && STATES.some((state) => state.code === code) ? code : '';
}

export function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** "25-26" for any date from 1 April 2025 to 31 March 2026. */
export function financialYear(date: string | Date = new Date()) {
  const d = typeof date === 'string' ? new Date(`${date}T00:00:00`) : date;
  const start = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${String(start % 100).padStart(2, '0')}-${String((start + 1) % 100).padStart(2, '0')}`;
}

export function billNumber(prefix: string, fy: string, sequence: number) {
  const head = prefix.trim() || 'INV';
  return `${head}/${fy}/${String(sequence).padStart(3, '0')}`;
}

export function lineTotals(line: BillLine, taxIncluded: boolean, withTax: boolean) {
  const gross = line.qty * line.rate;
  const discount = gross * (line.discount / 100);
  const net = gross - discount;
  const rate = withTax ? line.gstRate : 0;
  const taxable = taxIncluded && rate > 0 ? net / (1 + rate / 100) : net;
  const tax = taxable * (rate / 100);
  return { gross, discount, taxable, tax, amount: taxable + tax };
}

/** Totals for a bill. Tax is split CGST + SGST inside the state, IGST across states. */
export function billTotals(bill: Pick<Bill, 'lines' | 'taxIncluded' | 'type' | 'placeOfSupply'>, businessState: string): BillTotals {
  const withTax = bill.type !== 'supply';
  const interState = Boolean(bill.placeOfSupply && businessState && bill.placeOfSupply !== businessState);
  const lines = bill.lines.map((line) => lineTotals(line, bill.taxIncluded, withTax));
  const byKey = new Map<string, TaxRow>();
  let gross = 0;
  let discount = 0;
  let taxable = 0;
  let tax = 0;
  let qty = 0;
  bill.lines.forEach((line, index) => {
    const t = lines[index];
    gross += t.gross;
    discount += t.discount;
    taxable += t.taxable;
    tax += t.tax;
    qty += line.qty;
    if (!withTax) return;
    const key = `${line.hsn}|${line.gstRate}`;
    const row = byKey.get(key) ?? { hsn: line.hsn, rate: line.gstRate, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
    row.taxable += t.taxable;
    if (interState) row.igst += t.tax;
    else {
      row.cgst += t.tax / 2;
      row.sgst += t.tax / 2;
    }
    byKey.set(key, row);
  });
  // CGST and SGST are always equal halves, rounded the same way as the HSN summary.
  const half = round2(tax / 2);
  const taxR = interState ? round2(tax) : round2(half * 2);
  const cgst = interState ? 0 : half;
  const sgst = interState ? 0 : half;
  const igst = interState ? taxR : 0;
  const exact = round2(taxable) + taxR;
  const total = Math.round(exact);
  return {
    lines,
    gross: round2(gross),
    discount: round2(discount),
    taxable: round2(taxable),
    cgst,
    sgst,
    igst,
    tax: taxR,
    roundOff: round2(total - exact),
    total,
    interState,
    byRate: [...byKey.values()].map((row) => ({
      ...row,
      taxable: round2(row.taxable),
      cgst: round2(row.cgst),
      sgst: round2(row.sgst),
      igst: round2(row.igst),
    })),
    qty,
  };
}

/** ₹1,23,456.00 — Indian digit grouping. */
export function rupees(value: number, decimals = 2) {
  return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

export function money(value: number) {
  return value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function underHundred(n: number) {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`;
}

function underThousand(n: number) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  return [hundreds ? `${ONES[hundreds]} Hundred` : '', rest ? underHundred(rest) : ''].filter(Boolean).join(' ');
}

/** Indian numbering: crore, lakh, thousand. */
function wholeWords(n: number): string {
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(n / 10_000_000);
  const lakh = Math.floor((n % 10_000_000) / 100_000);
  const thousand = Math.floor((n % 100_000) / 1000);
  const rest = n % 1000;
  if (crore) parts.push(`${wholeWords(crore)} Crore`);
  if (lakh) parts.push(`${underHundred(lakh)} Lakh`);
  if (thousand) parts.push(`${underHundred(thousand)} Thousand`);
  if (rest) parts.push(underThousand(rest));
  return parts.join(' ');
}

/** "Rupees One Thousand Two Hundred and Fifty Paise Only". */
export function amountInWords(value: number) {
  const whole = Math.floor(Math.abs(value));
  const paise = Math.round((Math.abs(value) - whole) * 100);
  const words = `Rupees ${wholeWords(whole)}`;
  return `${paise ? `${words} and ${underHundred(paise)} Paise` : words} Only`;
}

/** upi://pay link any UPI app understands. */
export function upiLink(input: { upiId: string; name: string; amount?: number; note?: string }) {
  const params = [`pa=${encodeURIComponent(input.upiId.trim()).replace('%40', '@')}`, `pn=${encodeURIComponent(input.name.trim() || 'Shop')}`];
  if (input.amount && input.amount > 0) params.push(`am=${input.amount.toFixed(2)}`);
  params.push('cu=INR');
  if (input.note) params.push(`tn=${encodeURIComponent(input.note.slice(0, 50))}`);
  return `upi://pay?${params.join('&')}`;
}

export function isValidUpiId(value: string) {
  return /^[\w.\-]{2,256}@[a-zA-Z][a-zA-Z0-9.\-]{1,63}$/.test(value.trim());
}

export function formatDate(date: string) {
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
