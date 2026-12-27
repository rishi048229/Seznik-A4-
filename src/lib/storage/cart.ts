import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { DELIVERY_FEE, FREE_DELIVERY_FROM, findOption, findProduct, rupees, type StoreOption, type StoreProduct } from '@/constants/store';

/** The "Shop from us" cart and the saved delivery address, kept on this phone. */

export type CartLine = { productId: string; optionId: string; qty: number };

export type DeliveryDetails = {
  name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  /** How they want to pay once we confirm on WhatsApp. */
  payment: 'upi' | 'cod';
  note: string;
};

export type PastOrder = { id: string; at: number; summary: string; total: number; items: number };

type CartState = { lines: CartLine[]; delivery: DeliveryDetails; orders: PastOrder[] };

export const EMPTY_DELIVERY: DeliveryDetails = { name: '', phone: '', address: '', city: '', pincode: '', payment: 'upi', note: '' };

const KEY = 'a4.store.cart.v1';
const MAX_QTY = 20;

let state: CartState = { lines: [], delivery: EMPTY_DELIVERY, orders: [] };
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function commit(next: CartState) {
  state = next;
  emit();
  void AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => undefined);
}

function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  void AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<CartState>;
      state = {
        // Drop lines whose product was removed from the catalogue since.
        lines: (saved.lines ?? []).filter((line) => findProduct(line.productId)),
        delivery: { ...EMPTY_DELIVERY, ...saved.delivery },
        orders: saved.orders ?? [],
      };
      emit();
    })
    .catch(() => undefined);
}

function subscribe(listener: () => void) {
  ensureLoaded();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getState = () => state;

export function useCart() {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function addToCart(productId: string, optionId: string, qty = 1) {
  const existing = state.lines.find((line) => line.productId === productId && line.optionId === optionId);
  const lines = existing
    ? state.lines.map((line) => (line === existing ? { ...line, qty: Math.min(MAX_QTY, line.qty + qty) } : line))
    : [...state.lines, { productId, optionId, qty: Math.min(MAX_QTY, qty) }];
  commit({ ...state, lines });
}

export function setQty(productId: string, optionId: string, qty: number) {
  const lines =
    qty <= 0
      ? state.lines.filter((line) => !(line.productId === productId && line.optionId === optionId))
      : state.lines.map((line) => (line.productId === productId && line.optionId === optionId ? { ...line, qty: Math.min(MAX_QTY, qty) } : line));
  commit({ ...state, lines });
}

export function setDelivery(delivery: DeliveryDetails) {
  commit({ ...state, delivery });
}

export function clearCartAfterOrder(order: PastOrder) {
  commit({ ...state, lines: [], orders: [order, ...state.orders].slice(0, 10) });
}

/** Empties the cart, the saved delivery address and the past orders (the account's data is being removed). */
export function forgetCart() {
  loaded = true;
  commit({ lines: [], delivery: EMPTY_DELIVERY, orders: [] });
}

export const CART_MAX_QTY = MAX_QTY;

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

/** The WhatsApp message: readable for a person, complete enough to pack the order. */
export function orderMessage(cart: ReturnType<typeof priceCart>, delivery: DeliveryDetails, orderId: string) {
  const rows = cart.lines.map((line, i) => `${i + 1}. ${line.product.name} (${line.option.label}) × ${line.qty} = ${rupees(line.total)}`);
  const address = [delivery.address.trim(), [delivery.city.trim(), delivery.pincode.trim()].filter(Boolean).join(' - ')].filter(Boolean).join(', ');
  return [
    `Hi Seznik, I'd like to order (A4 Print app, order ${orderId}):`,
    '',
    ...rows,
    '',
    `Items: ${rupees(cart.subtotal)}`,
    `Delivery: ${cart.delivery ? rupees(cart.delivery) : 'Free'}`,
    `*Total: ${rupees(cart.total)}*`,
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
