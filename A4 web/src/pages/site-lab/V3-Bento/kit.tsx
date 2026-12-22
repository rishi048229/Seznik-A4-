/**
 * V3 Bento: motion helpers and the live mini-demos that sit inside the bento cards.
 * Everything respects prefers-reduced-motion (things appear in place, loops stop).
 */
import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useSpring, type HTMLMotionProps } from 'motion/react';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';

import type { DocKind } from './content';

export const EASE = [0.22, 1, 0.36, 1] as const;
export const VIEW = { once: true, amount: 0.2 } as const;

/* ------------------------------------------------------------------ reveal */

export function Reveal({ children, className, delay = 0, y = 26 }: { children: ReactNode; className?: string; delay?: number; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEW}
      transition={{ duration: 0.75, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/** A bento card: reveals itself, lifts and tilts toward the mouse. */
export function Card({
  children,
  className = '',
  delay = 0,
  tilt = 5,
  ...rest
}: { children: ReactNode; className?: string; delay?: number; tilt?: number } & Omit<HTMLMotionProps<'article'>, 'children'>) {
  const reduce = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 200, damping: 18 });
  const sry = useSpring(ry, { stiffness: 200, damping: 18 });
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== 'mouse' || !tilt) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * tilt * 2);
    rx.set(-(py - 0.5) * tilt * 2);
    e.currentTarget.style.setProperty('--mx', `${px * 100}%`);
    e.currentTarget.style.setProperty('--my', `${py * 100}%`);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };
  return (
    <motion.article
      className={`b-card ${className}`}
      initial={reduce ? false : { opacity: 0, y: 30, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={reduce ? undefined : { y: -6 }}
      viewport={VIEW}
      transition={{ duration: 0.7, delay, ease: EASE }}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 1100 }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      {...rest}>
      {children}
    </motion.article>
  );
}

export function SectionHead({ num, kicker, title, lead, id }: { num: string; kicker: string; title: ReactNode; lead?: ReactNode; id?: string }) {
  return (
    <div className="b-head" id={id}>
      <Reveal className="b-head-left">
        <span className="b-kicker">
          <b>{num}</b> {kicker}
        </span>
        <h2 className="b-h2">{title}</h2>
      </Reveal>
      {lead ? (
        <Reveal className="b-head-lead" delay={0.1}>
          <p>{lead}</p>
        </Reveal>
      ) : null}
    </div>
  );
}

/** True on screens wider than a phone (parallax is turned off on phones). */
export function useWide(min = 680) {
  const [wide, setWide] = useState(() => typeof window === 'undefined' || window.matchMedia(`(min-width: ${min}px)`).matches);
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${min}px)`);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [min]);
  return wide;
}

/** Runs a looping step counter only while `ref` is on screen. */
export function useLoop(steps: number, ms: number | ((step: number) => number), start = 0) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.25 });
  const reduce = useReducedMotion();
  const [step, setStep] = useState(start);
  useEffect(() => {
    if (reduce || !inView) return;
    const wait = typeof ms === 'function' ? ms(step) : ms;
    const t = window.setTimeout(() => setStep((s) => (s + 1) % steps), wait);
    return () => window.clearTimeout(t);
  }, [step, inView, reduce, steps, ms]);
  return { ref, step: reduce ? steps - 1 : step, reduce: !!reduce };
}

/* ------------------------------------------------------------------ mini A4 pages (thermal: black on white) */

export function Doc({ kind, className = '' }: { kind: DocKind; className?: string }) {
  return (
    <div className={`doc doc-${kind} ${className}`} aria-hidden>
      <div className="doc-in">
      {kind === 'invoice' ? (
        <>
          <div className="d-row d-between">
            <i className="d-blk w40 h6" />
            <i className="d-blk w20 h4" />
          </div>
          <i className="d-ln w60" />
          <i className="d-ln w45" />
          <div className="d-table">
            {[0, 1, 2, 3].map((k) => (
              <div key={k} className="d-row d-between">
                <i className="d-ln w50" />
                <i className="d-ln w15" />
              </div>
            ))}
          </div>
          <div className="d-row d-end">
            <i className="d-blk w35 h5" />
          </div>
          <i className="d-qr" />
        </>
      ) : null}
      {kind === 'resume' ? (
        <>
          <div className="d-row">
            <i className="d-avatar" />
            <div className="d-col">
              <i className="d-blk w70 h5" />
              <i className="d-ln w50" />
            </div>
          </div>
          {[0, 1, 2].map((k) => (
            <div key={k} className="d-col d-gap">
              <i className="d-blk w30 h3" />
              <i className="d-ln w90" />
              <i className="d-ln w80" />
              <i className="d-ln w60" />
            </div>
          ))}
        </>
      ) : null}
      {kind === 'agreement' ? (
        <>
          <i className="d-blk w60 h5 d-center" />
          {[90, 95, 85, 92, 70, 94, 88, 60].map((w, k) => (
            <i key={k} className="d-ln" style={{ width: `${w}%` }} />
          ))}
          <div className="d-row d-between d-sign">
            <i className="d-ln w35" />
            <i className="d-ln w35" />
          </div>
        </>
      ) : null}
      {kind === 'labels' ? (
        <div className="d-grid2">
          {Array.from({ length: 8 }, (_, k) => (
            <span key={k} className="d-label">
              <i className="d-blk w60 h3" />
              <i className="d-ln w80" />
              <i className="d-bars" />
            </span>
          ))}
        </div>
      ) : null}
      {kind === 'worksheet' ? (
        <>
          <i className="d-blk w50 h4" />
          {['Aa', 'Bb', 'Cc'].map((t) => (
            <div key={t} className="d-trace">
              <b>{t}</b>
              <span>{t}</span>
              <span>{t}</span>
              <span>{t}</span>
            </div>
          ))}
          <div className="d-row d-between">
            <span className="d-math">2 + 3 =</span>
            <span className="d-math">4 + 1 =</span>
          </div>
        </>
      ) : null}
      {kind === 'poster' ? (
        <div className="d-poster">
          {Array.from({ length: 9 }, (_, k) => (
            <span key={k} />
          ))}
        </div>
      ) : null}
      {kind === 'biodata' ? (
        <>
          <span className="d-orn">❋</span>
          <i className="d-blk w50 h4 d-center" />
          <div className="d-row">
            <i className="d-photo" />
            <div className="d-col d-gap">
              {[80, 70, 85, 60, 75].map((w, k) => (
                <i key={k} className="d-ln" style={{ width: `${w}%` }} />
              ))}
            </div>
          </div>
          {[90, 80, 86].map((w, k) => (
            <i key={k} className="d-ln" style={{ width: `${w}%` }} />
          ))}
        </>
      ) : null}
      {kind === 'photos' ? (
        <div className="d-photos">
          {Array.from({ length: 8 }, (_, k) => (
            <span key={k}>
              <i />
            </span>
          ))}
        </div>
      ) : null}
      {kind === 'tags' ? (
        <div className="d-tags">
          {['₹49', '₹120', '₹15', '₹299', '₹80', '₹35'].map((p) => (
            <span key={p}>
              <small>MRP</small>
              {p}
            </span>
          ))}
        </div>
      ) : null}
      {kind === 'canvas' ? (
        <div className="d-canvas">
          <b>SALE</b>
          <span className="d-circ" />
          <span className="d-star">★</span>
          <i className="d-qr" />
        </div>
      ) : null}
      {kind === 'pdf' ? (
        <>
          <span className="d-pdf">PDF</span>
          {[92, 88, 95, 70, 90, 85, 60, 92, 80].map((w, k) => (
            <i key={k} className="d-ln" style={{ width: `${w}%` }} />
          ))}
        </>
      ) : null}
      {kind === 'ruled' ? (
        <div className="d-ruled">
          {Array.from({ length: 14 }, (_, k) => (
            <i key={k} />
          ))}
        </div>
      ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ printer photo with paper feeding out */

const PHOTOS = {
  'a4-lite': { src: '/printers/a4-lite.webp', aspect: 2000 / 459, slot: { y: 0.81, x0: 0.145, x1: 0.855 }, name: 'Seznik A4 Lite' },
  'a4-hd': { src: '/printers/a4-hd.webp', aspect: 2000 / 655, slot: { y: 0.765, x0: 0.117, x1: 0.883 }, name: 'Seznik A4 HD' },
} as const;

export type PhotoModel = keyof typeof PHOTOS;

export function PrinterShot({ model, feed, className = '', depth = 2.4 }: { model: PhotoModel; feed?: DocKind | null; className?: string; depth?: number }) {
  const p = PHOTOS[model];
  const reduce = useReducedMotion();
  return (
    <div className={`p-shot ${className}`} style={{ aspectRatio: `${p.aspect}` }}>
      {feed ? (
        <div
          className="p-feed"
          style={{ top: `${p.slot.y * 100}%`, left: `${p.slot.x0 * 100}%`, right: `${(1 - p.slot.x1) * 100}%`, height: `${depth * 100}%` }}
          aria-hidden>
          <motion.div
            className="p-sheet"
            initial={reduce ? false : { clipPath: 'inset(0% 0% 100% 0%)' }}
            animate={reduce ? undefined : { clipPath: ['inset(0% 0% 100% 0%)', 'inset(0% 0% 0% 0%)', 'inset(0% 0% 0% 0%)', 'inset(0% 0% 0% 0%)'] }}
            transition={{ duration: 6, times: [0, 0.55, 0.92, 1], repeat: Infinity, ease: 'linear', repeatDelay: 0.4 }}>
            <Doc kind={feed} />
          </motion.div>
        </div>
      ) : null}
      <img src={p.src} alt={p.name} draggable={false} />
    </div>
  );
}

/* ------------------------------------------------------------------ GST bill being filled */

const BILL_ITEMS = [
  { name: 'Basmati rice 5 kg', qty: 1, rate: 640 },
  { name: 'Toor dal 1 kg', qty: 2, rate: 165 },
  { name: 'Sunflower oil 1 L', qty: 2, rate: 155 },
];
const inr = (n: number) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function BillDemo() {
  // steps: 0 empty, 1..3 rows, 4 tax, 5 printed
  const { ref, step, reduce } = useLoop(6, (s) => (s === 5 ? 2600 : s === 4 ? 1800 : s === 0 ? 900 : 1100), 4);
  const rows = Math.min(step, 3);
  const sub = BILL_ITEMS.slice(0, rows).reduce((a, it) => a + it.qty * it.rate, 0);
  const tax = step >= 4 ? Math.round(sub * 0.025 * 100) / 100 : 0;
  return (
    <div ref={ref} className="bill" aria-label="A GST bill filling itself in" role="img">
      <div className="bill-top">
        <div>
          <b>Sharma General Store</b>
          <small>GSTIN 07ABCDE1234F1Z5 · Delhi</small>
        </div>
        <span className="bill-no">Bill #104</span>
      </div>
      <div className="bill-to">
        <small>Bill to</small>
        <span>Ravi Traders</span>
      </div>
      <div className="bill-table">
        <div className="bill-tr bill-th">
          <span>Item</span>
          <span>Qty</span>
          <span>Amount</span>
        </div>
        <AnimatePresence initial={false}>
          {BILL_ITEMS.slice(0, reduce ? 3 : rows).map((it) => (
            <motion.div
              key={it.name}
              className="bill-tr"
              initial={reduce ? false : { opacity: 0, x: -12, backgroundColor: 'rgba(0,180,81,0.16)' }}
              animate={{ opacity: 1, x: 0, backgroundColor: 'rgba(0,180,81,0)' }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: 0.6, ease: EASE }}>
              <span>{it.name}</span>
              <span>{it.qty}</span>
              <span className="num">{inr(it.qty * it.rate)}</span>
            </motion.div>
          ))}
        </AnimatePresence>
        {!reduce && rows < 3 ? (
          <div className="bill-tr bill-typing">
            <span>
              <i className="caret" />
            </span>
          </div>
        ) : null}
      </div>
      <div className="bill-sum">
        <div>
          <span>Subtotal</span>
          <span className="num">{inr(reduce ? 1280 : sub)}</span>
        </div>
        <div className={step >= 4 || reduce ? 'on' : ''}>
          <span>CGST 2.5%</span>
          <span className="num">{inr(reduce ? 32 : tax)}</span>
        </div>
        <div className={step >= 4 || reduce ? 'on' : ''}>
          <span>SGST 2.5%</span>
          <span className="num">{inr(reduce ? 32 : tax)}</span>
        </div>
        <div className="bill-total">
          <span>Total</span>
          <motion.span key={sub + tax} className="num" initial={reduce ? false : { scale: 1.15, color: '#00a34a' }} animate={{ scale: 1, color: '#0f1a14' }}>
            {inr(reduce ? 1344 : sub + tax * 2)}
          </motion.span>
        </div>
      </div>
      <AnimatePresence>
        {step === 5 ? (
          <motion.span
            className="bill-stamp"
            initial={reduce ? false : { opacity: 0, scale: 1.6, rotate: -18 }}
            animate={{ opacity: 1, scale: 1, rotate: -10 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 16 }}>
            Printed ✓
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ phone <-> laptop sync pulse */

const SYNC_DOCS = ['GST bill #104', 'Resume, final', 'Shop labels', 'Class 3 worksheet'];

export function SyncDemo() {
  const { ref, step, reduce } = useLoop(SYNC_DOCS.length + 1, (s) => (s === SYNC_DOCS.length ? 2400 : 1500), 3);
  const shown = reduce ? SYNC_DOCS.length : Math.max(1, step);
  const list = (lag: boolean) => (
    <ul>
      <AnimatePresence initial={false}>
        {SYNC_DOCS.slice(0, shown).map((d) => (
          <motion.li
            key={d}
            layout={!reduce}
            initial={reduce ? false : { opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, delay: lag ? 0.55 : 0, ease: EASE }}>
            <i />
            <span>{d}</span>
            <em>✓</em>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
  return (
    <div ref={ref} className="sync" aria-hidden>
      <div className="sync-laptop">
        <div className="sync-screen">
          <div className="sync-bar">
            <span />
            <span />
            <span />
            <b>Seznik Studio</b>
          </div>
          {list(false)}
        </div>
        <div className="sync-base" />
      </div>
      <svg className="sync-wire" viewBox="0 0 200 80" preserveAspectRatio="none">
        <path id="v3-wire" d="M4 40 C 60 -8, 140 88, 196 40" />
        {!reduce ? (
          <>
            <circle r="4" className="sync-dot">
              <animateMotion dur="1.5s" repeatCount="indefinite" rotate="auto">
                <mpath href="#v3-wire" />
              </animateMotion>
            </circle>
            <circle r="3" className="sync-dot b">
              <animateMotion dur="1.5s" begin="0.75s" repeatCount="indefinite" keyPoints="1;0" keyTimes="0;1" calcMode="linear">
                <mpath href="#v3-wire" />
              </animateMotion>
            </circle>
          </>
        ) : null}
      </svg>
      <div className="sync-phone">
        <div className="sync-notch" />
        <div className="sync-app">
          <b>My pages</b>
          {list(true)}
        </div>
      </div>
      <span className="sync-live">
        <i /> Live
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ print from anywhere: laptop -> cloud -> phone -> printer */

export function AnywhereDemo() {
  const { ref, step } = useLoop(4, 1300, 2);
  const nodes = ['Website', 'Seznik Cloud', 'Your phone', 'Seznik A4'];
  return (
    <div ref={ref} className="any" aria-hidden>
      <div className="any-track">
        <motion.span className="any-fill" animate={{ width: `${(step / 3) * 100}%` }} transition={{ duration: 0.9, ease: EASE }} />
      </div>
      <div className="any-nodes">
        {nodes.map((n, i) => (
          <div key={n} className={`any-node ${i <= step ? 'on' : ''} ${i === step ? 'now' : ''}`}>
            <span className={`any-ico any-ico-${i}`}>
              <i />
            </span>
            <small>{n}</small>
          </div>
        ))}
      </div>
      <motion.div className="any-job" animate={{ left: `${12.5 + (step / 3) * 75}%` }} transition={{ duration: 0.9, ease: EASE }}>
        <Doc kind="invoice" />
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ AI chat bubble making a bill */

export function AiChatDemo() {
  // 0 user msg, 1 typing, 2 reply, 3 bill card, 4 printed
  const { ref, step, reduce } = useLoop(5, (s) => [1400, 1200, 1100, 2200, 2600][s], 3);
  const providers = ['Claude', 'Gemini', 'ChatGPT'];
  return (
    <div ref={ref} className="chat" aria-label="Chat: the assistant makes a GST bill" role="img">
      <div className="chat-top">
        <span className="chat-av">S</span>
        <div>
          <b>Seznik assistant</b>
          <small>Runs on your own AI</small>
        </div>
        <div className="chat-prov">
          {providers.map((p, i) => (
            <span key={p} className={i === 0 ? 'on' : ''}>
              {p}
            </span>
          ))}
        </div>
      </div>
      <div className="chat-body">
        <motion.p className="msg me" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          Bill for Ravi Traders: 20 notebooks at ₹45 and 5 packs of pens at ₹60, 18% GST.
        </motion.p>
        <AnimatePresence mode="popLayout">
          {step === 1 ? (
            <motion.p key="typing" className="msg ai typing" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <i />
              <i />
              <i />
            </motion.p>
          ) : null}
          {step >= 2 ? (
            <motion.p key="reply" className="msg ai" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
              Done. Bill #105 for Ravi Traders is saved, with CGST and SGST worked out.
            </motion.p>
          ) : null}
          {step >= 3 ? (
            <motion.div key="card" className="chat-bill" initial={reduce ? false : { opacity: 0, y: 14, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
              <div>
                <small>Bill #105 · Ravi Traders</small>
                <b>₹1,416.00</b>
                <span>Subtotal ₹1,200 · CGST ₹108 · SGST ₹108</span>
              </div>
              <span className={`chat-print ${step === 4 ? 'done' : ''}`}>{step === 4 ? 'Printed ✓' : 'Print'}</span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
      <div className="chat-input">
        <span>Ask for a bill, a customer or a past invoice…</span>
        <i />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ MCP: an AI app calling Seznik */

export function McpDemo() {
  const { ref, step } = useLoop(4, (s) => (s === 3 ? 2400 : 1100), 2);
  const lines = ['Creating bill for Ravi Traders', 'Working out CGST and SGST', 'Sending to your Seznik printer'];
  return (
    <div ref={ref} className="mcp" aria-hidden>
      <div className="mcp-apps">
        {['Claude', 'ChatGPT', 'Cursor'].map((a, i) => (
          <span key={a} className={i === 0 ? 'on' : ''}>
            {a}
          </span>
        ))}
      </div>
      <div className="mcp-conn">
        <span className="mcp-plug" />
        <code>seznik · /mcp</code>
        <span className="mcp-ok">Connected</span>
      </div>
      <ul className="mcp-log">
        {lines.map((l, i) => (
          <li key={l} className={i < step ? 'done' : i === step ? 'run' : ''}>
            <i />
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ small loops for the kids / study / labels / canvas cards */

export function CanvasDemo() {
  const reduce = useReducedMotion();
  return (
    <div className="cv" aria-hidden>
      <div className="cv-page">
        <motion.span className="cv-title" animate={reduce ? undefined : { x: [0, 12, 0], y: [0, 5, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
          Grand opening
          <i className="cv-handles" />
        </motion.span>
        <motion.span className="cv-photo" animate={reduce ? undefined : { rotate: [-5, 4, -5] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.span className="cv-qr" animate={reduce ? undefined : { scale: [1, 1.1, 1] }} transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }} />
        <span className="cv-bar" />
      </div>
      <div className="cv-tray">
        {['T', '▢', '◯', '⌗', '★'].map((g, k) => (
          <motion.span key={g} animate={reduce ? undefined : { y: [0, -4, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: k * 0.22 }}>
            {g}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

export function TraceDemo() {
  const reduce = useReducedMotion();
  return (
    <svg className="trace" viewBox="0 0 220 90" aria-hidden>
      <text x="8" y="70" className="trace-ghost">
        A b c
      </text>
      <motion.path
        d="M14 72 L34 18 L54 72 M22 52 L46 52"
        className="trace-ink"
        initial={reduce ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: false, amount: 0.5 }}
        transition={{ duration: 1.6, ease: 'easeInOut', repeat: reduce ? 0 : Infinity, repeatDelay: 1.2 }}
      />
    </svg>
  );
}

export function LabelsDemo() {
  const reduce = useReducedMotion();
  return (
    <div className="lbl" aria-hidden>
      {Array.from({ length: 6 }, (_, k) => (
        <motion.span
          key={k}
          initial={reduce ? false : { opacity: 0, scale: 0.7 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={VIEW}
          transition={{ delay: 0.1 + k * 0.08, type: 'spring', stiffness: 300, damping: 20 }}>
          <b>No. {String(101 + k).padStart(4, '0')}</b>
          <i />
        </motion.span>
      ))}
    </div>
  );
}
