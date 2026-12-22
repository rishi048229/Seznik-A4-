/**
 * V6 "Bazaar Bright": motion helpers and the small decorative pieces (toran, marigold, scribble underline,
 * wave divider). Every reveal uses whileInView with once: true and amount 0.2, and starts visible under
 * reduced motion, so content never stays hidden.
 */
import { animate, motion, useInView, useReducedMotion, type Variants } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export const EASE = [0.2, 0.9, 0.25, 1] as const;
export const SPRING = { type: 'spring', stiffness: 260, damping: 20 } as const;
const VIEW = { once: true, amount: 0.2 } as const;

export function Reveal({ children, className, delay = 0, y = 30, x = 0, scale = 1, style, id }: { children: ReactNode; className?: string; delay?: number; y?: number; x?: number; scale?: number; style?: CSSProperties; id?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      id={id}
      className={className}
      style={style}
      initial={reduce ? false : { opacity: 0, y, x, scale }}
      whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      viewport={VIEW}
      transition={{ duration: 0.7, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

const child: Variants = {
  hidden: { opacity: 0, y: 26, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: EASE } },
};

export function Stagger({ children, className, as = 'div', gap = 0.08 }: { children: ReactNode; className?: string; as?: 'div' | 'ul' | 'ol'; gap?: number }) {
  const reduce = useReducedMotion();
  const Comp = as === 'ul' ? motion.ul : as === 'ol' ? motion.ol : motion.div;
  return (
    <Comp className={className} variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }} initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW}>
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

/** Counts up from 0 to `to` once it scrolls into view. */
export function Count({ to, prefix = '', format }: { to: number; prefix?: string; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, VIEW);
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!inView || reduce) {
      if (reduce) setN(to);
      return;
    }
    const c = animate(0, to, { duration: 1.4, ease: EASE, onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView, reduce, to]);
  const text = format ? format(n) : n.toLocaleString('en-IN');
  return (
    <span ref={ref} className="v6-num">
      {prefix}
      {text}
    </span>
  );
}

/** A hand-drawn underline that draws itself under a word. */
export function Scribble({ children, tone = 'saffron', delay = 0.3 }: { children: ReactNode; tone?: 'saffron' | 'green' | 'turmeric' | 'rani'; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <span className={`v6-scrib is-${tone}`}>
      {children}
      <svg viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden>
        <motion.path
          d="M3 11 C 40 4, 80 4, 120 8 S 180 12, 197 5"
          initial={reduce ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={VIEW}
          transition={{ duration: 0.9, delay, ease: 'easeInOut' }}
        />
      </svg>
    </span>
  );
}

/** Devanagari text in the Hindi font stack, with lang set for screen readers. */
export function Hi({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span lang="hi" className={className ? `v6-hi ${className}` : 'v6-hi'}>
      {children}
    </span>
  );
}

/** Section header: a bilingual pill, the title and a lead. */
export function Head({ hi, kicker, title, lead, align = 'left', tone }: { hi: string; kicker: string; title: ReactNode; lead?: ReactNode; align?: 'left' | 'center'; tone?: 'dark' }) {
  return (
    <Reveal className={`v6-head${align === 'center' ? ' is-center' : ''}${tone === 'dark' ? ' is-dark' : ''}`}>
      <span className="v6-pill">
        <Marigold size={18} spin={false} />
        <Hi>{hi}</Hi>
        <i aria-hidden>·</i>
        <span>{kicker}</span>
      </span>
      <h2 className="v6-h2">{title}</h2>
      {lead ? <p className="v6-lead">{lead}</p> : null}
    </Reveal>
  );
}

/** A marigold (genda) flower: two rings of petals around a dark centre. */
export function Marigold({ size = 64, spin = true, className, tone = 'saffron' }: { size?: number; spin?: boolean; className?: string; tone?: 'saffron' | 'turmeric' | 'rani' }) {
  const outer = tone === 'rani' ? '#d63a7a' : tone === 'turmeric' ? '#ffc93c' : '#f2841b';
  const inner = tone === 'rani' ? '#f27aa8' : tone === 'turmeric' ? '#ffdf7e' : '#ffb347';
  return (
    <svg className={`v6-marigold${spin ? ' is-spin' : ''}${className ? ' ' + className : ''}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      {Array.from({ length: 14 }, (_, i) => (
        <ellipse key={`o${i}`} cx="50" cy="20" rx="11" ry="19" fill={outer} transform={`rotate(${(i * 360) / 14} 50 50)`} />
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <ellipse key={`i${i}`} cx="50" cy="32" rx="8" ry="13" fill={inner} transform={`rotate(${(i * 360) / 10 + 18} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="11" fill="#9a4a06" />
      <circle cx="50" cy="50" r="5" fill="#5c2a02" />
    </svg>
  );
}

const FLAG_TONES = ['saffron', 'green', 'turmeric', 'rani', 'cream'] as const;

/** A toran: a string of little triangular flags that sway. */
export function Toran({ count = 44, className }: { count?: number; className?: string }) {
  return (
    <div className={`v6-toran${className ? ' ' + className : ''}`} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`is-${FLAG_TONES[i % FLAG_TONES.length]}`} style={{ animationDelay: `${(i % 7) * -0.4}s` }} />
      ))}
    </div>
  );
}

/** A soft wave between two bands. `from` is the colour above, the svg fills with the colour below. */
export function Wave({ className, flip }: { className?: string; flip?: boolean }) {
  return (
    <svg className={`v6-wave${flip ? ' is-flip' : ''}${className ? ' ' + className : ''}`} viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden>
      <path d="M0 30 C 120 0, 240 0, 360 30 S 600 60, 720 30 S 960 0, 1080 30 S 1320 60, 1440 30 L 1440 60 L 0 60 Z" />
    </svg>
  );
}
