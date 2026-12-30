import type { AppIconName } from '@/components/app-icon';

import { PRICES_READ, SHOP_PRODUCTS } from './shop-data';

/**
 * The Seznik shop: the printing products of seznik.in (scripts/shop reads them into shop-data.ts). Buying happens on
 * Amazon, on each product's own page there; nothing is paid or ordered inside the app or the website.
 */

/** The business WhatsApp number for questions, with country code, digits only. While empty, no page offers WhatsApp. */
export const STORE_WHATSAPP = '918237869618';

export type StoreCategory = 'a4' | 'mini' | 'label' | 'rolls' | 'labels' | 'extras';

export const STORE_CATEGORIES: { key: 'all' | StoreCategory; label: string; icon: AppIconName }[] = [
  { key: 'a4', label: 'A4 printing', icon: 'a4' },
  { key: 'mini', label: 'Mini printers', icon: 'print' },
  { key: 'label', label: 'Label printers', icon: 'pricetag' },
  { key: 'rolls', label: 'Mini rolls', icon: 'disc' },
  { key: 'labels', label: 'Labels', icon: 'pricetags' },
  { key: 'extras', label: 'Extras', icon: 'box' },
  { key: 'all', label: 'All', icon: 'apps' },
];

/** Old links (/store?cat=paper) and today's categories. */
export function storeCategory(value: string | null | undefined): 'all' | StoreCategory {
  if (value === 'paper' || value === 'printers') return 'a4';
  return STORE_CATEGORIES.find((item) => item.key === value)?.key ?? 'a4';
}

/** The drawings on the landing pages (A4 web/src/pages/store/StoreArt.tsx). */
export type StoreArtKind = 'sheets' | 'sheets-box' | 'stencil' | 'label-sheet' | 'roll' | 'roll-pack' | 'label-roll' | 'printer-a4' | 'printer-receipt' | 'printer-label' | 'case' | 'cable';

export type StoreOption = {
  id: string;
  /** Colour or pack size. */
  label: string;
  /** Rupees on seznik.in; null when it shows no price. */
  price: number | null;
  /** Name of the photo in assets/shop. */
  image: string;
  /** This product's page on Amazon. */
  amazon: string;
  /** This product's page on seznik.in, when it has one. */
  page: string | null;
};

export type StoreProduct = {
  id: string;
  name: string;
  category: StoreCategory;
  /** What it is for: A4 printers, 2 inch printers, 4 inch label printers. */
  fits: 'a4' | '2in' | '4in' | 'mini';
  tagline: string;
  points: string[];
  options: StoreOption[];
  badge?: string;
};

export const STORE_PRODUCTS = SHOP_PRODUCTS;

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

/** "₹2,098", "From ₹141", or where to look when there is no price. */
export function priceLabel(product: StoreProduct) {
  const prices = product.options.flatMap((option) => (option.price ? [option.price] : []));
  if (!prices.length) return 'See price';
  const low = Math.min(...prices);
  return low === Math.max(...prices) ? rupees(low) : `From ${rupees(low)}`;
}

export const sitePage = (option: StoreOption) => (option.page ? `https://seznik.in/products/${option.page}` : null);

const READ_ON = new Date(`${PRICES_READ}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
export const PRICE_NOTE = `Prices as shown on seznik.in on ${READ_ON}. Amazon shows the final price and delivery date.`;

/** Paper for the A4 printers first, then what goes with it: for "Suggested for you" and the top of the shop. */
export function suggestProducts({ paper, connected }: { paper: 'roll' | 'sheets' | null; connected: boolean }): { product: StoreProduct; why: string }[] {
  const order: [string, string][] =
    paper === 'sheets'
      ? [['a4-sheets', 'For the sheets you print on'], ['a4-rolls', 'Also fits your A4 printer']]
      : paper === 'roll'
        ? [['a4-rolls', 'For the roll you print on'], ['a4-sheets', 'Also fits your A4 printer']]
        : [['a4-rolls', 'Fits A4 printers'], ['a4-sheets', 'Fits A4 printers']];
  if (connected) order.push(['minix', 'Small prints and stickers'], ['josh', 'Labels and price tags']);
  else order.unshift(['a4-lite', 'Works with this app']);
  return order.flatMap(([id, why]) => {
    const product = findProduct(id);
    return product ? [{ product, why }] : [];
  });
}

/** This app and website print on the A4 printers only: said before someone buys another printer for it. */
export function printerNote(product: StoreProduct) {
  return product.category === 'mini' || product.category === 'label' ? 'This printer does not connect to this app. The app prints on the A4 Lite and A4 HD.' : null;
}

/** What goes well with a product: paper for a printer, printers for a paper, then its own shelf. */
export function relatedProducts(product: StoreProduct, count = 6): StoreProduct[] {
  const isPaper = (item: StoreProduct) => item.category === 'rolls' || item.category === 'labels' || /^a4-(rolls|sheets)$/.test(item.id);
  const score = (item: StoreProduct) =>
    (item.fits === product.fits ? 2 : 0) + (isPaper(item) !== isPaper(product) ? 1 : 0) + (item.category === product.category ? 1 : 0) + (item.badge ? 0.5 : 0);
  return STORE_PRODUCTS.filter((item) => item.id !== product.id && score(item) >= 2)
    .sort((a, b) => score(b) - score(a))
    .slice(0, count);
}
