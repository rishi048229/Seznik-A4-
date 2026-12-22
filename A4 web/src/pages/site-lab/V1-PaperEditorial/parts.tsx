import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type Variants } from 'motion/react';
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { FAQ, PRINTERS, type PrinterId } from './content';

export const EASE = [0.22, 0.8, 0.18, 1] as const;
const VIEW = { once: true, amount: 0.2 } as const;

/** Fades and lifts in once, when a fifth of it is on screen. */
export function Rise({ children, className, delay = 0, y = 26, style }: { children: ReactNode; className?: string; delay?: number; y?: number; style?: CSSProperties }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEW}
      transition={{ duration: 0.8, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

const groupV: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const itemV: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

export function Stagger({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'ul' | 'ol' }) {
  const reduce = useReducedMotion();
  const Tag = as === 'ul' ? motion.ul : as === 'ol' ? motion.ol : motion.div;
  return (
    <Tag className={className} variants={groupV} initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW}>
      {children}
    </Tag>
  );
}

export function Item({ children, className, as = 'div', style }: { children: ReactNode; className?: string; as?: 'div' | 'li'; style?: CSSProperties }) {
  const Tag = as === 'li' ? motion.li : motion.div;
  return (
    <Tag className={className} variants={itemV} style={style}>
      {children}
    </Tag>
  );
}

/** Headline whose words rise out of a baseline mask, one after another. */
export function Headline({ text, accent = [], as = 'h2', className, immediate = false }: { text: string; accent?: string[]; as?: 'h1' | 'h2' | 'h3'; className?: string; immediate?: boolean }) {
  const reduce = useReducedMotion();
  const Tag = as === 'h1' ? motion.h1 : as === 'h3' ? motion.h3 : motion.h2;
  const words = text.split(' ');
  return (
    <Tag
      className={className}
      initial={reduce ? false : 'hidden'}
      {...(immediate ? { animate: 'show' } : { whileInView: 'show', viewport: VIEW })}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: immediate ? 0.15 : 0 } } }}
      aria-label={text}>
      {words.map((word, i) => (
        <Fragment key={i}>
          <span className="v1-word" aria-hidden>
            <motion.span
              className={accent.includes(word) ? 'v1-accent' : undefined}
              variants={{ hidden: { y: '105%' }, show: { y: '0%', transition: { duration: 0.9, ease: EASE } } }}>
              {word}
            </motion.span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Tag>
  );
}

/**
 * One page of the magazine. It turns up onto the stack as it scrolls in (a slight 3D tilt that flattens), and
 * settles back a little as the next page slides over it. Margins, crop marks, a running head and a folio.
 */
export function Sheet({
  id,
  folio,
  running,
  children,
  tone = 'paper',
  tilt = 1,
  className,
}: {
  id?: string;
  folio: number;
  running: string;
  children: ReactNode;
  tone?: 'paper' | 'ink' | 'green' | 'cream';
  tilt?: 1 | -1;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress: leave } = useScroll({ target: ref, offset: ['end 0.85', 'end 0.1'] });
  const scale = useTransform(leave, [0, 1], [1, 0.975]);
  return (
    <section ref={ref} id={id} className={`v1-sheet-wrap ${className ?? ''}`}>
      <motion.article
        className={`v1-sheet tone-${tone}`}
        style={reduce ? undefined : { scale, transformPerspective: 1600 }}
        initial={reduce ? false : { rotateX: 7, rotateZ: 1.2 * tilt, y: 60 }}
        whileInView={{ rotateX: 0, rotateZ: 0, y: 0 }}
        viewport={VIEW}
        transition={{ duration: 1.1, ease: EASE }}>
        <span className="v1-crop tl" aria-hidden />
        <span className="v1-crop tr" aria-hidden />
        <span className="v1-crop bl" aria-hidden />
        <span className="v1-crop br" aria-hidden />
        <header className="v1-running">
          <span>Seznik A4</span>
          <span className="v1-running-mid">{running}</span>
          <span>No. {String(folio).padStart(2, '0')}</span>
        </header>
        <div className="v1-sheet-body">{children}</div>
        <footer className="v1-folio">
          <span>— {folio} —</span>
        </footer>
      </motion.article>
    </section>
  );
}

export function Kicker({ children, n }: { children: ReactNode; n?: string }) {
  return (
    <p className="v1-kicker">
      {n ? <span className="v1-kicker-n">{n}</span> : null}
      {children}
    </p>
  );
}

/** A printer photo with a sheet sliding out of its paper slot. */
export function PrinterFeed({ model, children, delay = 0.6, show = 0.86, float = true }: { model: PrinterId; children: ReactNode; delay?: number; show?: number; float?: boolean }) {
  const reduce = useReducedMotion();
  const p = PRINTERS.find((item) => item.id === model)!;
  const slotW = p.slot.x1 - p.slot.x0;
  const imgH = 1 / p.aspect; // in units of width
  const sheetH = slotW * 1.414 * show;
  const total = imgH * p.slot.y + sheetH;
  return (
    <div className="v1-feed" style={{ aspectRatio: `${1 / total}` }}>
      <motion.img
        src={p.src}
        alt={p.name}
        className="v1-feed-img"
        style={{ height: `${(imgH / total) * 100}%` }}
        animate={reduce || !float ? undefined : { y: [0, -4, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        draggable={false}
      />
      <div
        className="v1-feed-slot"
        style={{ top: `${((imgH * p.slot.y) / total) * 100}%`, left: `${p.slot.x0 * 100}%`, width: `${slotW * 100}%`, bottom: 0 }}>
        <motion.div
          className="v1-feed-sheet"
          initial={reduce ? false : { y: '-100%' }}
          animate={{ y: '0%' }}
          transition={{ duration: 2.6, delay, ease: [0.45, 0.05, 0.25, 1] }}>
          {children}
        </motion.div>
      </div>
    </div>
  );
}

export function Faq({ items = FAQ }: { items?: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  return (
    <div className="v1-faq">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <Rise key={item.q} delay={i * 0.03} y={14} className={`v1-faq-item ${isOpen ? 'open' : ''}`}>
            <button type="button" className="v1-faq-q" aria-expanded={isOpen} aria-controls={`v1-faq-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
              <span className="v1-faq-n">{String(i + 1).padStart(2, '0')}</span>
              <span className="v1-faq-text">{item.q}</span>
              <span className="v1-faq-sign" aria-hidden />
            </button>
            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  id={`v1-faq-${i}`}
                  className="v1-faq-a"
                  initial={reduce ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}>
                  <p>{item.a}</p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </Rise>
        );
      })}
    </div>
  );
}

export function Arrow() {
  return (
    <svg className="v1-arrow" viewBox="0 0 20 12" aria-hidden>
      <path d="M0 6 H18 M13 1 L18 6 L13 11" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function Tick() {
  return (
    <svg className="v1-tick" viewBox="0 0 16 16" aria-hidden>
      <path d="M3 8.5 L6.5 12 L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Counts up from `from` to `to` once it scrolls into view. */
export function Counter({ to, from = 0, duration = 1.4 }: { to: number; from?: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const [value, setValue] = useState(to);
  const started = useRef(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || reduce) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started.current) return;
        started.current = true;
        const t0 = performance.now();
        const tick = (now: number) => {
          const k = Math.min(1, (now - t0) / (duration * 1000));
          const eased = 1 - Math.pow(1 - k, 3);
          setValue(Math.round(from + (to - from) * eased));
          if (k < 1) requestAnimationFrame(tick);
        };
        setValue(from);
        requestAnimationFrame(tick);
      },
      { threshold: 0.3 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [to, from, duration, reduce]);
  return (
    <span ref={ref} className="v1-tabular">
      {value}
    </span>
  );
}
