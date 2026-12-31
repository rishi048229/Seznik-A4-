import { createHmac, timingSafeEqual } from 'node:crypto';
import { ApiError } from '../errors';

export interface RazorpayPayment { id: string; amount: number; currency: string; status: string }
/** The parts of a subscription we use. Times are in seconds. */
export interface RazorpaySubscription { id: string; status: string; current_end: number | null; remaining_count?: number | null }

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
const hmac = (secret: string, data: string | Buffer) => createHmac('sha256', secret).update(data).digest('hex');

/** The Razorpay calls we need. https://razorpay.com/docs/api/payments/subscriptions/ */
export class Razorpay {
  constructor(
    private keyId: string,
    private keySecret: string,
    private webhookSecret: string,
    private fetchFn: typeof fetch = (...args) => fetch(...args),
  ) {}

  private async call<T>(path: string, body?: unknown): Promise<T> {
    let res: Response;
    try {
      res = await this.fetchFn(`https://api.razorpay.com/v1${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { authorization: `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64')}`, 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(12_000),
      });
    } catch {
      throw new ApiError(502, 'payment_unavailable', 'The payment service did not answer. Try again in a minute.');
    }
    // The reply can hold account details: only its status goes further.
    if (!res.ok) throw new ApiError(502, 'payment_unavailable', 'The payment service could not do this now. Try again in a minute.');
    return (await res.json()) as T;
  }

  /** A price that repeats every month or year. `amount` in paise, everything included. */
  createPlan(period: 'month' | 'year', amount: number, name: string, description: string) {
    return this.call<{ id: string }>('/plans', { period: `${period}ly`, interval: 1, item: { name, amount, currency: 'INR', description } });
  }
  /** Renews by itself `times` times. The person has until `expireBy` (seconds) to approve it. */
  createSubscription(planRef: string, times: number, expireBy: number, notes: Record<string, string>) {
    return this.call<RazorpaySubscription>('/subscriptions', { plan_id: planRef, total_count: times, quantity: 1, expire_by: expireBy, customer_notify: true, notes });
  }
  subscription(id: string) {
    return this.call<RazorpaySubscription>(`/subscriptions/${encodeURIComponent(id)}`);
  }
  /** `atEnd`: the paid time stays and no further payment is taken. Otherwise it stops at once. */
  cancelSubscription(id: string, atEnd: boolean) {
    return this.call<RazorpaySubscription>(`/subscriptions/${encodeURIComponent(id)}/cancel`, { cancel_at_cycle_end: atEnd });
  }
  payment(id: string) {
    return this.call<RazorpayPayment>(`/payments/${encodeURIComponent(id)}`);
  }
  /** Takes a payment the bank has approved but that is not collected yet. */
  capture(p: RazorpayPayment) {
    return this.call<RazorpayPayment>(`/payments/${encodeURIComponent(p.id)}/capture`, { amount: p.amount, currency: p.currency });
  }

  /** What the checkout window hands to the browser after paying. */
  checkoutSigned(subscriptionId: string, paymentId: string, signature: string) {
    return same(hmac(this.keySecret, `${paymentId}|${subscriptionId}`), signature);
  }
  webhookSigned(raw: Buffer, signature: string) {
    return same(hmac(this.webhookSecret, raw), signature);
  }
}
