import { motion } from 'motion/react';
import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';

import type { AiMark as Mark } from '@/lib/ai-marks';
import { GST_PERCENT, PRICE_INR, priceOf, rupeesOf } from '@/lib/plan';
import { PRO_NUMBERS, PRO_POINTS, STARTER_NOT, STARTER_POINTS } from '@/lib/plus-tour';
import type { BillingPeriod } from '@/lib/sync/core/types';
import { Check, Clock, Crown, FileText, X } from '~/components/icons/glyph';
import { kitNow, playInView, useScene } from '~/pages/site/home/scene';
import { AiScene } from './AiScene';
import './plans.css';

const AIS: readonly Mark[] = ['claude', 'chatgpt', 'gemini'];
/** What a year saves against twelve months, in whole percent. */
export const YEAR_SAVES = Math.round((1 - PRICE_INR.year / (PRICE_INR.month * 12)) * 100);

/** The price, counting to its new number when the period changes. */
function Amount({ paise }: { paise: number }) {
  const ref = useRef<HTMLElement>(null);
  const last = useRef(paise);
  useEffect(() => {
    const from = last.current;
    last.current = paise;
    const text = ref.current?.firstChild;
    const kit = kitNow();
    if (!text || !kit || from === paise) return;
    const n = { v: from };
    // Writes into React's own text node, so React can still change it later.
    const tween = kit.gsap.to(n, { v: paise, duration: 0.6, ease: 'power3.out', onUpdate: () => void (text.nodeValue = rupeesOf(Math.round(n.v / 100) * 100)) });
    return () => {
      tween.kill();
      text.nodeValue = rupeesOf(paise);
    };
  }, [paise]);
  return <b ref={ref}>{rupeesOf(paise)}</b>;
}

/** The light on the Professional card follows the mouse, and the card leans a little towards it. */
function lean(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const kit = kitNow();
  const card = event.currentTarget;
  const box = card.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  card.style.setProperty('--mx', `${x * 100}%`);
  card.style.setProperty('--my', `${y * 100}%`);
  kit?.gsap.to(card, { rotationY: (x - 0.5) * 5, rotationX: (0.5 - y) * 4, transformPerspective: 1100, duration: 0.6, ease: 'power2.out', overwrite: 'auto' });
}
function rest(event: PointerEvent<HTMLElement>) {
  kitNow()?.gsap.to(event.currentTarget, { rotationY: 0, rotationX: 0, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
}

/**
 * Starter and Professional side by side: the plans page and the home page both show these. `starter` and `pro` are what
 * stands under each price (a button, or the plan the person has), at the same height in both cards. `note` is the small print.
 */
export function PlanCards({ period, onPeriod, starter, pro, note, busy }: { period: BillingPeriod; onPeriod: (p: BillingPeriod) => void; starter: ReactNode; pro: ReactNode; note?: ReactNode; busy?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, ({ gsap }, el, wide) => {
    const q = gsap.utils.selector(el);
    // The cards rise, then their lines come in one after another. Once.
    const arrive = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true }, defaults: { ease: 'power3.out' } });
    arrive
      .from(q('.pc-card'), { y: 48, opacity: 0, rotationX: wide ? -9 : 0, transformPerspective: 900, transformOrigin: '50% 100%', duration: 0.8, stagger: 0.12, clearProps: 'transform,opacity' })
      .from(q('.pc-numbers > div'), { y: 18, opacity: 0, duration: 0.5, stagger: 0.09, clearProps: 'transform,opacity' }, 0.4)
      .from(q('.pc-points li'), { x: -14, opacity: 0, duration: 0.42, stagger: 0.045, clearProps: 'transform,opacity' }, 0.35)
      .from(q('.pc-points svg'), { scale: 0, duration: 0.45, ease: 'back.out(2.4)', stagger: 0.045, clearProps: 'transform' }, 0.42);
  });
  const price = priceOf(period);
  return (
    <div ref={ref} className="pc">
      <div className="pc-periods" role="radiogroup" aria-label="Pay monthly or yearly">
        {(['month', 'year'] as const).map((p) => (
          <button key={p} type="button" role="radio" aria-checked={p === period} disabled={busy} onClick={() => onPeriod(p)}>
            {p === period ? <motion.i layoutId="pc-period" transition={{ type: 'spring', stiffness: 420, damping: 36 }} /> : null}
            {p === 'month' ? 'Monthly' : 'Yearly'}
            {p === 'year' ? <em>Save {YEAR_SAVES}%</em> : null}
          </button>
        ))}
      </div>
      <section className="pc-card" aria-label="Starter">
        <div className="pc-top">
          <h3>Starter</h3>
          <p className="pc-for">Everything you need to print, on one device.</p>
          <p className="pc-price">
            <b>₹0</b> <span>free, for always</span>
          </p>
          <p className="pc-total">No card needed.</p>
        </div>
        <div className="pc-foot">{starter}</div>
        <div className="pc-body">
          <ul className="pc-points">
            {STARTER_POINTS.map((text) => (
              <li key={text}>
                <Check size={17} aria-hidden /> {text}
              </li>
            ))}
          </ul>
          <div className="pc-not">
            <b>Not in Starter</b>
            <ul>
              {STARTER_NOT.map((text) => (
                <li key={text}>
                  <X size={15} aria-hidden /> {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="pc-card is-pro" aria-label="Professional" onPointerMove={lean} onPointerLeave={rest}>
        <i className="pc-ink" aria-hidden />
        <div className="pc-top">
          <h3>
            Professional
            <span className="pc-badge">
              <Crown size={14} aria-hidden /> All included
            </span>
          </h3>
          <p className="pc-for">For work every day, on all your devices.</p>
          <div aria-live="polite">
            <p className="pc-price">
              <Amount paise={price.base} /> <span>a {period}</span> <strong>+ {GST_PERCENT}% GST</strong>
            </p>
            <p className="pc-total">
              You pay <b>{rupeesOf(price.total)}</b> a {period} in all ({rupeesOf(price.base)} + {rupeesOf(price.gst)} GST)
            </p>
          </div>
        </div>
        <div className="pc-foot">{pro}</div>
        <div className="pc-body">
          <div className="pc-numbers">
            {PRO_NUMBERS.map((n) => (
              <div key={n.text}>
                <b>{n.big}</b>
                <span>{n.text}</span>
              </div>
            ))}
          </div>
          <ul className="pc-points">
            {PRO_POINTS.map(({ text, soon }) => (
              <li key={text} className={soon ? 'is-soon' : undefined}>
                {soon ? <Clock size={17} aria-hidden /> : <Check size={17} aria-hidden />} {text}
                {soon ? <em>Coming soon</em> : null}
              </li>
            ))}
          </ul>
          <div className="pc-ai">
            <p>Connect your own AI (MCP). It makes the page, you print it.</p>
            <AiScene />
          </div>
          {note ? <div className="pc-note">{note}</div> : null}
        </div>
      </section>
    </div>
  );
}
