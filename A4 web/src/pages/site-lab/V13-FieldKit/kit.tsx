/** V13 building blocks: reveals, section heads, plans, FAQ and the honest note about thermal paper. */
import { Check, ChevronDown, Crown, Info } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { FAQ, FREE, PLUS } from './content';
import { Fit } from './docs';
import { useLoop, useOnScreen } from './engine';

export const EASE = [0.16, 1, 0.3, 1] as const;
export const VIEW = { once: true, amount: 0.2 } as const;

export function useNarrow(px = 760) {
  const q = `(max-width: ${px}px)`;
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return narrow;
}

export function Reveal({ children, className, style, delay = 0, y = 24 }: { children: ReactNode; className?: string; style?: CSSProperties; delay?: number; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEW}
      transition={{ duration: 0.7, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

export function Stagger({ children, className, gap = 0.07 }: { children: ReactNode; className?: string; gap?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={VIEW}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}>
      {children}
    </motion.div>
  );
}

export function Item({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <motion.div
      className={className}
      style={style}
      variants={{ hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }}>
      {children}
    </motion.div>
  );
}

export function Head({ kicker, title, lead, center, num }: { kicker: string; title: ReactNode; lead?: ReactNode; center?: boolean; num?: string }) {
  return (
    <Reveal className={`v13-head ${center ? 'is-center' : ''}`}>
      {num ? <span className="v13-num">{num}</span> : null}
      <span className="v13-kicker">{kicker}</span>
      <h2 className="v13-h2">{title}</h2>
      {lead ? <p className="v13-lead">{lead}</p> : null}
    </Reveal>
  );
}

export function FadeNote({ compact }: { compact?: boolean }) {
  return (
    <Reveal className={`v13-note ${compact ? 'is-compact' : ''}`}>
      <div className="v13-note-tape" aria-hidden />
      <div className="v13-note-body">
        <span className="v13-note-tag">
          <Info size={15} /> Field note · paper
        </span>
        <b>Thermal prints can fade. Pick the paper for how long it must last.</b>
        <p>
          Heat and sunlight fade thermal print faster. Everyday paper is right for copies, drafts, notes and worksheets. For certificates, agreements and records,
          load <strong>Seznik long-life paper</strong>: it resists water, oil and fading and stays readable for 10+ years.
        </p>
      </div>
      <div className="v13-note-meter" aria-hidden>
        <div>
          <small>Everyday</small>
          <span>
            <i style={{ width: '50%' }} />
          </span>
          <em>5+ yrs</em>
        </div>
        <div>
          <small>Long-life</small>
          <span>
            <i style={{ width: '100%' }} />
          </span>
          <em>10+ yrs</em>
        </div>
      </div>
    </Reveal>
  );
}

export function Plans() {
  return (
    <Stagger className="v13-plans" gap={0.12}>
      <Item className="v13-plan">
        <div className="v13-plan-top">
          <b>Free</b>
          <span className="v13-price">₹0</span>
          <small>No account needed on the phone</small>
        </div>
        <ul>
          {FREE.map((x) => (
            <li key={x}>
              <Check size={16} /> {x}
            </li>
          ))}
        </ul>
        <a className="v13-btn v13-btn-ghost" href="/studio">
          Start free
        </a>
      </Item>
      <Item className="v13-plan is-plus">
        <span className="v13-plan-ribbon">
          <Crown size={13} /> For daily use
        </span>
        <div className="v13-plan-top">
          <b>Seznik Plus</b>
          <span className="v13-price">Price soon</span>
          <small>Very high limits and premium templates</small>
        </div>
        <ul>
          {PLUS.map((x) => (
            <li key={x}>
              <Check size={16} /> {x}
            </li>
          ))}
        </ul>
        <a className="v13-btn v13-btn-primary" href="/login">
          Get notified
        </a>
      </Item>
    </Stagger>
  );
}

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  return (
    <div className="v13-faq">
      {FAQ.map((f, i) => (
        <Reveal key={f.q} delay={i * 0.04} className={`v13-faq-item ${open === i ? 'is-open' : ''}`}>
          <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            <span>{f.q}</span>
            <ChevronDown size={18} />
          </button>
          <AnimatePresence initial={false}>
            {open === i ? (
              <motion.div
                key="a"
                className="v13-faq-a"
                initial={reduce ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.35, ease: EASE }}>
                <p>{f.a}</p>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </Reveal>
      ))}
    </div>
  );
}

/** A demo composition (940 × 560) that loops while on screen. */
export function Loop({ Demo, seconds = 11, className }: { Demo: (p: { t: number }) => ReactNode; seconds?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const t = useLoop(seconds, on, 0.9);
  return (
    <div ref={ref} className={`v13-demo ${className ?? ''}`}>
      <Fit w={940} h={560}>
        <Demo t={t} />
      </Fit>
    </div>
  );
}
