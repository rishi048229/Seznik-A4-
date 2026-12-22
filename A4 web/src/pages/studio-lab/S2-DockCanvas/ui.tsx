import { Check, Printer } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform, type HTMLMotionProps } from 'motion/react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

import type { StudioPage } from '../types';

/* Building blocks shared by the four S2 screens. */

export type S2Api = { go: (page: StudioPage) => void; toast: (message: string) => void; touch: () => void };
export const S2Context = createContext<S2Api>({ go: () => {}, toast: () => {}, touch: () => {} });
export const useS2 = () => useContext(S2Context);

export const EASE = [0.22, 1, 0.36, 1] as const;
export const SPRING = { type: 'spring', stiffness: 260, damping: 26, mass: 0.9 } as const;
export const SOFT = { type: 'spring', stiffness: 170, damping: 22 } as const;

export const inr = (value: number, decimals = 0) =>
  `₹${value.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;

/** A floating glass panel that springs in. */
export function Panel({ delay = 0, className = '', children, ...rest }: HTMLMotionProps<'section'> & { delay?: number }) {
  return (
    <motion.section
      className={`s2-panel ${className}`}
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...SPRING, delay }}
      {...rest}>
      {children}
    </motion.section>
  );
}

export function Amount({ value, decimals = 2 }: { value: number; decimals?: number }) {
  const reduce = useReducedMotion();
  const spring = useSpring(value, { stiffness: 120, damping: 20, mass: 0.7 });
  useEffect(() => {
    if (reduce) spring.jump(value);
    else spring.set(value);
  }, [value, reduce, spring]);
  const text = useTransform(spring, (v) => inr(v, decimals));
  return <motion.span className="s2-num">{text}</motion.span>;
}

/** Ring meter (storage, battery). */
export function Ring({ value, size = 64, stroke = 7, color = 'var(--s2-green)', children }: { value: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="s2-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--s2-track)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value) }}
          transition={{ duration: 1.1, ease: EASE, delay: 0.2 }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="s2-ring-in">{children}</span>
    </span>
  );
}

type PrintState = 'idle' | 'sending' | 'printing' | 'done';

/** Big pill print button: a sheet lifts out of it and drifts up, then a fill and a tick. */
export function PrintButton({ label = 'Print on Seznik', onDone, small }: { label?: string; onDone?: () => void; small?: boolean }) {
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
    t(650, () => setState('printing'));
    t(2200, () => {
      setState('done');
      onDone?.();
    });
    t(4300, () => setState('idle'));
  };
  const text = state === 'sending' ? 'Sending to A4 Lite…' : state === 'printing' ? 'Printing…' : state === 'done' ? 'Printed' : label;
  return (
    <motion.button type="button" className={`s2-print is-${state}${small ? ' is-small' : ''}`} onClick={run} whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }} transition={SOFT} aria-live="polite">
      <AnimatePresence>
        {state === 'sending' ? (
          <motion.span
            key={shot}
            className="s2-print-sheet"
            initial={{ y: 10, opacity: 0, rotate: 0, scale: 0.7 }}
            animate={{ y: -70, opacity: [0, 1, 1, 0], rotate: 6, scale: 1 }}
            transition={{ duration: 0.85, ease: EASE }}
            aria-hidden
          />
        ) : null}
      </AnimatePresence>
      <span className="s2-print-fill" />
      <span className="s2-print-label">
        {state === 'done' ? <Check size={17} strokeWidth={2.6} /> : <Printer size={17} />}
        {text}
      </span>
    </motion.button>
  );
}

export type PaperKind = 'invoice' | 'poster' | 'tags' | 'receipt' | 'worksheet' | 'cards' | 'paper';

/** A tiny A4 sheet drawn in CSS: a believable thumbnail of each kind of document. */
export function Paper({ kind, accent = '#111' }: { kind: PaperKind; accent?: string }) {
  return (
    <span className={`s2-paper k-${kind}`} style={{ ['--acc' as string]: accent }} aria-hidden>
      {kind === 'invoice' ? (
        <>
          <i className="bar" />
          <i className="l w60" />
          <i className="l w40" />
          <i className="table" />
          <i className="l w30 r" />
          <i className="qr" />
        </>
      ) : null}
      {kind === 'poster' ? (
        <>
          <b>20%</b>
          <em>OFF</em>
          <i className="l w60 c" />
          <i className="l w40 c" />
        </>
      ) : null}
      {kind === 'tags' ? (
        <span className="grid">
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      ) : null}
      {kind === 'receipt' ? (
        <>
          {[0, 1, 2].map((i) => (
            <span key={i} className="slip">
              <i className="l w50" />
              <i className="l w80" />
              <i className="l w30 r" />
            </span>
          ))}
        </>
      ) : null}
      {kind === 'worksheet' ? (
        <>
          <i className="l w50 c" />
          <span className="trace">
            {'क ख ग घ'.split(' ').map((c) => (
              <span key={c}>{c}</span>
            ))}
          </span>
          <span className="lines" />
        </>
      ) : null}
      {kind === 'cards' ? (
        <span className="grid2">
          {Array.from({ length: 10 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      ) : null}
      {kind === 'paper' ? (
        <>
          <i className="l w50" />
          <span className="q" />
          <span className="q" />
          <span className="q" />
        </>
      ) : null}
    </span>
  );
}

export function useWindowSize() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return size;
}
