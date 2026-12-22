/**
 * V5 "Blueprint": small motion + drawing kit shared by the three pages.
 * Every reveal uses whileInView with once: true and amount 0.2, and starts visible under reduced motion.
 */
import { animate, motion, useInView, useReducedMotion, type Variants } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export const EASE = [0.22, 0.8, 0.2, 1] as const;
const VIEW = { once: true, amount: 0.2 } as const;

export function Reveal({ children, className, delay = 0, y = 28, x = 0, style }: { children: ReactNode; className?: string; delay?: number; y?: number; x?: number; style?: CSSProperties }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      initial={reduce ? false : { opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={VIEW}
      transition={{ duration: 0.75, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

const parent: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const child: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

export function Stagger({ children, className, as = 'div', gap }: { children: ReactNode; className?: string; as?: 'div' | 'ul' | 'ol'; gap?: number }) {
  const reduce = useReducedMotion();
  const Comp = as === 'ul' ? motion.ul : as === 'ol' ? motion.ol : motion.div;
  const variants = gap ? { hidden: {}, show: { transition: { staggerChildren: gap } } } : parent;
  return (
    <Comp className={className} variants={variants} initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW}>
      {children}
    </Comp>
  );
}

export function Item({ children, className, as = 'div', style }: { children: ReactNode; className?: string; as?: 'div' | 'li'; style?: CSSProperties }) {
  const Comp = as === 'li' ? motion.li : motion.div;
  return (
    <Comp className={className} variants={child} style={style}>
      {children}
    </Comp>
  );
}

/** An SVG path that draws itself when it scrolls into view. */
export function Draw({ d, className, delay = 0, duration = 1.1, style }: { d: string; className?: string; delay?: number; duration?: number; style?: CSSProperties }) {
  const reduce = useReducedMotion();
  return (
    <motion.path
      d={d}
      className={className}
      style={style}
      initial={reduce ? false : { pathLength: 0, opacity: 0 }}
      whileInView={{ pathLength: 1, opacity: 1 }}
      viewport={VIEW}
      transition={{ pathLength: { duration, delay, ease: EASE }, opacity: { duration: 0.01, delay } }}
    />
  );
}

/** A number that counts up once it is on screen. */
export function Count({ to, from = 0, pad = 0 }: { to: number; from?: number; pad?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? to : from);
  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(from, to, { duration: 1.4, ease: EASE, onUpdate: (v) => setValue(Math.round(v)) });
    return () => controls.stop();
  }, [inView, reduce, from, to]);
  return (
    <span ref={ref} className="v5-tab">
      {String(reduce ? to : value).padStart(pad, '0')}
    </span>
  );
}

/** Section heading drawn as a drawing-sheet title strip: sheet number, a rule that draws in, then the title. */
export function SheetHead({ sheet, label, title, lead, align = 'left', wide = false, children }: { sheet: string; label: string; title: ReactNode; lead?: ReactNode; align?: 'left' | 'center'; wide?: boolean; children?: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <header className={`v5-head ${align === 'center' ? 'is-center' : ''} ${wide ? 'is-wide' : ''}`}>
      <Reveal y={10} className="v5-head-meta">
        <span className="v5-head-sheet">SHEET {sheet}</span>
        <motion.span
          className="v5-head-rule"
          aria-hidden
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={VIEW}
          transition={{ duration: 0.9, ease: EASE, delay: 0.1 }}
        />
        <span className="v5-head-label">{label}</span>
      </Reveal>
      <Reveal delay={0.06}>
        <h2 className="v5-h2">{title}</h2>
      </Reveal>
      {lead ? (
        <Reveal delay={0.12}>
          <p className="v5-lead">{lead}</p>
        </Reveal>
      ) : null}
      {children}
    </header>
  );
}

/** Corner ticks of a drawing frame, for any positioned box. */
export function Ticks() {
  return (
    <span className="v5-ticks" aria-hidden>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

/** A tick or a cross that draws in. */
export function Mark({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`v5-mark ${ok ? 'is-ok' : 'is-no'}`} role="img" aria-label={label}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
        {ok ? (
          <Draw d="M5 12.5l4.2 4.2L19 7" duration={0.5} delay={0.15} />
        ) : (
          <>
            <Draw d="M7 7l10 10" duration={0.4} delay={0.1} />
            <Draw d="M17 7L7 17" duration={0.4} delay={0.2} />
          </>
        )}
      </svg>
    </span>
  );
}
