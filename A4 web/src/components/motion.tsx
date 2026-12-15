/**
 * Motion kit for the website (motion/react). Every piece respects prefers-reduced-motion:
 * with reduced motion, things simply appear in place.
 *
 * - Reveal: fades and lifts its child in when it scrolls into view.
 * - Stagger + StaggerItem: children reveal one after another.
 * - SplitWords: a heading whose words rise in one by one.
 * - Counter: counts up to a number when visible.
 * - Marquee: endless horizontal strip (CSS animation, pauses on hover).
 * - Magnetic: child leans toward the cursor.
 * - TiltCard: 3D tilt + spotlight that follows the cursor.
 * - Parallax: moves its child slower or faster than the scroll.
 * - SectionHead: eyebrow + title + lead, revealed.
 */
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type HTMLMotionProps,
  type Variants,
} from 'motion/react';
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export const EASE = [0.2, 0.8, 0.2, 1] as const;

type Tag = 'div' | 'section' | 'li' | 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'article';

export function Reveal({
  children,
  delay = 0,
  y = 28,
  x = 0,
  scale = 1,
  as = 'div',
  className,
  style,
  once = true,
  amount = 0.25,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  x?: number;
  scale?: number;
  as?: Tag;
  className?: string;
  style?: CSSProperties;
  once?: boolean;
  amount?: number;
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp
      className={className}
      style={style}
      initial={reduce ? false : { opacity: 0, y, x, scale }}
      whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      viewport={{ once, amount }}
      transition={{ duration: 0.7, delay, ease: EASE }}>
      {children}
    </Comp>
  );
}

const staggerParent: Variants = {
  hidden: {},
  show: (gap: number = 0.08) => ({ transition: { staggerChildren: gap, delayChildren: 0.05 } }),
};
const staggerChild: Variants = {
  hidden: { opacity: 0, y: 26, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: EASE } },
};

export function Stagger({
  children,
  className,
  style,
  gap = 0.08,
  as = 'div',
  amount = 0.15,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  gap?: number;
  as?: Tag;
  amount?: number;
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp
      className={className}
      style={style}
      variants={staggerParent}
      custom={gap}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, amount }}>
      {children}
    </Comp>
  );
}

export function StaggerItem({
  children,
  className,
  style,
  as = 'div',
  ...rest
}: { children: ReactNode; className?: string; style?: CSSProperties; as?: Tag } & Omit<HTMLMotionProps<'div'>, 'children'>) {
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp className={className} style={style} variants={staggerChild} {...rest}>
      {children}
    </Comp>
  );
}

/** Words rise from behind a mask, one after another. Pass `accent` words to colour them green. */
export function SplitWords({
  text,
  as = 'h2',
  className,
  delay = 0,
  accent = [],
  immediate = false,
}: {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p';
  className?: string;
  delay?: number;
  accent?: string[];
  /** Animate on mount instead of on scroll (for the first screen). */
  immediate?: boolean;
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as] as typeof motion.h2;
  const words = text.split(' ');
  const accents = new Set(accent.map((w) => w.toLowerCase()));
  const trigger = immediate ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, amount: 0.4 } };
  return (
    <Comp
      className={className}
      aria-label={text}
      initial={reduce ? false : 'hidden'}
      {...trigger}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.055, delayChildren: delay } } }}>
      {words.map((word, i) => (
        <Fragment key={i}>
          <span className="split-mask" aria-hidden>
            <motion.span
              className={accents.has(word.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()) ? 'split-word accent' : 'split-word'}
              variants={{
                hidden: { y: '110%', rotate: 4 },
                show: { y: '0%', rotate: 0, transition: { duration: 0.75, ease: EASE } },
              }}>
              {word}
            </motion.span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Comp>
  );
}

export function Counter({
  to,
  from = 0,
  duration = 1.6,
  suffix = '',
  prefix = '',
  decimals = 0,
}: {
  to: number;
  from?: number;
  duration?: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? to : from);
  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(from, to, { duration, ease: EASE, onUpdate: setValue });
    return () => controls.stop();
  }, [inView, reduce, from, to, duration]);
  return (
    <span ref={ref} className="tabular">
      {prefix}
      {value.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

export function Marquee({
  children,
  speed = 40,
  reverse = false,
  className,
}: {
  children: ReactNode;
  /** Seconds per loop. */
  speed?: number;
  reverse?: boolean;
  className?: string;
}) {
  return (
    <div className={`marquee ${className ?? ''}`}>
      <div className="marquee-track" style={{ animationDuration: `${speed}s`, animationDirection: reverse ? 'reverse' : 'normal' }}>
        <div className="marquee-group">{children}</div>
        <div className="marquee-group" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}

export function Magnetic({ children, strength = 0.35, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const x = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });
  const y = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });
  const reduce = useReducedMotion();
  return (
    <motion.span
      ref={ref}
      className={`magnetic ${className ?? ''}`}
      style={{ x, y }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== 'mouse' || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}>
      {children}
    </motion.span>
  );
}

/** Card that tilts toward the cursor with a soft spotlight under it. */
export function TiltCard({
  children,
  className,
  style,
  max = 8,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Largest tilt in degrees. */
  max?: number;
}) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [max, -max]), { stiffness: 160, damping: 18 });
  const ry = useSpring(useTransform(px, [0, 1], [-max, max]), { stiffness: 160, damping: 18 });
  const sx = useTransform(px, (v) => `${v * 100}%`);
  const sy = useTransform(py, (v) => `${v * 100}%`);
  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${sx} ${sy}, var(--spot), transparent 60%)`;
  return (
    <motion.div
      className={`tilt ${className ?? ''}`}
      style={{ ...style, rotateX: reduce ? 0 : rx, rotateY: reduce ? 0 : ry, transformPerspective: 900 }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        px.set((e.clientX - r.left) / r.width);
        py.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        px.set(0.5);
        py.set(0.5);
      }}>
      <motion.span className="tilt-spot" style={{ background: spotlight }} aria-hidden />
      {children}
    </motion.div>
  );
}

export function Parallax({
  children,
  speed = 0.2,
  className,
  style,
}: {
  children: ReactNode;
  /** Positive moves up faster than the page; negative lags behind. */
  speed?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [`${speed * 100}px`, `${-speed * 100}px`]);
  return (
    <motion.div ref={ref} className={className} style={{ ...style, y: reduce ? 0 : y }}>
      {children}
    </motion.div>
  );
}

export function SectionHead({
  eyebrow,
  title,
  lead,
  accent,
  align = 'center',
}: {
  eyebrow?: string;
  title: string;
  lead?: ReactNode;
  accent?: string[];
  align?: 'center' | 'left';
}) {
  return (
    <div className={`section-headline ${align === 'left' ? 'left' : ''}`}>
      {eyebrow ? (
        <Reveal y={12}>
          <span className="eyebrow">{eyebrow}</span>
        </Reveal>
      ) : null}
      <SplitWords text={title} className="h-section" accent={accent} />
      {lead ? (
        <Reveal delay={0.15} y={16}>
          <p className="lead">{lead}</p>
        </Reveal>
      ) : null}
    </div>
  );
}

/** Thin bar at the top of the window that fills as the page scrolls. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.3 });
  return <motion.div className="scroll-progress" style={{ scaleX }} aria-hidden />;
}
