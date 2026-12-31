import { motion } from 'motion/react';
import { useRef, type ReactNode } from 'react';

import { GST_PERCENT, PRICE_INR, priceOf, rupeesOf } from '@/lib/plan';
import { PAY_STEPS } from '@/lib/plan-guide';
import type { BillingPeriod } from '@/lib/sync/core/types';
import { playOnce, useScene } from '~/pages/site/home/scene';
import { YEAR_SAVES } from './PlanCards';

/** Monthly or yearly. `name` keeps the green marker of two switches on one page apart. */
export function PeriodSwitch({ period, onPeriod, name }: { period: BillingPeriod; onPeriod: (p: BillingPeriod) => void; name: string }) {
  return (
    <div className="pc-periods" role="radiogroup" aria-label="Pay monthly or yearly">
      {(['month', 'year'] as const).map((p) => (
        <button key={p} type="button" role="radio" aria-checked={p === period} onClick={() => onPeriod(p)}>
          {p === period ? <motion.i layoutId={name} transition={{ type: 'spring', stiffness: 420, damping: 36 }} /> : null}
          {p === 'month' ? 'Monthly' : 'Yearly'}
          {p === 'year' ? <em>Save {YEAR_SAVES}%</em> : null}
        </button>
      ))}
    </div>
  );
}

/** Both plans as two wide bars: name, who it is for, price, button. */
export function PlanBars({ period, starter, pro }: { period: BillingPeriod; starter: ReactNode; pro: ReactNode }) {
  const price = priceOf(period);
  return (
    <div className="pb-bars">
      <section aria-label="Starter">
        <div>
          <h3>Starter</h3>
          <p>For printing at home or in the shop, on one device.</p>
        </div>
        <p className="pb-price">
          <b>₹0</b>
          <span>Free, no card needed</span>
        </p>
        {starter}
      </section>
      <section className="is-pro" aria-label="Professional">
        <div>
          <h3>Professional</h3>
          <p>For work every day, on all your devices.</p>
        </div>
        <p className="pb-price" aria-live="polite">
          <b>
            {rupeesOf(price.base)} <small>a {period}</small>
          </b>
          <span>
            {rupeesOf(price.total)} with {GST_PERCENT}% GST
          </span>
        </p>
        {pro}
      </section>
    </div>
  );
}

/** The exact cost as a bill that comes out of the printer, and what happens with the money step by step. */
export function PlanBill({ period, onPeriod }: { period: BillingPeriod; onPeriod: (p: BillingPeriod) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, ({ gsap }, el) => {
    const q = gsap.utils.selector(el);
    const line = gsap.timeline({ paused: true });
    line
      .from(q('.pb-paper'), { yPercent: -100, duration: 2.4, ease: 'none' })
      .from(q('.pb-steps li'), { x: 24, opacity: 0, duration: 0.5, ease: 'power3.out', stagger: 0.3, clearProps: 'transform,opacity' }, 0.2)
      .from(q('.pb-steps li > i'), { scale: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.3, clearProps: 'transform' }, 0.25);
    return playOnce(el, line);
  });
  const price = priceOf(period);
  const twelve = PRICE_INR.month * 12;
  return (
    <div ref={ref} className="pb">
      <div className="pb-machine">
        <PeriodSwitch period={period} onPeriod={onPeriod} name="pb-period" />
        <img src="/printers/a4-lite.webp" alt="" width={2000} height={459} loading="lazy" />
        <div className="pb-slot">
          <div className="pb-paper">
            <b>SEZNIK A4</b>
            <p>Professional, 1 {period}</p>
            <dl>
              <dt>Plan</dt>
              <dd>{rupeesOf(price.base)}</dd>
              <dt>GST {GST_PERCENT}%</dt>
              <dd>{rupeesOf(price.gst)}</dd>
              <dt className="is-total">You pay</dt>
              <dd className="is-total">{rupeesOf(price.total)}</dd>
            </dl>
            <p>{period === 'year' ? `Twelve single months cost ${rupeesOf(twelve * 100)}. A year costs ${rupeesOf(price.base)}, so you keep ${rupeesOf((twelve - PRICE_INR.year) * 100)} (before GST).` : `About ${rupeesOf(Math.round(price.total / 30 / 10) * 10)} a day with GST. A whole year is cheaper: ${rupeesOf(PRICE_INR.year * 100)} + GST.`}</p>
          </div>
        </div>
      </div>
      <ol className="pb-steps">
        {PAY_STEPS.map((s, i) => (
          <li key={s.title}>
            <i aria-hidden>{i + 1}</i>
            <div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
