/**
 * A7 glyph set: sharp monoline strokes (square caps, mitred corners, no fills) on a dark canvas. A glyph glows
 * green when it is active or working, so the light itself tells you something is happening. Each glyph acts out
 * its tool and changes with state. Motion touches transform, opacity and SVG pathLength only.
 */
import { AnimatePresence, motion, type Transition } from 'motion/react';
import { useId, type ReactNode } from 'react';

export const NEON = '#3ee08a';
const RED = '#ff6b57';
const SKY = '#9cc8f2';
const SUN = '#f4cd6a';
const LILAC = '#c2b2ff';

const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: 'easeInOut', ...extra });
const snap: Transition = { type: 'spring', stiffness: 480, damping: 26 };

interface Base { size?: number; glow?: boolean; className?: string }
function G({ size = 24, glow, children, className = '', w = 1.6 }: Base & { children: ReactNode; w?: number }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w}
      strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" overflow="visible"
      className={`g7${glow ? ' g7-glow' : ''} ${className}`}
    >
      {children}
    </svg>
  );
}

/* ---------------------------------------------------------------- printer */
export type PrinterState = 'ready' | 'printing' | 'done' | 'off' | 'connecting';
export function PrinterG({ size, state = 'ready', glow }: Base & { state?: PrinterState }) {
  const id = useId();
  return (
    <G size={size} glow={glow ?? (state === 'printing' || state === 'done')}>
      <defs>
        <clipPath id={id}>
          <rect x="0" y="-6" width="24" height="16" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <motion.g animate={{ y: state === 'printing' ? [9, 0] : state === 'done' ? 0 : state === 'off' ? 10 : 6 }} transition={state === 'printing' ? { duration: 1.1, repeat: Infinity, ease: 'linear' } : snap}>
          <path d="M7 1.5h10v11H7z" />
          <path d="M9.5 5h5M9.5 7.5h3" strokeWidth={1.2} />
        </motion.g>
      </g>
      <path d="M2.5 10h19v8h-19z" />
      <path d="M6 14.5h7" />
      <motion.path d="M17 14.5h1.5" stroke={state === 'off' ? 'currentColor' : NEON} strokeWidth={2} animate={state === 'printing' || state === 'connecting' ? { opacity: [1, 0.2, 1] } : { opacity: state === 'off' ? 0.35 : 1 }} transition={state === 'printing' || state === 'connecting' ? loop(0.7) : { duration: 0.2 }} />
      {state === 'connecting'
        ? [0, 1].map((i) => (
            <motion.path key={i} d={`M${20 + i * 2} ${7 - i * 2}a${4 + i * 2} ${4 + i * 2} 0 0 1 ${2 + i} ${3 + i}`} stroke={NEON} strokeWidth={1.3} animate={{ opacity: [0, 1, 0] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.25 }} />
          ))
        : null}
      <AnimatePresence>
        {state === 'done' ? (
          <motion.path key="ok" d="M8 21.5l2.5 2.5 5.5-5.5" stroke={NEON} strokeWidth={1.8} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} />
        ) : null}
        {state === 'off' ? (
          <motion.path key="off" d="M3 3l18 18" stroke={RED} strokeWidth={1.8} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />
        ) : null}
      </AnimatePresence>
    </G>
  );
}

/* ---------------------------------------------------------------- cloud */
export type CloudState = 'synced' | 'syncing' | 'offline';
export function CloudG({ size, state = 'synced' }: Base & { state?: CloudState }) {
  return (
    <G size={size} glow={state === 'syncing'}>
      <path d="M6.5 19h11a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 12.2 3.4 3.4 0 0 0 6.5 19z" strokeDasharray={state === 'offline' ? '2.5 2.5' : undefined} opacity={state === 'offline' ? 0.6 : 1} />
      <AnimatePresence mode="wait">
        {state === 'syncing' ? (
          <motion.g key="s" stroke={NEON} strokeWidth={1.4} initial={{ opacity: 0 }} animate={{ opacity: 1, rotate: 360 }} exit={{ opacity: 0 }} transition={{ rotate: { duration: 1, repeat: Infinity, ease: 'linear' }, opacity: { duration: 0.2 } }}>
            <path d="M9.6 14.6a2.6 2.6 0 0 1 4.6-1.6" />
            <path d="M14.6 11.4v1.9h-1.9" />
            <path d="M14.4 15.4a2.6 2.6 0 0 1-4.6 1.6" />
            <path d="M9.4 18.6v-1.9h1.9" />
          </motion.g>
        ) : state === 'synced' ? (
          <motion.path key="c" d="M9.5 15l2 2 3.5-3.6" stroke={NEON} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} />
        ) : (
          <motion.path key="x" d="M10 13l4 4M14 13l-4 4" stroke={RED} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={snap} />
        )}
      </AnimatePresence>
    </G>
  );
}

/* ---------------------------------------------------------------- scan */
export function ScanG({ size, glow, play = true }: Base & { play?: boolean }) {
  return (
    <G size={size} glow={glow}>
      <path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" />
      <path d="M8 7h8v10H8z" strokeWidth={1.2} opacity={0.6} />
      <motion.path d="M4.5 7h15" stroke={NEON} strokeWidth={1.8} animate={play ? { y: [0, 10, 0] } : { y: 5 }} transition={play ? loop(1.8) : snap} />
    </G>
  );
}

/* ---------------------------------------------------------------- convert */
export function ConvertG({ size, glow, play = true }: Base & { play?: boolean }) {
  const t = { duration: 3.2, repeat: Infinity, ease: 'easeInOut' as const };
  return (
    <G size={size} glow={glow}>
      <motion.g animate={play ? { scaleX: [1, 1, 0, 0, 1] } : { scaleX: 1 }} transition={play ? { ...t, times: [0, 0.38, 0.46, 0.94, 1] } : snap}>
        <path d="M5 2.5h9l5 5v14H5z" />
        <path d="M14 2.5v5h5" />
        <path d="M8 12l1.2 5 1.8-3.6 1.8 3.6 1.2-5" stroke={SKY} strokeWidth={1.3} />
      </motion.g>
      <motion.g initial={{ scaleX: 0 }} animate={play ? { scaleX: [0, 0, 1, 1, 0, 0] } : { scaleX: 0 }} transition={play ? { ...t, times: [0, 0.46, 0.54, 0.88, 0.94, 1] } : snap}>
        <path d="M5 2.5h9l5 5v14H5z" stroke={NEON} />
        <path d="M14 2.5v5h5" stroke={NEON} />
        <text x="12" y="17" textAnchor="middle" fontSize="5.4" fontWeight="800" fill={NEON} stroke="none" fontFamily="Switzer, system-ui, sans-serif" letterSpacing="0.2">PDF</text>
      </motion.g>
    </G>
  );
}

/* ---------------------------------------------------------------- stamp */
export type StampState = 'loop' | 'idle' | 'stamped';
export function StampG({ size, state = 'loop', glow }: Base & { state?: StampState }) {
  const isLoop = state === 'loop';
  const lt = { duration: 2.4, repeat: Infinity, ease: 'easeInOut' as const };
  return (
    <G size={size} glow={glow ?? state === 'stamped'}>
      <path d="M4 2.5h12v19H4z" opacity={0.55} />
      <path d="M6.5 6h7M6.5 8.5h7" strokeWidth={1.2} opacity={0.55} />
      <motion.g initial={false} animate={isLoop ? { scale: [0, 0, 1.25, 1, 1, 0], opacity: [0, 0, 1, 1, 1, 0] } : state === 'stamped' ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }} transition={isLoop ? { ...lt, times: [0, 0.44, 0.52, 0.6, 0.9, 1] } : snap}>
        <circle cx="14" cy="16" r="4" stroke={NEON} />
        <path d="M12.3 16l1.2 1.2 2.3-2.4" stroke={NEON} strokeWidth={1.4} />
      </motion.g>
      <motion.g initial={false} animate={isLoop ? { y: [-7, -7, 0, 0, -7], opacity: 1 } : state === 'idle' ? { y: -7, opacity: 1 } : { y: -10, opacity: 0 }} transition={isLoop ? { ...lt, times: [0, 0.38, 0.46, 0.56, 0.72] } : snap}>
        <path d="M12.5 4.5h3v4h-3z" />
        <path d="M10 8.5h8v3.5h-8z" />
      </motion.g>
    </G>
  );
}

/* ---------------------------------------------------------------- OCR */
export function OcrG({ size, glow, play = true }: Base & { play?: boolean }) {
  return (
    <G size={size} glow={glow}>
      <path d="M2.5 5h9v12h-9z" />
      <path d="M3.5 15l2.7-3 2 2 1.3-1.3 1.5 1.5" strokeWidth={1.2} />
      {[0, 1, 2, 3].map((i) => (
        <motion.path key={i} d={`M14.5 ${6.5 + i * 3.3}h${i === 3 ? 4 : 7}`} stroke={i === 0 ? NEON : 'currentColor'} style={{ originX: 0 }} initial={false} animate={play ? { scaleX: [0, 0, 1, 1, 0], opacity: [0, 0, 1, 1, 0] } : { scaleX: 1, opacity: 1 }} transition={play ? { duration: 2.8, repeat: Infinity, times: [0, 0.1 + i * 0.1, 0.22 + i * 0.1, 0.86, 1] } : snap} />
      ))}
    </G>
  );
}

/* ---------------------------------------------------------------- merge */
export function MergeG({ size, glow, play = true }: Base & { play?: boolean }) {
  const t: Transition = { duration: 2.6, repeat: Infinity, ease: 'easeInOut', times: [0, 0.35, 0.65, 1] };
  return (
    <G size={size} glow={glow}>
      <motion.path d="M3 4h8v12H3z" animate={play ? { x: [-2, 2.5, 2.5, -2] } : { x: 2.5 }} transition={play ? t : snap} />
      <motion.path d="M13 8h8v12h-8z" animate={play ? { x: [2, -2.5, -2.5, 2] } : { x: -2.5 }} transition={play ? t : snap} />
      <motion.path d="M10 22.5h4" stroke={NEON} strokeWidth={2} animate={play ? { opacity: [0, 0, 1, 0] } : { opacity: 1 }} transition={play ? t : snap} />
    </G>
  );
}

/* ---------------------------------------------------------------- lock */
export function LockG({ size, locked = true, glow }: Base & { locked?: boolean }) {
  return (
    <G size={size} glow={glow}>
      <motion.path d="M8 11V7.5a4 4 0 0 1 8 0V11" initial={{ y: -3.5 }} animate={{ y: locked ? 0 : -3.5 }} transition={{ type: 'spring', stiffness: 520, damping: 13, delay: 0.25 }} />
      <path d="M5 11h14v10H5z" stroke={SUN} />
      <path d="M12 14.5v3" stroke={SUN} strokeWidth={2} />
    </G>
  );
}

/* ---------------------------------------------------------------- battery: segments light up */
export function BatteryG({ size, level }: Base & { level: number }) {
  const segs = Math.max(1, Math.round((level / 100) * 4));
  const color = level > 40 ? NEON : level > 15 ? SUN : RED;
  return (
    <G size={size}>
      <path d="M2 7.5h18v9H2z" />
      <path d="M21.5 10.5v3" strokeWidth={2} />
      {[0, 1, 2, 3].map((i) => (
        <motion.path key={i} d={`M${4.2 + i * 3.9} 10v4`} stroke={color} strokeWidth={2.6} initial={{ opacity: 0 }} animate={{ opacity: i < segs ? 1 : 0.12 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.2 }} />
      ))}
    </G>
  );
}

/* ---------------------------------------------------------------- inbox */
export function InboxG({ size, count = 0, play = true }: Base & { count?: number; play?: boolean }) {
  return (
    <G size={size} glow={count > 0}>
      <motion.path d="M8.5 1.5h7v8h-7z" stroke={NEON} initial={{ y: -8, opacity: 0 }} animate={play && count > 0 ? { y: [-8, 3, 3], opacity: [0, 1, 0] } : { opacity: 0 }} transition={play ? { duration: 2.2, repeat: Infinity, repeatDelay: 1.4, times: [0, 0.45, 1] } : snap} />
      <path d="M3 13l2.5-6h13L21 13v8H3z" />
      <path d="M3 13h5l1.5 2.5h5L16 13h5" />
    </G>
  );
}

/* ---------------------------------------------------------------- AI spark */
export function SparkG({ size, glow, play = true }: Base & { play?: boolean }) {
  return (
    <G size={size} glow={glow}>
      <motion.path d="M10 2l1.8 6.2L18 10l-6.2 1.8L10 18l-1.8-6.2L2 10l6.2-1.8z" stroke={LILAC} animate={play ? { rotate: [0, 45, 45, 0], scale: [1, 0.85, 0.85, 1] } : { rotate: 0 }} transition={loop(2.6)} />
      <motion.path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" stroke={NEON} animate={play ? { opacity: [0.2, 1, 0.2] } : { opacity: 1 }} transition={loop(1.4)} />
    </G>
  );
}

/* ---------------------------------------------------------------- shelf / section glyphs */
export function ScalesG({ size, glow, play = true }: Base & { play?: boolean }) {
  return (
    <G size={size} glow={glow}>
      <path d="M12 3v17M7 21h10" />
      <motion.g animate={play ? { rotate: [-8, 8, -8] } : { rotate: 0 }} transition={loop(3)} style={{ originX: '50%', originY: '0%' }}>
        <path d="M4 6h16" />
        <path d="M4 6l-2.5 6h5zM20 6l-2.5 6h5z" />
      </motion.g>
    </G>
  );
}
export function BriefG({ size, glow }: Base) {
  return (
    <G size={size} glow={glow}>
      <path d="M2.5 7.5h19v12h-19zM8.5 7.5v-3h7v3M2.5 12.5h19" />
      <path d="M10.5 12.5v2h3v-2" stroke={NEON} />
    </G>
  );
}
export function BookG({ size, glow, play = true }: Base & { play?: boolean }) {
  return (
    <G size={size} glow={glow}>
      <path d="M2.5 5h8l1.5 1.5L13.5 5h8v14h-8L12 20.5 10.5 19h-8z" />
      <path d="M12 6.5v14" />
      <motion.path d="M12 6.5c2-1 4.5-1.5 7.5-1.5v14c-3 0-5.5.5-7.5 1.5" stroke={NEON} style={{ originX: 0 }} animate={play ? { scaleX: [1, -1, 1] } : { scaleX: 1 }} transition={loop(3.2)} />
    </G>
  );
}
export function StarG({ size, glow, play = true }: Base & { play?: boolean }) {
  return (
    <G size={size} glow={glow}>
      <motion.path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" animate={play ? { rotate: [0, 72] } : { rotate: 0 }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1 }} />
      <circle cx="12" cy="12" r="1.2" fill={NEON} stroke="none" />
    </G>
  );
}
export function ShapesG({ size, glow, play = true }: Base & { play?: boolean }) {
  return (
    <G size={size} glow={glow}>
      <motion.circle cx="7.5" cy="7.5" r="4.5" animate={play ? { x: [0, 2, 0] } : { x: 0 }} transition={loop(3)} />
      <motion.path d="M13 13h8v8h-8z" stroke={NEON} animate={play ? { rotate: [0, 90] } : { rotate: 0 }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6 }} />
      <path d="M3 21l4-7 4 7z" />
    </G>
  );
}
export function PencilG({ size, glow, play = true }: Base & { play?: boolean }) {
  return (
    <G size={size} glow={glow}>
      <path d="M3 20.5h18" opacity={0.4} />
      <motion.path d="M3 17c2-2 3 1 5-.5s3 .8 4.5-.3" stroke={NEON} initial={{ pathLength: 0 }} animate={play ? { pathLength: [0, 1, 1, 0] } : { pathLength: 1 }} transition={play ? { duration: 2.4, repeat: Infinity, times: [0, 0.5, 0.85, 1] } : snap} />
      <motion.g animate={play ? { x: [0, 8, 8, 0] } : { x: 8 }} transition={play ? { duration: 2.4, repeat: Infinity, times: [0, 0.5, 0.85, 1] } : snap}>
        <path d="M5.5 14.5l9-9 3 3-9 9-3.6.6z" />
      </motion.g>
    </G>
  );
}
export function PhotoG({ size, glow }: Base) {
  return (
    <G size={size} glow={glow}>
      <path d="M5 2.5h14v19H5z" />
      <circle cx="12" cy="9.5" r="3" />
      <path d="M7.5 18.5c.8-3 2.4-4.2 4.5-4.2s3.7 1.2 4.5 4.2" />
    </G>
  );
}
export function TagG({ size, glow }: Base) {
  return (
    <G size={size} glow={glow}>
      <path d="M2.5 6.5h12l7 5.5-7 5.5h-12z" />
      <path d="M13.5 12h.5" stroke={NEON} strokeWidth={2.2} />
    </G>
  );
}
export function RollG({ size, glow }: Base) {
  return (
    <G size={size} glow={glow}>
      <ellipse cx="7" cy="11" rx="3.5" ry="6.5" />
      <path d="M7 4.5h10c2 0 3.5 3 3.5 6.5s-1.5 6.5-3.5 6.5H7" />
      <path d="M16 17.5v4H11" stroke={NEON} />
    </G>
  );
}

/* ---------------------------------------------------------------- dock / UI glyphs */
export function PageG({ size, glow, active }: Base & { active?: boolean }) {
  return (
    <G size={size} glow={glow ?? active}>
      <path d="M5 2.5h9.5l4.5 4.5v14.5H5z" />
      <path d="M14.5 2.5V7H19" />
      <motion.path d="M8 12h8M8 15h8M8 18h5" strokeWidth={1.3} style={{ originX: 0 }} animate={active ? { scaleX: [0, 1] } : { scaleX: 1 }} transition={{ duration: 0.4 }} />
    </G>
  );
}
export function GridG({ size, glow, active }: Base & { active?: boolean }) {
  return (
    <G size={size} glow={glow ?? active}>
      {[0, 1, 2, 3].map((i) => (
        <motion.path key={i} d={`M${i % 2 ? 13.5 : 3} ${i > 1 ? 13.5 : 3}h7.5v7.5h-7.5z`} animate={active ? { scale: [0.5, 1] } : { scale: 1 }} transition={{ delay: i * 0.06, duration: 0.3 }} />
      ))}
    </G>
  );
}
export function MeG({ size, glow, active }: Base & { active?: boolean }) {
  return (
    <G size={size} glow={glow ?? active}>
      <motion.circle cx="12" cy="8" r="4" animate={active ? { y: [0, -1.5, 0] } : { y: 0 }} transition={{ duration: 0.4 }} />
      <path d="M4 21.5c1-4.5 4-6.5 8-6.5s7 2 8 6.5" />
    </G>
  );
}
export function Line({ d, size = 20, glow, w = 1.6, color }: Base & { d: string; w?: number; color?: string }) {
  return (
    <G size={size} glow={glow} w={w}>
      <path d={d} stroke={color ?? 'currentColor'} />
    </G>
  );
}
export const L = {
  back: 'M15 4l-8 8 8 8',
  right: 'M9 4l8 8-8 8',
  close: 'M5 5l14 14M19 5L5 19',
  plus: 'M12 3v18M3 12h18',
  minus: 'M4 12h16',
  check: 'M4 12.5l5 5L20 6.5',
  edit: 'M3 21l1-5L16 4l4 4L8 20zM13.5 6.5l4 4',
  share: 'M12 15V3M7 8l5-5 5 5M4 13v8h16v-8',
  search: 'M10.5 3a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM21 21l-5.2-5.2',
  globe: 'M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM2.5 12h19M12 2.5c2.8 3 2.8 16 0 19M12 2.5c-2.8 3-2.8 16 0 19',
  help: 'M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17v.5',
  out: 'M14 3h7v18h-7M10 16l-4-4 4-4M6 12h11',
  contrast: 'M12 2.5a9.5 9.5 0 1 1 0 19zM12 2.5a9.5 9.5 0 0 0 0 19',
  zoom: 'M10.5 3a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM21 21l-5.2-5.2M10.5 7.5v6M7.5 10.5h6',
  split: 'M4 3h6v18H4zM14 3h6v18h-6',
  compress: 'M8 2v6H2M16 2v6h6M8 22v-6H2M16 22v-6h6',
  rotate: 'M20 12a8 8 0 1 1-2.3-5.7M20 3v4h-4',
  resize: 'M3 9V3h6M21 15v6h-6M3 3l7 7M21 21l-7-7',
  nup: 'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z',
  image: 'M3 4h18v16H3zM3 16l5-5 4 4 2-2 7 7M15.5 8.5h.5',
  word: 'M5 2.5h9l5 5v14H5zM8 11l1.3 6 1.7-4 1.7 4 1.3-6',
  excel: 'M5 2.5h9l5 5v14H5zM8.5 11l6 7M14.5 11l-6 7',
  bt: 'M6.5 7l11 10-5.5 4.5V2.5L17.5 7l-11 10',
};
