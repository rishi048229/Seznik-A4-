import { useEffect, useState } from 'react';

import type { BillingOrder, BillingPeriod } from '@/lib/sync/core/types';
import { readCloudConfig } from './sync/config';
import { syncController } from './sync/manager';

/** Whether the server can take payments now. The prices are in @/lib/plan, the same file the server charges from. */
export type Offer = { onSale: boolean };

let asked: Promise<Offer> | null = null;

function loadOffer(): Promise<Offer> {
  asked ??= (async (): Promise<Offer> => {
    const api = readCloudConfig()?.apiUrl;
    if (!api) return { onSale: false };
    const res = await fetch(`${api}/v1/billing/offer`);
    if (!res.ok) throw new Error(`offer ${res.status}`);
    return { onSale: ((await res.json()) as { onSale?: boolean }).onSale === true };
  })().catch((error: unknown) => {
    asked = null; // Asked again next time.
    throw error;
  });
  return asked;
}

/** `null` while it loads, `'failed'` when the server could not be asked. */
export function useOffer(): { offer: Offer | 'failed' | null; retry: () => void } {
  const [offer, setOffer] = useState<Offer | 'failed' | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let on = true;
    loadOffer().then(
      (o) => on && setOffer(o),
      () => on && setOffer('failed'),
    );
    return () => {
      on = false;
    };
  }, [n]);
  return {
    offer,
    retry: () => {
      setOffer(null);
      setN((x) => x + 1);
    },
  };
}

type Paid = { razorpay_subscription_id: string; razorpay_payment_id: string; razorpay_signature: string };
type Checkout = new (options: Record<string, unknown>) => { open: () => void };

/** Razorpay's payment window, downloaded only when somebody buys. */
function loadCheckout(): Promise<Checkout> {
  const ready = () => (window as unknown as { Razorpay?: Checkout }).Razorpay;
  const now = ready();
  if (now) return Promise.resolve(now);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => {
      const Razorpay = ready();
      if (Razorpay) resolve(Razorpay);
      else reject(new Error('no checkout'));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('no checkout'));
    };
    document.head.append(script);
  });
}

function payWindow(Razorpay: Checkout, order: BillingOrder): Promise<Paid | null> {
  return new Promise((resolve) => {
    new Razorpay({
      key: order.keyId,
      subscription_id: order.subscriptionId,
      name: 'Seznik A4',
      description: order.period === 'year' ? 'Professional, every year' : 'Professional, every month',
      theme: { color: '#00B451' },
      handler: (paid: Paid) => resolve(paid),
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Starts Professional with autopay. `closed`: the payment window was closed without paying. `pending`: paid, but not confirmed yet; the
 * server turns Professional on by itself when Razorpay tells it.
 */
export async function buyProfessional(period: BillingPeriod, onPaid: () => void): Promise<'active' | 'pending' | 'closed'> {
  const [Razorpay, order] = await Promise.all([loadCheckout(), syncController().billingOrder(period)]);
  const paid = await payWindow(Razorpay, order);
  if (!paid) return 'closed';
  onPaid();
  for (let i = 0; i < 5; i++) {
    if (i) await wait(3000);
    const done = await syncController()
      .billingConfirm({ subscriptionId: paid.razorpay_subscription_id, paymentId: paid.razorpay_payment_id, signature: paid.razorpay_signature })
      .catch(() => null);
    if (done?.status !== 'active') continue;
    // The plan on this browser changes here, and sync starts.
    await syncController().me().catch(() => undefined);
    return 'active';
  }
  return 'pending';
}
