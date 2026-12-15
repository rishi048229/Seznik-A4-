/** The seller: printed at the top of every bill. */
export type BusinessProfile = {
  name: string;
  address: string;
  /** Two-digit GST state code, e.g. "27" for Maharashtra. */
  state: string;
  gstin: string;
  phone: string;
  email: string;
  /** e.g. shopname@okaxis — makes a pay-by-UPI QR on bills and standees. */
  upiId: string;
  bankName: string;
  accountNo: string;
  ifsc: string;
  terms: string;
  /** Invoice number prefix, e.g. "INV". */
  prefix: string;
  /** Last number used, per financial year ("25-26" → 12). */
  counters: Record<string, number>;
  /** Signature strokes (SignaturePad format). */
  signature: string[];
  /** Composition dealers issue a Bill of Supply without tax. */
  composition: boolean;
  /** Printed bill design; missing on older saved profiles, which means 'classic'. */
  billTemplate?: BillTemplate;
};

export type BillTemplate = 'classic' | 'modern' | 'billbook' | 'minimal' | 'elegant' | 'compact';

export type Customer = {
  id: string;
  name: string;
  phone: string;
  gstin: string;
  address: string;
  /** Two-digit GST state code ('' = same as the business). */
  state: string;
};

export type Product = {
  id: string;
  name: string;
  hsn: string;
  unit: string;
  /** Selling price per unit. */
  price: number;
  /** Printed price, for price tags (optional). */
  mrp?: number;
  /** GST rate in percent. */
  gstRate: number;
  /** The price already includes GST. */
  taxIncluded: boolean;
};

export type BillType = 'tax' | 'supply' | 'estimate';

export type BillLine = {
  name: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  /** Discount in percent. */
  discount: number;
  gstRate: number;
};

export type BillStatus = 'paid' | 'unpaid' | 'partial';

export type Bill = {
  id: string;
  type: BillType;
  number: string;
  /** yyyy-mm-dd */
  date: string;
  customer: Omit<Customer, 'id'> & { id?: string };
  /** Place of supply: GST state code. */
  placeOfSupply: string;
  lines: BillLine[];
  /** Line rates include GST. */
  taxIncluded: boolean;
  notes: string;
  status: BillStatus;
  paid: number;
  createdAt: number;
  updatedAt: number;
};

export type TaxRow = { hsn: string; rate: number; taxable: number; cgst: number; sgst: number; igst: number };

export type BillTotals = {
  lines: { gross: number; discount: number; taxable: number; tax: number; amount: number }[];
  gross: number;
  discount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  tax: number;
  roundOff: number;
  total: number;
  interState: boolean;
  byRate: TaxRow[];
  qty: number;
};
