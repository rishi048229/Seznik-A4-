/**
 * A10 icon set: "instrument line". 24-unit grid, 1.6 square-capped strokes, no fills except small accent
 * blocks, precise tween motion (no bounce). Act-out icons follow the nearest motion parent's variant
 * ("rest" / "play"); state icons (printer, cloud, lock, battery) take their state as a prop.
 */
import type { ReactNode } from 'react';
import { motion, type Transition, type Variants } from 'motion/react';

export type IconName =
  | 'stamp' | 'scan' | 'ocr' | 'convert' | 'merge' | 'photo' | 'canvas' | 'tag' | 'make' | 'folder' | 'inbox'
  | 'pdf' | 'search' | 'template' | 'star' | 'book' | 'brief' | 'scales' | 'grid' | 'reprint' | 'bt' | 'user'
  | 'split' | 'compress' | 'pen' | 'image';

const ease = [0.65, 0, 0.35, 1] as const;
const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease, ...extra });
const v = (rest: Variants['rest'], play: Variants['play']): Variants => ({ rest, play });

function Svg({ size = 24, children, className = '' }: { size?: number; children: ReactNode; className?: string }) {
  return (
    <motion.svg viewBox="0 0 24 24" width={size} height={size} className={`a10i ${className}`} aria-hidden fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="square" strokeLinejoin="miter">
      {children}
    </motion.svg>
  );
}

const Page = ({ x = 5, y = 3, w = 14, h = 18 }: { x?: number; y?: number; w?: number; h?: number }) => <path d={`M${x} ${y}h${w - 4}l4 4v${h - 4}H${x}z`} />;

const ICONS: Record<IconName, () => ReactNode> = {
  stamp: () => (
    <>
      <path d="M3 21h18" />
      <motion.circle cx={12} cy={21} r={0} className="acc-s" variants={v({ r: 0, opacity: 0 }, { r: [0, 0, 5, 8], opacity: [0, 0, 1, 0], transition: loop(1.6, { times: [0, 0.38, 0.45, 0.8] }) })} />
      <motion.g variants={v({ y: 0 }, { y: [-4, -4, 2.5, 2.5, -4], transition: loop(1.6, { times: [0, 0.25, 0.4, 0.7, 1] }) })}>
        <path d="M9 4h6v4l2 3v4H7v-4l2-3z" />
        <rect x={7} y={15} width={10} height={2.4} className="acc-f" stroke="none" />
      </motion.g>
    </>
  ),
  scan: () => (
    <>
      <path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" />
      <path d="M7.5 7h9M7.5 10.5h9M7.5 14h6" opacity={0.45} />
      <motion.path d="M3 5h18" className="acc-s" strokeWidth={2} variants={v({ y: 6 }, { y: [0, 14, 0], transition: loop(1.8) })} />
    </>
  ),
  ocr: () => (
    <>
      <rect x={2.5} y={5} width={8} height={8} />
      <path d="M2.5 11l3-3 2 2 1-1 2 2" />
      {[0, 1, 2, 3].map((i) => (
        <motion.path key={i} d={`M13.5 ${6 + i * 4}h${[8, 6, 7.5, 4][i]}`} className={i === 0 ? 'acc-s' : ''} style={{ originX: 0 }} variants={v({ scaleX: 1, opacity: 1 }, { scaleX: [0, 0, 1, 1], opacity: [0, 0, 1, 1], transition: loop(2, { delay: i * 0.15, times: [0, 0.2, 0.45, 1] }) })} />
      ))}
    </>
  ),
  convert: () => (
    <>
      <motion.g variants={v({ x: 0, opacity: 1 }, { x: [0, 0, -3], opacity: [1, 1, 0], transition: loop(2, { times: [0, 0.3, 0.6] }) })}>
        <Page x={4} y={3} w={12} h={18} />
        <path d="M7 11h6M7 14h6M7 17h4" opacity={0.5} />
      </motion.g>
      <motion.g variants={v({ x: 0, opacity: 0 }, { x: [3, 3, 0, 0], opacity: [0, 0, 1, 1], transition: loop(2, { times: [0, 0.35, 0.65, 1] }) })}>
        <Page x={8} y={3} w={12} h={18} />
        <rect x={9.5} y={12} width={9} height={5} className="acc-f" stroke="none" />
        <text x={14} y={15.9} textAnchor="middle" fontSize={4} fontWeight={800} stroke="none" className="ink-f">PDF</text>
      </motion.g>
    </>
  ),
  merge: () => (
    <>
      <motion.rect x={3} y={5} width={9} height={13} variants={v({ x: 2 }, { x: [0, 3, 3, 0], transition: loop(1.8, { times: [0, 0.4, 0.7, 1] }) })} />
      <motion.rect x={12} y={6} width={9} height={13} className="acc-s" variants={v({ x: -2 }, { x: [0, -3, -3, 0], transition: loop(1.8, { times: [0, 0.4, 0.7, 1] }) })} />
    </>
  ),
  split: () => (
    <>
      <motion.rect x={5} y={5} width={7} height={14} variants={v({ x: 0 }, { x: [0, -2.5, -2.5, 0], transition: loop(1.8, { times: [0, 0.4, 0.7, 1] }) })} />
      <motion.rect x={12} y={5} width={7} height={14} className="acc-s" variants={v({ x: 0 }, { x: [0, 2.5, 2.5, 0], transition: loop(1.8, { times: [0, 0.4, 0.7, 1] }) })} />
    </>
  ),
  compress: () => (
    <>
      <motion.rect x={5} y={4} width={14} height={16} variants={v({ scaleY: 1 }, { scaleY: [1, 0.6, 1], transition: loop(1.6) })} />
      <motion.path d="M12 1v5l-2-2M12 6l2-2M12 23v-5l-2 2M12 18l2 2" className="acc-s" variants={v({ opacity: 1 }, { opacity: [0.3, 1, 0.3], transition: loop(1.6) })} />
    </>
  ),
  photo: () => (
    <>
      <circle cx={12} cy={10} r={3} />
      <path d="M6.5 19c1-3 3-4 5.5-4s4.5 1 5.5 4" />
      <motion.path d="M3 7V3h4M17 3h4v4M21 17v4h-4M7 21H3v-4" className="acc-s" variants={v({ scale: 1 }, { scale: [1.12, 0.94, 1.12], transition: loop(1.6) })} />
    </>
  ),
  image: () => (
    <>
      <rect x={3} y={4} width={18} height={16} />
      <motion.path d="M3 17l5-5 4 4 3-3 6 6" variants={v({ pathLength: 1 }, { pathLength: [0, 1], transition: loop(1.6) })} />
      <motion.rect x={14.5} y={7} width={3} height={3} className="acc-f" stroke="none" variants={v({ y: 0 }, { y: [2, -1, 2], transition: loop(1.6) })} />
    </>
  ),
  canvas: () => (
    <>
      <rect x={3} y={3} width={18} height={18} strokeDasharray="2 2" />
      <motion.rect x={6} y={6} width={6} height={6} className="acc-f" stroke="none" variants={v({ x: 0, y: 0 }, { x: [0, 6, 6, 0, 0], y: [0, 0, 6, 6, 0], transition: loop(3.2, { ease: 'linear' }) })} />
      <motion.circle cx={15} cy={15} r={3} variants={v({ x: 0, y: 0 }, { x: [0, -6, -6, 0, 0], y: [0, 0, -6, -6, 0], transition: loop(3.2, { ease: 'linear' }) })} />
    </>
  ),
  tag: () => (
    <motion.g style={{ originX: 0.2, originY: 0.2 }} variants={v({ rotate: 0 }, { rotate: [0, 10, -6, 0], transition: loop(1.6) })}>
      <path d="M3 3h9l9 9-9 9-9-9z" />
      <rect x={6.5} y={6.5} width={2.6} height={2.6} className="acc-f" stroke="none" />
    </motion.g>
  ),
  make: () => (
    <>
      <Page x={3} y={3} w={13} h={18} />
      <motion.path d="M6 15h5" className="acc-s" variants={v({ pathLength: 1 }, { pathLength: [0, 1, 1], transition: loop(1.4, { times: [0, 0.6, 1] }) })} />
      <motion.path d="M13 18l7-7 2 2-7 7h-2z" variants={v({ x: 0, y: 0 }, { x: [-3, 0, 0], y: [1, 0, 0], transition: loop(1.4, { times: [0, 0.6, 1] }) })} />
    </>
  ),
  folder: () => (
    <>
      <path d="M2.5 6V4h7l2 2h10v14h-19z" />
      <motion.path d="M2.5 9h19" className="acc-s" style={{ originX: 0 }} variants={v({ scaleX: 1 }, { scaleX: [0, 1], transition: loop(1.4) })} />
    </>
  ),
  inbox: () => (
    <>
      <path d="M2.5 13l3-8h13l3 8v7h-19zM2.5 13H8a4 4 0 008 0h5.5" />
      <motion.path d="M12 2v7M9 6l3 3 3-3" className="acc-s" variants={v({ y: 0, opacity: 1 }, { y: [-4, 2, 2], opacity: [0, 1, 0], transition: loop(1.4, { times: [0, 0.6, 1] }) })} />
    </>
  ),
  pdf: () => (
    <>
      <Page x={4} y={2} w={16} h={20} />
      <rect x={6} y={12} width={12} height={5.4} className="acc-f" stroke="none" />
      <text x={12} y={16.2} textAnchor="middle" fontSize={4.4} fontWeight={800} stroke="none" className="ink-f">PDF</text>
    </>
  ),
  search: () => (
    <motion.g variants={v({ x: 0 }, { x: [0, 1.5, -1.5, 0], transition: loop(1.4) })}>
      <circle cx={10.5} cy={10.5} r={6.5} />
      <path d="M15.5 15.5l5.5 5.5" />
    </motion.g>
  ),
  template: () => (
    <>
      <rect x={3} y={3} width={8} height={8} />
      <motion.rect x={13} y={3} width={8} height={8} className="acc-s" variants={v({ opacity: 1 }, { opacity: [0.2, 1, 0.2], transition: loop(1.6) })} />
      <motion.rect x={3} y={13} width={8} height={8} variants={v({ opacity: 1 }, { opacity: [1, 0.2, 1], transition: loop(1.6) })} />
      <rect x={13} y={13} width={8} height={8} />
    </>
  ),
  star: () => (
    <motion.path d="M12 2.5l2.8 6 6.4.6-4.8 4.3 1.4 6.4L12 16.6l-5.8 3.2 1.4-6.4L2.8 9.1l6.4-.6z" variants={v({ pathLength: 1, rotate: 0 }, { pathLength: [0, 1, 1], rotate: [0, 0, 72], transition: loop(2.2, { times: [0, 0.6, 1] }) })} />
  ),
  book: () => (
    <>
      <path d="M12 5.5C9.5 4 6 3.6 2.5 4v15c3.5-.4 7 0 9.5 1.5M12 5.5V20.5" />
      <motion.path d="M12 5.5c2.5-1.5 6-1.9 9.5-1.5v15c-3.5-.4-7 0-9.5 1.5z" style={{ originX: 0 }} variants={v({ scaleX: 1 }, { scaleX: [1, -1, 1], transition: loop(2) })} className="acc-s" />
    </>
  ),
  brief: () => (
    <>
      <path d="M2.5 7h19v13h-19zM8.5 7V4h7v3" />
      <motion.path d="M2.5 12.5h19" className="acc-s" variants={v({ pathLength: 1 }, { pathLength: [0, 1], transition: loop(1.4) })} />
    </>
  ),
  scales: () => (
    <>
      <path d="M12 3v17M7 21h10" />
      <motion.g style={{ originX: 0.5, originY: 0 }} variants={v({ rotate: 0 }, { rotate: [0, -8, 6, 0], transition: loop(2) })}>
        <path d="M4 6h16M4 6l-2.5 6h5zM20 6l-2.5 6h5z" />
      </motion.g>
    </>
  ),
  grid: () => (
    <>
      {[0, 1, 2, 3].map((i) => (
        <motion.rect key={i} x={i % 2 ? 13 : 3} y={i < 2 ? 3 : 13} width={8} height={8} className={i === 0 ? 'acc-s' : ''} variants={v({ opacity: 1 }, { opacity: [1, 0.25, 1], transition: loop(1.2, { delay: [0, 0.15, 0.45, 0.3][i] }) })} />
      ))}
    </>
  ),
  reprint: () => (
    <>
      <motion.path d="M20 12a8 8 0 11-2.3-5.6M20 3v4h-4" variants={v({ rotate: 0 }, { rotate: [0, 360], transition: { duration: 1.4, repeat: Infinity, ease } })} style={{ originX: 0.5, originY: 0.5 }} />
      <rect x={9.5} y={9.5} width={5} height={5} className="acc-f" stroke="none" />
    </>
  ),
  bt: () => (
    <>
      <path d="M7 7l10 10-5 4V3l5 4L7 17" />
      <motion.path d="M19.5 9.5a4 4 0 010 5" className="acc-s" variants={v({ opacity: 1 }, { opacity: [0, 1, 0], transition: loop(1.2) })} />
    </>
  ),
  user: () => (
    <>
      <motion.rect x={8} y={3} width={8} height={8} variants={v({ y: 0 }, { y: [0, -1.5, 0], transition: loop(1.2) })} />
      <path d="M4 21v-3a4 4 0 014-4h8a4 4 0 014 4v3" />
    </>
  ),
  pen: () => (
    <>
      <motion.path d="M3 19c3-4 5-4 5.5-1.5S11 20 13 16s3-2 4-1" className="acc-s" variants={v({ pathLength: 1 }, { pathLength: [0, 1, 1], transition: loop(1.8, { times: [0, 0.7, 1] }) })} />
      <path d="M3 22h18" opacity={0.4} />
    </>
  ),
};

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  const Draw = ICONS[name];
  return (
    <Svg size={size} className={className}>
      <Draw />
    </Svg>
  );
}

/* ---------------------------------------------------------------- state icons */

export type PrinterState = 'idle' | 'printing' | 'done' | 'off' | 'search';

export function PrinterIcon({ state, size = 24 }: { state: PrinterState; size?: number }) {
  return (
    <Svg size={size} className={`a10-printer is-${state}`}>
      <path d="M6 8V2.5h12V8" />
      <path d="M2.5 8h19v9h-19z" />
      <path d="M6 14.5h12" />
      <motion.g
        style={{ originY: 0 }}
        initial={false}
        animate={state === 'printing' ? { scaleY: [0, 1], transition: { duration: 1.3, repeat: Infinity, ease: 'linear' } } : { scaleY: state === 'done' ? 1 : 0 }}
      >
        <path d="M7 14.5v7h10v-7" className="acc-s" />
        <path d="M9.5 17.5h5" opacity={0.6} />
      </motion.g>
      <motion.rect x={17.5} y={10} width={2} height={2} stroke="none" className={state === 'off' ? 'red-f' : 'acc-f'} initial={false} animate={state === 'search' || state === 'printing' ? { opacity: [1, 0, 1], transition: loop(0.7) } : { opacity: 1 }} />
      <motion.path d="M15.5 19.5l2 2 4-4.5" className="acc-s" strokeWidth={2} initial={false} animate={{ pathLength: state === 'done' ? 1 : 0, opacity: state === 'done' ? 1 : 0 }} transition={{ duration: 0.35, delay: state === 'done' ? 0.2 : 0 }} />
      <motion.path d="M2 2l20 20" className="red-s" strokeWidth={2} initial={false} animate={{ pathLength: state === 'off' ? 1 : 0, opacity: state === 'off' ? 1 : 0 }} transition={{ duration: 0.3 }} />
    </Svg>
  );
}

export type CloudState = 'synced' | 'syncing' | 'queued' | 'offline';

export function CloudIcon({ state, size = 24 }: { state: CloudState; size?: number }) {
  return (
    <Svg size={size} className={`a10-cloud is-${state}`}>
      <path d="M7 19a4.5 4.5 0 01-.6-9A6 6 0 0118 9a5 5 0 01-.5 10z" strokeDasharray={state === 'offline' ? '2 2' : undefined} />
      {state === 'syncing' && (
        <motion.g style={{ originX: 0.5, originY: 0.5 }} animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
          <path d="M9.2 14a3 3 0 015-2.1M14.8 14a3 3 0 01-5 2.1" className="acc-s" />
          <path d="M14.4 10.2v1.9h-1.9M9.6 17.8v-1.9h1.9" className="acc-s" />
        </motion.g>
      )}
      {state === 'synced' && <motion.path d="M9 14l2.2 2.2 4-4.4" className="acc-s" strokeWidth={1.9} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35 }} />}
      {state === 'queued' && <motion.path d="M12 17v-5M10 13.5l2-2 2 2" className="sun-s" animate={{ y: [1, -1, 1] }} transition={loop(1.2)} />}
      {state === 'offline' && <motion.path d="M10 12l4 4M14 12l-4 4" className="red-s" strokeWidth={1.8} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.2 }} />}
    </Svg>
  );
}

export function LockIcon({ locked, size = 24 }: { locked: boolean; size?: number }) {
  return (
    <Svg size={size} className="a10-lock">
      <motion.path d="M8 11V7a4 4 0 018 0v4" initial={false} animate={{ y: locked ? 0 : -3 }} transition={{ duration: 0.35, ease }} />
      <motion.rect x={5} y={11} width={14} height={10} className={locked ? 'acc-s' : ''} initial={false} animate={{ y: locked ? [0, 1, 0] : 0 }} transition={{ duration: 0.25, delay: 0.25 }} />
      <rect x={11} y={14.5} width={2} height={3} stroke="none" className={locked ? 'acc-f' : 'ink2-f'} />
    </Svg>
  );
}

export function BatteryIcon({ level, size = 24, charging = false }: { level: number; size?: number; charging?: boolean }) {
  return (
    <Svg size={size} className="a10-battery">
      <path d="M2 7h17v10H2zM21.5 10v4" />
      <motion.rect x={3.8} y={8.8} width={13.4} height={6.4} stroke="none" className={level < 0.2 ? 'red-f' : 'acc-f'} style={{ originX: 0 }} initial={{ scaleX: 0 }} animate={charging ? { scaleX: [level, 1, level] } : { scaleX: level }} transition={charging ? loop(2) : { duration: 0.9, ease }} />
    </Svg>
  );
}
