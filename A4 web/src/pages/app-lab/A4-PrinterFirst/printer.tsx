/**
 * The live printer: the real product photo with its LED, Bluetooth radar, paper feeding out of the slot and a
 * different motion for every state. Plus the orbit of "things to print" that circles it on the home screen.
 */
import { animate, motion, useAnimationFrame, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from 'motion/react';
import { useState, type ReactNode } from 'react';

import { Glyph, type GlyphName, type PrinterState } from './icons';
import { A4H, A4W, Paper } from './paper';

export type Model = 'a4-lite' | 'a4-hd';

export const MODELS: Record<Model, { name: string; src: string; aspect: number; slot: { y: number; x0: number; x1: number }; led: { x: number; y: number; r: number } }> = {
  'a4-lite': { name: 'Seznik A4 Lite', src: '/printers/a4-lite.webp', aspect: 2000 / 459, slot: { y: 0.81, x0: 0.145, x1: 0.855 }, led: { x: 0.106, y: 0.272, r: 0.024 } },
  'a4-hd': { name: 'Seznik A4 HD', src: '/printers/a4-hd.webp', aspect: 2000 / 655, slot: { y: 0.765, x0: 0.117, x1: 0.883 }, led: { x: 0.1825, y: 0.316, r: 0.034 } },
};

export function LivePrinter({
  model,
  state,
  width,
  progress = 0,
  feedDepth,
  page,
  ghost = false,
  onTap,
  label,
  feedIn = false,
}: {
  model: Model;
  state: PrinterState;
  width: number;
  /** 0..1, how far the page has come out. */
  progress?: number;
  /** Visible paper below the slot, px. Defaults to the full page. */
  feedDepth?: number;
  /** Page content (595 x 842 layout); scaled to the slot width. */
  page?: ReactNode;
  /** Faint dotted outline of the page that will come out (ready state). */
  ghost?: boolean;
  onTap?: () => void;
  label?: string;
  /** Slide the page out once when it first appears. */
  feedIn?: boolean;
}) {
  const m = MODELS[model];
  const h = width / m.aspect;
  const slotY = m.slot.y * h;
  const slotX = m.slot.x0 * width;
  const slotW = (m.slot.x1 - m.slot.x0) * width;
  const pageH = slotW * (A4H / A4W);
  const depth = feedDepth ?? pageH + 8;
  const peek = depth < pageH;
  const shown = state === 'printing' || state === 'done';
  const travel = peek ? depth : pageH;
  // Full page: slides all the way out. Peek: only the top of the page comes out, so you can see what it is.
  const y = shown ? -travel * (1 - progress) : -pageH;
  const ledR = m.led.r * width;

  const body = (
    <motion.div
      className="lp-body"
      animate={state === 'printing' ? { x: [0, -0.7, 0.7, 0] } : state === 'error' ? { x: [0, -4, 4, -3, 3, 0] } : { x: 0 }}
      transition={state === 'printing' ? { duration: 0.16, repeat: Infinity } : state === 'error' ? { duration: 0.5, repeat: Infinity, repeatDelay: 1.4 } : { duration: 0.2 }}>
      <img className="lp-img" src={m.src} alt={label ?? m.name} width={Math.round(width)} height={Math.round(h)} draggable={false} />
      {/* LED ring on the photo: covered when off, glows and blinks with the state */}
      <span className="lp-led" data-s={state} style={{ left: m.led.x * width - ledR, top: m.led.y * h - ledR, width: ledR * 2, height: ledR * 2 }}>
        <motion.i
          animate={
            state === 'connecting'
              ? { opacity: [1, 0.1, 1] }
              : state === 'ready'
                ? { opacity: [0.9, 0.35, 0.9], scale: [1, 1.15, 1] }
                : state === 'printing'
                  ? { opacity: [1, 0.3, 1] }
                  : { opacity: state === 'off' ? 0 : 1, scale: 1 }
          }
          transition={
            state === 'connecting'
              ? { duration: 0.7, repeat: Infinity }
              : state === 'ready'
                ? { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
                : state === 'printing'
                  ? { duration: 0.32, repeat: Infinity }
                  : { duration: 0.3 }
          }
        />
      </span>
    </motion.div>
  );

  return (
    <div className="lp" data-s={state} style={{ width, height: h }}>
      <span className="lp-floor" aria-hidden />
      {state === 'connecting'
        ? [0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="lp-ring"
              aria-hidden
              initial={{ opacity: 0, scale: 1 }}
              animate={{ opacity: [0, 0.7, 0], scale: [1, 1.18, 1.42] }}
              transition={{ duration: 2, repeat: Infinity, delay: i * 0.66, ease: 'easeOut' }}
            />
          ))
        : null}
      {state === 'done' ? (
        <motion.span className="lp-ring is-done" aria-hidden initial={{ opacity: 0.9, scale: 1 }} animate={{ opacity: 0, scale: 1.5 }} transition={{ duration: 1.1, ease: 'easeOut' }} />
      ) : null}
      {onTap ? (
        <button type="button" className="lp-tap" onClick={onTap} aria-label={label ?? m.name}>
          {body}
        </button>
      ) : (
        body
      )}
      {page ? (
        <div className={`lp-feed${peek ? ' is-peek' : ''}`} aria-hidden style={{ top: slotY, left: slotX, width: slotW, height: depth }}>
          {ghost && !shown ? (
            <motion.div className="lp-ghost" initial={{ opacity: 0 }} animate={{ opacity: [0.1, 0.22, 0.1] }} transition={{ duration: 2.4, repeat: Infinity }} style={{ height: Math.min(pageH, depth) }}>
              <Paper width={slotW}>{page}</Paper>
            </motion.div>
          ) : null}
          <motion.div
            className="lp-sheet"
            initial={feedIn ? { y: -pageH } : false}
            animate={{ y }}
            transition={state === 'printing' ? { duration: 0.25, ease: 'linear' } : { duration: feedIn ? 1.6 : 0.6, ease: 'easeInOut' }}>
            <Paper width={slotW}>{page}</Paper>
          </motion.div>
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------- orbit */

export interface OrbitItem {
  id: string;
  name: string;
  hint: string;
  glyph: GlyphName;
  tone: string;
}

const SPEED: Record<PrinterState, number> = { off: 0, connecting: 0.00012, ready: 0.00026, printing: 0.00008, done: 0.0002, error: 0 };

function Satellite({
  phase,
  i,
  n,
  item,
  cx,
  cy,
  rx,
  ry,
  front,
  dim,
  onPick,
}: {
  phase: MotionValue<number>;
  i: number;
  n: number;
  item: OrbitItem;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  front: boolean;
  dim: boolean;
  onPick: (i: number) => void;
}) {
  const off = (i * Math.PI * 2) / n;
  const x = useTransform(phase, (p) => cx + rx * Math.cos(p + off) - 25);
  const y = useTransform(phase, (p) => cy + ry * Math.sin(p + off) - 25);
  const depth = useTransform(phase, (p) => (Math.sin(p + off) + 1) / 2);
  const scale = useTransform(depth, (d) => 0.62 + 0.42 * d);
  const opacity = useTransform(depth, (d) => (dim ? 0.25 : 0.4 + 0.6 * d));
  const zIndex = useTransform(depth, (d) => (d > 0.5 ? 4 : 1));
  return (
    <motion.button
      type="button"
      className={`sat${front ? ' is-front' : ''}`}
      style={{ x, y, scale, opacity, zIndex, ['--tone' as string]: item.tone }}
      onClick={() => onPick(i)}
      whileTap={{ scale: 0.85 }}
      aria-label={`${item.name}: ${item.hint}`}>
      <Glyph name={item.glyph} size={22} />
    </motion.button>
  );
}

export function PrinterOrbit({
  items,
  state,
  children,
  onFront,
  height,
  cy,
  still = false,
}: {
  items: OrbitItem[];
  state: PrinterState;
  children: ReactNode;
  onFront: (i: number) => void;
  height: number;
  cy: number;
  /** Reduced motion: no drifting. */
  still?: boolean;
}) {
  const n = items.length;
  // Start with item 0 at the front (sin = 1).
  const phase = useMotionValue(Math.PI / 2);
  const [front, setFront] = useState(0);
  const [held, setHeld] = useState(false);
  const cx = 195;
  const rx = 162;
  const ry = 104;

  useAnimationFrame((_, delta) => {
    if (held || still) return;
    const s = SPEED[state];
    if (s) phase.set(phase.get() + s * Math.min(delta, 50));
  });

  useMotionValueEvent(phase, 'change', (p) => {
    let best = 0;
    let bestV = -2;
    for (let i = 0; i < n; i++) {
      const v = Math.sin(p + (i * Math.PI * 2) / n);
      if (v > bestV) {
        bestV = v;
        best = i;
      }
    }
    if (best !== front) {
      setFront(best);
      onFront(best);
    }
  });

  const pick = (i: number) => {
    // Spin the shortest way so item i lands at the front.
    const off = (i * Math.PI * 2) / n;
    const cur = phase.get();
    let target = Math.PI / 2 - off;
    const twoPi = Math.PI * 2;
    target += Math.round((cur - target) / twoPi) * twoPi;
    setHeld(true);
    const release = () => window.setTimeout(() => setHeld(false), 2600);
    if (still) {
      phase.set(target);
      release();
      return;
    }
    animate(phase, target, { type: 'spring', stiffness: 120, damping: 18, onComplete: release });
  };

  return (
    <div className="orbit" style={{ height }}>
      <svg className="orbit-path" width="390" height={height} aria-hidden>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
        <ellipse className="orbit-path-2" cx={cx} cy={cy} rx={rx - 34} ry={ry - 26} />
      </svg>
      <div className="orbit-center" style={{ top: cy }}>
        {children}
      </div>
      {items.map((it, i) => (
        <Satellite key={it.id} phase={phase} i={i} n={n} item={it} cx={cx} cy={cy} rx={rx} ry={ry} front={i === front} dim={state === 'off'} onPick={pick} />
      ))}
    </div>
  );
}
