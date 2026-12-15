import {
  DELIVERY_FEE,
  FREE_DELIVERY_FROM,
  STORE_WHATSAPP,
  findOption,
  findProduct,
  rupees,
  type StoreOption,
  type StoreProduct,
} from '@/constants/store';
import { createStore } from '~/lib/store';

/** "Shop from us": the same cart and WhatsApp order message as the phone app, kept in this browser. */

export type CartLine = { productId: string; optionId: string; qty: number };

export type DeliveryDetails = {
  name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  payment: 'upi' | 'cod';
  note: string;
};

export type PastOrder = { id: string; at: number; summary: string; total: number; items: number };

type CartState = { lines: CartLine[]; delivery: DeliveryDetails; orders: PastOrder[] };

export const EMPTY_DELIVERY: DeliveryDetails = { name: '', phone: '', address: '', city: '', pincode: '', payment: 'upi', note: '' };
export const CART_MAX_QTY = 20;

const cart = createStore<CartState>('a4.store.cart.v1', { lines: [], delivery: EMPTY_DELIVERY, orders: [] });

export const useCart = () => cart.use();

export function addToCart(productId: string, optionId: string, qty = 1) {
  cart.set((state) => {
    const existing = state.lines.find((line) => line.productId === productId && line.optionId === optionId);
    const lines = existing
      ? state.lines.map((line) => (line === existing ? { ...line, qty: Math.min(CART_MAX_QTY, line.qty + qty) } : line))
      : [...state.lines, { productId, optionId, qty }];
    return { ...state, lines };
  });
}

export function setQty(productId: string, optionId: string, qty: number) {
  cart.set((state) => ({
    ...state,
    lines: state.lines
      .map((line) => (line.productId === productId && line.optionId === optionId ? { ...line, qty: Math.min(CART_MAX_QTY, qty) } : line))
      .filter((line) => line.qty > 0),
  }));
}

export function setDelivery(delivery: DeliveryDetails) {
  cart.set((state) => ({ ...state, delivery }));
}

export function clearCartAfterOrder(order: PastOrder) {
  cart.set((state) => ({ ...state, lines: [], orders: [order, ...state.orders].slice(0, 20) }));
}

export type PricedLine = CartLine & { product: StoreProduct; option: StoreOption; total: number };

export function priceCart(lines: CartLine[]) {
  const priced: PricedLine[] = [];
  for (const line of lines) {
    const product = findProduct(line.productId);
    if (!product) continue;
    const option = findOption(product, line.optionId);
    priced.push({ ...line, product, option, total: option.price * line.qty });
  }
  const subtotal = priced.reduce((sum, line) => sum + line.total, 0);
  const savings = priced.reduce((sum, line) => sum + (line.option.mrp ? (line.option.mrp - line.option.price) * line.qty : 0), 0);
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  const count = priced.reduce((sum, line) => sum + line.qty, 0);
  return { lines: priced, subtotal, savings, delivery, total: subtotal + delivery, count };
}

export function orderMessage(priced: ReturnType<typeof priceCart>, delivery: DeliveryDetails, orderId: string) {
  const rows = priced.lines.map((line, i) => `${i + 1}. ${line.product.name} (${line.option.label}) × ${line.qty} = ${rupees(line.total)}`);
  const address = [delivery.address.trim(), [delivery.city.trim(), delivery.pincode.trim()].filter(Boolean).join(' - ')].filter(Boolean).join(', ');
  return [
    `Hi Seznik, I'd like to order (A4 web, order ${orderId}):`,
    '',
    ...rows,
    '',
    `Items: ${rupees(priced.subtotal)}`,
    `Delivery: ${priced.delivery ? rupees(priced.delivery) : 'Free'}`,
    `*Total: ${rupees(priced.total)}*`,
    '',
    `Name: ${delivery.name.trim()}`,
    `Phone: ${delivery.phone.trim()}`,
    `Address: ${address}`,
    `Payment: ${delivery.payment === 'upi' ? 'UPI (please send the payment link)' : 'Cash on delivery'}`,
    delivery.note.trim() ? `Note: ${delivery.note.trim()}` : '',
  ]
    .filter((line, i, all) => line !== '' || all[i - 1] !== '')
    .join('\n')
    .trim();
}

/** wa.me link to the business number, or WhatsApp's own chat picker while the number is not set. */
export function whatsappUrl(text: string) {
  const encoded = encodeURIComponent(text);
  return STORE_WHATSAPP ? `https://wa.me/${STORE_WHATSAPP}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
