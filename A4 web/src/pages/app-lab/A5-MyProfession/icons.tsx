/**
 * A5 icon set: "warm chunky". 32-unit grid, 2.2 round strokes in ink, soft persona-tinted fills, bouncy
 * motion. Act-out icons take their animation from the nearest motion parent (variants "rest" / "play"),
 * so a tile that sets animate="play", whileHover="play" or whileTap="play" makes its icon act out its tool.
 * State icons (printer, cloud, lock, battery) take an explicit state instead.
 */
import { useId, type ReactNode } from 'react';
import { motion, type Transition, type Variants } from 'motion/react';

export type IconName =
  | 'stamp' | 'pen' | 'shield' | 'book' | 'pencil' | 'crayon' | 'calendar' | 'receipt' | 'inbox' | 'idcard'
  | 'scan' | 'ocr' | 'convert' | 'merge' | 'tag' | 'ribbon' | 'photo' | 'search' | 'home' | 'grid' | 'user'
  | 'scales' | 'pillars' | 'board' | 'cap' | 'family' | 'shop' | 'canvas' | 'letter' | 'bell' | 'leaf';

const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: 'easeInOut', ...extra });
const spring: Transition = { type: 'spring', stiffness: 420, damping: 18 };
const v = (rest: Variants['rest'], play: Variants['play']): Variants => ({ rest, play });

function Svg({ size = 30, children, className = '', animate }: { size?: number; children: ReactNode; className?: string; animate?: string }) {
  return (
    <motion.svg viewBox="0 0 32 32" width={size} height={size} className={`a5i ${className}`} animate={animate} aria-hidden fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </motion.svg>
  );
}

/** A sheet of paper with a few text lines (used inside many icons). */
const Sheet = ({ x = 6, y = 6, w = 17, h = 21 }: { x?: number; y?: number; w?: number; h?: number }) => (
  <>
    <rect x={x} y={y} width={w} height={h} rx={2.6} className="w" />
    <path d={`M${x + 4} ${y + 6}h${w - 8}M${x + 4} ${y + 10}h${w - 8}M${x + 4} ${y + 14}h${w - 11}`} strokeWidth={1.8} opacity={0.55} />
  </>
);

/* ---------------------------------------------------------------- act-out icons */

const ICONS: Record<IconName, () => ReactNode> = {
  stamp: () => (
    <>
      <Sheet x={4} y={9} w={17} h={20} />
      <motion.circle cx={13} cy={23} r={3.6} className="a" strokeWidth={2} variants={v({ opacity: 1, scale: 1 }, { opacity: [1, 0, 0, 1, 1], scale: [1, 0.4, 0.4, 1.25, 1], transition: loop(1.9, { times: [0, 0.1, 0.34, 0.42, 1] }) })} />
      <motion.g variants={v({ y: 0, rotate: 0 }, { y: [0, -6, 9, 9, 0], rotate: [0, -8, 0, 0, 0], transition: loop(1.9, { times: [0, 0.22, 0.34, 0.5, 1] }) })}>
        <circle cx={22} cy={4.5} r={2.6} className="f" />
        <path d="M22 7v4" />
        <rect x={16} y={11} width={12} height={4.4} rx={1.6} className="af" />
      </motion.g>
    </>
  ),
  pen: () => (
    <>
      <Sheet x={4} y={4} w={18} h={23} />
      <motion.path d="M8 22c2-3 3-3 3.6-1s1.6 2 3-1 2.4-1 3.4 0" className="a" strokeWidth={2} variants={v({ pathLength: 1 }, { pathLength: [0, 1, 1], transition: loop(1.8, { times: [0, 0.7, 1] }) })} />
      <motion.g variants={v({ x: 0, y: 0 }, { x: [-10, 0, 0], y: [0, -1, 0], transition: loop(1.8, { times: [0, 0.7, 1] }) })}>
        <path d="M21 21l7-9 2 1.6-7 9-3 1z" className="f" />
      </motion.g>
    </>
  ),
  shield: () => {
    return (
      <>
        <motion.path d="M16 3l10 4v8c0 7-5 11-10 13C11 26 6 22 6 15V7z" className="f" variants={v({ scale: 1 }, { scale: [1, 1.08, 1], transition: loop(1.4) })} />
        <motion.path d="M11.5 15.5l3.2 3.2 6-6.4" className="a" strokeWidth={2.6} variants={v({ pathLength: 1 }, { pathLength: [0, 1, 1], transition: loop(1.4, { times: [0, 0.5, 1] }) })} />
      </>
    );
  },
  book: () => (
    <>
      <path d="M16 8c-3-2-7-2.5-11-2v19c4-.5 8 0 11 2 3-2 7-2.5 11-2V6c-4-.5-8 0-11 2z" className="w" />
      <path d="M16 8v19" />
      <motion.path d="M16 8c3-2 7-2.5 11-2v19c-4-.5-8 0-11 2z" className="f" style={{ originX: 0 }} variants={v({ scaleX: 1, opacity: 0.9 }, { scaleX: [1, -1, -1, 1], transition: loop(2, { times: [0, 0.4, 0.6, 1] }) })} />
    </>
  ),
  pencil: () => (
    <>
      <Sheet x={4} y={5} w={18} h={22} />
      <motion.path d="M8 21.5h10" className="a" variants={v({ pathLength: 1 }, { pathLength: [0, 1, 1], transition: loop(1.5, { times: [0, 0.7, 1] }) })} />
      <motion.g variants={v({ x: 0 }, { x: [-10, 0, 0], transition: loop(1.5, { times: [0, 0.7, 1] }) })}>
        <path d="M18 20l9-11 3 2.4-9 11-4 1.2z" className="f" />
        <path d="M26 10.4l3 2.4" />
      </motion.g>
    </>
  ),
  crayon: () => (
    <>
      <motion.path d="M14 5l2.8 5.8 6.2.9-4.5 4.4 1 6.3-5.5-3-5.6 3 1.1-6.3L5 11.7l6.2-.9z" className="f" variants={v({ pathLength: 1, fillOpacity: 1 }, { pathLength: [0, 1, 1], fillOpacity: [0, 0, 1], transition: loop(2, { times: [0, 0.55, 0.8] }) })} />
      <motion.g variants={v({ x: 0, y: 0, rotate: 0 }, { x: [-6, 2, 0], y: [-3, 2, 0], rotate: [0, 10, 0], transition: loop(2) })}>
        <path d="M22 28l2-7 5-5 3 3-5 5z" className="af" />
      </motion.g>
    </>
  ),
  calendar: () => (
    <>
      <rect x={4} y={6} width={24} height={22} rx={3.5} className="w" />
      <path d="M4 12h24M10 3.5v5M22 3.5v5" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <motion.rect key={i} x={7.5 + (i % 3) * 6.2} y={15 + Math.floor(i / 3) * 6} width={4.4} height={3.8} rx={1} stroke="none" className={i === 4 ? 'acf' : 'ff'} variants={v({ opacity: 1, scale: 1 }, { opacity: [0.15, 1, 1], scale: [0.4, 1.15, 1], transition: loop(1.8, { delay: i * 0.12, times: [0, 0.3, 1] }) })} />
      ))}
    </>
  ),
  receipt: () => (
    <>
      <rect x={4} y={4} width={24} height={7} rx={3} className="f" />
      <motion.g variants={v({ y: 0 }, { y: [-10, 0, 0], transition: loop(1.8, { times: [0, 0.5, 1] }) })}>
        <path d="M8 8h16v20l-2.7-2-2.7 2-2.6-2-2.7 2-2.6-2L8 28z" className="w" />
        <path d="M13 14h6M13 14c3 0 3 4 0 4h-1l5 4M13 16h6" className="a" strokeWidth={1.8} />
      </motion.g>
      <path d="M6 8h20" />
    </>
  ),
  inbox: () => (
    <>
      <motion.g variants={v({ y: 0, opacity: 1 }, { y: [-12, 2, 0, 0], opacity: [0, 1, 1, 1], transition: loop(1.8, { times: [0, 0.4, 0.5, 1] }) })}>
        <rect x={9} y={5} width={14} height={10} rx={1.8} className="w" />
        <path d="M9.5 6l6.5 5 6.5-5" strokeWidth={1.8} />
      </motion.g>
      <path d="M4 17l3-5h3M28 17l-3-5h-3M4 17v8a3 3 0 003 3h18a3 3 0 003-3v-8h-7a5 5 0 01-10 0z" className="f" />
      <motion.circle cx={26} cy={7} r={3.4} stroke="none" className="acf" variants={v({ scale: 1 }, { scale: [0, 0, 1.3, 1], transition: loop(1.8, { times: [0, 0.45, 0.55, 1] }) })} />
    </>
  ),
  idcard: () => (
    <>
      <rect x={3} y={7} width={26} height={19} rx={3.4} className="w" />
      <circle cx={10} cy={14.5} r={3} className="f" />
      <path d="M5.8 22c.8-2.5 2.4-3.5 4.2-3.5s3.4 1 4.2 3.5" />
      {[0, 1, 2].map((i) => (
        <motion.path key={i} d={`M17.5 ${13 + i * 4}h${[8, 6, 7][i]}`} className={i === 0 ? 'a' : ''} style={{ originX: 0 }} strokeWidth={2} variants={v({ scaleX: 1 }, { scaleX: [0, 1, 1], transition: loop(1.6, { delay: i * 0.2, times: [0, 0.4, 1] }) })} />
      ))}
    </>
  ),
  scan: () => (
    <>
      <path d="M4 10V7a3 3 0 013-3h3M22 4h3a3 3 0 013 3v3M28 22v3a3 3 0 01-3 3h-3M10 28H7a3 3 0 01-3-3v-3" />
      <Sheet x={9} y={8} w={14} h={16} />
      <motion.g variants={v({ y: 0 }, { y: [0, 13, 0], transition: loop(1.8) })}>
        <rect x={5} y={7.5} width={22} height={4} rx={1} stroke="none" className="glow" />
        <path d="M5 9.5h22" className="a" strokeWidth={2.4} />
      </motion.g>
    </>
  ),
  ocr: () => (
    <>
      <motion.g style={{ originX: 0, originY: 0.5 }} variants={v({ scale: 1 }, { scale: [1, 0.8, 0.8, 1], transition: loop(2.2, { times: [0, 0.25, 0.8, 1] }) })}>
        <rect x={3} y={7} width={14} height={14} rx={2.6} className="f" />
        <path d="M5 19l4-5 3 3 2-2 3 4" strokeWidth={1.8} />
        <circle cx={13} cy={11} r={1.4} />
      </motion.g>
      {[0, 1, 2, 3].map((i) => (
        <motion.path key={i} d={`M20 ${9 + i * 4.4}h${[9, 7, 8, 5][i]}`} className={i === 0 ? 'a' : ''} style={{ originX: 0 }} variants={v({ scaleX: 1, opacity: 1 }, { scaleX: [0, 0, 1, 1], opacity: [0, 0, 1, 1], x: [-8, -8, 0, 0], transition: loop(2.2, { delay: i * 0.12, times: [0, 0.25, 0.5, 1] }) })} />
      ))}
    </>
  ),
  convert: () => (
    <>
      <motion.g variants={v({ scaleX: 1 }, { scaleX: [1, 0, 1, 1, 0, 1], transition: loop(2.6, { times: [0, 0.15, 0.3, 0.65, 0.8, 0.95] }) })}>
        <path d="M8 4h11l6 6v16a2.6 2.6 0 01-2.6 2.6H8A2.6 2.6 0 015.4 26V6.6A2.6 2.6 0 018 4z" className="w" />
        <path d="M19 4v6h6" />
        <motion.path d="M10 15l1.6 6 2-4.5 2 4.5 1.6-6" strokeWidth={1.8} variants={v({ opacity: 0 }, { opacity: [1, 1, 0, 0, 1, 1], transition: loop(2.6, { times: [0, 0.15, 0.16, 0.8, 0.81, 1] }) })} />
        <motion.g variants={v({ opacity: 1 }, { opacity: [0, 0, 1, 1, 0, 0], transition: loop(2.6, { times: [0, 0.15, 0.16, 0.8, 0.81, 1] }) })}>
          <rect x={8} y={15} width={14} height={7} rx={1.6} stroke="none" className="acf" />
          <text x={15} y={20.4} textAnchor="middle" fontSize={5.6} fontWeight={800} stroke="none" fill="#fff">PDF</text>
        </motion.g>
      </motion.g>
    </>
  ),
  merge: () => (
    <>
      <motion.g variants={v({ x: 0, rotate: 0 }, { x: [-6, 0, 0, -6], rotate: [-10, 0, 0, -10], transition: loop(2, { times: [0, 0.35, 0.75, 1] }) })}>
        <Sheet x={5} y={6} w={15} h={19} />
      </motion.g>
      <motion.g variants={v({ x: 0, rotate: 0 }, { x: [6, 0, 0, 6], rotate: [10, 0, 0, 10], transition: loop(2, { times: [0, 0.35, 0.75, 1] }) })}>
        <rect x={11} y={8} width={15} height={19} rx={2.6} className="f" />
        <path d="M15 14h7M15 18h7M15 22h4" strokeWidth={1.8} opacity={0.6} />
      </motion.g>
    </>
  ),
  tag: () => (
    <motion.g style={{ originX: 0.25, originY: 0.25 }} variants={v({ rotate: 0 }, { rotate: [0, 14, -9, 5, 0], transition: loop(1.8) })}>
      <path d="M5 5h11l12 12-11 11L5 16z" className="f" />
      <circle cx={11} cy={11} r={2.2} className="w" />
      <path d="M15 20l5-5" className="a" />
    </motion.g>
  ),
  ribbon: () => (
    <>
      <path d="M11 19l-3 10 5-2.4 2.6 4L18 20M21 19l3 10-5-2.4" className="af" />
      <motion.circle cx={16} cy={12.5} r={9} strokeDasharray="3 2.4" variants={v({ rotate: 0 }, { rotate: 360, transition: { duration: 6, repeat: Infinity, ease: 'linear' } })} />
      <motion.circle cx={16} cy={12.5} r={5.6} className="f" variants={v({ scale: 1 }, { scale: [1, 1.15, 1], transition: loop(1.4) })} />
    </>
  ),
  photo: () => (
    <>
      <circle cx={16} cy={13} r={4} className="f" />
      <path d="M9 25c1.4-4 4-5.5 7-5.5s5.6 1.5 7 5.5" />
      <motion.path d="M4 10V5h5M23 5h5v5M28 22v5h-5M9 27H4v-5" className="a" variants={v({ scale: 1 }, { scale: [1.18, 0.92, 1], transition: loop(1.6) })} />
    </>
  ),
  search: () => (
    <motion.g variants={v({ x: 0, y: 0 }, { x: [0, 2, 0, -2, 0], y: [0, -2, -3, -2, 0], transition: loop(1.6) })}>
      <circle cx={14} cy={14} r={8} className="w" />
      <path d="M20 20l7 7" strokeWidth={2.8} />
      <path d="M10.5 12a4 4 0 014-3" className="a" strokeWidth={1.8} />
    </motion.g>
  ),
  home: () => (
    <>
      <motion.path d="M4 15L16 5l12 10" variants={v({ y: 0 }, { y: [0, -2.4, 0], transition: { duration: 0.45, ease: 'easeOut' } })} />
      <path d="M7 13v13a2 2 0 002 2h14a2 2 0 002-2V13" className="f" />
      <motion.rect x={13} y={19} width={6} height={9} rx={1.4} stroke="none" className="acf" style={{ originY: 1 }} variants={v({ scaleY: 1 }, { scaleY: [0.3, 1], transition: spring })} />
    </>
  ),
  grid: () => (
    <>
      {[0, 1, 2, 3].map((i) => (
        <motion.rect key={i} x={i % 2 ? 17 : 5} y={i < 2 ? 5 : 17} width={10} height={10} rx={3} className={i === 1 ? 'af' : 'f'} variants={v({ x: 0, y: 0, rotate: 0 }, { x: [0, [12, 0, -12, 0][i], 0], y: [0, [0, 12, 0, -12][i], 0], rotate: [0, 90, 90], transition: { duration: 0.7, ease: 'easeInOut' } })} />
      ))}
    </>
  ),
  user: () => (
    <>
      <motion.circle cx={16} cy={11} r={5.4} className="f" variants={v({ y: 0, rotate: 0 }, { y: [0, -2, 0], rotate: [0, -8, 8, 0], transition: { duration: 0.7 } })} />
      <path d="M6 28c1.6-5.6 5.4-8 10-8s8.4 2.4 10 8" />
    </>
  ),
  scales: () => (
    <>
      <path d="M16 5v21M10 28h12M16 5l-1.5 0" />
      <motion.g variants={v({ rotate: 0 }, { rotate: [0, -10, 8, 0], transition: loop(2) })} style={{ originX: 0.5, originY: 0 }}>
        <path d="M5 9h22" />
        <path d="M5 9l-3 7h6zM27 9l-3 7h6z" className="f" strokeWidth={1.8} />
      </motion.g>
      <circle cx={16} cy={5} r={2} className="acf" stroke="none" />
    </>
  ),
  pillars: () => (
    <>
      <motion.path d="M4 11L16 4l12 7z" className="af" variants={v({ y: 0 }, { y: [0, -2, 0], transition: loop(1.6) })} />
      {[8, 14, 20, 26].map((x, i) => (
        <motion.path key={x} d={`M${x - 1} 13v11`} strokeWidth={2.6} style={{ originY: 1 }} variants={v({ scaleY: 1 }, { scaleY: [1, 0.7, 1], transition: loop(1.6, { delay: i * 0.1 }) })} />
      ))}
      <path d="M4 27h24" />
    </>
  ),
  board: () => (
    <>
      <rect x={3} y={5} width={26} height={17} rx={2.4} className="f" />
      <path d="M10 28l3-6M22 28l-3-6" />
      <motion.path d="M7 11c2-2 4 2 6 0s4 2 6 0" className="a" variants={v({ pathLength: 1 }, { pathLength: [0, 1, 1], transition: loop(1.8, { times: [0, 0.6, 1] }) })} />
      <motion.path d="M7 16h9" strokeWidth={1.8} variants={v({ pathLength: 1 }, { pathLength: [0, 0, 1, 1], transition: loop(1.8, { times: [0, 0.4, 0.8, 1] }) })} />
    </>
  ),
  cap: () => (
    <>
      <motion.g variants={v({ y: 0, rotate: 0 }, { y: [0, -6, 0], rotate: [0, -12, 0], transition: loop(1.4) })}>
        <path d="M2 12l14-6 14 6-14 6z" className="f" />
        <path d="M27 13v6" className="a" />
      </motion.g>
      <path d="M8 16v6c0 2 4 4 8 4s8-2 8-4v-6" />
    </>
  ),
  family: () => (
    <>
      <circle cx={10} cy={9} r={3.6} className="f" />
      <path d="M3 26c.8-5 3.4-8 7-8s6 2.4 6.6 5" />
      <motion.g variants={v({ y: 0 }, { y: [0, -3, 0], transition: loop(0.9) })}>
        <circle cx={22} cy={14} r={3} className="af" />
        <path d="M16.5 28c.6-4 2.6-6 5.5-6s5 2 5.5 6" />
      </motion.g>
    </>
  ),
  shop: () => (
    <>
      <path d="M6 15v12h20V15" className="w" />
      <motion.path d="M4 9l2.5-5h19L28 9c0 2.2-1.8 4-4 4s-4-1.8-4-4c0 2.2-1.8 4-4 4s-4-1.8-4-4c0 2.2-1.8 4-4 4S4 11.2 4 9z" className="af" style={{ originY: 0 }} variants={v({ scaleY: 1 }, { scaleY: [1, 1.18, 0.94, 1], transition: loop(1.4) })} />
      <rect x={13} y={19} width={6} height={8} rx={1} className="f" />
    </>
  ),
  canvas: () => (
    <>
      <rect x={4} y={4} width={24} height={24} rx={4} className="w" />
      <motion.circle cx={12} cy={12} r={4} className="af" variants={v({ x: 0, y: 0 }, { x: [0, 8, 8, 0], y: [0, 0, 8, 0], transition: loop(2.4) })} />
      <motion.rect x={16} y={17} width={8} height={7} rx={1.6} className="f" variants={v({ rotate: 0 }, { rotate: [0, 45, 90], transition: loop(2.4) })} />
    </>
  ),
  letter: () => (
    <>
      <rect x={3} y={8} width={26} height={18} rx={3} className="w" />
      <motion.path d="M4 10l12 9 12-9" style={{ originY: 0 }} variants={v({ scaleY: 1 }, { scaleY: [1, -0.6, 1], transition: loop(1.6) })} className="a" />
    </>
  ),
  bell: () => (
    <motion.g style={{ originX: 0.5, originY: 0.1 }} variants={v({ rotate: 0 }, { rotate: [0, 16, -14, 8, -4, 0], transition: loop(1.4) })}>
      <path d="M9 22V14a7 7 0 0114 0v8l2 3H7z" className="f" />
      <path d="M13.5 28a2.6 2.6 0 005 0" />
    </motion.g>
  ),
  leaf: () => (
    <>
      <motion.path d="M6 26C6 13 13 6 27 5c0 13-7 21-21 21z" className="f" style={{ originX: 0, originY: 1 }} variants={v({ rotate: 0 }, { rotate: [0, -6, 4, 0], transition: loop(2) })} />
      <path d="M6 26L19 13" className="a" />
    </>
  ),
};

/** Act-out icon: animates when an ancestor motion element is in the "play" variant. */
export function Icon({ name, size = 30, className }: { name: IconName; size?: number; className?: string }) {
  const Draw = ICONS[name];
  return (
    <Svg size={size} className={className}>
      <Draw />
    </Svg>
  );
}

/* ---------------------------------------------------------------- state icons */

export type PrinterState = 'idle' | 'printing' | 'done' | 'off' | 'search';

export function PrinterIcon({ state, size = 30 }: { state: PrinterState; size?: number }) {
  const printing = state === 'printing';
  return (
    <Svg size={size} className={`a5-printer is-${state}`}>
      <rect x={9} y={3} width={14} height={8} rx={1.6} className="w" />
      <rect x={3} y={10} width={26} height={11} rx={3.4} className="f" />
      <path d="M8 20.5h16" strokeWidth={2.6} />
      <motion.g
        style={{ originY: 0 }}
        initial={false}
        animate={printing ? { scaleY: [0.05, 1, 1], opacity: [1, 1, 0], transition: loop(1.6, { times: [0, 0.75, 1], ease: 'linear' }) } : { scaleY: state === 'done' ? 1 : 0.05, opacity: state === 'done' ? 1 : 0 }}
      >
        <rect x={9} y={20.5} width={14} height={9} rx={1} className="w" />
        <path d="M12 24h8M12 27h5" strokeWidth={1.6} opacity={0.6} />
      </motion.g>
      <motion.circle cx={24.5} cy={14} r={1.6} stroke="none" className={state === 'off' ? 'redf' : 'acf'} initial={false} animate={state === 'search' ? { opacity: [1, 0.2, 1], transition: loop(0.8) } : { opacity: 1 }} />
      <motion.g initial={false} animate={state === 'done' ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }} transition={spring}>
        <circle cx={25} cy={25} r={6} className="acf" stroke="#fff" strokeWidth={1.8} />
        <path d="M22.2 25.2l2 2 3.6-3.8" stroke="#fff" strokeWidth={2} />
      </motion.g>
      <motion.path d="M4 4l24 24" className="red" strokeWidth={2.8} initial={false} animate={{ pathLength: state === 'off' ? 1 : 0, opacity: state === 'off' ? 1 : 0 }} transition={{ duration: 0.35 }} />
    </Svg>
  );
}

export type CloudState = 'synced' | 'syncing' | 'offline' | 'queued';

export function CloudIcon({ state, size = 30 }: { state: CloudState; size?: number }) {
  return (
    <Svg size={size} className={`a5-cloud is-${state}`}>
      <path d="M9 25a6 6 0 01-.8-11.9A8.5 8.5 0 0124.5 12 6.5 6.5 0 0124 25z" className={state === 'offline' ? 'w' : 'f'} strokeDasharray={state === 'offline' ? '3 3' : undefined} />
      {state === 'syncing' && (
        <motion.g animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }} style={{ originX: 0.5, originY: 0.5 }}>
          <path d="M12.5 18a4 4 0 016.8-2.8M20 17.5a4 4 0 01-6.8 2.8" className="a" strokeWidth={2} />
          <path d="M19.6 13v2.4h-2.4M12.6 22.6v-2.4H15" className="a" strokeWidth={2} />
        </motion.g>
      )}
      {state === 'synced' && <motion.path d="M12 18.5l3 3 5.4-5.6" className="a" strokeWidth={2.6} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.1 }} />}
      {state === 'offline' && <motion.path d="M13 15.5l6 6M19 15.5l-6 6" className="red" strokeWidth={2.4} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring} />}
      {state === 'queued' && (
        <motion.path d="M16 22v-7M13 17.5l3-3 3 3" className="a" strokeWidth={2.2} animate={{ y: [1.5, -1.5, 1.5] }} transition={loop(1.2)} />
      )}
    </Svg>
  );
}

export function LockIcon({ locked, size = 30 }: { locked: boolean; size?: number }) {
  return (
    <Svg size={size} className="a5-lock">
      <motion.path d="M10.5 15v-4.5a5.5 5.5 0 0111 0V15" initial={false} animate={locked ? { y: 0, x: 0 } : { y: -4, x: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }} />
      <motion.g initial={false} animate={locked ? { y: [0, 1.6, 0] } : { y: 0 }} transition={{ duration: 0.3, delay: 0.1 }}>
        <rect x={7} y={14} width={18} height={14} rx={3.4} className={locked ? 'af' : 'f'} />
        <circle cx={16} cy={20.5} r={1.8} stroke="none" fill={locked ? '#fff' : 'currentColor'} />
      </motion.g>
    </Svg>
  );
}

export function BatteryIcon({ level, charging = false, size = 30 }: { level: number; charging?: boolean; size?: number }) {
  const low = level < 0.2;
  return (
    <Svg size={size} className="a5-battery">
      <rect x={3} y={9} width={23} height={14} rx={3.4} className="w" />
      <path d="M29 14v4" strokeWidth={2.8} />
      <motion.rect x={5.6} y={11.6} width={17.8} height={8.8} rx={1.6} stroke="none" className={low ? 'redf' : 'acf'} style={{ originX: 0 }} initial={{ scaleX: 0 }} animate={charging ? { scaleX: [level, 1, level] } : { scaleX: level }} transition={charging ? loop(2) : { duration: 1, ease: 'easeOut' }} />
      {charging && <path d="M15.5 10.5l-3 6h4l-2 5.5" stroke="#fff" strokeWidth={1.8} />}
    </Svg>
  );
}

/** Ticks itself when checked (today checklist). */
export function CheckIcon({ on, size = 26 }: { on: boolean; size?: number }) {
  const id = useId();
  return (
    <Svg size={size} className="a5-check">
      <motion.rect x={4} y={4} width={24} height={24} rx={8} initial={false} animate={{ scale: on ? [1, 0.82, 1] : 1 }} className={on ? 'acf' : 'w'} stroke={on ? 'none' : 'currentColor'} />
      <motion.path key={id + String(on)} d="M10 16.5l4 4 8-8.5" stroke="#fff" strokeWidth={3} initial={{ pathLength: on ? 0 : 1 }} animate={{ pathLength: on ? 1 : 0 }} transition={{ duration: 0.3 }} />
    </Svg>
  );
}
