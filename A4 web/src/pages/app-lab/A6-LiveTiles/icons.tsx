/**
 * A6 "Live Tiles" icon set: thin line (1.6 px on a 24 grid), currentColor, with one green accent part
 * (.l-acc) that carries the action. Same variant contract as the rest of the lab:
 *   parent motion element with initial="rest" animate="rest" whileHover="hot" whileTap="press" plays them;
 *   `play` forces the action on; state icons morph between states.
 */
import { AnimatePresence, motion, type Transition, type Variant, type Variants } from 'motion/react';
import type { ReactNode } from 'react';

type Hot = Variant;
const v = (rest: Hot, hot: Hot): Variants => ({ rest, hot, press: hot });
const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: 'easeInOut', ...extra });
const box = { transformBox: 'fill-box', transformOrigin: 'center' } as const;

export interface LProps {
  play?: boolean;
  size?: number;
  className?: string;
}

function Svg({ play, size = 24, className, children, label }: LProps & { children: ReactNode; label?: string }) {
  const control = play === undefined ? {} : { initial: 'rest' as const, animate: play ? 'hot' : 'rest' };
  return (
    <motion.svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`l-ic${className ? ` ${className}` : ''}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...control}
    >
      {children}
    </motion.svg>
  );
}

/* ------------------------------------------------------------- state icons */

export type PrinterState = 'idle' | 'printing' | 'done' | 'off';

export function LPrinter({ state = 'idle', ...p }: LProps & { state?: PrinterState }) {
  const printing = state === 'printing';
  return (
    <Svg {...p} label={`Printer ${state}`}>
      <path d="M7 8.5V4.5h10v4" />
      <rect x="3" y="8.5" width="18" height="8" rx="2.5" />
      <motion.circle cx="17.5" cy="11.5" r="0.9" className={state === 'off' ? 'l-red-f' : 'l-acc-f'} animate={printing ? { opacity: [1, 0.2, 1] } : { opacity: 1 }} transition={printing ? loop(0.6) : {}} />
      <path d="M6.5 14.5h11" />
      <g clipPath="url(#l-pr-clip)">
        <motion.g
          variants={v({ y: 0 }, { y: [0, 2.5, 0], transition: loop(1.2) })}
          animate={printing ? { y: [0, 6] } : state === 'done' ? { y: 5 } : undefined}
          transition={printing ? { duration: 1.1, repeat: Infinity, ease: 'linear' } : { type: 'spring', stiffness: 200, damping: 18 }}
        >
          <path d="M8 9.5h8v9H8z" className="l-paper" />
          <path d="M10 15h4M10 17h2.5" className="l-acc" />
        </motion.g>
      </g>
      <defs>
        <clipPath id="l-pr-clip">
          <rect x="0" y="15" width="24" height="9" />
        </clipPath>
      </defs>
      <AnimatePresence>
        {state === 'done' && (
          <motion.g key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} style={box}>
            <circle cx="19.5" cy="4.5" r="3.6" className="l-acc-f" />
            <motion.path d="M17.9 4.6l1.1 1.1 2.1-2.2" className="l-white" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.15, duration: 0.3 }} />
          </motion.g>
        )}
        {state === 'off' && <motion.path key="off" d="M3.5 3.5l17 17" className="l-red" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ opacity: 0 }} />}
      </AnimatePresence>
    </Svg>
  );
}

export type CloudState = 'synced' | 'syncing' | 'offline';

export function LCloud({ state = 'synced', ...p }: LProps & { state?: CloudState }) {
  return (
    <Svg {...p} label={`Cloud ${state}`}>
      <path d="M7 18.5h10a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 6.3 10.1 4.2 4.2 0 0 0 7 18.5z" className={state === 'offline' ? 'l-dim' : undefined} />
      <AnimatePresence mode="wait" initial={false}>
        {state === 'syncing' && (
          <motion.g key="s" initial={{ opacity: 0 }} animate={{ opacity: 1, rotate: 360 }} exit={{ opacity: 0 }} transition={{ rotate: { duration: 1.1, repeat: Infinity, ease: 'linear' }, opacity: { duration: 0.2 } }} style={{ transformBox: 'view-box', transformOrigin: '12px 14px' }}>
            <path d="M9.2 13a3 3 0 0 1 5.2-1.3M14.8 15a3 3 0 0 1-5.2 1.3" className="l-acc" />
            <path d="M14.6 10.4v1.6H13M9.4 17.6V16H11" className="l-acc" />
          </motion.g>
        )}
        {state === 'synced' && <motion.path key="ok" d="M9.3 14.2l1.9 1.9 3.6-3.8" className="l-acc" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} />}
        {state === 'offline' && (
          <motion.g key="x" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} style={box}>
            <path d="M10 12l4 4M14 12l-4 4" className="l-red" />
          </motion.g>
        )}
      </AnimatePresence>
    </Svg>
  );
}

export function LBattery({ level = 0.8, ...p }: LProps & { level?: number }) {
  return (
    <Svg {...p} label={`Battery ${Math.round(level * 100)}%`}>
      <rect x="2.5" y="7.5" width="17" height="9" rx="2.5" />
      <path d="M21.5 10.5v3" />
      <motion.rect
        x="4.5"
        y="9.5"
        width="13"
        height="5"
        rx="1.2"
        className={level > 0.3 ? 'l-acc-f' : 'l-red-f'}
        style={{ transformBox: 'view-box', transformOrigin: '4.5px 12px' }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: level }}
        transition={{ type: 'spring', stiffness: 70, damping: 15 }}
      />
    </Svg>
  );
}

export function LLock({ locked = true, ...p }: LProps & { locked?: boolean }) {
  return (
    <Svg {...p} label={locked ? 'Locked' : 'Unlocked'}>
      <motion.g variants={v({ x: 0 }, { x: [0, -1, 1, -0.6, 0], transition: { duration: 0.45 } })}>
        <motion.path d="M8 11V8a4 4 0 0 1 8 0v3" className="l-acc" animate={locked ? { y: 0 } : { y: -2.5 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }} />
        <rect x="5.5" y="11" width="13" height="9.5" rx="2.5" />
        <path d="M12 14.6v2.2" />
      </motion.g>
    </Svg>
  );
}

export function LInbox({ count = 0, ...p }: LProps & { count?: number }) {
  return (
    <Svg {...p} label={`Inbox ${count}`}>
      <motion.path
        d="M8.5 3.5h7v8h-7z"
        className="l-acc"
        animate={count > 0 ? { y: [-4, 2, 2], opacity: [0, 1, 1] } : { opacity: 0 }}
        transition={count > 0 ? { duration: 2.2, repeat: Infinity, times: [0, 0.35, 1] } : {}}
      />
      <path d="M3 13.5l2.5-6h13l2.5 6v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M3 13.5h5l1 2h6l1-2h5" />
    </Svg>
  );
}

export function LBluetooth({ searching = false, ...p }: LProps & { searching?: boolean }) {
  return (
    <Svg {...p} label="Bluetooth">
      {searching &&
        [0, 1].map((i) => (
          <motion.circle key={i} cx="12" cy="12" r="6" className="l-acc" style={box} initial={{ scale: 0.8, opacity: 0.9 }} animate={{ scale: 2, opacity: 0 }} transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.8 }} />
        ))}
      <path d="M8 8.5l7.5 6.8L12 18.5v-13l3.5 3.2L8 15.5" />
    </Svg>
  );
}

/* ------------------------------------------------------------ action icons */

export function LScan(p: LProps) {
  return (
    <Svg {...p}>
      <path d="M3.5 8V5.5a2 2 0 0 1 2-2H8M16 3.5h2.5a2 2 0 0 1 2 2V8M20.5 16v2.5a2 2 0 0 1-2 2H16M8 20.5H5.5a2 2 0 0 1-2-2V16" />
      <path d="M8 8.5h8M8 12h8M8 15.5h5" className="l-dim" />
      <motion.path d="M4 6h16" className="l-acc" variants={v({ y: 0 }, { y: [0, 12, 0], transition: loop(1.6) })} />
    </Svg>
  );
}

export function LConvert(p: LProps) {
  return (
    <Svg {...p}>
      <motion.g variants={v({ scaleX: 1 }, { scaleX: [1, 0.1, 1], transition: loop(1.8) })} style={box}>
        <path d="M6 3.5h8l4 4v13H6z" />
        <path d="M14 3.5v4h4" />
      </motion.g>
      <motion.path d="M8.5 11.5l1.2 4.5 1.3-3 1.3 3 1.2-4.5" variants={v({ opacity: 1 }, { opacity: [1, 0, 0, 1], transition: loop(1.8, { times: [0, 0.45, 0.9, 1] }) })} />
      <motion.g variants={v({ opacity: 0 }, { opacity: [0, 0, 1, 1, 0], transition: loop(1.8, { times: [0, 0.5, 0.55, 0.9, 1] }) })}>
        <rect x="7" y="11.5" width="10" height="5" rx="1.2" className="l-acc-f" />
        <text x="12" y="15.4" textAnchor="middle" className="l-tx">PDF</text>
      </motion.g>
    </Svg>
  );
}

export function LStamp(p: LProps) {
  return (
    <Svg {...p}>
      <path d="M3.5 20.5h17" />
      <path d="M5.5 17.5h13v3h-13z" className="l-dim" />
      <motion.g variants={v({ y: 0 }, { y: [0, 3, 0], transition: loop(1.3, { times: [0, 0.45, 1] }) })}>
        <path d="M10 3.5h4v5h-4zM6.5 9.5h11v3h-11z" />
      </motion.g>
      <motion.circle cx="12" cy="19" r="1.6" className="l-acc-f" style={box} variants={v({ scale: 1 }, { scale: [0, 0, 1.4, 1], transition: loop(1.3, { times: [0, 0.4, 0.55, 1] }) })} />
    </Svg>
  );
}

export function LOcr(p: LProps) {
  return (
    <Svg {...p}>
      <rect x="2.5" y="5.5" width="9" height="13" rx="2" />
      <path d="M3.5 15.5l2.5-3 2 2 1.5-1.5 2 2.5" className="l-dim" />
      {[8, 12, 16].map((y, i) => (
        <motion.path
          key={y}
          d={`M14 ${y}h${i === 2 ? 4 : 7}`}
          className="l-acc"
          style={{ transformBox: 'view-box', transformOrigin: `14px ${y}px` }}
          variants={v({ scaleX: 1 }, { scaleX: [0, 1, 1], transition: loop(1.5, { delay: i * 0.18, times: [0, 0.4, 1] }) })}
        />
      ))}
    </Svg>
  );
}

export function LMerge(p: LProps) {
  return (
    <Svg {...p}>
      <motion.rect x="2.5" y="5" width="8" height="11" rx="1.5" variants={v({ x: 0 }, { x: [0, 2.5, 0], transition: loop(1.3) })} />
      <motion.rect x="13.5" y="8" width="8" height="11" rx="1.5" className="l-acc" variants={v({ x: 0 }, { x: [0, -2.5, 0], transition: loop(1.3) })} />
    </Svg>
  );
}

export function LCompress(p: LProps) {
  return (
    <Svg {...p}>
      <path d="M6 3.5h8l4 4v13H6z" />
      <motion.path d="M12 6.5v4m0 0l-2-2m2 2l2-2M12 18v-4m0 0l-2 2m2-2l2 2" className="l-acc" variants={v({ scaleY: 1 }, { scaleY: [1, 0.7, 1], transition: loop(1) })} style={box} />
    </Svg>
  );
}

export function LCanvas(p: LProps) {
  return (
    <Svg {...p}>
      <rect x="3" y="3.5" width="18" height="17" rx="3" />
      <motion.circle cx="8.5" cy="9" r="2.5" className="l-acc" variants={v({ x: 0, y: 0 }, { x: [0, 7, 0], y: [0, 3, 0], transition: loop(1.8) })} />
      <motion.rect x="12.5" y="6.5" width="5" height="5" rx="1" style={box} variants={v({ rotate: 0 }, { rotate: [0, 90], transition: loop(1.8, { ease: 'linear' }) })} />
      <path d="M6.5 17.5l3-4.5 3 4.5z" />
    </Svg>
  );
}

export function LTemplates(p: LProps) {
  return (
    <Svg {...p}>
      <motion.rect x="5" y="4" width="11" height="15" rx="2" className="l-dim" style={{ transformBox: 'view-box', transformOrigin: '10px 19px' }} variants={v({ rotate: -8 }, { rotate: -18 })} />
      <motion.rect x="8" y="4.5" width="11" height="15" rx="2" style={{ transformBox: 'view-box', transformOrigin: '13px 19px' }} variants={v({ rotate: 4 }, { rotate: 12 })} />
      <path d="M10.5 8.5h6M10.5 11.5h4" className="l-acc" />
    </Svg>
  );
}

export function LIdPhoto(p: LProps) {
  return (
    <Svg {...p}>
      <rect x="5" y="2.5" width="14" height="19" rx="2.5" />
      <circle cx="12" cy="9.5" r="3" className="l-acc" />
      <path d="M7.5 18c.8-2.8 2.5-4.2 4.5-4.2s3.7 1.4 4.5 4.2" />
      <motion.rect x="5" y="2.5" width="14" height="19" rx="2.5" className="l-flash" variants={v({ opacity: 0 }, { opacity: [0, 0.8, 0], transition: loop(1.4, { times: [0, 0.1, 0.5] }) })} />
    </Svg>
  );
}

export function LLabel(p: LProps) {
  return (
    <Svg {...p}>
      <motion.g style={{ transformBox: 'view-box', transformOrigin: '6px 6px' }} variants={v({ rotate: 0 }, { rotate: [0, 12, -8, 0], transition: loop(1.2) })}>
        <path d="M3.5 3.5h8l9 9-8 8-9-9z" />
        <circle cx="7.5" cy="7.5" r="1.5" className="l-acc" />
      </motion.g>
    </Svg>
  );
}

export function LTattoo(p: LProps) {
  return (
    <Svg {...p}>
      <motion.path d="M12 19s-6.5-3.8-6.5-8.4A3.5 3.5 0 0 1 12 8.7a3.5 3.5 0 0 1 6.5 1.9c0 4.6-6.5 8.4-6.5 8.4z" className="l-acc" variants={v({ pathLength: 1 }, { pathLength: [0, 1], transition: loop(1.6) })} />
    </Svg>
  );
}

export function LDoc({ children, ...p }: LProps & { children?: ReactNode }) {
  return (
    <Svg {...p}>
      <motion.g variants={v({ y: 0 }, { y: -1.5 })}>
        <path d="M6 3.5h8l4 4v13H6z" />
        <path d="M14 3.5v4h4" />
        {children ?? <path d="M9 12h6M9 15h4" className="l-acc" />}
      </motion.g>
    </Svg>
  );
}

export function LLegal(p: LProps) {
  return (
    <Svg {...p}>
      <path d="M12 4.5v15M8 19.5h8" />
      <motion.g style={{ transformBox: 'view-box', transformOrigin: '12px 6px' }} variants={v({ rotate: 0 }, { rotate: [0, -9, 7, 0], transition: loop(1.6) })}>
        <path d="M4 6h16" />
        <path d="M3 13a3 2 0 0 0 6 0L6 6.5zM15 13a3 2 0 0 0 6 0l-3-6.5z" className="l-acc" />
      </motion.g>
    </Svg>
  );
}

export function LOffice(p: LProps) {
  return (
    <Svg {...p}>
      <motion.path d="M9 7V5.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5.5V7" variants={v({ y: 0 }, { y: [0, -1.5, 0], transition: loop(0.8) })} />
      <rect x="3" y="7" width="18" height="13" rx="2.5" />
      <path d="M3 12h18" className="l-acc" />
    </Svg>
  );
}

export function LStudy(p: LProps) {
  return (
    <Svg {...p}>
      <path d="M12 6.5c-2.5-2-6-2-9-1v13c3-1 6.5-1 9 1 2.5-2 6-2 9-1v-13c-3-1-6.5-1-9 1zM12 6.5v13" />
      <motion.path d="M12 6.5c2.5-2 6-2 9-1v13c-3-1-6.5-1-9 1z" className="l-acc" style={{ transformBox: 'view-box', transformOrigin: '12px 12px' }} variants={v({ scaleX: 0, opacity: 0 }, { scaleX: [1, -1], opacity: 1, transition: loop(1.2) })} />
    </Svg>
  );
}

export function LKids(p: LProps) {
  return (
    <Svg {...p}>
      <motion.path d="M12 3l2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 16.5l-5.2 2.8 1-5.9-4.3-4.2 5.9-.8z" style={box} variants={v({ rotate: 0, scale: 1 }, { rotate: [0, -12, 12, 0], scale: [1, 1.1, 1], transition: loop(1.2) })} />
      <path d="M10 12.5a2.6 2.6 0 0 0 4 0" className="l-acc" />
    </Svg>
  );
}

/* ----------------------------------------------------------------- nav icons */

export function LHome(p: LProps) {
  return (
    <Svg {...p}>
      <path d="M3.5 10.5L12 3.5l8.5 7v9a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z" />
      <motion.rect x="9.5" y="13.5" width="5" height="7.5" rx="1" className="l-acc" style={{ transformBox: 'view-box', transformOrigin: '9.5px 17px' }} variants={v({ scaleX: 1 }, { scaleX: [1, 0.3, 1], transition: loop(1.4) })} />
    </Svg>
  );
}

export function LMake(p: LProps) {
  return (
    <Svg {...p}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <motion.path d="M12 8v8M8 12h8" className="l-acc" style={box} variants={v({ rotate: 0 }, { rotate: 90, transition: { type: 'spring', stiffness: 300, damping: 12 } })} />
    </Svg>
  );
}

export function LMe(p: LProps) {
  return (
    <Svg {...p}>
      <motion.circle cx="12" cy="8.5" r="3.8" className="l-acc" variants={v({ y: 0 }, { y: [0, -1.2, 0], transition: loop(0.9) })} />
      <path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" />
    </Svg>
  );
}

export const LGlyph = ({ d, size = 20, acc }: { d: string; size?: number; acc?: string }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className="l-ic" aria-hidden>
    <path d={d} />
    {acc && <path d={acc} className="l-acc" />}
  </svg>
);

export const LG = {
  back: 'M15 5l-7 7 7 7',
  chev: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  gear: 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
  globe: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
  phone: 'M8 2.5h8a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zM11 18.5h2',
  laptop: 'M5 5.5h14v10H5zM3 18.5h18',
  zoom: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
};
