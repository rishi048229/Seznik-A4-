/** Building blocks for V9 "Playful Pop": bouncy reveals, confetti, the printer mascot and paper mock-ups. */
import { ChevronDown, Star } from 'lucide-react';
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export const BOUNCE = { type: 'spring', stiffness: 260, damping: 15 } as const;
export const SOFT = { type: 'spring', stiffness: 180, damping: 20 } as const;
const VIEW = { once: true, amount: 0.2 } as const;

/** Springs its child in when it scrolls into view, landing on an optional sticker tilt. */
export function Pop({
  children,
  className,
  style,
  delay = 0,
  y = 34,
  tilt = 0,
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  y?: number;
  tilt?: number;
  hover?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      initial={reduce ? { rotate: tilt } : { opacity: 0, y, scale: 0.92, rotate: tilt * 3 }}
      whileInView={{ opacity: 1, y: 0, scale: 1, rotate: tilt }}
      whileHover={hover && !reduce ? { rotate: 0, y: -8, scale: 1.03, transition: BOUNCE } : undefined}
      viewport={VIEW}
      transition={{ ...BOUNCE, delay }}>
      {children}
    </motion.div>
  );
}

/** Staggered group: children made with <PopItem> bounce in one after another. */
export function PopGroup({ children, className, gap = 0.08, style }: { children: ReactNode; className?: string; gap?: number; style?: CSSProperties }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={VIEW}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}>
      {children}
    </motion.div>
  );
}

export function PopItem({ children, className, tilt = 0, style, hover = true }: { children: ReactNode; className?: string; tilt?: number; style?: CSSProperties; hover?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={{ ...style, rotate: tilt }}
      variants={{ hidden: { opacity: 0, y: 40, scale: 0.85, rotate: tilt * 4 }, show: { opacity: 1, y: 0, scale: 1, rotate: tilt, transition: BOUNCE } }}
      whileHover={hover && !reduce ? { rotate: 0, y: -8, scale: 1.035, transition: BOUNCE } : undefined}>
      {children}
    </motion.div>
  );
}

/** Counts up once when visible. */
export function Count({ to, from = 0 }: { to: number; from?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? to : from);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(from, to, { duration: 1.4, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => setValue(Math.round(v)) });
    return () => c.stop();
  }, [inView, reduce, from, to]);
  return <span ref={ref}>{value}</span>;
}

/** Hand-drawn squiggle underline. */
export function Squiggle({ color = 'var(--v9-tomato)', className }: { color?: string; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <svg className={`v9-squiggle ${className ?? ''}`} viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden>
      <motion.path
        d="M4 16 C 30 4, 50 4, 72 14 S 116 24, 140 12 S 186 2, 210 13 S 256 22, 296 8"
        fill="none"
        stroke={color}
        strokeWidth="7"
        strokeLinecap="round"
        initial={reduce ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={VIEW}
        transition={{ duration: 0.9, delay: 0.4, ease: 'easeInOut' }}
      />
    </svg>
  );
}

/* ------------------------------------------------------------ confetti */

type Bit = { kind: 'dot' | 'sq' | 'tri' | 'star' | 'wave' | 'ring'; x: string; y: string; c: string; s: number; r: number; d: number };

export function Confetti({ bits, className }: { bits: Bit[]; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={`v9-confetti ${className ?? ''}`} aria-hidden>
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className={`v9-bit v9-bit-${b.kind}`}
          style={{ left: b.x, top: b.y, width: b.s, height: b.s, color: b.c, ['--c' as string]: b.c }}
          initial={reduce ? { rotate: b.r } : { opacity: 0, scale: 0, rotate: b.r - 90 }}
          animate={
            reduce
              ? { opacity: 1, scale: 1, rotate: b.r }
              : { opacity: 1, scale: 1, rotate: [b.r, b.r + 25, b.r], y: [0, -14, 0] }
          }
          transition={
            reduce
              ? undefined
              : {
                  opacity: { duration: 0.3, delay: 0.3 + i * 0.05 },
                  scale: { ...BOUNCE, delay: 0.3 + i * 0.05 },
                  rotate: { duration: 4 + b.d, repeat: Infinity, ease: 'easeInOut' },
                  y: { duration: 3 + b.d, repeat: Infinity, ease: 'easeInOut' },
                }
          }>
          {b.kind === 'star' ? <Star size={b.s} fill="currentColor" strokeWidth={0} /> : null}
          {b.kind === 'wave' ? (
            <svg viewBox="0 0 40 14" width={b.s * 1.6} height={b.s * 0.6}>
              <path d="M2 7 Q 7 1 12 7 T 22 7 T 32 7 T 38 7" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
          ) : null}
        </motion.span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ mascot */

/**
 * "Pip", the A4 Lite photo with a face, arms and legs drawn on top. It wobbles, blinks, looks around and
 * keeps printing a worksheet out of its paper slot (slot position from PRINTER_PHOTO_INFO: y 81 %, x 14.5–85.5 %).
 */
export function Mascot({ sheet = 'worksheet', size = 'lg' }: { sheet?: 'worksheet' | 'bill' | 'stickers'; size?: 'lg' | 'sm' }) {
  const reduce = useReducedMotion();
  const loop = (duration: number, extra: object = {}) => (reduce ? undefined : { duration, repeat: Infinity, ease: 'easeInOut' as const, ...extra });
  return (
    <div className={`v9-mascot v9-mascot-${size}`} role="img" aria-label="Seznik A4 Lite printer drawn as a smiling character, printing a page">
      <motion.div className="v9-mascot-bob" animate={reduce ? undefined : { y: [0, -10, 0], rotate: [-2.5, 2.5, -2.5] }} transition={loop(2.6)}>
        <div className="v9-mascot-body">
          {/* arms */}
          <motion.svg className="v9-arm v9-arm-l" viewBox="0 0 60 60" animate={reduce ? undefined : { rotate: [0, -28, 0] }} transition={loop(1.3)}>
            <path d="M56 40 C 40 40, 24 30, 14 12" fill="none" stroke="var(--v9-ink)" strokeWidth="7" strokeLinecap="round" />
            <circle cx="13" cy="10" r="8" fill="var(--v9-sun)" stroke="var(--v9-ink)" strokeWidth="4" />
          </motion.svg>
          <motion.svg className="v9-arm v9-arm-r" viewBox="0 0 60 60" animate={reduce ? undefined : { rotate: [0, 18, 0] }} transition={loop(1.7, { delay: 0.4 })}>
            <path d="M4 40 C 20 40, 36 30, 46 12" fill="none" stroke="var(--v9-ink)" strokeWidth="7" strokeLinecap="round" />
            <circle cx="47" cy="10" r="8" fill="var(--v9-sun)" stroke="var(--v9-ink)" strokeWidth="4" />
          </motion.svg>
          {/* legs */}
          <motion.span className="v9-leg v9-leg-l" animate={reduce ? undefined : { y: [0, -6, 0] }} transition={loop(0.65)} />
          <motion.span className="v9-leg v9-leg-r" animate={reduce ? undefined : { y: [-6, 0, -6] }} transition={loop(0.65)} />
          <div className="v9-mascot-photo">
            <img src="/printers/a4-lite.webp" alt="" draggable={false} />
            {/* face */}
            <svg className="v9-face" viewBox="0 0 2000 459" preserveAspectRatio="none" aria-hidden>
              <ellipse cx="700" cy="250" rx="62" ry="26" fill="#ff8fa3" opacity="0.75" />
              <ellipse cx="1300" cy="250" rx="62" ry="26" fill="#ff8fa3" opacity="0.75" />
              <path d="M905 250 Q 1000 330 1095 250" fill="none" stroke="#fff" strokeWidth="22" strokeLinecap="round" />
            </svg>
            <div className="v9-eyes">
              {[0, 1].map((k) => (
                <motion.span key={k} className="v9-eye" animate={reduce ? undefined : { scaleY: [1, 1, 0.1, 1, 1] }} transition={loop(4, { times: [0, 0.46, 0.5, 0.54, 1] })}>
                  <motion.i animate={reduce ? undefined : { x: [0, 5, 5, -5, 0], y: [0, 2, -2, 0, 0] }} transition={loop(5)} />
                </motion.span>
              ))}
            </div>
            <div className="v9-mascot-feed">
              <motion.div
                className="v9-mascot-sheet"
                initial={reduce ? false : { y: '-100%' }}
                animate={reduce ? { y: 0 } : { y: ['-100%', '0%', '0%', '-100%'] }}
                transition={reduce ? undefined : { duration: 6, times: [0, 0.4, 0.85, 1], repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}>
                {sheet === 'worksheet' ? <WorksheetDoc compact /> : sheet === 'bill' ? <BillDoc compact /> : <StickerSheet compact />}
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>
      <motion.span className="v9-mascot-shadow" animate={reduce ? undefined : { scaleX: [1, 0.86, 1] }} transition={loop(2.6)} />
    </div>
  );
}

/* ------------------------------------------------------------ paper mock-ups */

export function WorksheetDoc({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`v9-doc v9-ws ${compact ? 'is-compact' : ''}`} aria-hidden>
      <div className="v9-doc-head">
        <b>Alphabet tracing</b>
        <span>Name: Diya</span>
      </div>
      {['Aa', 'Bb', 'Cc'].map((pair) => (
        <div key={pair} className="v9-ws-row">
          <span className="v9-ws-big">{pair}</span>
          {Array.from({ length: compact ? 4 : 5 }, (_, k) => (
            <span key={k} className="v9-ws-dot">
              {pair}
            </span>
          ))}
        </div>
      ))}
      <div className="v9-ws-stars">
        {[0, 1, 2].map((k) => (
          <Star key={k} size={compact ? 11 : 15} fill="currentColor" strokeWidth={0} />
        ))}
      </div>
    </div>
  );
}

export function BillDoc({ compact = false, stamp = false }: { compact?: boolean; stamp?: boolean }) {
  const reduce = useReducedMotion();
  const rows: [string, string, string][] = [
    ['Notebooks × 20', '₹45', '₹900'],
    ['Gel pens × 30', '₹10', '₹300'],
    ['Geometry box × 4', '₹120', '₹480'],
  ];
  return (
    <div className={`v9-doc v9-bill ${compact ? 'is-compact' : ''}`} aria-hidden>
      <div className="v9-bill-top">
        <div>
          <b>Sharma Stationers</b>
          <small>GSTIN 07ABCDE1234F1Z5</small>
        </div>
        <span className="v9-bill-tag">TAX INVOICE</span>
      </div>
      <div className="v9-bill-meta">
        <span>INV/25-26/104</span>
        <span>Bill to: Bright Kids School</span>
      </div>
      <div className="v9-bill-rows">
        {rows.map(([a, b, c]) => (
          <div key={a} className="v9-bill-row">
            <span>{a}</span>
            <span>{b}</span>
            <b>{c}</b>
          </div>
        ))}
      </div>
      <div className="v9-bill-tax">
        <span>CGST 6%</span>
        <span>₹100.80</span>
        <span>SGST 6%</span>
        <span>₹100.80</span>
      </div>
      <div className="v9-bill-total">
        <span>Total</span>
        <b>₹1,881.60</b>
      </div>
      {stamp ? (
        <motion.span
          className="v9-bill-stamp"
          initial={reduce ? { rotate: -14 } : { opacity: 0, scale: 2.4, rotate: -30 }}
          whileInView={{ opacity: 1, scale: 1, rotate: -14 }}
          viewport={VIEW}
          transition={{ ...BOUNCE, delay: 0.7 }}>
          PAID
        </motion.span>
      ) : null}
    </div>
  );
}

const STICKER_NAMES = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Ishaan', 'Anaya', 'Vihaan', 'Sara'];
const STICKER_TONES = ['var(--v9-peach)', 'var(--v9-sky-2)', 'var(--v9-butter)', 'var(--v9-mint-2)', 'var(--v9-lilac)', 'var(--v9-pink)'];

export function StickerSheet({ compact = false, peel = false }: { compact?: boolean; peel?: boolean }) {
  const reduce = useReducedMotion();
  const names = compact ? STICKER_NAMES.slice(0, 6) : STICKER_NAMES;
  return (
    <div className={`v9-doc v9-stk ${compact ? 'is-compact' : ''}`} aria-hidden>
      {names.map((name, k) => (
        <motion.span
          key={name}
          className="v9-stk-item"
          style={{ background: STICKER_TONES[k % STICKER_TONES.length] }}
          animate={peel && !reduce && k === 1 ? { rotate: [0, -10, 0], y: [0, -6, 0] } : undefined}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
          <Star size={compact ? 9 : 12} fill="currentColor" strokeWidth={0} />
          {name}
        </motion.span>
      ))}
    </div>
  );
}

export function TablesDoc() {
  return (
    <div className="v9-doc v9-tables" aria-hidden>
      <div className="v9-doc-head">
        <b>Times tables · 7</b>
        <span>Class 3</span>
      </div>
      <div className="v9-tables-grid">
        {Array.from({ length: 10 }, (_, k) => (
          <span key={k}>
            7 × {k + 1} = <i>{k % 3 === 2 ? '' : 7 * (k + 1)}</i>
          </span>
        ))}
      </div>
    </div>
  );
}

export function CanvasDoc() {
  const reduce = useReducedMotion();
  const loop = (duration: number, delay = 0) => (reduce ? undefined : { duration, repeat: Infinity, ease: 'easeInOut' as const, delay });
  return (
    <div className="v9-doc v9-canvas" aria-hidden>
      <motion.span className="v9-cv-title" animate={reduce ? undefined : { rotate: [-3, 3, -3] }} transition={loop(4)}>
        Birthday party!
      </motion.span>
      <motion.span className="v9-cv-circle" animate={reduce ? undefined : { scale: [1, 1.15, 1] }} transition={loop(3)} />
      <motion.span className="v9-cv-tri" animate={reduce ? undefined : { rotate: [0, 20, 0] }} transition={loop(5, 0.5)} />
      <motion.span className="v9-cv-star" animate={reduce ? undefined : { y: [0, -8, 0] }} transition={loop(2.4, 0.2)}>
        <Star size={30} fill="currentColor" strokeWidth={0} />
      </motion.span>
      <span className="v9-cv-qr">
        {Array.from({ length: 16 }, (_, k) => (
          <b key={k} style={{ opacity: [1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1][k] }} />
        ))}
      </span>
      <span className="v9-cv-handles" />
    </div>
  );
}

export function LabelDoc() {
  return (
    <div className="v9-doc v9-label" aria-hidden>
      <small>SHIP TO</small>
      <b>Priya Nair</b>
      <span>14 MG Road, Kochi 682016</span>
      <span className="v9-label-bars">
        {Array.from({ length: 28 }, (_, k) => (
          <i key={k} style={{ width: [2, 1, 3, 1, 2, 1][k % 6] }} />
        ))}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------ marquee ribbon */

export function Ribbon({ items, tone = 'sun', reverse = false, tilt = -2 }: { items: string[]; tone?: string; reverse?: boolean; tilt?: number }) {
  const reduce = useReducedMotion();
  const row = [...items, ...items];
  return (
    <div className={`v9-ribbon t9-${tone}`} style={{ transform: `rotate(${tilt}deg)` }}>
      <motion.div
        className="v9-ribbon-track"
        animate={reduce ? undefined : { x: reverse ? ['-50%', '0%'] : ['0%', '-50%'] }}
        transition={{ duration: items.length * 3.2, repeat: Infinity, ease: 'linear' }}>
        {row.map((item, i) => (
          <span key={i} className="v9-ribbon-item">
            <Star size={16} fill="currentColor" strokeWidth={0} />
            {item}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------ FAQ */

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  return (
    <div className="v9-faq">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <Pop key={item.q} delay={i * 0.04} y={20} tilt={i % 2 ? 0.4 : -0.4}>
            <div className={`v9-faq-item ${isOpen ? 'open' : ''}`}>
              <button type="button" aria-expanded={isOpen} aria-controls={`v9-faq-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                <span>{item.q}</span>
                <motion.span className="v9-faq-chev" animate={{ rotate: isOpen ? 180 : 0 }} transition={BOUNCE}>
                  <ChevronDown size={20} aria-hidden />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    id={`v9-faq-${i}`}
                    className="v9-faq-a"
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}>
                    <p>{item.a}</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </Pop>
        );
      })}
    </div>
  );
}

/** Section heading: sticker eyebrow, chunky title, optional lead. */
export function Head({ eyebrow, title, lead, tone = 'sun', align = 'center' }: { eyebrow: string; title: ReactNode; lead?: ReactNode; tone?: string; align?: 'center' | 'left' }) {
  return (
    <div className={`v9-head align-${align}`}>
      <Pop tilt={-3} y={16}>
        <span className={`v9-eyebrow t9-${tone}`}>{eyebrow}</span>
      </Pop>
      <Pop delay={0.06}>
        <h2 className="v9-h2">{title}</h2>
      </Pop>
      {lead ? (
        <Pop delay={0.12}>
          <p className="v9-lead">{lead}</p>
        </Pop>
      ) : null}
    </div>
  );
}
