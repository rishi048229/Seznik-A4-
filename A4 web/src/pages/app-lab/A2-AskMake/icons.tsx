/**
 * A2 icon set: rounded, friendly, duotone (ink outline + pastel fill + green accent). Each icon acts out its tool
 * and changes with state, so the icon itself explains what is going on. Motion only touches transform and opacity
 * (plus SVG pathLength for strokes being drawn); MotionConfig reducedMotion="user" at the root calms the loops.
 */
import { AnimatePresence, motion, type Transition } from 'motion/react';
import { useId, type ReactNode } from 'react';

const INK = '#141b18';
const GREEN = '#00b451';
const GREEN_INK = '#007a36';
const RED = '#c93d26';
const MINT = '#d9f1e3';
const PEACH = '#ffe2d9';
const LILAC = '#ece6ff';
const SKY = '#dff0ff';
const SUN = '#fff1c7';

const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: 'easeInOut', ...extra });
const spring: Transition = { type: 'spring', stiffness: 420, damping: 22 };

interface SvgProps { size?: number; children: ReactNode; className?: string }
function Svg({ size = 28, children, className }: SvgProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" overflow="visible">
      {children}
    </svg>
  );
}

export type IconProps = { size?: number; play?: boolean };

/* ---------------------------------------------------------------- printer */
export type PrinterState = 'ready' | 'printing' | 'done' | 'off' | 'connecting';
export function PrinterIcon({ size, state = 'ready' }: { size?: number; state?: PrinterState }) {
  const id = useId();
  const paperY = state === 'printing' ? [11, 0] : state === 'done' ? 0 : state === 'off' ? 12 : 7;
  return (
    <Svg size={size}>
      <defs>
        <clipPath id={id}>
          <rect x="0" y="-4" width="32" height="18" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <motion.g animate={{ y: paperY }} transition={state === 'printing' ? { duration: 1.3, repeat: Infinity, ease: 'linear' } : spring}>
          <rect x="9.5" y="2.5" width="13" height="14" rx="1.6" fill="#fff" />
          <path d="M12.5 6.5h7M12.5 9.5h5" strokeWidth={1.6} />
        </motion.g>
      </g>
      <rect x="4" y="13" width="24" height="12" rx="4" fill={state === 'off' ? '#e7eae8' : MINT} />
      <path d="M9 20.5h10" strokeWidth={1.8} />
      <motion.circle
        cx="23" cy="20.5" r="1.5" stroke="none"
        fill={state === 'off' ? '#a5ada9' : GREEN}
        animate={state === 'printing' || state === 'connecting' ? { opacity: [1, 0.25, 1] } : { opacity: 1 }}
        transition={state === 'printing' || state === 'connecting' ? loop(0.8) : { duration: 0.2 }}
      />
      {state === 'connecting' ? (
        <motion.circle cx="23" cy="20.5" r="4" stroke={GREEN} strokeWidth={1.4} initial={{ scale: 0.4, opacity: 0.9 }} animate={{ scale: 1.8, opacity: 0 }} transition={{ duration: 1.1, repeat: Infinity }} />
      ) : null}
      <AnimatePresence>
        {state === 'done' ? (
          <motion.g key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring}>
            <circle cx="25.5" cy="25.5" r="5.5" fill={GREEN} stroke="#fff" strokeWidth={1.6} />
            <motion.path d="M23 25.6l1.8 1.8 3.4-3.5" stroke="#fff" strokeWidth={1.9} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.15, duration: 0.35 }} />
          </motion.g>
        ) : null}
        {state === 'off' ? (
          <motion.path key="off" d="M5 5l22 22" stroke={RED} strokeWidth={2.6} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} />
        ) : null}
      </AnimatePresence>
    </Svg>
  );
}

/* ---------------------------------------------------------------- cloud */
export type CloudState = 'synced' | 'syncing' | 'offline';
export function CloudIcon({ size, state = 'synced' }: { size?: number; state?: CloudState }) {
  return (
    <Svg size={size}>
      <path
        d="M9.2 25h14.3a5.6 5.6 0 0 0 .7-11.15A7.6 7.6 0 0 0 9.6 15.3 4.9 4.9 0 0 0 9.2 25z"
        fill={state === 'offline' ? '#eef0ef' : SKY}
        strokeDasharray={state === 'offline' ? '3 3' : undefined}
      />
      <AnimatePresence mode="wait">
        {state === 'syncing' ? (
          <motion.g key="s" initial={{ opacity: 0 }} animate={{ opacity: 1, rotate: 360 }} exit={{ opacity: 0 }} transition={{ rotate: { duration: 1.1, repeat: Infinity, ease: 'linear' }, opacity: { duration: 0.2 } }} stroke={GREEN_INK} strokeWidth={1.8}>
            <path d="M12.6 18.8a3.6 3.6 0 0 1 6.2-2.4" />
            <path d="M19.4 14.6v2.3h-2.3" />
            <path d="M19.4 19.6a3.6 3.6 0 0 1-6.2 2.4" />
            <path d="M12.6 23.8v-2.3h2.3" />
          </motion.g>
        ) : state === 'synced' ? (
          <motion.path key="c" d="M12.6 19.4l2.4 2.4 4.6-4.8" stroke={GREEN_INK} strokeWidth={2.2} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} />
        ) : (
          <motion.g key="x" stroke={RED} strokeWidth={2} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring}>
            <path d="M13.6 17.2l4.8 4.8M18.4 17.2l-4.8 4.8" />
          </motion.g>
        )}
      </AnimatePresence>
    </Svg>
  );
}

/* ---------------------------------------------------------------- scan: a line sweeps the page */
export function ScanIcon({ size, play = true }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M5 11V7a2 2 0 0 1 2-2h4M21 5h4a2 2 0 0 1 2 2v4M27 21v4a2 2 0 0 1-2 2h-4M11 27H7a2 2 0 0 1-2-2v-4" />
      <rect x="10" y="9" width="12" height="14" rx="1.6" fill="#fff" strokeWidth={1.7} />
      <path d="M12.8 13h6.4M12.8 16h6.4M12.8 19h4" strokeWidth={1.5} />
      <motion.g animate={play ? { y: [0, 15, 0] } : { y: 7 }} transition={play ? loop(2) : spring}>
        <rect x="6" y="7.2" width="20" height="3.6" rx="1.8" fill={GREEN} stroke="none" opacity={0.18} />
        <path d="M6.5 9h19" stroke={GREEN} strokeWidth={2.2} />
      </motion.g>
    </Svg>
  );
}

/* ---------------------------------------------------------------- convert: a file morphs into a PDF */
export function ConvertIcon({ size, play = true }: IconProps) {
  const t = { duration: 3.4, repeat: Infinity, ease: 'easeInOut' as const };
  return (
    <Svg size={size}>
      <motion.g animate={play ? { scaleX: [1, 1, 0, 0, 1] } : { scaleX: 1 }} transition={play ? { ...t, times: [0, 0.38, 0.46, 0.94, 1] } : spring}>
        <path d="M9 4.5h9.5L24 10v15.5a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-19a2 2 0 0 1 2-2z" fill={SKY} />
        <path d="M18.5 4.5V10H24" />
        <path d="M10.5 15l1.6 6 2-5 2 5 1.6-6" stroke="#1d5d94" strokeWidth={1.8} />
      </motion.g>
      <motion.g initial={{ scaleX: 0 }} animate={play ? { scaleX: [0, 0, 1, 1, 0, 0] } : { scaleX: 0 }} transition={play ? { ...t, times: [0, 0.46, 0.54, 0.88, 0.94, 1] } : spring}>
        <path d="M9 4.5h9.5L24 10v15.5a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-19a2 2 0 0 1 2-2z" fill={PEACH} />
        <path d="M18.5 4.5V10H24" />
        <rect x="8.6" y="15" width="13.8" height="7" rx="1.6" fill="#9a3f24" stroke="none" />
        <text x="15.5" y="20.6" textAnchor="middle" fontSize="5.6" fontWeight="800" fill="#fff" stroke="none" fontFamily="Switzer, system-ui, sans-serif">PDF</text>
      </motion.g>
    </Svg>
  );
}

/* ---------------------------------------------------------------- affidavit: a stamp lands */
export type StampState = 'loop' | 'idle' | 'stamped';
export function StampIcon({ size, state = 'loop' }: { size?: number; state?: StampState }) {
  const isLoop = state === 'loop';
  const lt = { duration: 2.6, repeat: Infinity, ease: 'easeInOut' as const };
  return (
    <Svg size={size}>
      <path d="M7 4.5h14a2 2 0 0 1 2 2v20a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-20a2 2 0 0 1 2-2z" fill="#fff" />
      <path d="M9 9h10M9 12.5h10M9 16h6" strokeWidth={1.5} />
      <motion.g
        initial={false}
        animate={isLoop ? { scale: [0, 0, 1.2, 1, 1, 0], opacity: [0, 0, 1, 1, 1, 0] } : state === 'stamped' ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
        transition={isLoop ? { ...lt, times: [0, 0.44, 0.52, 0.6, 0.9, 1] } : spring}
      >
        <circle cx="18" cy="22" r="4.6" fill={MINT} stroke={GREEN_INK} strokeWidth={1.6} />
        <path d="M16.2 22.1l1.3 1.3 2.6-2.7" stroke={GREEN_INK} strokeWidth={1.6} />
      </motion.g>
      <motion.g
        initial={false}
        animate={isLoop ? { y: [-9, -9, 0, 0, -9], opacity: 1 } : state === 'idle' ? { y: -9, opacity: 1 } : { y: -14, opacity: 0 }}
        transition={isLoop ? { ...lt, times: [0, 0.38, 0.46, 0.56, 0.72] } : spring}
      >
        <circle cx="18" cy="8.4" r="2.4" fill={PEACH} />
        <path d="M17 10.8v3.6h2v-3.6" fill={PEACH} />
        <rect x="12.5" y="14.4" width="11" height="4.2" rx="1.4" fill="#ffb7a4" />
      </motion.g>
    </Svg>
  );
}

/* ---------------------------------------------------------------- OCR: text lines appear from a photo */
export function OcrIcon({ size, play = true }: IconProps) {
  return (
    <Svg size={size}>
      <rect x="3.5" y="7" width="13" height="15" rx="2.4" fill={SKY} />
      <path d="M4.5 19.5l3.6-3.8 2.8 2.8 1.8-1.8 3.3 3.3" strokeWidth={1.6} />
      <circle cx="12.6" cy="11.4" r="1.4" fill={INK} stroke="none" />
      <path d="M17.6 14.5h1.8" strokeWidth={1.6} stroke={GREEN_INK} />
      {[0, 1, 2, 3].map((i) => (
        <motion.path
          key={i}
          d={`M21 ${10 + i * 4}h${i === 3 ? 4.5 : 7}`}
          strokeWidth={2}
          style={{ originX: 0 }}
          initial={false}
          animate={play ? { scaleX: [0, 0, 1, 1, 0], opacity: [0, 0, 1, 1, 0] } : { scaleX: 1, opacity: 1 }}
          transition={play ? { duration: 3, repeat: Infinity, times: [0, 0.1 + i * 0.1, 0.22 + i * 0.1, 0.86, 1] } : spring}
        />
      ))}
    </Svg>
  );
}

/* ---------------------------------------------------------------- merge: two pages slide together */
export function MergeIcon({ size, play = true }: IconProps) {
  const t: Transition = { duration: 2.8, repeat: Infinity, ease: 'easeInOut', times: [0, 0.35, 0.65, 1] };
  return (
    <Svg size={size}>
      <motion.g animate={play ? { x: [-3, 2.5, 2.5, -3] } : { x: 2.5 }} transition={play ? t : spring}>
        <rect x="5" y="6" width="12" height="16" rx="2" fill={LILAC} />
        <path d="M8 11h6M8 14h4" strokeWidth={1.5} />
      </motion.g>
      <motion.g animate={play ? { x: [3, -2.5, -2.5, 3] } : { x: -2.5 }} transition={play ? t : spring}>
        <rect x="15" y="10" width="12" height="16" rx="2" fill="#fff" />
        <path d="M18 15h6M18 18h6M18 21h3" strokeWidth={1.5} />
      </motion.g>
      <motion.circle cx="16" cy="27.5" r="2" fill={GREEN} stroke="none" animate={play ? { scale: [0, 0, 1, 0] } : { scale: 1 }} transition={play ? t : spring} />
    </Svg>
  );
}

/* ---------------------------------------------------------------- lock: shackle closes for Plus */
export function LockIcon({ size, locked = true }: { size?: number; locked?: boolean }) {
  return (
    <Svg size={size}>
      <motion.path d="M11 15v-4a5 5 0 0 1 10 0v4" initial={{ y: -4.5 }} animate={{ y: locked ? 0 : -4.5 }} transition={{ type: 'spring', stiffness: 500, damping: 14, delay: 0.25 }} />
      <rect x="7.5" y="14" width="17" height="13" rx="3.4" fill={SUN} />
      <circle cx="16" cy="19.6" r="1.7" fill={INK} stroke="none" />
      <path d="M16 21v2.4" strokeWidth={1.8} />
      <motion.path d="M26 6.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" fill={GREEN} stroke="none" initial={{ scale: 0 }} animate={locked ? { scale: [0, 1.2, 1], rotate: [0, 90] } : { scale: 0 }} transition={{ delay: 0.55, duration: 0.5 }} />
    </Svg>
  );
}

/* ---------------------------------------------------------------- battery */
export function BatteryIcon({ size, level }: { size?: number; level: number }) {
  const color = level > 40 ? GREEN : level > 15 ? '#e0a100' : RED;
  return (
    <Svg size={size}>
      <rect x="3" y="10" width="23" height="12" rx="3.4" fill="#fff" />
      <rect x="26.6" y="13.6" width="2.6" height="4.8" rx="1.2" fill={INK} stroke="none" />
      <motion.rect x="5.6" y="12.6" width="17.8" height="6.8" rx="1.8" fill={color} stroke="none" style={{ originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: level / 100 }} transition={{ type: 'spring', stiffness: 80, damping: 16, delay: 0.2 }} />
    </Svg>
  );
}

/* ---------------------------------------------------------------- inbox: a page drops in */
export function InboxIcon({ size, count = 0, play = true }: { size?: number; count?: number; play?: boolean }) {
  return (
    <Svg size={size}>
      <motion.g initial={{ y: -12, opacity: 0 }} animate={play ? { y: [-12, 4, 4], opacity: [0, 1, 0] } : { y: 4, opacity: 0 }} transition={play ? { duration: 2.4, repeat: Infinity, repeatDelay: 1.2, times: [0, 0.45, 1] } : spring}>
        <rect x="11" y="3" width="10" height="11" rx="1.4" fill="#fff" strokeWidth={1.6} />
      </motion.g>
      <path d="M4.5 18l3.2-8.5h16.6l3.2 8.5v6.5a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2z" fill={MINT} />
      <path d="M4.5 18h6.2l1.6 3h7.4l1.6-3h6.2" fill="#fff" />
      <AnimatePresence>
        {count > 0 ? (
          <motion.g key={count} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring}>
            <circle cx="26" cy="7" r="5" fill={GREEN} stroke="#fff" strokeWidth={1.6} />
            <text x="26" y="9.2" textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#fff" stroke="none" fontFamily="Switzer, system-ui, sans-serif">{count}</text>
          </motion.g>
        ) : null}
      </AnimatePresence>
    </Svg>
  );
}

/* ---------------------------------------------------------------- time of day */
export type DayPart = 'morning' | 'afternoon' | 'evening';
export function DayIcon({ size, part }: { size?: number; part: DayPart }) {
  return (
    <Svg size={size}>
      <AnimatePresence mode="wait" initial={false}>
        {part === 'evening' ? (
          <motion.g key="moon" initial={{ rotate: -60, opacity: 0, scale: 0.6 }} animate={{ rotate: 0, opacity: 1, scale: 1 }} exit={{ rotate: 60, opacity: 0, scale: 0.6 }} transition={spring}>
            <path d="M21.5 20.5A9 9 0 0 1 12 7a9 9 0 1 0 12.6 11.4 9 9 0 0 1-3.1 2.1z" fill={LILAC} />
            <motion.path d="M24 7l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="#5b3fb3" stroke="none" animate={{ opacity: [0.2, 1, 0.2] }} transition={loop(1.8)} />
          </motion.g>
        ) : (
          <motion.g key={part} initial={{ rotate: -60, opacity: 0, scale: 0.6 }} animate={{ rotate: 0, opacity: 1, scale: 1 }} exit={{ rotate: 60, opacity: 0, scale: 0.6 }} transition={spring}>
            <motion.g animate={{ rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}>
              <path d="M16 3.5v3M16 25.5v3M3.5 16h3M25.5 16h3M7.2 7.2l2.1 2.1M22.7 22.7l2.1 2.1M7.2 24.8l2.1-2.1M22.7 9.3l2.1-2.1" stroke="#c98a00" />
            </motion.g>
            <circle cx="16" cy="16" r={part === 'afternoon' ? 6.6 : 5.6} fill={part === 'afternoon' ? '#ffd76a' : SUN} />
          </motion.g>
        )}
      </AnimatePresence>
    </Svg>
  );
}

/* ---------------------------------------------------------------- sparkle (AI / ask) */
export function SparkleIcon({ size, play = true }: IconProps) {
  return (
    <Svg size={size}>
      <motion.path d="M14 4c.9 5.8 2.8 7.7 8.6 8.6-5.8.9-7.7 2.8-8.6 8.6-.9-5.8-2.8-7.7-8.6-8.6C11.2 11.7 13.1 9.8 14 4z" fill={LILAC} animate={play ? { scale: [1, 0.86, 1], rotate: [0, 8, 0] } : { scale: 1 }} transition={loop(2.2)} />
      <motion.path d="M24 19c.4 2.6 1.3 3.5 3.9 3.9-2.6.4-3.5 1.3-3.9 3.9-.4-2.6-1.3-3.5-3.9-3.9 2.6-.4 3.5-1.3 3.9-3.9z" fill={GREEN} stroke="none" animate={play ? { scale: [0.6, 1.1, 0.6], opacity: [0.5, 1, 0.5] } : { scale: 1 }} transition={loop(1.6)} />
    </Svg>
  );
}

/* ---------------------------------------------------------------- group icons for the library */
export function SignIcon({ size, play = true }: IconProps) {
  return (
    <Svg size={size}>
      <rect x="4.5" y="4.5" width="17" height="23" rx="2.4" fill={LILAC} />
      <path d="M8 9h10M8 12.5h10M8 16h6" strokeWidth={1.5} />
      <motion.path d="M7.5 23c1.5-3 3-3.4 3.4-1.6.4 1.8 1.6 1.8 2.8-.6.8-1.5 1.8-1.2 2.4.4" stroke={GREEN_INK} strokeWidth={1.7} initial={{ pathLength: 0 }} animate={play ? { pathLength: [0, 1, 1, 0] } : { pathLength: 1 }} transition={play ? { duration: 2.8, repeat: Infinity, times: [0, 0.45, 0.85, 1] } : spring} />
      <motion.g animate={play ? { x: [-9, 0, 0, -9], y: [0, -1, -1, 0] } : { x: 0 }} transition={play ? { duration: 2.8, repeat: Infinity, times: [0, 0.45, 0.85, 1] } : spring}>
        <path d="M27.8 12.2l-9.5 9.5-2.6.8.8-2.6 9.5-9.5a1.3 1.3 0 0 1 1.8 1.8z" fill="#fff" strokeWidth={1.7} />
      </motion.g>
    </Svg>
  );
}

export function GovtIcon({ size, play = true }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M4 13.5L16 7l12 6.5z" fill={SKY} />
      <path d="M7 14v9M12.3 14v9M19.7 14v9M25 14v9" strokeWidth={2} />
      <path d="M4 26.5h24M5.5 23.5h21" />
      <path d="M16 7V2.5" strokeWidth={1.6} />
      <motion.path d="M16 2.6h5.4l-1.4 1.5 1.4 1.5H16" fill={GREEN} stroke={GREEN_INK} strokeWidth={1.2} style={{ originX: 0 }} animate={play ? { scaleX: [1, 0.75, 1], skewY: [0, -6, 0] } : { scaleX: 1 }} transition={loop(1.4)} />
    </Svg>
  );
}

export function OfficeIcon({ size, play = true }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M7 3.5h18v24l-3-2-3 2-3-2-3 2-3-2-3 2z" fill={MINT} />
      <text x="16" y="11.5" textAnchor="middle" fontSize="7.5" fontWeight="800" fill={GREEN_INK} stroke="none" fontFamily="Switzer, system-ui, sans-serif">₹</text>
      {[0, 1, 2].map((i) => (
        <motion.path key={i} d={`M10.5 ${15.5 + i * 3.2}h11`} strokeWidth={1.6} style={{ originX: 0 }} animate={play ? { scaleX: [0, 1, 1, 0] } : { scaleX: 1 }} transition={play ? { duration: 2.6, repeat: Infinity, times: [0, 0.2 + i * 0.12, 0.85, 1] } : spring} />
      ))}
    </Svg>
  );
}

export function TeachIcon({ size, play = true }: IconProps) {
  return (
    <Svg size={size}>
      <rect x="4.5" y="5" width="20" height="23" rx="2.4" fill={SUN} />
      <path d="M8 11h13M8 15.5h13M8 20h13M8 24.5h8" stroke="#c9a54a" strokeWidth={1.2} />
      <motion.path d="M8 15.3c1.4-1.4 2.2 1 3.6-.2s2.2.8 3.4-.3" stroke={INK} strokeWidth={1.6} initial={{ pathLength: 0 }} animate={play ? { pathLength: [0, 1, 1, 0] } : { pathLength: 1 }} transition={play ? { duration: 2.4, repeat: Infinity, times: [0, 0.5, 0.85, 1] } : spring} />
      <motion.g animate={play ? { x: [0, 7, 7, 0] } : { x: 7 }} transition={play ? { duration: 2.4, repeat: Infinity, times: [0, 0.5, 0.85, 1] } : spring}>
        <path d="M13.5 13.5l7-7 2.4 2.4-7 7-3 .6z" fill="#fff" strokeWidth={1.6} />
        <path d="M19 8l2.4 2.4" strokeWidth={1.4} />
      </motion.g>
    </Svg>
  );
}

export function KidsIcon({ size, play = true }: IconProps) {
  const id = useId();
  return (
    <Svg size={size}>
      <defs>
        <clipPath id={id}>
          <path d="M16 4l3.4 7.2 7.8.9-5.8 5.4 1.6 7.7L16 21.4l-7 3.8 1.6-7.7L4.8 12.1l7.8-.9z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <motion.rect x="3" y="3" width="26" height="24" fill="#ffb7a4" stroke="none" style={{ originX: 0 }} animate={play ? { scaleX: [0, 1, 1, 0] } : { scaleX: 1 }} transition={play ? { duration: 2.8, repeat: Infinity, times: [0, 0.5, 0.85, 1] } : spring} />
      </g>
      <path d="M16 4l3.4 7.2 7.8.9-5.8 5.4 1.6 7.7L16 21.4l-7 3.8 1.6-7.7L4.8 12.1l7.8-.9z" />
      <motion.circle cx="24" cy="27" r="1.6" fill={GREEN} stroke="none" animate={play ? { y: [0, -3, 0] } : { y: 0 }} transition={loop(1)} />
    </Svg>
  );
}

export function CanvasIcon({ size, play = true }: IconProps) {
  return (
    <Svg size={size}>
      <rect x="3.5" y="5" width="25" height="22" rx="3" fill="#fff" />
      <motion.circle cx="11" cy="12" r="3.6" fill={PEACH} animate={play ? { x: [0, 3, 0], y: [0, 2, 0] } : { x: 0 }} transition={loop(3)} />
      <motion.rect x="16" y="14" width="8" height="8" rx="1.4" fill={SKY} animate={play ? { rotate: [0, 90, 90, 0] } : { rotate: 0 }} transition={loop(3)} />
      <motion.path d="M7 23l3.4-5.6 3.4 5.6z" fill={SUN} animate={play ? { y: [0, -2, 0] } : { y: 0 }} transition={loop(2.2)} />
    </Svg>
  );
}

export function TemplateIcon({ size, play = true }: IconProps) {
  return (
    <Svg size={size}>
      {[2, 1, 0].map((i) => (
        <motion.rect key={i} x="9" y="5" width="14" height="20" rx="2" fill={[ '#fff', LILAC, PEACH ][i]} style={{ originX: '50%', originY: '100%' }} animate={play ? { rotate: [0, (i - 1) * 14, (i - 1) * 14, 0] } : { rotate: (i - 1) * 14 }} transition={play ? { duration: 3, repeat: Infinity, times: [0, 0.3, 0.8, 1] } : spring} />
      ))}
    </Svg>
  );
}

export function PhotoIdIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x="6" y="3.5" width="20" height="25" rx="3" fill={SKY} />
      <circle cx="16" cy="12.5" r="4" fill="#fff" />
      <path d="M9.5 24c1.2-4 3.6-5.6 6.5-5.6s5.3 1.6 6.5 5.6" fill="#fff" />
    </Svg>
  );
}

export function LabelIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M4.5 9.5a2 2 0 0 1 2-2h12.7l7.8 8.5-7.8 8.5H6.5a2 2 0 0 1-2-2z" fill={SUN} />
      <circle cx="19" cy="16" r="1.8" fill="#fff" />
      <path d="M8.5 13.5h6M8.5 18h4" strokeWidth={1.5} />
    </Svg>
  );
}

export function ShopIcon({ size, play = true }: IconProps) {
  return (
    <Svg size={size}>
      <ellipse cx="9" cy="15" rx="4" ry="8" fill={MINT} />
      <path d="M9 7h12c2.2 0 4 3.6 4 8s-1.8 8-4 8H9" fill="#fff" />
      <ellipse cx="9" cy="15" rx="4" ry="8" fill={MINT} />
      <ellipse cx="9" cy="15" rx="1.4" ry="2.8" fill={INK} stroke="none" />
      <motion.path d="M21 23v4.5h-7" strokeWidth={1.8} animate={play ? { y: [0, 1.5, 0] } : { y: 0 }} transition={loop(1.8)} />
    </Svg>
  );
}

/* ---------------------------------------------------------------- nav + small UI glyphs */
export function AskNavIcon({ size, active }: { size?: number; active?: boolean }) {
  return (
    <Svg size={size}>
      <circle cx="14" cy="14" r="8.5" fill={active ? MINT : '#fff'} />
      <path d="M20.3 20.3l6 6" strokeWidth={2.4} />
      <motion.path d="M14 9.5c.4 2.6 1.3 3.5 3.9 3.9-2.6.4-3.5 1.3-3.9 3.9-.4-2.6-1.3-3.5-3.9-3.9 2.6-.4 3.5-1.3 3.9-3.9z" fill={active ? GREEN : INK} stroke="none" animate={active ? { rotate: [0, 90], scale: [0.7, 1] } : { rotate: 0, scale: 0.8 }} transition={spring} />
    </Svg>
  );
}

export function LibraryNavIcon({ size, active }: { size?: number; active?: boolean }) {
  const fills = active ? [PEACH, LILAC, SKY, SUN] : ['#fff', '#fff', '#fff', '#fff'];
  return (
    <Svg size={size}>
      {[0, 1, 2, 3].map((i) => (
        <motion.rect key={i} x={i % 2 ? 17.5 : 5} y={i > 1 ? 17.5 : 5} width="9.5" height="9.5" rx="2.6" fill={fills[i]} animate={active ? { scale: [0.6, 1.08, 1] } : { scale: 1 }} transition={{ delay: i * 0.06, duration: 0.4 }} />
      ))}
    </Svg>
  );
}

export function MeNavIcon({ size, active }: { size?: number; active?: boolean }) {
  return (
    <Svg size={size}>
      <motion.circle cx="16" cy="11" r="5" fill={active ? PEACH : '#fff'} animate={active ? { y: [0, -2, 0] } : { y: 0 }} transition={{ duration: 0.45 }} />
      <path d="M6.5 27c1.3-5.2 5-7.8 9.5-7.8s8.2 2.6 9.5 7.8" fill={active ? MINT : '#fff'} />
    </Svg>
  );
}

export function Glyph({ d, size = 20, stroke = INK, width = 2 }: { d: string; size?: number; stroke?: string; width?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
export const G = {
  back: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4',
  zoom: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4M11 8v6M8 11h6',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  info: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 11v6M12 7.5v.5',
  bt: 'M7 7l10 10-5 4V3l5 4L7 17',
  globe: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18',
  help: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17v.5',
  shield: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z',
  out: 'M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10',
  contrast: 'M12 3a9 9 0 1 1 0 18zM12 3a9 9 0 0 0 0 18',
};
