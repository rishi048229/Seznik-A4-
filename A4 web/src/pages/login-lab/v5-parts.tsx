/**
 * V5 "Stamp & Fold": the non-form pieces. Everything is built from portable primitives so it can be
 * ported to React Native: transforms and opacity (Reanimated), SVG paths and polygons (react-native-svg),
 * and one speckle mask for the rubber stamp (a Skia noise shader on the phone).
 */
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react';

/* ------------------------------------------------------------------ helpers */

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** True while the tab is visible; loops pause when it is not. */
export function usePageVisible() {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return visible;
}

/* ---------------------------------------------------------------- drift item */

type DriftProps = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  dx?: number;
  dy?: number;
  rot?: number;
  dur?: number;
  delay?: number;
  active: boolean;
};

/** A desk object that drifts a few pixels forever. */
function Drift({ children, className, style, dx = 6, dy = 8, rot = 2, dur = 8, delay = 0, active }: DriftProps) {
  return (
    <motion.div
      className={className}
      style={style}
      animate={active ? { x: [0, dx, 0], y: [0, dy, 0], rotate: [0, rot, 0] } : undefined}
      transition={{ duration: dur, repeat: Infinity, ease: 'easeInOut', delay }}
    >
      {children}
    </motion.div>
  );
}

/* ----------------------------------------------------------------- the desk */

/** Ruler, pen, clips, sticky note, mug with steam, lamp. Pure decoration, hidden from assistive tech. */
export function Desk({ active }: { active: boolean }) {
  return (
    <div className="v5-desk" aria-hidden="true">
      <Drift className="v5-obj v5-ruler" dx={3} dy={7} rot={1.2} dur={11} active={active}>
        <div className="v5-ruler-body">
          {Array.from({ length: 29 }, (_, i) => (
            <i key={i} className={i % 5 === 0 ? 'major' : undefined} style={{ top: `${(i / 28) * 100}%` }} />
          ))}
          <span>mm</span>
        </div>
      </Drift>

      <Drift className="v5-obj v5-pen" dx={-6} dy={5} rot={-2} dur={9} delay={1} active={active}>
        <svg width="190" height="26" viewBox="0 0 190 26" fill="none">
          <rect x="22" y="6" width="138" height="14" rx="7" fill="var(--v5-pen)" />
          <rect x="22" y="6" width="138" height="5" rx="2.5" fill="#fff" opacity="0.22" />
          <rect x="150" y="4" width="26" height="18" rx="4" fill="var(--v5-green-ink)" />
          <path d="M22 6 L2 13 L22 20 Z" fill="#e8d7b5" />
          <path d="M8 13 L2 13 L9 10.5 Z" fill="#1c2620" />
          <rect x="176" y="8" width="12" height="10" rx="3" fill="var(--v5-green-ink)" />
        </svg>
      </Drift>

      <Drift className="v5-obj v5-clip v5-clip-a" dx={4} dy={-5} rot={5} dur={10} delay={2} active={active}>
        <ClipSvg />
      </Drift>
      <Drift className="v5-obj v5-clip v5-clip-b" dx={-3} dy={6} rot={-6} dur={12} delay={0.5} active={active}>
        <ClipSvg />
      </Drift>

      <Drift className="v5-obj v5-note" dx={2} dy={6} rot={1.4} dur={9.5} delay={1.5} active={active}>
        <div className="v5-note-body">
          <b>A4</b>
          <span>210 × 297 mm</span>
          <em>fits the sheet</em>
        </div>
      </Drift>

      <Drift className="v5-obj v5-mug" dx={0} dy={4} rot={0} dur={13} active={active}>
        <svg width="112" height="112" viewBox="0 0 112 112" fill="none">
          <ellipse cx="58" cy="102" rx="38" ry="6" fill="#000" opacity="0.14" />
          <path d="M92 40 H100 a12 12 0 0 1 0 24 H90" stroke="var(--v5-mug)" strokeWidth="9" strokeLinecap="round" fill="none" />
          <circle cx="54" cy="52" r="40" fill="var(--v5-mug)" />
          <circle cx="54" cy="52" r="33" fill="var(--v5-coffee)" />
          <ellipse cx="44" cy="42" rx="14" ry="8" fill="#fff" opacity="0.12" transform="rotate(-24 44 42)" />
        </svg>
        <div className="v5-steam">
          <motion.i
            animate={active ? { y: [0, -34], opacity: [0, 0.5, 0], scaleX: [1, 1.5] } : undefined}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeOut' }}
          />
          <motion.i
            animate={active ? { y: [0, -40], opacity: [0, 0.4, 0], scaleX: [1, 1.7] } : undefined}
            transition={{ duration: 4.4, repeat: Infinity, ease: 'easeOut', delay: 1.4 }}
          />
        </div>
      </Drift>

      <div className="v5-obj v5-lamp">
        <svg width="190" height="190" viewBox="0 0 190 190" fill="none">
          <path d="M150 190 V150" stroke="var(--v5-lamp)" strokeWidth="9" strokeLinecap="round" />
          <ellipse cx="150" cy="186" rx="26" ry="6" fill="var(--v5-lamp)" />
          <path d="M150 150 L92 70" stroke="var(--v5-lamp)" strokeWidth="7" strokeLinecap="round" />
          <circle cx="92" cy="70" r="7" fill="var(--v5-lamp-dark)" />
          <path d="M92 70 L40 34" stroke="var(--v5-lamp)" strokeWidth="7" strokeLinecap="round" />
          <path d="M16 32 L50 12 L66 46 L32 56 Z" fill="var(--v5-lamp-head)" />
          <path d="M20 40 Q36 62 62 52" fill="#ffd98a" opacity="0.8" />
        </svg>
      </div>
    </div>
  );
}

function ClipSvg() {
  return (
    <svg width="26" height="64" viewBox="0 0 26 64" fill="none">
      <path
        d="M8 46 V12 a6 6 0 0 1 12 0 V50 a9 9 0 0 1 -18 0 V16"
        stroke="var(--v5-clip)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* --------------------------------------------------------------- lamp light */

/**
 * The lamp light. One oversized element that only ever moves with a transform, so following the pointer
 * costs nothing to paint. Light theme: a warm glow. Dark theme: a dim desk with a bright pool.
 */
export function LightPool({ target }: { target: { x: MotionValue<number>; y: MotionValue<number> } }) {
  const x = useSpring(target.x, { stiffness: 90, damping: 22, mass: 0.6 });
  const y = useSpring(target.y, { stiffness: 90, damping: 22, mass: 0.6 });
  return (
    <div className="v5-pool-wrap" aria-hidden="true">
      <motion.div className="v5-pool" style={{ x, y }} />
    </div>
  );
}

/** Pointer position for the light pool; wanders slowly until a pointer shows up. */
export function useLightTarget(active: boolean, reduced: boolean) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [wander, setWander] = useState(true);

  useEffect(() => {
    if (!wander || !active || reduced) return;
    const ax = animate(x, [-120, 160, 40, -80, -120], { duration: 26, repeat: Infinity, ease: 'easeInOut' });
    const ay = animate(y, [-60, 40, 120, 10, -60], { duration: 31, repeat: Infinity, ease: 'easeInOut' });
    return () => {
      ax.stop();
      ay.stop();
    };
  }, [wander, active, reduced, x, y]);

  /** Call with the pointer position relative to the stage centre. */
  const follow = (px: number, py: number) => {
    if (reduced) return;
    if (wander) setWander(false);
    x.set(px);
    y.set(py);
  };
  return { x, y, follow };
}

/* ------------------------------------------------------------ ambient plane */

/** A small paper plane that glides across the desk now and then. */
export function AmbientPlane({ active }: { active: boolean }) {
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (!active) return;
    const first = window.setTimeout(() => setRun((n) => n + 1), 4200);
    const loop = window.setInterval(() => setRun((n) => n + 1), 17000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(loop);
    };
  }, [active]);
  if (run === 0) return null;
  return (
    <motion.div
      key={run}
      className="v5-ambient-plane"
      aria-hidden="true"
      initial={{ x: '-14%', y: 0, rotate: 8, opacity: 0 }}
      animate={{
        x: ['-14%', '30%', '70%', '118%'],
        y: [0, -34, 12, -46],
        rotate: [8, -10, 6, -14],
        opacity: [0, 0.95, 0.95, 0],
      }}
      transition={{ duration: 9.5, ease: 'easeInOut', times: [0, 0.3, 0.7, 1] }}
    >
      <PlaneIcon size={34} />
    </motion.div>
  );
}

/** The plane drawn in two tones, pointing right. */
export function PlaneIcon({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 120 74" fill="none" aria-hidden="true">
      <path d="M2 36 L118 3 L84 71 L58 49 Z" fill="#ffffff" stroke="var(--v5-green-ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M58 49 L118 3 L64 58 Z" fill="#cfe0d4" stroke="var(--v5-green-ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M58 49 L62 70 L84 71 Z" fill="#a9c8b4" stroke="var(--v5-green-ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M2 36 L58 49" stroke="var(--v5-green-ink)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------- rubber stamp */

export type StampKind = 'signed' | 'rejected' | 'sent';

const STAMPS: Record<StampKind, { text: string; sub: string; color: string; rotate: number }> = {
  signed: { text: 'SIGNED IN', sub: 'SEZNIK A4', color: 'var(--v5-stamp-green)', rotate: -9 },
  rejected: { text: 'REJECTED', sub: 'TRY AGAIN', color: 'var(--v5-stamp-red)', rotate: 8 },
  sent: { text: 'SENT', sub: 'CHECK YOUR INBOX', color: 'var(--v5-stamp-green)', rotate: -6 },
};

/**
 * A rubber stamp that thumps onto the sheet: drops from above, squashes, settles, and an ink ring spreads.
 * The speckled "worn ink" look is an SVG mask (no CSS filters).
 */
export function Stamp({ kind, reduced }: { kind: StampKind; reduced: boolean }) {
  const spec = STAMPS[kind];
  const id = useId().replace(/:/g, '');
  const big = kind === 'signed';
  const w = big ? 250 : 200;
  const h = big ? 104 : 86;
  return (
    <div className={`v5-stamp-slot v5-stamp-${kind}`} aria-hidden="true">
      <motion.div
        className="v5-stamp"
        style={{ color: spec.color, rotate: spec.rotate }}
        initial={reduced ? false : { scale: 2.6, y: -60, opacity: 0 }}
        animate={
          reduced
            ? { opacity: 1 }
            : { scale: [2.6, 0.9, 1.05, 1], y: [-60, 6, -2, 0], opacity: [0, 1, 1, 1] }
        }
        transition={{ duration: 0.55, times: [0, 0.55, 0.8, 1], ease: 'easeOut' }}
      >
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
          <defs>
            <filter id={`${id}-wear`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n" />
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 5.7" result="a" />
              <feComposite in="SourceGraphic" in2="a" operator="in" />
            </filter>
          </defs>
          <g filter={`url(#${id}-wear)`} stroke="currentColor" fill="currentColor">
            <rect x="3" y="3" width={w - 6} height={h - 6} rx="12" strokeWidth="4" fill="none" />
            <rect x="10" y="10" width={w - 20} height={h - 20} rx="8" strokeWidth="1.6" fill="none" />
            <text
              x={w / 2}
              y={h / 2 + (big ? 6 : 5)}
              textAnchor="middle"
              fontSize={big ? 33 : 28}
              fontWeight="800"
              letterSpacing="3"
              stroke="none"
              fontFamily="'Arial Black', 'Segoe UI', system-ui, sans-serif"
            >
              {spec.text}
            </text>
            <text
              x={w / 2}
              y={h - 19}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              letterSpacing="3.4"
              stroke="none"
              fontFamily="system-ui, sans-serif"
            >
              {spec.sub}
            </text>
          </g>
        </svg>
      </motion.div>
      {!reduced && (
        <motion.span
          className="v5-ink-ring"
          style={{ borderColor: spec.color }}
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: [0.7, 1.9], opacity: [0.55, 0] }}
          transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------- pencil scribble */

const SCRIBBLE_W = 300;
const SCRIBBLE_STEP = 10;
const SCRIBBLE_POINTS = Array.from({ length: SCRIBBLE_W / SCRIBBLE_STEP + 1 }, (_, i) => ({
  x: i * SCRIBBLE_STEP,
  y: i % 2 === 0 ? 20 : 5,
}));
const SCRIBBLE_PATH = SCRIBBLE_POINTS.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');

function scribbleY(x: number) {
  const k = Math.min(SCRIBBLE_POINTS.length - 2, Math.floor(x / SCRIBBLE_STEP));
  const a = SCRIBBLE_POINTS[k];
  const b = SCRIBBLE_POINTS[k + 1];
  return a.y + (b.y - a.y) * ((x - a.x) / SCRIBBLE_STEP);
}

/** Loading indicator: a pencil scribbles a zig-zag line across the bottom of the sheet. */
export function Scribble({ running, reduced }: { running: boolean; reduced: boolean }) {
  const progress = useMotionValue(0);
  useEffect(() => {
    if (!running) {
      progress.set(0);
      return;
    }
    if (reduced) {
      progress.set(1);
      return;
    }
    progress.set(0);
    const controls = animate(progress, 1, { duration: 1.15, ease: 'easeInOut' });
    return () => controls.stop();
  }, [running, reduced, progress]);

  const left = useTransform(progress, (p) => `${p * 100}%`);
  const nibY = useTransform(progress, (p) => scribbleY(p * SCRIBBLE_W) - 26);
  return (
    <div className="v5-scribble" aria-hidden="true">
      <svg viewBox={`0 0 ${SCRIBBLE_W} 26`} preserveAspectRatio="none" width="100%" height="26">
        <motion.path
          d={SCRIBBLE_PATH}
          stroke="var(--v5-green-ink)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          style={{ pathLength: progress }}
        />
      </svg>
      {!reduced && running && (
        <motion.div className="v5-pencil" style={{ left, y: nibY }}>
          <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
            <path d="M4 26 L8 14 L22 2 L28 8 L16 22 Z" fill="#f0c24a" stroke="#6b5413" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M4 26 L8 14 L13 19 Z" fill="#f2dcb0" stroke="#6b5413" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M4 26 L5.8 20.5 L9.2 23.9 Z" fill="#26302a" />
            <path d="M22 2 L28 8 L25.4 10.6 L19.4 4.6 Z" fill="#e58a8a" stroke="#6b5413" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
        </motion.div>
      )}
    </div>
  );
}

/* ------------------------------------------------------- paper plane folding */

/** Design size of the fold scene; it is scaled to the real sheet. Folds are computed for this width. */
export const FOLD_W = 300;
const T = { x: 150, y: 0 };
const L1 = { x: 0, y: 150 }; // left end of the first crease
const R1 = { x: 300, y: 150 };
const Y2 = 362.1; // where the second crease meets the side edges

const pts = (list: { x: number; y: number }[]) => list.map((p) => `${p.x},${p.y}`).join(' ');

const FRONT = '#fffdf8';
const BACK = '#dbe6de';

type PieceProps = {
  W: number;
  H: number;
  polygon: string;
  /** Crease angle in degrees and a point on it; omitted for the static piece. */
  crease?: { angle: number; ox: number; oy: number };
  /** Cosine of the fold angle: 1 flat, -1 folded flat onto the other side. */
  cos?: MotionValue<number>;
  parentCos?: MotionValue<number>;
  children?: ReactNode;
};

/** One piece of paper. Folding is a squash across the crease (scaleY of cos) with a colour flip at the edge-on moment. */
function Piece({ W, H, polygon, crease, cos, parentCos, children }: PieceProps) {
  const flat = useMotionValue(1);
  const c = cos ?? flat;
  const p = parentCos ?? flat;
  const transform = useTransform(c, (v) =>
    crease ? `rotate(${crease.angle}deg) scaleY(${Math.abs(v) < 0.002 ? 0.002 * Math.sign(v || 1) : v}) rotate(${-crease.angle}deg)` : 'none'
  );
  const fill = useTransform([c, p], ([a, b]: number[]) => ((a < 0) !== (b < 0) ? BACK : FRONT));
  const shade = useTransform(c, (v) => (1 - Math.abs(v)) * 0.24);
  return (
    <motion.div
      className="v5-fold-piece"
      style={{
        width: W,
        height: H,
        transform,
        transformOrigin: crease ? `${crease.ox}px ${crease.oy}px` : '0 0',
      }}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
        <motion.polygon points={polygon} style={{ fill }} strokeWidth="0.8" stroke="#c9d6cd" strokeLinejoin="round" />
        <motion.polygon points={polygon} fill="#0b1a10" style={{ fillOpacity: shade }} />
      </svg>
      {children}
    </motion.div>
  );
}

type FoldSceneProps = {
  /** Where the sheet is, in pixels of the stage. */
  rect: { left: number; top: number; width: number; height: number };
  stage: { width: number; height: number };
  /** 0..1 over the three folds. */
  t: MotionValue<number>;
  /** 0..1 over the flight. */
  fly: MotionValue<number>;
};

/** Where the plane is along its flight, relative to its start (px), plus its heading. */
function flightAt(p: number, stage: { width: number; height: number }) {
  const X1 = stage.width * 0.62;
  const Y1 = stage.height * 0.62;
  const at = (q: number) => ({
    x: X1 * q + 12 * Math.sin(q * 6),
    y: -Y1 * q * q - 46 * Math.sin(q * Math.PI * 1.6) * (1 - q),
  });
  const a = at(p);
  const b = at(Math.min(1, p + 0.012));
  const heading = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return { ...a, heading };
}

/** The fold: corners to the centre, edges to the centre, wings up, then it flies off. */
export function FoldScene({ rect, stage, t, fly }: FoldSceneProps) {
  const H = Math.max(380, Math.min(560, Math.round((rect.height / rect.width) * FOLD_W)));
  const scale = rect.width / FOLD_W;

  const c1 = useTransform(t, (v) => Math.cos(Math.PI * easeInOut(clamp01((v - 0.04) / 0.24))));
  const c2 = useTransform(t, (v) => Math.cos(Math.PI * easeInOut(clamp01((v - 0.34) / 0.24))));
  const wings = useTransform(t, (v) => easeInOut(clamp01((v - 0.64) / 0.2)));
  const bodyOpacity = useTransform(t, [0, 0.84, 0.9], [1, 1, 0]);
  const planeOpacity = useTransform(t, [0.84, 0.92], [0, 1]);
  const bodyScaleX = useTransform(wings, (w) => 1 - 0.55 * w);
  const bodyRotate = useTransform(wings, (w) => 90 * w);
  const bodyScaleY = useTransform(wings, (w) => 1 - 0.18 * w);

  const x = useTransform(fly, (p) => flightAt(p, stage).x);
  const y = useTransform(fly, (p) => flightAt(p, stage).y);
  const heading = useTransform(fly, (p) => (p === 0 ? 0 : flightAt(p, stage).heading * Math.min(1, p * 7)));
  const flyScale = useTransform(fly, (p) => 1 - 0.6 * p);
  const flyOpacity = useTransform(fly, [0, 0.82, 1], [1, 1, 0]);
  const faceRotate = heading;

  const trailPath = (() => {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const steps = 26;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const f = flightAt(i / steps, stage);
      return `${i === 0 ? 'M' : 'L'}${(cx + f.x).toFixed(1)} ${(cy + f.y).toFixed(1)}`;
    }).join(' ');
  })();

  const shadowX = useTransform(fly, (p) => flightAt(p, stage).x * 0.9);
  const shadowOpacity = useTransform(fly, [0, 0.5, 1], [0.35, 0.12, 0]);

  const left = rect.left + rect.width / 2;
  const top = rect.top + rect.height / 2;

  return (
    <>
      <svg className="v5-trail" width={stage.width} height={stage.height} aria-hidden="true">
        <motion.path
          d={trailPath}
          stroke="var(--v5-green)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="1 9"
          fill="none"
          style={{ pathLength: fly, opacity: flyOpacity }}
        />
      </svg>
      <motion.div
        className="v5-fold-shadow"
        aria-hidden="true"
        style={{ left, top: top + rect.height * 0.42, width: rect.width * 0.7, marginLeft: -rect.width * 0.35, x: shadowX, opacity: shadowOpacity }}
      />
      <motion.div
        className="v5-fold-fly"
        aria-hidden="true"
        style={{ left, top, x, y, rotate: faceRotate, scale: flyScale, opacity: flyOpacity }}
      >
        <div
          className="v5-fold-scaled"
          style={{ width: FOLD_W, height: H, marginLeft: -FOLD_W / 2, marginTop: -H / 2, transform: `scale(${scale})` }}
        >
          <motion.div
            className="v5-fold-body"
            style={{ width: FOLD_W, height: H, opacity: bodyOpacity, scaleX: bodyScaleX, scaleY: bodyScaleY, rotate: bodyRotate, transformOrigin: '150px 40%' }}
          >
            {/* Centre of the sheet, never moves */}
            <Piece
              W={FOLD_W}
              H={H}
              polygon={pts([T, { x: 0, y: Y2 }, { x: 0, y: H }, { x: 300, y: H }, { x: 300, y: Y2 }])}
            />
            {/* Left wing: the side triangle with the first corner flap on it */}
            <WingLeft W={FOLD_W} H={H} c1={c1} c2={c2} />
            <WingRight W={FOLD_W} H={H} c1={c1} c2={c2} />
          </motion.div>
          <motion.div className="v5-fold-plane" style={{ opacity: planeOpacity, left: 12, top: H / 2 - 82, width: 276 }}>
            <PlaneIcon size={276} />
          </motion.div>
        </div>
      </motion.div>
    </>
  );
}

function WingLeft({ W, H, c1, c2 }: { W: number; H: number; c1: MotionValue<number>; c2: MotionValue<number> }) {
  return (
    <Piece W={W} H={H} polygon={pts([T, L1, { x: 0, y: Y2 }])} cos={c2} crease={{ angle: 112.5, ox: T.x, oy: T.y }}>
      <Piece
        W={W}
        H={H}
        polygon={pts([{ x: 0, y: 0 }, T, L1])}
        cos={c1}
        parentCos={c2}
        crease={{ angle: 135, ox: T.x, oy: T.y }}
      />
    </Piece>
  );
}

function WingRight({ W, H, c1, c2 }: { W: number; H: number; c1: MotionValue<number>; c2: MotionValue<number> }) {
  return (
    <Piece W={W} H={H} polygon={pts([T, R1, { x: 300, y: Y2 }])} cos={c2} crease={{ angle: 67.5, ox: T.x, oy: T.y }}>
      <Piece
        W={W}
        H={H}
        polygon={pts([T, { x: 300, y: 0 }, R1])}
        cos={c1}
        parentCos={c2}
        crease={{ angle: 45, ox: T.x, oy: T.y }}
      />
    </Piece>
  );
}
