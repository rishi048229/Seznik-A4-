import type { AppIconName } from '@/components/app-icon';

/**
 * "Shop from us": refills and printers sold by Seznik, ordered over WhatsApp.
 *
 * EDIT HERE before release:
 * - STORE_WHATSAPP: the business WhatsApp number with country code, digits only (e.g. '919876543210').
 *   While it is empty the "Order on WhatsApp" button is hidden; the cart offers STORE_EMAIL, or the
 *   website's shop (EXPO_PUBLIC_WEBSITE_URL + /store), instead.
 * - STORE_EMAIL: where orders go by email (also settable with EXPO_PUBLIC_STORE_EMAIL at build time).
 * - Prices below are sample prices in rupees. `mrp` is optional and shows as a struck-through price.
 */
export const STORE_WHATSAPP = '';

export const STORE_EMAIL: string = (process.env.EXPO_PUBLIC_STORE_EMAIL ?? '').trim();

/** True once a real shop number is set: only then does the shop talk about WhatsApp. */
export const ORDERS_ON_WHATSAPP = /^\d{10,15}$/.test(STORE_WHATSAPP);

/** Orders at or above this total ship free; below it, DELIVERY_FEE is added. */
export const FREE_DELIVERY_FROM = 499;
export const DELIVERY_FEE = 49;

export type StoreCategory = 'paper' | 'rolls' | 'printers' | 'extras';

export const STORE_CATEGORIES: { key: 'all' | StoreCategory; label: string; icon: AppIconName }[] = [
  { key: 'all', label: 'All', icon: 'apps' },
  { key: 'paper', label: 'A4 paper', icon: 'document' },
  { key: 'rolls', label: 'Rolls', icon: 'disc' },
  { key: 'printers', label: 'Printers', icon: 'print' },
  { key: 'extras', label: 'Extras', icon: 'briefcase' },
];

/** Which drawing to show for a product (components/store-art.tsx). */
export type StoreArtKind = 'sheets' | 'sheets-box' | 'stencil' | 'label-sheet' | 'roll' | 'roll-pack' | 'label-roll' | 'printer-a4' | 'printer-receipt' | 'printer-label' | 'case' | 'cable';

export type StoreOption = { id: string; label: string; price: number; mrp?: number };

export type StoreProduct = {
  id: string;
  name: string;
  category: StoreCategory;
  /** One line under the name. */
  tagline: string;
  art: StoreArtKind;
  /** Short facts on the product page. */
  points: string[];
  /** Pack sizes or models; the first is the default. */
  options: StoreOption[];
  badge?: 'Bestseller' | 'New' | 'Value pack';
};

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'a4-thermal-paper',
    name: 'A4 thermal paper',
    category: 'paper',
    tagline: 'The everyday refill for your A4 printer',
    art: 'sheets',
    badge: 'Bestseller',
    points: ['Sharp black print, no ink or toner', 'Smooth feed, no jams', 'Lasts 5+ years stored away from heat and sun'],
    options: [
      { id: '100', label: '100 sheets', price: 249, mrp: 299 },
      { id: '200', label: '200 sheets', price: 449, mrp: 549 },
      { id: '500', label: '500 sheets', price: 999, mrp: 1299 },
    ],
  },
  {
    id: 'a4-long-life',
    name: 'Long-life A4 paper',
    category: 'paper',
    tagline: 'For bills, agreements and records you keep',
    art: 'sheets-box',
    points: ['Print stays readable for 10+ years', 'Resists water, oil and fading', 'Best for GST bills and legal papers'],
    options: [
      { id: '100', label: '100 sheets', price: 349, mrp: 399 },
      { id: '200', label: '200 sheets', price: 649, mrp: 749 },
    ],
  },
  {
    id: 'a4-fanfold',
    name: 'A4 fan-fold paper',
    category: 'paper',
    tagline: 'One long folded stack for big print runs',
    art: 'sheets-box',
    badge: 'Value pack',
    points: ['200 joined sheets, tear along the perforation', 'Print many pages without reloading', 'Good for shops and offices'],
    options: [
      { id: '200', label: '200 sheets', price: 429, mrp: 499 },
      { id: '1000', label: '5 × 200 sheets', price: 1999, mrp: 2499 },
    ],
  },
  {
    id: 'tattoo-stencil-paper',
    name: 'Tattoo stencil paper',
    category: 'paper',
    tagline: 'Thermal transfer sheets for real stencils',
    art: 'stencil',
    badge: 'New',
    points: ['4-layer thermal transfer, A4 size', 'Works with the Tattoo studio in the app', 'Crisp lines that stay on the skin'],
    options: [
      { id: '20', label: '20 sheets', price: 399 },
      { id: '50', label: '50 sheets', price: 899, mrp: 999 },
      { id: '100', label: '100 sheets', price: 1599, mrp: 1899 },
    ],
  },
  {
    id: 'a4-sticker-sheets',
    name: 'A4 sticker sheets',
    category: 'paper',
    tagline: 'Self-adhesive thermal sheets for labels and stickers',
    art: 'label-sheet',
    points: ['Peel-off backing', 'Name stickers, price tags, shipping labels', 'Cut to any size'],
    options: [
      { id: '25', label: '25 sheets', price: 299 },
      { id: '50', label: '50 sheets', price: 549, mrp: 599 },
    ],
  },
  {
    id: 'roll-57',
    name: '57 mm billing rolls',
    category: 'rolls',
    tagline: 'For pocket and counter receipt printers',
    art: 'roll',
    badge: 'Bestseller',
    points: ['57 × 40 mm, about 25 m each', 'Bright white, BPA free', 'Fits most mobile receipt printers'],
    options: [
      { id: '10', label: 'Pack of 10', price: 199, mrp: 250 },
      { id: '50', label: 'Pack of 50', price: 849, mrp: 1100 },
    ],
  },
  {
    id: 'roll-80',
    name: '80 mm billing rolls',
    category: 'rolls',
    tagline: 'For shop counter and kitchen printers',
    art: 'roll-pack',
    points: ['80 × 50 mm, about 40 m each', 'Smooth print head friendly coating', 'For POS and restaurant printers'],
    options: [
      { id: '10', label: 'Pack of 10', price: 349, mrp: 420 },
      { id: '50', label: 'Pack of 50', price: 1499, mrp: 1899 },
    ],
  },
  {
    id: 'label-roll',
    name: 'Label rolls',
    category: 'rolls',
    tagline: 'Peel-off labels for products and parcels',
    art: 'label-roll',
    points: ['Shipping 4 × 6 in or barcode 50 × 25 mm', 'Strong adhesive', 'For label printers'],
    options: [
      { id: '4x6', label: '4×6 in · 250 labels', price: 299 },
      { id: '50x25', label: '50×25 mm · 1000 labels', price: 249 },
    ],
  },
  {
    id: 'printer-a4',
    name: 'A4 portable printer',
    category: 'printers',
    tagline: 'Palm-size, prints A4 with no ink, ever',
    art: 'printer-a4',
    badge: 'Bestseller',
    points: ['Bluetooth, works with this app', 'Rechargeable battery, prints anywhere', 'Documents, bills, photos and tattoo stencils', '1 year warranty'],
    options: [{ id: 'std', label: 'Printer + 100 sheets', price: 5999, mrp: 7999 }],
  },
  {
    id: 'printer-receipt',
    name: 'Receipt printer 58 mm',
    category: 'printers',
    tagline: 'Pocket billing printer for shops and delivery',
    art: 'printer-receipt',
    points: ['Bluetooth, prints bills in seconds', 'All-day battery', 'Takes 57 mm rolls'],
    options: [{ id: 'std', label: 'Printer + 5 rolls', price: 1899, mrp: 2499 }],
  },
  {
    id: 'printer-label',
    name: 'Label printer 4×6',
    category: 'printers',
    tagline: 'Shipping labels for Amazon, Flipkart and Meesho',
    art: 'printer-label',
    badge: 'New',
    points: ['Prints 4 × 6 in shipping labels', 'USB and Bluetooth', 'No ink, uses label rolls'],
    options: [{ id: 'std', label: 'Printer + 1 roll', price: 4499, mrp: 5999 }],
  },
  {
    id: 'carry-case',
    name: 'Carry case',
    category: 'extras',
    tagline: 'Keeps the printer and paper safe in your bag',
    art: 'case',
    points: ['Hard shell, soft lining', 'Pocket for 50 sheets and the cable', 'Fits the A4 portable printer'],
    options: [{ id: 'std', label: 'Case', price: 699, mrp: 899 }],
  },
  {
    id: 'charging-kit',
    name: 'Fast charging kit',
    category: 'extras',
    tagline: 'Spare cable and adapter for the printer',
    art: 'cable',
    points: ['USB-C cable, 1 m', '18 W wall adapter', 'Full charge in about 2 hours'],
    options: [
      { id: 'cable', label: 'Cable only', price: 199 },
      { id: 'kit', label: 'Cable + adapter', price: 499, mrp: 599 },
    ],
  },
];

export function findProduct(id: string | undefined) {
  return id ? STORE_PRODUCTS.find((item) => item.id === id) : undefined;
}

export function findOption(product: StoreProduct, optionId: string | undefined) {
  return product.options.find((option) => option.id === optionId) ?? product.options[0];
}

/** ₹1,23,456 in Indian grouping. */
export function rupees(amount: number) {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function percentOff(option: StoreOption) {
  if (!option.mrp || option.mrp <= option.price) return 0;
  return Math.round(((option.mrp - option.price) / option.mrp) * 100);
}
