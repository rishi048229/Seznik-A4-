/**
 * V4 Dark Studio: motion helpers, the lit product shot and the glowing mock-ups.
 * Everything respects prefers-reduced-motion (things appear in place, loops stop).
 */
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { DocKind } from './content';

export const EASE = [0.16, 1, 0.3, 1] as const;
export const VIEW = { once: true, amount: 0.2 } as const;

export function Reveal({ children, className, delay = 0, y = 32, blur = true }: { children: ReactNode; className?: string; delay?: number; y?: number; blur?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y, filter: blur ? 'blur(10px)' : 'blur(0px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={VIEW}
      transition={{ duration: 0.9, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/** A heading whose lines slide up from behind a mask. */
export function Lines({ lines, className = '', as = 'h2', glow }: { lines: string[]; className?: string; as?: 'h1' | 'h2'; glow?: number }) {
  const reduce = useReducedMotion();
  const Tag = as === 'h1' ? motion.h1 : motion.h2;
  return (
    <Tag className={className} initial={reduce ? false : 'hide'} whileInView="show" viewport={VIEW} variants={{ hide: {}, show: { transition: { staggerChildren: 0.1 } } }}>
      {lines.map((line, i) => (
        <span key={i} className="ln-mask">
          <motion.span
            className={`ln ${glow === i ? 'glow' : ''}`}
            variants={{ hide: { y: '108%' }, show: { y: '0%', transition: { duration: 1, ease: EASE } } }}>
            {line}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

export function Kicker({ children }: { children: ReactNode }) {
  return (
    <span className="d-kicker">
      <i /> {children}
    </span>
  );
}

/** Glass card with a cursor-following glow. */
export function Glass({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`d-glass ${className}`}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEW}
      transition={{ duration: 0.8, delay, ease: EASE }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--gx', `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty('--gy', `${e.clientY - r.top}px`);
      }}>
      {children}
    </motion.div>
  );
}

export function useWide(min = 900) {
  const [wide, setWide] = useState(() => typeof window === 'undefined' || window.matchMedia(`(min-width: ${min}px)`).matches);
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${min}px)`);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [min]);
  return wide;
}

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

/* ------------------------------------------------------------------ white thermal pages */

export function Page({ kind, className = '' }: { kind: DocKind; className?: string }) {
  return (
    <div className={`pg pg-${kind} ${className}`} aria-hidden>
      <div className="pg-in">
        {kind === 'invoice' ? (
          <>
            <div className="r sb">
              <i className="b w45 t6" />
              <i className="b w20 t4" />
            </div>
            <i className="l w60" />
            <i className="l w40" />
            <div className="tbl">
              {[0, 1, 2, 3].map((k) => (
                <div key={k} className="r sb">
                  <i className="l w50" />
                  <i className="l w15" />
                </div>
              ))}
            </div>
            <div className="r end">
              <i className="b w35 t5" />
            </div>
            <i className="qr" />
          </>
        ) : null}
        {kind === 'resume' ? (
          <>
            <div className="r">
              <i className="av" />
              <div className="c">
                <i className="b w70 t5" />
                <i className="l w50" />
              </div>
            </div>
            {[0, 1, 2].map((k) => (
              <div key={k} className="c gap">
                <i className="b w30 t3" />
                <i className="l w90" />
                <i className="l w75" />
              </div>
            ))}
          </>
        ) : null}
        {kind === 'agreement' ? (
          <>
            <i className="b w60 t5 mid" />
            {[90, 95, 85, 92, 70, 94, 88, 62].map((w, k) => (
              <i key={k} className="l" style={{ width: `${w}%` }} />
            ))}
            <div className="r sb sign">
              <i className="l w35" />
              <i className="l w35" />
            </div>
          </>
        ) : null}
        {kind === 'labels' ? (
          <div className="g2">
            {Array.from({ length: 8 }, (_, k) => (
              <span key={k} className="lb">
                <i className="b w60 t3" />
                <i className="l w80" />
                <i className="bars" />
              </span>
            ))}
          </div>
        ) : null}
        {kind === 'worksheet' ? (
          <>
            <i className="b w50 t4" />
            {['Aa', 'Bb', 'Cc'].map((t) => (
              <div key={t} className="tr">
                <b>{t}</b>
                <span>{t}</span>
                <span>{t}</span>
                <span>{t}</span>
              </div>
            ))}
          </>
        ) : null}
        {kind === 'poster' ? (
          <div className="pst">
            {Array.from({ length: 9 }, (_, k) => (
              <span key={k} />
            ))}
          </div>
        ) : null}
        {kind === 'biodata' ? (
          <>
            <span className="orn">❋</span>
            <i className="b w50 t4 mid" />
            <div className="r">
              <i className="ph" />
              <div className="c gap">
                {[80, 70, 85, 60, 75].map((w, k) => (
                  <i key={k} className="l" style={{ width: `${w}%` }} />
                ))}
              </div>
            </div>
          </>
        ) : null}
        {kind === 'photos' ? (
          <div className="phs">
            {Array.from({ length: 8 }, (_, k) => (
              <span key={k}>
                <i />
              </span>
            ))}
          </div>
        ) : null}
        {kind === 'tags' ? (
          <div className="tgs">
            {['₹49', '₹120', '₹15', '₹299', '₹80', '₹35'].map((p) => (
              <span key={p}>
                <small>MRP</small>
                {p}
              </span>
            ))}
          </div>
        ) : null}
        {kind === 'canvas' ? (
          <div className="cvs">
            <b>SALE</b>
            <span className="ci" />
            <span className="st">★</span>
            <i className="qr" />
          </div>
        ) : null}
        {kind === 'pdf' ? (
          <>
            <span className="pdf">PDF</span>
            {[92, 88, 95, 70, 90, 85, 60, 92].map((w, k) => (
              <i key={k} className="l" style={{ width: `${w}%` }} />
            ))}
          </>
        ) : null}
        {kind === 'ruled' ? (
          <div className="rul">
            {Array.from({ length: 14 }, (_, k) => (
              <i key={k} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ lit product shots */

const PHOTOS = {
  'a4-lite': { src: '/printers/a4-lite.webp', aspect: 2000 / 459, slot: { y: 0.81, x0: 0.145, x1: 0.855 }, led: { x: 0.106, y: 0.27 }, name: 'Seznik A4 Lite' },
  'a4-hd': { src: '/printers/a4-hd.webp', aspect: 2000 / 655, slot: { y: 0.765, x0: 0.117, x1: 0.883 }, led: { x: 0.183, y: 0.32 }, name: 'Seznik A4 HD' },
} as const;

export type PhotoModel = keyof typeof PHOTOS;

/** The printer photo with a pulsing power-ring glow, an optional sheet printing out of the slot, and a floor reflection. */
export function LitPrinter({ model, feed, depth = 2.6, reflect = true, className = '' }: { model: PhotoModel; feed?: DocKind | null; depth?: number; reflect?: boolean; className?: string }) {
  const p = PHOTOS[model];
  const reduce = useReducedMotion();
  return (
    <div className={`lit ${className}`}>
      <div className="lit-body" style={{ aspectRatio: `${p.aspect}` }}>
        <img src={p.src} alt={p.name} draggable={false} />
        <motion.i
          className="lit-led"
          style={{ left: `${p.led.x * 100}%`, top: `${p.led.y * 100}%` }}
          animate={reduce ? undefined : { opacity: [0.55, 1, 0.55], scale: [0.9, 1.15, 0.9] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden
        />
        {feed ? (
          <div className="lit-feed" style={{ top: `${p.slot.y * 100}%`, left: `${p.slot.x0 * 100}%`, right: `${(1 - p.slot.x1) * 100}%`, height: `${depth * 100}%` }} aria-hidden>
            <motion.div
              className="lit-sheet"
              initial={reduce ? false : { clipPath: 'inset(0% 0% 100% 0%)' }}
              animate={reduce ? undefined : { clipPath: ['inset(0% 0% 100% 0%)', 'inset(0% 0% 0% 0%)', 'inset(0% 0% 0% 0%)'] }}
              transition={{ duration: 7, times: [0, 0.6, 1], repeat: Infinity, ease: 'linear', repeatDelay: 0.3 }}>
              <Page kind={feed} />
              <motion.i
                className="lit-head"
                animate={reduce ? undefined : { top: ['0%', '100%', '100%'], opacity: [1, 1, 0] }}
                transition={{ duration: 7, times: [0, 0.6, 0.7], repeat: Infinity, ease: 'linear', repeatDelay: 0.3 }}
              />
            </motion.div>
          </div>
        ) : null}
      </div>
      {reflect ? (
        <div className="lit-reflect" style={{ aspectRatio: `${p.aspect}` }} aria-hidden>
          <img src={p.src} alt="" draggable={false} />
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ bill printing line by line */

const BILL_ROWS: [string, string, string][] = [
  ['Basmati rice 5 kg', '1', '₹640'],
  ['Toor dal 1 kg', '2', '₹330'],
  ['Sunflower oil 1 L', '2', '₹310'],
];

export function ThermalBill() {
  const { ref, step, reduce } = useLoop(7, (s) => (s === 6 ? 2600 : 700), 6);
  const lines = [
    <div key="h" className="tb-head">
      <b>SHARMA GENERAL STORE</b>
      <small>GSTIN 07ABCDE1234F1Z5 · Delhi</small>
    </div>,
    <div key="m" className="tb-meta">
      <span>Bill #104</span>
      <span>Ravi Traders</span>
    </div>,
    ...BILL_ROWS.map((r) => (
      <div key={r[0]} className="tb-row">
        <span>{r[0]}</span>
        <span>{r[1]}</span>
        <span>{r[2]}</span>
      </div>
    )),
    <div key="t" className="tb-tax">
      <span>CGST 2.5% ₹32</span>
      <span>SGST 2.5% ₹32</span>
    </div>,
    <div key="tt" className="tb-total">
      <span>TOTAL</span>
      <span>₹1,344</span>
    </div>,
  ];
  const shown = reduce ? lines.length : Math.min(lines.length, step + 1);
  return (
    <div ref={ref} className="tb" role="img" aria-label="A GST bill printing line by line">
      <div className="tb-paper">
        {lines.map((l, i) => (
          <motion.div key={i} initial={false} animate={{ opacity: i < shown ? 1 : 0.06, filter: i < shown ? 'blur(0px)' : 'blur(2px)' }} transition={{ duration: 0.5 }}>
            {l}
          </motion.div>
        ))}
        {!reduce ? <motion.i className="tb-scan" animate={{ top: `${(Math.min(shown, lines.length) / lines.length) * 100}%` }} transition={{ duration: 0.6, ease: EASE }} /> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ the anywhere / sync stage */

export const STORY = [
  { k: 'Make', title: 'Make it on the website.', body: 'Fill a bill, a resume or a Canvas design on a computer, or on another phone signed in to your account.' },
  { k: 'Sync', title: 'It syncs to your account.', body: 'With Seznik Plus, saved pages appear on your phone and every browser you use, live. Documents, designs, photos and settings are backed up.' },
  { k: 'Send', title: 'Your phone gets the job.', body: 'Tap Send to phone. The Seznik A4 app shows the print job and keeps it in a queue until it can print.' },
  { k: 'Print', title: 'Your Seznik prints it.', body: 'The app prints the page on the printer it is connected to. No ink, true A4, even if you are across town.' },
  { k: 'Offline', title: 'Or keep it all offline.', body: '“This phone only” mode keeps everything on the phone and sends nothing. Printing works the same.' },
];

export function StoryStage({ step }: { step: number }) {
  const reduce = useReducedMotion();
  const on = (i: number) => (step === 4 ? i === 2 || i === 3 : step >= i || (step === 1 && i <= 2));
  const nodes = [
    { cls: 'n-web', label: 'Website' },
    { cls: 'n-cloud', label: 'Seznik Cloud' },
    { cls: 'n-phone', label: 'Your phone' },
    { cls: 'n-printer', label: 'Seznik A4' },
  ];
  return (
    <div className={`st st-${step}`} aria-hidden>
      <div className="st-grid" />
      <svg className="st-wires" viewBox="0 0 400 300" preserveAspectRatio="none">
        <path className={`w ${step >= 1 && step < 4 ? 'on' : ''}`} d="M60 80 C 100 40, 150 40, 190 60" />
        <path className={`w ${step >= 1 && step < 4 ? 'on' : ''}`} d="M190 60 C 240 40, 290 50, 330 80" />
        <path className={`w ${step >= 2 ? 'on' : ''}`} d="M330 80 C 365 130, 345 170, 300 200" />
      </svg>
      {nodes.map((n, i) => (
        <div key={n.cls} className={`st-node ${n.cls} ${on(i) ? 'on' : ''} ${step === 4 && i < 2 ? 'off' : ''}`}>
          <span className="st-ico">
            <i />
          </span>
          <small>{n.label}</small>
        </div>
      ))}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          className="st-card"
          initial={reduce ? false : { opacity: 0, y: 16, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -10, filter: 'blur(8px)' }}
          transition={{ duration: 0.45, ease: EASE }}>
          {step === 0 ? (
            <>
              <small>Seznik Studio · Website</small>
              <b>GST bill #104 · ₹1,344</b>
              <span className="st-btn">Send to phone</span>
            </>
          ) : null}
          {step === 1 ? (
            <>
              <small>Seznik Cloud</small>
              <b>Synced · phone and 2 browsers</b>
              <span className="st-bar">
                <i />
              </span>
            </>
          ) : null}
          {step === 2 ? (
            <>
              <small>Seznik A4 app · Print queue</small>
              <b>1 job: GST bill #104</b>
              <span className="st-btn ghost">Waiting for printer</span>
            </>
          ) : null}
          {step === 3 ? (
            <>
              <small>Seznik A4 Lite · Bluetooth</small>
              <b>Printing page 1 of 1</b>
              <span className="st-bar">
                <i className="full" />
              </span>
            </>
          ) : null}
          {step === 4 ? (
            <>
              <small>Storage</small>
              <b>This phone only</b>
              <span className="st-btn ghost">Nothing leaves the phone</span>
            </>
          ) : null}
        </motion.div>
      </AnimatePresence>
      {!reduce && step >= 1 && step < 4 ? <i className={`st-packet p${step}`} /> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ AI terminal */

export function AiTerminal() {
  const { ref, step, reduce } = useLoop(5, (s) => [1300, 1100, 1000, 2200, 2400][s], 3);
  return (
    <div ref={ref} className="ai" role="img" aria-label="The assistant makes a GST bill from a chat message">
      <div className="ai-top">
        <span className="ai-dots">
          <i />
          <i />
          <i />
        </span>
        <b>Seznik assistant</b>
        <span className="ai-model">on your Claude</span>
      </div>
      <div className="ai-body">
        <p className="ai-me">Bill for Ravi Traders: 20 notebooks at ₹45 and 5 packs of pens at ₹60, 18% GST.</p>
        <AnimatePresence mode="popLayout">
          {step === 1 ? (
            <motion.p key="t" className="ai-bot typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <i />
              <i />
              <i />
            </motion.p>
          ) : null}
          {step >= 2 ? (
            <motion.p key="r" className="ai-bot" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              Done. Bill #105 is saved with CGST and SGST worked out.
            </motion.p>
          ) : null}
          {step >= 3 ? (
            <motion.div key="b" className="ai-bill" initial={reduce ? false : { opacity: 0, scale: 0.94, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 240, damping: 22 }}>
              <div>
                <small>Bill #105 · Ravi Traders</small>
                <b>₹1,416.00</b>
                <span>₹1,200 + CGST ₹108 + SGST ₹108</span>
              </div>
              <span className={`ai-print ${step === 4 ? 'done' : ''}`}>{step === 4 ? 'Printed' : 'Print'}</span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 8 × 8 dot matrix */

export function DotMatrix({ lit = 64 }: { lit?: number }) {
  return (
    <div className="dm" role="img" aria-label="8 by 8 heat dots in one square millimetre">
      {Array.from({ length: 64 }, (_, i) => (
        <i key={i} className={i < lit ? 'on' : ''} style={{ transitionDelay: `${(i % 8) * 18}ms` }} />
      ))}
    </div>
  );
}
