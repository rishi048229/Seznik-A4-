/**
 * Hero motion graphic: a phone sends a page over Bluetooth and the Seznik printer feeds it out,
 * line by line, with the heat line glowing at the slot. Cycles through document kinds.
 * Layers drift with the cursor. Reduced motion: a still, fully printed page.
 */
import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';

import { DOC_TITLES, DocArt, PAGE_H, PAGE_W, type DocKind } from './DocArt';

const DOCS: DocKind[] = ['invoice', 'resume', 'stencil', 'worksheet', 'agreement', 'label'];
const SLOT_Y = 474;
const PAPER_X = 200;
const PRINT_S = 3.4;
const HOLD_MS = 1700;

function useLayer(mx: MotionValue<number>, my: MotionValue<number>, depth: number) {
  const x = useTransform(mx, (v) => v * depth);
  const y = useTransform(my, (v) => v * depth);
  return { x, y };
}

export function PrinterScene({ docs = DOCS, compact = false }: { docs?: DocKind[]; compact?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [printing, setPrinting] = useState(true);
  const kind = docs[index % docs.length];
  const current = useRef(0);
  current.current = index;

  const mxRaw = useMotionValue(0);
  const myRaw = useMotionValue(0);
  const mx = useSpring(mxRaw, { stiffness: 60, damping: 18 });
  const my = useSpring(myRaw, { stiffness: 60, damping: 18 });
  const back = useLayer(mx, my, -10);
  const mid = useLayer(mx, my, 8);
  const front = useLayer(mx, my, 22);

  // Next page once this one has been out for a moment (only while on screen).
  useEffect(() => {
    if (reduce || printing || !inView) return;
    const t = window.setTimeout(() => {
      setIndex((i) => i + 1);
      setPrinting(true);
    }, HOLD_MS);
    return () => window.clearTimeout(t);
  }, [printing, inView, reduce]);

  return (
    <div
      ref={ref}
      className={`printer-scene ${compact ? 'compact' : ''}`}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        mxRaw.set((e.clientX - r.left) / r.width - 0.5);
        myRaw.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => {
        mxRaw.set(0);
        myRaw.set(0);
      }}>
      <motion.div className="ps-glow" style={back} aria-hidden />
      <motion.svg className="ps-ring" viewBox="0 0 100 100" style={back} aria-hidden>
        <circle cx="50" cy="50" r="48" fill="none" strokeWidth="0.4" strokeDasharray="1 2.2" />
      </motion.svg>

      <motion.svg viewBox="0 0 640 640" className="ps-svg" style={mid} role="img" aria-label={`A Seznik printer printing a ${DOC_TITLES[kind]}`}>
        <defs>
          <clipPath id={`above-${uid}`}>
            <rect x="0" y="-400" width="640" height={SLOT_Y + 400} />
          </clipPath>
          <linearGradient id={`body-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#38423d" />
            <stop offset="1" stopColor="#101613" />
          </linearGradient>
          <linearGradient id={`heat-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ff8a5c" stopOpacity="0" />
            <stop offset="0.2" stopColor="#ffb07a" />
            <stop offset="0.5" stopColor="#fff1c7" />
            <stop offset="0.8" stopColor="#ffb07a" />
            <stop offset="1" stopColor="#ff8a5c" stopOpacity="0" />
          </linearGradient>
          <filter id={`shadow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#003a1a" floodOpacity="0.22" />
          </filter>
          <filter id={`blur-${uid}`}>
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>

        {/* Paper coming out of the slot */}
        <g clipPath={`url(#above-${uid})`}>
          <AnimatePresence initial={false}>
            <motion.g
              key={index}
              initial={{ y: reduce ? -(PAGE_H - 14) : 0 }}
              animate={{ y: -(PAGE_H - 14) }}
              exit={{ y: -(PAGE_H + 60), x: 60, rotate: 9, opacity: 0, transition: { duration: 0.8, ease: [0.5, 0, 0.75, 0] } }}
              transition={{ duration: PRINT_S, ease: [0.35, 0.05, 0.55, 1] }}
              style={{ transformBox: 'fill-box', originX: 0.5, originY: 1 }}
              onAnimationComplete={() => {
                // Exiting pages report too; only the page being printed counts.
                if (current.current === index) setPrinting(false);
              }}
              filter={`url(#shadow-${uid})`}>
              <g transform={`translate(${PAPER_X} ${SLOT_Y})`}>
                <rect width={PAGE_W} height={PAGE_H} rx={4} fill="#fff" />
                <DocArt kind={kind} />
              </g>
            </motion.g>
          </AnimatePresence>
        </g>

        {/* Data dots travelling from the phone to the printer */}
        <motion.path
          d="M138 380 C 190 300, 270 330, 290 448"
          fill="none"
          stroke="var(--green)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="0.1 16"
          animate={reduce ? undefined : { strokeDashoffset: [0, -66] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
          opacity={printing ? 0.9 : 0.15}
          style={{ transition: 'opacity 0.4s' }}
        />

        {/* Printer */}
        <g>
          <ellipse cx="350" cy="552" rx="230" ry="14" fill="#003a1a" opacity="0.14" />
          <rect x="140" y="458" width="420" height="84" rx="26" fill={`url(#body-${uid})`} />
          <rect x="140" y="458" width="420" height="22" rx="11" fill="#4a5550" />
          <rect x="190" y={SLOT_Y - 6} width="320" height="10" rx="5" fill="#0a0f0c" />
          <motion.rect
            x="196"
            y={SLOT_Y - 4}
            width="308"
            height="6"
            rx="3"
            fill={`url(#heat-${uid})`}
            filter={`url(#blur-${uid})`}
            animate={{ opacity: printing && !reduce ? [0.5, 1, 0.6, 1] : 0 }}
            transition={{ duration: 0.5, repeat: printing ? Infinity : 0 }}
          />
          <rect x="140" y="526" width="420" height="5" fill="var(--green)" opacity="0.95" />
          <text x="250" y="512" fontSize="19" fontWeight="900" letterSpacing="-0.5" fill="#d9f1e3" fontFamily="Switzer, sans-serif">
            seznik
          </text>
          <rect x="450" y="498" width="66" height="16" rx="8" fill="#2a332e" />
          <motion.circle
            cx="527"
            cy="506"
            r="5"
            fill="#00e066"
            animate={reduce ? undefined : { opacity: printing ? [1, 0.25, 1] : 1 }}
            transition={{ duration: 0.7, repeat: Infinity }}
          />
        </g>
      </motion.svg>

      {/* Phone */}
      <motion.div className="ps-phone" style={front} aria-hidden>
        <div className="ps-phone-screen">
          <span className="ps-phone-bar" />
          <span className="ps-phone-title">{DOC_TITLES[kind]}</span>
          <span className="ps-phone-thumb">
            <svg viewBox={`0 0 ${PAGE_W} ${PAGE_H}`}>
              <rect width={PAGE_W} height={PAGE_H} rx={8} fill="#fff" />
              <DocArt kind={kind} />
            </svg>
          </span>
          <motion.span
            className="ps-phone-btn"
            key={index}
            initial={reduce ? false : { scale: 1 }}
            animate={reduce ? undefined : { scale: [1, 0.86, 1.04, 1] }}
            transition={{ duration: 0.6, times: [0, 0.3, 0.7, 1] }}>
            Print
          </motion.span>
        </div>
      </motion.div>

      {/* Floating chips */}
      {!compact ? (
        <>
          <motion.span className="ps-chip c1" style={front} animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
            <b>0</b> ink cartridges
          </motion.span>
          <motion.span className="ps-chip c2" style={back} animate={reduce ? undefined : { y: [0, 12, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
            Bluetooth
          </motion.span>
          <motion.span className="ps-chip c3" style={mid} animate={reduce ? undefined : { y: [0, -8, 0] }} transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}>
            A4 · 200 dpi
          </motion.span>
        </>
      ) : null}

      <div className="ps-caption" aria-live="polite">
        <span className={`ps-dot ${printing ? 'on' : ''}`} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={`${index}-${printing}`} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.25 }}>
            {printing ? 'Printing' : 'Printed'} · {DOC_TITLES[kind]}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
