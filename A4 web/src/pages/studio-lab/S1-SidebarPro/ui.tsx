import { Check, Printer } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import type { StudioPage } from '../types';

/* Small building blocks shared by the four S1 screens. */

export type S1Api = {
  go: (page: StudioPage) => void;
  openPalette: () => void;
  toast: (message: string) => void;
  syncing: boolean;
  touch: () => void;
};

export const S1Context = createContext<S1Api>({ go: () => {}, openPalette: () => {}, toast: () => {}, syncing: false, touch: () => {} });
export const useS1 = () => useContext(S1Context);

export const EASE = [0.22, 1, 0.36, 1] as const;

export const inr = (value: number, decimals = 0) =>
  `₹${value.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="s1-kbd">{children}</kbd>;
}

/** A rupee amount that springs to its new value. */
export function Amount({ value, decimals = 2 }: { value: number; decimals?: number }) {
  const reduce = useReducedMotion();
  const spring = useSpring(value, { stiffness: 170, damping: 26, mass: 0.6 });
  useEffect(() => {
    if (reduce) spring.jump(value);
    else spring.set(value);
  }, [value, reduce, spring]);
  const text = useTransform(spring, (v) => inr(v, decimals));
  return <motion.span className="s1-num">{text}</motion.span>;
}

export function Spark({ points, color = 'var(--s1-green)' }: { points: number[]; color?: string }) {
  const w = 80;
  const h = 28;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const xy = points.map((p, i) => [(i / (points.length - 1)) * w, h - 3 - ((p - min) / (max - min || 1)) * (h - 6)]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  return (
    <svg className="s1-spark" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden>
      <path d={`${line} L${w} ${h} L0 ${h} Z`} fill={color} opacity={0.1} />
      <path d={line} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

const STATUS_TEXT = { paid: 'Paid', unpaid: 'Unpaid', partial: 'Part paid', draft: 'Draft', estimate: 'Estimate' } as const;
export function StatusPill({ status }: { status: keyof typeof STATUS_TEXT }) {
  return (
    <span className={`s1-pill is-${status}`}>
      <i />
      {STATUS_TEXT[status]}
    </span>
  );
}

export function Meter({ value, max, parts }: { value: number; max: number; parts?: { gb: number }[] }) {
  return (
    <div className="s1-meter" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      {parts ? parts.map((part, i) => <span key={i} className={`s1-meter-part p${i}`} style={{ width: `${(part.gb / max) * 100}%` }} />) : <span className="s1-meter-part p0" style={{ width: `${(value / max) * 100}%` }} />}
    </div>
  );
}

type PrintState = 'idle' | 'sending' | 'printing' | 'done';

/** "Print on Seznik": a sheet flies out of the button, then a progress fill and a tick. */
export function PrintButton({ label = 'Print on Seznik', pages = 1, onDone, compact }: { label?: string; pages?: number; onDone?: () => void; compact?: boolean }) {
  const [state, setState] = useState<PrintState>('idle');
  const [shot, setShot] = useState(0);
  const reduce = useReducedMotion();
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const run = () => {
    if (state !== 'idle') return;
    setShot((n) => n + 1);
    setState('sending');
    const t = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, reduce ? ms / 3 : ms));
    t(550, () => setState('printing'));
    t(2100, () => {
      setState('done');
      onDone?.();
    });
    t(4200, () => setState('idle'));
  };

  const text = state === 'sending' ? 'Sending…' : state === 'printing' ? `Printing ${pages > 1 ? `${pages} pages` : '1 page'}…` : state === 'done' ? 'Printed' : label;

  return (
    <button type="button" className={`s1-print${compact ? ' is-compact' : ''} is-${state}`} onClick={run} aria-live="polite">
      <AnimatePresence>
        {shot && state === 'sending' ? (
          <motion.span
            key={shot}
            className="s1-print-sheet"
            initial={{ y: 0, opacity: 0, rotate: 0, scale: 0.6 }}
            animate={{ y: -54, opacity: [0, 1, 1, 0], rotate: -8, scale: 1 }}
            transition={{ duration: 0.7, ease: EASE }}
            aria-hidden
          />
        ) : null}
      </AnimatePresence>
      <span className="s1-print-fill" />
      <span className="s1-print-label">
        {state === 'done' ? <Check size={15} strokeWidth={2.6} /> : <Printer size={15} />}
        {text}
      </span>
    </button>
  );
}

/** Mounts children after first paint (used for the bill preview iframe). */
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
