import { upiLink } from '@/lib/bills/gst';
import { escapeHtml, pageCss, printableBox, madeHere, wrapPrintHtml } from '@/lib/documents/html';
import { barcodeModules, barcodeSvg, qrSvg } from '@/lib/printables/codes';

/*
 * Shop kit printables: price tags, signs, offer posters and UPI pay standees.
 * The printer is a black-only thermal A4 printer, so everything is solid black
 * on white: bold type, black borders and black badges with white text.
 */

/** Printable area of A4 with 8 mm margins, from the shared A4 page system. */
const { width: PAGE_W, height: PAGE_H } = printableBox();

const BASE_CSS = `
  ${pageCss()}
  html, body { padding: 0; margin: 0; }
  body { font-family: system-ui, -apple-system, "Noto Sans Devanagari", sans-serif; color: #000; line-height: 1.15; }
  .page { width: ${PAGE_W}mm; height: ${PAGE_H}mm; overflow: hidden; position: relative; box-sizing: border-box; page-break-after: always; break-after: page; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  .hi { font-family: "Noto Sans Devanagari", sans-serif; }
`;

function page(body: string, extraClass = '') {
  return `<div class="page ${extraClass}">${body}</div>`;
}

/** ₹ amounts the Indian way: whole rupees without decimals (1,299), any paise with both digits (1,299.50). */
function formatPrice(value: number) {
  if (!Number.isFinite(value)) return '0';
  const paise = Math.round(Math.abs(value) * 100) % 100 !== 0;
  return value.toLocaleString('en-IN', { minimumFractionDigits: paise ? 2 : 0, maximumFractionDigits: 2 });
}

const PT_PER_MM = 72 / 25.4;

/** Rough width of a price in em at a heavy weight: digits and ₹ about 0.6 em, separators about 0.3 em. */
function priceEm(text: string) {
  let em = 0;
  for (const ch of text) em += ch === ',' || ch === '.' || ch === ' ' ? 0.3 : 0.6;
  return em;
}

/* ───────────────────────── Price tags ───────────────────────── */

export type PriceTagItem = {
  name: string;
  price: number;
  mrp?: number;
  unit?: string;
  note?: string;
  /** What the barcode encodes; the name is used when empty. */
  code?: string;
};

export type PriceTagSize = 'small' | 'medium' | 'large';

export const PRICE_TAG_SIZES: Record<PriceTagSize, { cols: number; rows: number; label: string; hint: string }> = {
  small: { cols: 4, rows: 8, label: 'Small', hint: '32 a sheet' },
  medium: { cols: 3, rows: 5, label: 'Medium', hint: '15 a sheet' },
  large: { cols: 2, rows: 3, label: 'Large', hint: '6 a sheet' },
};

export function percentOff(price: number, mrp?: number) {
  if (!mrp || mrp <= price || mrp <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

/** Type sizes per tag size, in mm/pt. */
const TAG_TYPE: Record<PriceTagSize, { name: number; price: number; small: number; pad: number; barcodeChars: number }> = {
  small: { name: 9, price: 24, small: 7, pad: 2, barcodeChars: 8 },
  medium: { name: 12, price: 36, small: 9, pad: 3, barcodeChars: 12 },
  large: { name: 18, price: 60, small: 12, pad: 5, barcodeChars: 14 },
};

/** Thinnest bar a 203 dpi printer still prints cleanly: two dots. */
const MIN_BAR_MM = 0.25;

/**
 * The barcode of a tag. A typed barcode number is printed whole or, if its bars would be too thin to scan on this
 * tag, as plain numbers: never cut short, since a shortened number scans as another product. Without a number the
 * item name is used, as much of it as fits.
 */
function tagBarcode(item: PriceTagItem, max: number, cellWidthMm: number, pad: number, height: number) {
  const fits = (value: string) => barcodeModules(value) * MIN_BAR_MM <= (cellWidthMm - 2 * pad) * BAR_SHARE;
  const code = item.code?.trim();
  if (code) return fits(code) && barcodeModules(code) > 0 ? `<div class="bar">${barcodeSvg(code, 240, height)}</div>` : `<div class="note">${escapeHtml(code)}</div>`;
  let name = item.name.toUpperCase().replace(/[^A-Z0-9 \-.]/g, '').replace(/\s+/g, ' ').trim().slice(0, max).trim();
  // Bars hold English letters and numbers only: a Hindi name has none, and one made-up code on every tag would scan as the same item.
  if (!/[A-Z0-9]/.test(name)) return '';
  while (name.length > 1 && !fits(name)) name = name.slice(0, -1).trim();
  return `<div class="bar">${barcodeSvg(name, 240, height)}</div>`;
}

/** How much of the tag's inner width the bars take. */
const BAR_SHARE = 0.94;

/**
 * Fits the price on one line of the tag: at full size with the unit beside it when there is room; otherwise the
 * unit moves to its own line and, if the price alone is still too wide (a big number on a small tag), the price
 * shrinks until it fits. Estimated from character widths, so it works the same in the phone app and the website.
 */
function fitPrice(priceText: string, unitText: string, size: PriceTagSize, cellWidthMm: number) {
  const type = TAG_TYPE[size];
  const room = cellWidthMm - 2 * type.pad - 2;
  const priceMm = (priceEm(priceText) * type.price) / PT_PER_MM;
  const unitMm = unitText ? ((unitText.length + 2) * 0.55 * type.small) / PT_PER_MM + 1 : 0;
  if (priceMm + unitMm <= room) return { pt: type.price, unitBelow: false };
  const pt = Math.min(type.price, (room * PT_PER_MM) / priceEm(priceText));
  return { pt: Math.max(8, Math.floor(pt * 10) / 10), unitBelow: Boolean(unitText) };
}

function priceTag(
  item: PriceTagItem,
  size: PriceTagSize,
  opts: { showMrp: boolean; showBarcode: boolean; shopName?: string; currency: string },
  cellWidthMm: number
) {
  const off = opts.showMrp ? percentOff(item.price, item.mrp) : 0;
  const unitText = item.unit?.trim() ?? '';
  const priceText = `${opts.currency}${formatPrice(item.price)}`;
  const fit = fitPrice(priceText, unitText, size, cellWidthMm);
  const unit = unitText ? `<span class="unit${fit.unitBelow ? ' below' : ''}">/ ${escapeHtml(unitText)}</span>` : '';
  const priceStyle = fit.pt < TAG_TYPE[size].price ? ` style="font-size:${fit.pt}pt"` : '';
  const mrp =
    opts.showMrp && item.mrp && item.mrp > item.price
      ? `<div class="mrp">MRP <s>${opts.currency}${formatPrice(item.mrp)}</s>${off > 0 && size === 'small' ? ` <b class="off">${off}% OFF</b>` : ''}</div>`
      : '';
  // On a small tag the corner badge would cover the name, so the % off sits beside the MRP instead.
  const badge = off > 0 && size !== 'small' ? `<div class="badge">${off}% OFF</div>` : '';
  const note = item.note?.trim() ? `<div class="note">${escapeHtml(item.note.trim())}</div>` : '';
  const shop = opts.shopName?.trim() && size !== 'small' ? `<div class="shop">${escapeHtml(opts.shopName.trim())}</div>` : '';
  const code = opts.showBarcode ? tagBarcode(item, TAG_TYPE[size].barcodeChars, cellWidthMm, TAG_TYPE[size].pad, size === 'small' ? 50 : 64) : '';
  return `<div class="tag">
    ${badge}
    ${shop}
    <div class="name">${escapeHtml(item.name.trim() || 'Item')}</div>
    ${mrp}
    <div class="price"><span${priceStyle}>${escapeHtml(priceText)}</span>${unit}</div>
    ${note}
    ${code}
  </div>`;
}

export function priceTagsPerPage(size: PriceTagSize) {
  const { cols, rows } = PRICE_TAG_SIZES[size];
  return cols * rows;
}

export function priceTagsHtml(input: {
  items: PriceTagItem[];
  size: PriceTagSize;
  showMrp: boolean;
  showBarcode: boolean;
  fill: boolean;
  shopName?: string;
  currency?: string;
}) {
  const { cols, rows } = PRICE_TAG_SIZES[input.size];
  const perPage = cols * rows;
  const type = TAG_TYPE[input.size];
  const cellW = PAGE_W / cols;
  const cellH = PAGE_H / rows;
  const source = input.items.filter((item) => item.name.trim() || item.price > 0);
  const list = source.length > 0 ? [...source] : [{ name: 'Item name', price: 0 }];
  if (input.fill) {
    const target = Math.ceil(list.length / perPage) * perPage;
    for (let i = list.length; i < target; i += 1) list.push(list[i % source.length || 0] ?? list[0]);
  }
  const opts = { showMrp: input.showMrp, showBarcode: input.showBarcode, shopName: input.shopName, currency: input.currency ?? '₹' };
  const pages: string[] = [];
  for (let start = 0; start < list.length; start += perPage) {
    const tags = list.slice(start, start + perPage).map((item) => priceTag(item, input.size, opts, cellW));
    pages.push(page(`<div class="grid">${tags.join('')}</div>`));
  }
  return wrapPrintHtml(
    pages.join(''),
    `${BASE_CSS}
    .grid { display: grid; grid-template-columns: repeat(${cols}, ${cellW}mm); grid-auto-rows: ${cellH}mm; }
    .tag { position: relative; box-sizing: border-box; border: 0.3mm dashed #000; margin: -0.15mm; padding: ${type.pad}mm;
      display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; overflow: hidden; }
    .shop { font-size: ${type.small * 0.8}pt; font-weight: 700; letter-spacing: 0.5pt; text-transform: uppercase; }
    .name { font-size: ${type.name}pt; font-weight: 800; line-height: 1.2; max-height: 2.45em; overflow: hidden; flex: none; }
    .price { font-size: ${type.price}pt; font-weight: 900; line-height: 1; margin-top: 0.6mm; white-space: nowrap; max-width: 100%; }
    .unit { font-size: ${type.small}pt; font-weight: 700; margin-left: 1mm; }
    .unit.below { display: block; margin: 0.8mm 0 0; white-space: normal; overflow-wrap: anywhere; }
    .mrp { font-size: ${type.small}pt; font-weight: 600; margin-top: 0.6mm; }
    .mrp s { text-decoration-thickness: 0.5mm; }
    .off { background: #000; color: #fff; padding: 0.3mm 1mm; white-space: nowrap; }
    .note { font-size: ${type.small}pt; font-weight: 600; margin-top: 0.6mm; }
    .badge { position: absolute; top: 0; right: 0; background: #000; color: #fff; font-weight: 900;
      font-size: ${type.small}pt; padding: 0.6mm 1.6mm; border-bottom-left-radius: 2mm; }
    .bar { width: ${BAR_SHARE * 100}%; margin-top: 1mm; }
    .bar svg { width: 100%; height: auto; display: block; }
    `
  );
}

/* ───────────────────────── Signs ───────────────────────── */

export type SignStyle = 'bold' | 'outline' | 'banner';
export type SignOrientation = 'portrait' | 'landscape';

export type ReadySign = { id: string; en: string; hi: string; sub?: string };

/** Ready-made counter and door signs, English with a Hindi line. */
export const READY_SIGNS: ReadySign[] = [
  { id: 'open', en: 'OPEN', hi: 'दुकान खुली है' },
  { id: 'closed', en: 'CLOSED', hi: 'दुकान बंद है' },
  { id: 'back-10', en: 'Back in 10 minutes', hi: '10 मिनट में वापस आते हैं' },
  { id: 'lunch', en: 'Lunch break 1–2 PM', hi: 'भोजन अवकाश 1 से 2 बजे तक' },
  { id: 'cash-upi', en: 'Cash & UPI accepted', hi: 'नकद और UPI भुगतान स्वीकार है' },
  { id: 'no-credit', en: 'No credit, please', hi: 'आज नकद, कल उधार' },
  { id: 'fixed-price', en: 'Fixed price', hi: 'एक दाम, कोई मोलभाव नहीं' },
  { id: 'out-of-stock', en: 'Out of stock', hi: 'स्टॉक खत्म है' },
  { id: 'delivery', en: 'Home delivery available', hi: 'होम डिलीवरी उपलब्ध है' },
  { id: 'queue', en: 'Please queue here', hi: 'कृपया लाइन में आएँ' },
  { id: 'thanks', en: 'Thank you, visit again', hi: 'धन्यवाद, फिर पधारें' },
  { id: 'no-parking', en: 'No parking', hi: 'यहाँ गाड़ी खड़ी न करें' },
  { id: 'staff', en: 'Staff only', hi: 'केवल कर्मचारियों के लिए' },
  { id: 'mask', en: 'Please wear a mask', hi: 'कृपया मास्क पहनें' },
  { id: 'recharge', en: 'Mobile recharge available', hi: 'मोबाइल रिचार्ज की सुविधा उपलब्ध है' },
  { id: 'toilet', en: 'Toilet', hi: 'शौचालय' },
  { id: 'no-smoking', en: 'No smoking', hi: 'धूम्रपान निषेध' },
  { id: 'xerox', en: 'Xerox & print available', hi: 'फोटोकॉपी और प्रिंट उपलब्ध' },
];

/** Largest font (mm) at which `text` fits in a box of w × h mm. */
function fitFont(text: string, w: number, h: number, maxMm: number, minMm = 6) {
  const clean = text.trim();
  if (!clean) return minMm;
  const words = clean.split(/\s+/).map(heavyEm);
  for (let f = maxMm; f > minMm; f -= 1) {
    // No word may be wider than the box, or it would break in the middle ("PARKIN-G").
    if (Math.max(...words) * f > w) continue;
    // Lay the words out line by line, as the page will.
    let lines = 1;
    let used = 0;
    for (const word of words) {
      const next = used ? used + 0.3 * f + word * f : word * f;
      if (next > w) {
        lines += 1;
        used = word * f;
      } else used = next;
    }
    if (lines * f * 1.12 <= h) return f;
  }
  return minMm;
}

/** Width of a word in the heaviest type, in em. Capitals are much wider than small letters. */
function heavyEm(word: string) {
  let em = 0;
  for (const char of word) em += /[MWmw]/.test(char) ? 1 : /[IiJjl1.,:;!'|]/.test(char) ? 0.42 : /[A-Z&@%₹#]/.test(char) ? 0.8 : /[\u0900-\u0903\u093a-\u094f]/.test(char) ? 0.2 : 0.66;
  return em;
}

function pageBox(orientation: SignOrientation) {
  return orientation === 'landscape' ? { w: PAGE_H, h: PAGE_W } : { w: PAGE_W, h: PAGE_H };
}

/** Wraps a landscape layout so it prints turned on a portrait A4 page. */
function orient(inner: string, orientation: SignOrientation) {
  if (orientation === 'portrait') return page(inner);
  return page(`<div class="turn">${inner}</div>`);
}

const ORIENT_CSS = `
  .turn { position: absolute; left: 0; top: 0; width: ${PAGE_H}mm; height: ${PAGE_W}mm;
    transform-origin: top left; transform: translateX(${PAGE_W}mm) rotate(90deg); }
`;

function styleCss(style: SignStyle) {
  if (style === 'outline') {
    return `
      .frame { border: 2.5mm double #000; }
      .head { color: #fff; -webkit-text-stroke: 0.9mm #000; paint-order: stroke fill; }
      .head.thin { -webkit-text-stroke: 0.6mm #000; }
    `;
  }
  if (style === 'banner') {
    return `
      .frame { border: 1mm solid #000; }
      .band { background: #000; color: #fff; padding: 6mm 4mm; width: 100%; box-sizing: border-box; }
    `;
  }
  return `.frame { border: 3mm solid #000; }`;
}

export function signHtml(input: {
  headline: string;
  subline?: string;
  hindi?: string;
  style: SignStyle;
  orientation: SignOrientation;
}) {
  const { w, h } = pageBox(input.orientation);
  const inner = { w: w - 24, h: h - 24 };
  const hasHi = Boolean(input.hindi?.trim());
  const hasSub = Boolean(input.subline?.trim());
  const headShare = hasHi && hasSub ? 0.52 : hasHi || hasSub ? 0.62 : 0.85;
  const headMm = fitFont(input.headline || 'SIGN', inner.w, inner.h * headShare, input.orientation === 'landscape' ? 70 : 60);
  const hiMm = hasHi ? fitFont(input.hindi ?? '', inner.w, inner.h * 0.24, Math.max(10, headMm * 0.6), 6) : 0;
  const subMm = hasSub ? fitFont(input.subline ?? '', inner.w, inner.h * 0.18, Math.max(8, headMm * 0.4), 5) : 0;

  const head = `<div class="head" style="font-size:${headMm}mm">${escapeHtml(input.headline.trim() || 'SIGN')}</div>`;
  const headBlock = input.style === 'banner' ? `<div class="band">${head}</div>` : head;
  const body = `<div class="frame">
    ${headBlock}
    ${hasHi ? `<div class="hi line" style="font-size:${hiMm}mm">${escapeHtml(input.hindi?.trim() ?? '')}</div>` : ''}
    ${hasSub ? `<div class="sub line" style="font-size:${subMm}mm">${escapeHtml(input.subline?.trim() ?? '')}</div>` : ''}
  </div>`;

  return madeHere(wrapPrintHtml(
    orient(body, input.orientation),
    `${BASE_CSS}${ORIENT_CSS}${styleCss(input.style)}
    .frame { position: absolute; inset: 4mm; box-sizing: border-box; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 6mm; text-align: center; padding: 6mm; }
    .head { font-weight: 900; line-height: 1.08; letter-spacing: 0.2mm; word-break: break-word; }
    .line { font-weight: 800; line-height: 1.25; word-break: break-word; }
    .sub { font-weight: 700; }
    `
  ));
}

/* ───────────────────────── Offer poster ───────────────────────── */

export function offerPosterHtml(input: {
  title: string;
  offer: string;
  details?: string;
  validTill?: string;
  shopName?: string;
  style: SignStyle;
  orientation?: SignOrientation;
}) {
  const orientation = input.orientation ?? 'portrait';
  const { w, h } = pageBox(orientation);
  const innerW = w - 28;
  const titleMm = fitFont(input.title || 'SALE', innerW, h * 0.26, 80);
  const offerMm = fitFont(input.offer || '', innerW - 16, h * 0.2, 48);
  const detailsMm = input.details?.trim() ? fitFont(input.details, innerW, h * 0.16, 14, 5) : 0;
  const titleClass = input.style === 'outline' ? 'title outline' : 'title';
  const body = `<div class="poster ${input.style}">
    ${input.shopName?.trim() ? `<div class="shopname">${escapeHtml(input.shopName.trim())}</div>` : ''}
    <div class="${titleClass}" style="font-size:${titleMm}mm">${escapeHtml(input.title.trim() || 'SALE')}</div>
    ${input.offer.trim() ? `<div class="offer" style="font-size:${offerMm}mm">${escapeHtml(input.offer.trim())}</div>` : ''}
    ${detailsMm ? `<div class="details" style="font-size:${detailsMm}mm">${escapeHtml(input.details?.trim() ?? '')}</div>` : ''}
    ${input.validTill?.trim() ? `<div class="valid">Offer valid till ${escapeHtml(input.validTill.trim())}</div>` : ''}
  </div>`;
  return madeHere(wrapPrintHtml(
    orient(body, orientation),
    `${BASE_CSS}${ORIENT_CSS}
    .poster { position: absolute; inset: 4mm; box-sizing: border-box; display: flex; flex-direction: column;
      align-items: center; justify-content: space-evenly; text-align: center; padding: 8mm; }
    .poster.bold { border: 3mm solid #000; }
    .poster.outline { border: 2.5mm double #000; }
    .poster.banner { border: 1mm solid #000; }
    .shopname { font-size: 7mm; font-weight: 800; letter-spacing: 1mm; text-transform: uppercase; border-bottom: 0.8mm solid #000; padding-bottom: 2mm; }
    .title { font-weight: 900; line-height: 1; letter-spacing: 0.5mm; word-break: break-word; }
    .title.outline { color: #fff; -webkit-text-stroke: 1mm #000; paint-order: stroke fill; }
    .banner .title { background: #000; color: #fff; padding: 4mm 8mm; }
    .offer { font-weight: 900; line-height: 1.05; background: #000; color: #fff; padding: 4mm 8mm; border-radius: 4mm; word-break: break-word; }
    .banner .offer { background: #fff; color: #000; border: 1.5mm solid #000; }
    .details { font-weight: 700; line-height: 1.3; word-break: break-word; }
    .valid { font-size: 6mm; font-weight: 700; border: 0.6mm dashed #000; padding: 2mm 5mm; border-radius: 3mm; }
    `
  ));
}

/* ───────────────────────── UPI pay standee ───────────────────────── */

export type UpiLayout = 'standee' | 'twoPerSheet' | 'fourPerSheet';

export const UPI_LAYOUTS: Record<UpiLayout, { label: string; hint: string }> = {
  standee: { label: 'Standee', hint: 'Folded' },
  twoPerSheet: { label: '2 a sheet', hint: 'Counter' },
  fourPerSheet: { label: '4 a sheet', hint: 'Stickers' },
};

function nameLines(name: string, dims: { w: number; name: number }) {
  return Math.max(1, Math.ceil((name.trim().split(/\s+/).reduce((sum, word) => sum + heavyEm(word) + 0.3, 0) * dims.name) / (dims.w - 8)));
}

function upiCard(
  input: { shopName: string; upiId: string; amount?: number; phone?: string; note?: string },
  dims: { w: number; h: number; qr: number; name: number; text: number }
) {
  const link = upiLink({ upiId: input.upiId, name: input.shopName, amount: input.amount, note: input.note });
  // The amount, phone and note each take a line: the QR gives up that much height so nothing is cut off.
  const lineH = 1.25;
  const extras = [input.phone, input.note].filter((text) => text?.trim()).map((text) => Math.ceil(((text ?? '').trim().length * dims.text * 0.9 * 0.6) / (dims.w - 8)) * dims.text * 0.9 * lineH);
  if (input.amount && input.amount > 0) extras.push(dims.name * 0.8 * lineH);
  const others = 8 + 5 + dims.name * lineH * nameLines(input.shopName, dims) + dims.text * lineH + 3 + dims.text * lineH + 3 * 2.5 + extras.reduce((sum, h) => sum + h + 2.5, 0);
  const qr = Math.max(34, Math.min(dims.qr, Math.floor(dims.h - others)));
  const amount = input.amount && input.amount > 0 ? `<div class="amount" style="font-size:${dims.name * 0.8}mm">Pay ₹${formatPrice(input.amount)}</div>` : '';
  return `<div class="card" style="width:${dims.w}mm;height:${dims.h}mm">
    <div class="name" style="font-size:${dims.name}mm">${escapeHtml(input.shopName.trim() || 'Our shop')}</div>
    <div class="cta" style="font-size:${dims.text}mm">Scan &amp; pay with any UPI app</div>
    <div class="qr" style="width:${qr}mm;height:${qr}mm">${qrSvg(link, 400)}</div>
    ${amount}
    <div class="vpa" style="font-size:${dims.text}mm">UPI ID: <b>${escapeHtml(input.upiId.trim())}</b></div>
    ${input.phone?.trim() ? `<div class="phone" style="font-size:${dims.text * 0.9}mm">Ph: ${escapeHtml(input.phone.trim())}</div>` : ''}
    ${input.note?.trim() ? `<div class="phone" style="font-size:${dims.text * 0.9}mm">${escapeHtml(input.note.trim())}</div>` : ''}
  </div>`;
}

export function upiStandeeHtml(input: {
  shopName: string;
  upiId: string;
  amount?: number;
  phone?: string;
  note?: string;
  layout: UpiLayout;
}) {
  let body = '';
  if (input.layout === 'standee') {
    const half = PAGE_H / 2;
    const dims = { w: PAGE_W, h: half, qr: 82, name: fitFont(input.shopName || 'Our shop', PAGE_W - 20, 16, 13, 6), text: 5 };
    const card = upiCard(input, dims);
    body = page(`
      <div class="half top">${card}</div>
      <div class="fold"><span>fold here</span></div>
      <div class="half">${card}</div>
    `);
  } else if (input.layout === 'twoPerSheet') {
    const dims = { w: PAGE_W, h: PAGE_H / 2, qr: 86, name: fitFont(input.shopName || 'Our shop', PAGE_W - 20, 16, 13, 6), text: 5 };
    const card = upiCard(input, dims);
    body = page(`<div class="stack">${card}<div class="cut"></div>${card}</div>`);
  } else {
    const w = PAGE_W / 2;
    const dims = { w, h: PAGE_H / 2, qr: 62, name: fitFont(input.shopName || 'Our shop', w - 14, 12, 9, 4.5), text: 3.6 };
    const card = upiCard(input, dims);
    body = page(`<div class="four">${card}${card}${card}${card}</div>`);
  }

  return madeHere(wrapPrintHtml(
    body,
    `${BASE_CSS}
    .half { height: ${PAGE_H / 2}mm; overflow: hidden; }
    .half.top { transform: rotate(180deg); }
    .fold { position: absolute; left: 0; right: 0; top: ${PAGE_H / 2}mm; border-top: 0.4mm dashed #000; height: 0; }
    .fold span { position: absolute; right: 4mm; top: -3mm; background: #fff; padding: 0 2mm; font-size: 3mm; font-weight: 600; }
    .stack { display: flex; flex-direction: column; }
    .cut { border-top: 0.4mm dashed #000; height: 0; }
    .four { display: grid; grid-template-columns: ${PAGE_W / 2}mm ${PAGE_W / 2}mm; }
    .four .card { border: 0.3mm dashed #000; margin: -0.15mm; }
    .card { box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 2.5mm; text-align: center; padding: 4mm; overflow: hidden; }
    .name { font-weight: 900; line-height: 1.05; word-break: break-word; }
    .cta { font-weight: 800; background: #000; color: #fff; padding: 1.5mm 4mm; border-radius: 2mm; }
    .qr { border: 0.8mm solid #000; padding: 1.5mm; box-sizing: content-box; }
    .qr svg { width: 100%; height: 100%; display: block; }
    .amount { font-weight: 900; }
    .vpa { font-weight: 600; word-break: break-all; }
    .phone { font-weight: 600; }
    `
  ));
}
