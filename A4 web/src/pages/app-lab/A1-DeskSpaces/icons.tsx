/**
 * A1 "Desk Spaces" icon set: bold duotone, filled. A light tint shape (--ic-tint) carries the form and a dark
 * ink (--ic-ink) carries the detail. Every icon acts out its tool.
 *
 * How they react:
 *   - Inside a motion parent with initial="rest" animate="rest" whileHover="hot" whileTap="press", the
 *     icon parts pick up the parent's variant (hover and press play the action).
 *   - `play` forces the action on (active tab, selected tile) without a motion parent.
 *   - State icons (printer, cloud, lock, battery, inbox) take their state as a prop and morph between states.
 */
import { AnimatePresence, motion, type Transition, type Variant, type Variants } from 'motion/react';
import type { ReactNode } from 'react';

type Hot = Variant;
/** rest / hot / press variants; press plays the same action as hover. */
const v = (rest: Hot, hot: Hot): Variants => ({ rest, hot, press: hot });
const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: 'easeInOut', ...extra });
const box = { transformBox: 'fill-box', transformOrigin: 'center' } as const;

export interface IconProps {
  play?: boolean;
  size?: number;
  className?: string;
}

function Svg({ play, size = 40, className, children, label }: IconProps & { children: ReactNode; label?: string }) {
  const control = play === undefined ? {} : { initial: 'rest' as const, animate: play ? 'hot' : 'rest' };
  return (
    <motion.svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={`a1-ic${className ? ` ${className}` : ''}`}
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

export function IcPrinter({ state = 'idle', ...p }: IconProps & { state?: PrinterState }) {
  const printing = state === 'printing';
  return (
    <Svg {...p} label={`Printer: ${state}`} className={`${p.className ?? ''} is-${state}`}>
      {/* paper going in at the top */}
      <rect x="15" y="6" width="18" height="14" rx="2" className="ic-w" />
      <path d="M19 11h10M19 15h7" className="ic-s thin" />
      {/* body */}
      <rect x="6" y="17" width="36" height="17" rx="6" className="ic-t" />
      <rect x="12" y="29" width="24" height="3.5" rx="1.75" className="ic-i" />
      <motion.circle
        cx="35"
        cy="23"
        r="2.2"
        className={state === 'off' ? 'ic-off' : 'ic-go'}
        animate={printing ? { opacity: [1, 0.25, 1] } : { opacity: 1 }}
        transition={printing ? loop(0.7) : { duration: 0.2 }}
      />
      {/* paper feeding out of the slot */}
      <g clipPath="url(#a1-pr-clip)">
        <motion.g
          variants={v({ y: 0 }, { y: [0, 4, 0], transition: loop(1.1) })}
          animate={printing ? { y: [0, 10] } : state === 'done' ? { y: 9 } : undefined}
          transition={printing ? { duration: 1.2, repeat: Infinity, ease: 'linear' } : { type: 'spring', stiffness: 200, damping: 18 }}
        >
          <rect x="14" y="15" width="20" height="18" rx="1.5" className="ic-w" />
          <path d="M18 26h12M18 30h8" className="ic-s thin" />
        </motion.g>
      </g>
      <defs>
        <clipPath id="a1-pr-clip">
          <rect x="0" y="32.5" width="48" height="16" />
        </clipPath>
      </defs>
      <AnimatePresence>
        {state === 'done' && (
          <motion.g key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} style={box} transition={{ type: 'spring', stiffness: 420, damping: 16 }}>
            <circle cx="38" cy="12" r="8" className="ic-go" />
            <motion.path d="M34.5 12.2l2.4 2.4 4.6-4.8" className="ic-s white" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.15, duration: 0.35 }} />
          </motion.g>
        )}
        {state === 'off' && (
          <motion.path key="off" d="M8 8L40 40" className="ic-s slash" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} />
        )}
      </AnimatePresence>
    </Svg>
  );
}

export type CloudState = 'synced' | 'syncing' | 'offline';

export function IcCloud({ state = 'synced', ...p }: IconProps & { state?: CloudState }) {
  return (
    <Svg {...p} label={`Cloud: ${state}`}>
      <motion.path
        d="M14 36h21a8 8 0 0 0 1.2-15.9A11 11 0 0 0 15 19.4 8.4 8.4 0 0 0 14 36z"
        className={state === 'offline' ? 'ic-t dim' : 'ic-t'}
        variants={v({ y: 0 }, { y: [0, -2, 0], transition: loop(1.4) })}
      />
      <AnimatePresence mode="wait" initial={false}>
        {state === 'syncing' && (
          <motion.g key="sync" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} style={box}>
            <motion.g animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} style={{ transformBox: 'view-box', transformOrigin: '24px 27px' }}>
              <path d="M18.5 25a6 6 0 0 1 10.4-2.6" className="ic-s" />
              <path d="M29.5 29a6 6 0 0 1-10.4 2.6" className="ic-s" />
              <path d="M29.6 19.6v3.4h-3.4M18.4 34.4V31h3.4" className="ic-s" />
            </motion.g>
          </motion.g>
        )}
        {state === 'synced' && (
          <motion.path key="ok" d="M18.5 27.5l4 4 7.5-8" className="ic-s" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} />
        )}
        {state === 'offline' && (
          <motion.g key="off" initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} style={box}>
            <path d="M19.5 23l9 9M28.5 23l-9 9" className="ic-s red" />
          </motion.g>
        )}
      </AnimatePresence>
    </Svg>
  );
}

export function IcBattery({ level = 0.8, charging = false, ...p }: IconProps & { level?: number; charging?: boolean }) {
  const tone = level > 0.3 ? 'ic-go' : level > 0.15 ? 'ic-warn' : 'ic-off';
  return (
    <Svg {...p} label={`Battery ${Math.round(level * 100)}%`}>
      <rect x="5" y="15" width="34" height="18" rx="5" className="ic-t" />
      <rect x="40" y="20" width="4" height="8" rx="1.5" className="ic-i" />
      <motion.rect
        x="9"
        y="19"
        width="26"
        height="10"
        rx="2.5"
        className={tone}
        style={{ transformBox: 'view-box', transformOrigin: '9px 24px' }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: charging ? [level * 0.6, level] : level }}
        transition={charging ? loop(1.6) : { type: 'spring', stiffness: 80, damping: 16 }}
      />
      {charging && <path d="M23 17l-5 8h5l-2 6 6-9h-5z" className="ic-i" />}
    </Svg>
  );
}

export function IcLock({ locked = true, ...p }: IconProps & { locked?: boolean }) {
  return (
    <Svg {...p} label={locked ? 'Locked, Plus' : 'Unlocked'}>
      <motion.g variants={v({ rotate: 0 }, { rotate: [0, -8, 8, -4, 0], transition: { duration: 0.5 } })} style={{ transformBox: 'view-box', transformOrigin: '24px 30px' }}>
        <motion.path
          d="M16 22v-5a8 8 0 0 1 16 0v5"
          className="ic-s fat"
          animate={locked ? { y: 0, rotate: 0 } : { y: -4, rotate: -14 }}
          style={{ transformBox: 'view-box', transformOrigin: '32px 22px' }}
          transition={{ type: 'spring', stiffness: 380, damping: 14 }}
        />
        <rect x="11" y="21" width="26" height="19" rx="5" className="ic-t" />
        <circle cx="24" cy="29.5" r="2.6" className="ic-i" />
        <rect x="22.8" y="30" width="2.4" height="5" rx="1.2" className="ic-i" />
      </motion.g>
    </Svg>
  );
}

export function IcInbox({ count = 0, ...p }: IconProps & { count?: number }) {
  return (
    <Svg {...p} label={`Print inbox, ${count} waiting`}>
      <motion.g
        animate={count > 0 ? { y: [-14, 0, 0], opacity: [0, 1, 1] } : { y: -14, opacity: 0 }}
        transition={count > 0 ? { duration: 2.2, repeat: Infinity, times: [0, 0.3, 1], ease: 'easeOut' } : {}}
      >
        <rect x="15" y="9" width="18" height="20" rx="2" className="ic-w" />
        <path d="M19 15h10M19 19h7" className="ic-s thin" />
      </motion.g>
      <path d="M6 27l5-10h26l5 10v9a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" className="ic-t" />
      <path d="M6 27h10l2 4h12l2-4h10" className="ic-s" />
    </Svg>
  );
}

/* ------------------------------------------------------------ action icons */

export function IcScan(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="11" y="6" width="26" height="36" rx="4" className="ic-t" />
      <path d="M16 15h16M16 21h16M16 27h11" className="ic-s thin" />
      <path d="M6 14V9a3 3 0 0 1 3-3h4M42 14V9a3 3 0 0 0-3-3h-4M6 34v5a3 3 0 0 0 3 3h4M42 34v5a3 3 0 0 1-3 3h-4" className="ic-s" />
      <motion.rect x="7" y="10" width="34" height="3" rx="1.5" className="ic-go" variants={v({ y: 0, opacity: 0.9 }, { y: [0, 26, 0], transition: loop(1.6) })} />
    </Svg>
  );
}

export function IcConvert(p: IconProps) {
  return (
    <Svg {...p}>
      <motion.g variants={v({ scaleX: 1 }, { scaleX: [1, 0.1, 1], transition: loop(1.8, { times: [0, 0.5, 1] }) })} style={box}>
        <path d="M12 6h17l9 9v25a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" className="ic-t" />
        <path d="M29 6v9h9" className="ic-i-soft" />
      </motion.g>
      <motion.g variants={v({ opacity: 1 }, { opacity: [1, 0, 0, 1], transition: loop(1.8, { times: [0, 0.45, 0.9, 1] }) })}>
        <path d="M15 24l2.5 9 3-7 3 7 2.5-9" className="ic-s" />
      </motion.g>
      <motion.g variants={v({ opacity: 0 }, { opacity: [0, 0, 1, 1, 0], transition: loop(1.8, { times: [0, 0.5, 0.55, 0.9, 1] }) })}>
        <rect x="11" y="23" width="24" height="12" rx="3" className="ic-pdf" />
        <text x="23" y="32.2" textAnchor="middle" className="ic-tx">PDF</text>
      </motion.g>
    </Svg>
  );
}

export function IcStamp(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="7" y="22" width="34" height="20" rx="3" className="ic-t" />
      <path d="M12 37h11" className="ic-s thin" />
      <motion.circle
        cx="31"
        cy="33"
        r="5.5"
        className="ic-stamp"
        style={box}
        variants={v({ scale: 1, opacity: 1 }, { scale: [0, 0, 1.25, 1], opacity: [0, 0, 1, 1], transition: loop(1.4, { times: [0, 0.4, 0.55, 1] }) })}
      />
      <motion.g variants={v({ y: 0 }, { y: [0, 9, 0], transition: loop(1.4, { times: [0, 0.45, 1] }) })}>
        <rect x="27" y="4" width="8" height="10" rx="4" className="ic-i" />
        <rect x="23" y="13" width="16" height="6" rx="2" className="ic-i" />
      </motion.g>
    </Svg>
  );
}

export function IcOcr(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="4" y="10" width="20" height="28" rx="4" className="ic-t" />
      <circle cx="10.5" cy="17" r="2.6" className="ic-i" />
      <path d="M6 32l6-7 4 4 3-3 5 6" className="ic-s thin" />
      {[16, 23, 30].map((y, i) => (
        <motion.rect
          key={y}
          x="28"
          y={y}
          width={i === 2 ? 10 : 16}
          height="3.4"
          rx="1.7"
          className="ic-i"
          style={{ transformBox: 'view-box', transformOrigin: `28px ${y}px` }}
          variants={v({ scaleX: 1 }, { scaleX: [0, 1, 1], transition: loop(1.5, { delay: i * 0.18, times: [0, 0.4, 1] }) })}
        />
      ))}
    </Svg>
  );
}

export function IcMerge(p: IconProps) {
  return (
    <Svg {...p}>
      <motion.g variants={v({ x: 0 }, { x: [0, 5, 0], transition: loop(1.3) })}>
        <rect x="4" y="9" width="18" height="25" rx="3" className="ic-t" />
        <path d="M8 16h10M8 21h7" className="ic-s thin" />
      </motion.g>
      <motion.g variants={v({ x: 0 }, { x: [0, -5, 0], transition: loop(1.3) })}>
        <rect x="26" y="14" width="18" height="25" rx="3" className="ic-t2" />
        <path d="M30 21h10M30 26h7" className="ic-s thin" />
      </motion.g>
    </Svg>
  );
}

export function IcPdf(p: IconProps) {
  return (
    <Svg {...p}>
      <motion.g variants={v({ y: 0, rotate: 0 }, { y: -3, rotate: -4 })} style={box}>
        <path d="M12 5h17l9 9v26a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" className="ic-t" />
        <path d="M29 5v9h9" className="ic-i-soft" />
        <rect x="6" y="24" width="27" height="12" rx="3" className="ic-pdf" />
        <text x="19.5" y="33.2" textAnchor="middle" className="ic-tx">PDF</text>
      </motion.g>
    </Svg>
  );
}

export function IcCanvas(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="5" y="7" width="38" height="34" rx="6" className="ic-t" />
      <motion.circle cx="16" cy="18" r="5" className="ic-i" variants={v({ x: 0, y: 0 }, { x: [0, 14, 0], y: [0, 6, 0], transition: loop(1.8) })} />
      <motion.rect x="25" y="13" width="10" height="10" rx="2" className="ic-go" style={box} variants={v({ rotate: 0 }, { rotate: [0, 90], transition: loop(1.8, { ease: 'linear' }) })} />
      <motion.path d="M13 35l6-9 6 9z" className="ic-stamp" variants={v({ y: 0 }, { y: [0, -4, 0], transition: loop(0.9) })} />
    </Svg>
  );
}

export function IcTemplates(p: IconProps) {
  return (
    <Svg {...p}>
      <motion.rect x="12" y="8" width="22" height="30" rx="3" className="ic-t2" style={{ transformBox: 'view-box', transformOrigin: '23px 38px' }} variants={v({ rotate: -8 }, { rotate: -18 })} />
      <motion.rect x="14" y="8" width="22" height="30" rx="3" className="ic-t" style={{ transformBox: 'view-box', transformOrigin: '25px 38px' }} variants={v({ rotate: 6 }, { rotate: 16 })} />
      <rect x="13" y="9" width="22" height="30" rx="3" className="ic-w strong" />
      <rect x="17" y="14" width="14" height="5" rx="1.5" className="ic-i" />
      <path d="M17 25h14M17 30h9" className="ic-s thin" />
    </Svg>
  );
}

export function IcIdPhoto(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="9" y="5" width="30" height="38" rx="5" className="ic-t" />
      <circle cx="24" cy="19" r="6" className="ic-i" />
      <path d="M14 36c1.5-6 5.5-9 10-9s8.5 3 10 9" className="ic-i-fill" />
      <motion.rect x="9" y="5" width="30" height="38" rx="5" className="ic-flash" variants={v({ opacity: 0 }, { opacity: [0, 0.9, 0], transition: loop(1.4, { times: [0, 0.1, 0.5] }) })} />
    </Svg>
  );
}

export function IcLabel(p: IconProps) {
  return (
    <Svg {...p}>
      <motion.g style={{ transformBox: 'view-box', transformOrigin: '12px 12px' }} variants={v({ rotate: 0 }, { rotate: [0, 12, -8, 0], transition: loop(1.2) })}>
        <path d="M8 8h16l17 17-16 16L8 24z" className="ic-t" />
        <circle cx="15" cy="15" r="3" className="ic-i" />
        <path d="M22 29l7-7M26 33l7-7" className="ic-s thin" />
      </motion.g>
    </Svg>
  );
}

export function IcTattoo(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="6" y="6" width="36" height="36" rx="8" className="ic-t" />
      <motion.path
        d="M24 35s-10-6-10-13a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 7-10 13-10 13z"
        className="ic-s"
        variants={v({ pathLength: 1 }, { pathLength: [0, 1], transition: loop(1.6, { ease: 'easeOut' }) })}
      />
    </Svg>
  );
}

/* --------------------------------------------------------------- desk icons */

export function IcOffice(p: IconProps) {
  return (
    <Svg {...p}>
      <motion.path d="M18 13v-3a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3" className="ic-s" variants={v({ y: 0 }, { y: [0, -3, 0], transition: loop(0.8) })} />
      <rect x="5" y="13" width="38" height="27" rx="6" className="ic-t" />
      <path d="M5 23h38" className="ic-s thin" />
      <rect x="20" y="20" width="8" height="7" rx="2" className="ic-i" />
    </Svg>
  );
}

export function IcLegal(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="22" y="9" width="4" height="29" rx="2" className="ic-i" />
      <rect x="14" y="37" width="20" height="5" rx="2.5" className="ic-i" />
      <motion.g style={{ transformBox: 'view-box', transformOrigin: '24px 11px' }} variants={v({ rotate: 0 }, { rotate: [0, -9, 7, 0], transition: loop(1.6) })}>
        <rect x="6" y="9.5" width="36" height="3.5" rx="1.75" className="ic-i" />
        <path d="M5 26a6 4 0 0 0 12 0L11 13z" className="ic-t" />
        <path d="M31 26a6 4 0 0 0 12 0l-6-13z" className="ic-t" />
      </motion.g>
    </Svg>
  );
}

export function IcStudy(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M24 13c-5-4-12-4-18-2v26c6-2 13-2 18 2z" className="ic-t" />
      <path d="M24 13c5-4 12-4 18-2v26c-6-2-13-2-18 2z" className="ic-t2" />
      <motion.path
        d="M24 13c5-4 12-4 18-2v26c-6-2-13-2-18 2z"
        className="ic-w"
        style={{ transformBox: 'view-box', transformOrigin: '24px 25px' }}
        variants={v({ scaleX: 0, opacity: 0 }, { scaleX: [1, -1], opacity: [1, 1], transition: loop(1.2, { ease: 'easeIn' }) })}
      />
      <path d="M24 13v26" className="ic-s" />
    </Svg>
  );
}

export function IcKids(p: IconProps) {
  return (
    <Svg {...p}>
      <motion.path
        d="M24 5l5.6 11.4 12.6 1.8-9.1 8.9 2.1 12.5L24 33.7l-11.2 5.9 2.1-12.5-9.1-8.9 12.6-1.8z"
        className="ic-t"
        style={box}
        variants={v({ rotate: 0, scale: 1 }, { rotate: [0, -12, 12, 0], scale: [1, 1.1, 1], transition: loop(1.2) })}
      />
      <circle cx="20" cy="22" r="1.8" className="ic-i" />
      <circle cx="28" cy="22" r="1.8" className="ic-i" />
      <path d="M20.5 27a4.5 4.5 0 0 0 7 0" className="ic-s thin" />
      <motion.path d="M40 6v6M37 9h6" className="ic-s go" variants={v({ scale: 0, opacity: 0 }, { scale: [0, 1, 0], opacity: [0, 1, 0], transition: loop(1.2) })} style={box} />
    </Svg>
  );
}

/** Generic page icon with a glyph: forms and documents. The page lifts and the glyph pops on hover. */
export function IcDoc({ glyph, ...p }: IconProps & { glyph: ReactNode }) {
  return (
    <Svg {...p}>
      <motion.g variants={v({ y: 0 }, { y: -3 })}>
        <path d="M11 5h18l9 9v26a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" className="ic-t" />
        <path d="M29 5v9h9" className="ic-i-soft" />
        <motion.g style={box} variants={v({ scale: 1, rotate: 0 }, { scale: [1, 1.18, 1], rotate: [0, -6, 0], transition: loop(1) })}>
          {glyph}
        </motion.g>
      </motion.g>
    </Svg>
  );
}

/* ----------------------------------------------------------------- UI glyphs */

export function IcBluetooth({ searching = false, ...p }: IconProps & { searching?: boolean }) {
  return (
    <Svg {...p} label={searching ? 'Searching' : 'Bluetooth'}>
      {searching &&
        [0, 1].map((i) => (
          <motion.circle
            key={i}
            cx="24"
            cy="24"
            r="12"
            className="ic-ring"
            style={box}
            initial={{ scale: 0.6, opacity: 0.8 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.8, ease: 'easeOut' }}
          />
        ))}
      <circle cx="24" cy="24" r="14" className="ic-t" />
      <path d="M18.5 18.5l11 10-5.5 5V14.5l5.5 5-11 10" className="ic-s" />
    </Svg>
  );
}

export const Chevron = ({ dir = 'right', size = 18 }: { dir?: 'right' | 'left' | 'down'; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="a1-glyph" style={{ transform: dir === 'left' ? 'rotate(180deg)' : dir === 'down' ? 'rotate(90deg)' : undefined }}>
    <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Glyph = ({ d, size = 20, w = 2.2 }: { d: string; size?: number; w?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="a1-glyph">
    <path d={d} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const G = {
  search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  globe: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  help: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01',
  bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
  sun: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
};
