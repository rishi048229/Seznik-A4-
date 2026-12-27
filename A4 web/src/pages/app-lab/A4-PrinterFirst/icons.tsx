/**
 * Printer First icon family. Every status icon acts out its state, so it reads without the label:
 *   printer   off (red slash) · connecting (signal arcs) · ready (LED breathes) · printing (paper feeds out) · done (tick) · error (shakes)
 *   bluetooth off (slash) · searching (waves) · on (steady glow)
 *   battery   fills to its level, red when low, bolt flickers when charging
 *   paper     sheets in the tray, top sheet slides out while feeding, dashed and red when empty
 *   cloud     arrows spin while syncing, tick when synced, cross when this-phone-only
 *   lock      shackle drops shut for Plus
 *   inbox     a page drops into the tray, badge counts what is waiting
 * Tool glyphs draw themselves in when they appear and bounce when pressed.
 */
import { motion } from 'motion/react';
import type { ReactNode } from 'react';

export type PrinterState = 'off' | 'connecting' | 'ready' | 'printing' | 'done' | 'error';

const loop = (duration: number, extra: object = {}) => ({ duration, repeat: Infinity, ease: 'easeInOut' as const, ...extra });

function Svg({ size = 24, children, className, label }: { size?: number; children: ReactNode; className?: string; label?: string }) {
  return (
    <svg
      className={`ic ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}>
      {children}
    </svg>
  );
}

const RED = '#ff6b57';
const GREEN = '#3ee08a';

export function PrinterIcon({ state, size = 24 }: { state: PrinterState; size?: number }) {
  return (
    <Svg size={size} label={`Printer: ${state}`} className={`ic-printer is-${state}`}>
      <defs>
        <clipPath id={`pclip-${state}`}>
          <rect x="0" y="14.2" width="24" height="10" />
        </clipPath>
      </defs>
      {/* paper behind the slot */}
      {state === 'printing' ? (
        <g clipPath={`url(#pclip-${state})`}>
          <motion.g initial={{ y: -7 }} animate={{ y: [-7, 0, 0] }} transition={loop(1.4, { times: [0, 0.75, 1], ease: 'linear' })}>
            <rect x="7" y="14" width="10" height="8" rx="0.6" fill="currentColor" fillOpacity="0.12" />
            <path d="M9 17h6M9 19h4" strokeWidth="1.2" />
          </motion.g>
        </g>
      ) : null}
      {state === 'done' ? (
        <g>
          <rect x="7" y="14" width="10" height="8" rx="0.6" fill="currentColor" fillOpacity="0.12" />
          <motion.path d="M9.4 18l1.8 1.8 3.6-3.8" stroke={GREEN} strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.15 }} />
        </g>
      ) : null}
      <motion.g
        animate={state === 'printing' ? { x: [0, -0.35, 0.35, 0] } : state === 'error' ? { x: [0, -1.2, 1.2, -1.2, 0] } : { x: 0 }}
        transition={state === 'printing' ? loop(0.18) : state === 'error' ? loop(0.5, { repeatDelay: 1.2 }) : { duration: 0.2 }}>
        <rect x="2.5" y="7.5" width="19" height="7.2" rx="2.4" fill="currentColor" fillOpacity={state === 'off' ? 0.04 : 0.1} opacity={state === 'off' ? 0.55 : 1} />
        <path d="M6.5 13h11" strokeWidth="1.4" opacity={state === 'off' ? 0.5 : 0.9} />
        <motion.circle
          cx="6"
          cy="10.3"
          r="1.1"
          stroke="none"
          fill={state === 'off' ? '#6b7570' : state === 'error' ? RED : GREEN}
          animate={
            state === 'ready' ? { opacity: [1, 0.35, 1] } : state === 'connecting' ? { opacity: [1, 0, 1] } : state === 'printing' ? { opacity: [1, 0.2, 1] } : { opacity: 1 }
          }
          transition={state === 'ready' ? loop(2.4) : state === 'connecting' ? loop(0.7) : state === 'printing' ? loop(0.35) : { duration: 0.2 }}
        />
      </motion.g>
      {state === 'connecting'
        ? [0, 1, 2].map((i) => (
            <motion.path
              key={i}
              d={['M10.6 5.2a2 2 0 0 1 2.8 0', 'M9.2 3.8a4 4 0 0 1 5.6 0', 'M7.8 2.4a6 6 0 0 1 8.4 0'][i]}
              strokeWidth="1.5"
              animate={{ opacity: [0.15, 1, 0.15] }}
              transition={loop(1.2, { delay: i * 0.2 })}
            />
          ))
        : null}
      {state === 'off' ? (
        <motion.path d="M4 3.5L20 20.5" stroke={RED} strokeWidth="2.2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4 }} />
      ) : null}
      {state === 'error' ? (
        <g stroke={RED}>
          <path d="M12 1.8v3.2" strokeWidth="2" />
          <circle cx="12" cy="6.4" r="0.4" fill={RED} />
        </g>
      ) : null}
    </Svg>
  );
}

export function BluetoothIcon({ state, size = 24 }: { state: 'off' | 'searching' | 'on'; size?: number }) {
  return (
    <Svg size={size} label={`Bluetooth ${state}`} className={`ic-bt is-${state}`}>
      <path d="M8 7.5l8 8.2-4 3.8V4.5l4 3.8-8 8.2" opacity={state === 'off' ? 0.45 : 1} />
      {state === 'searching'
        ? [0, 1].map((i) => (
            <motion.g key={i} animate={{ opacity: [0, 1, 0], scale: [0.8, 1.1, 1.2] }} transition={loop(1.3, { delay: i * 0.35 })} style={{ transformOrigin: '12px 12px' }}>
              <path d={i ? 'M3.2 8.2a6 6 0 0 0 0 7.6M20.8 8.2a6 6 0 0 1 0 7.6' : 'M5.4 9.6a3.4 3.4 0 0 0 0 4.8M18.6 9.6a3.4 3.4 0 0 1 0 4.8'} strokeWidth="1.5" />
            </motion.g>
          ))
        : null}
      {state === 'on' ? <motion.circle cx="19.5" cy="5" r="2" fill={GREEN} stroke="none" animate={{ scale: [1, 1.25, 1] }} transition={loop(2)} style={{ transformOrigin: '19.5px 5px' }} /> : null}
      {state === 'off' ? <motion.path d="M4 4l16 16" stroke={RED} strokeWidth="2.2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4 }} /> : null}
    </Svg>
  );
}

export function BatteryIcon({ level, charging = false, size = 24 }: { level: number | null; charging?: boolean; size?: number }) {
  const lv = level ?? 0;
  const low = level !== null && lv < 20;
  return (
    <Svg size={size} label={level === null ? 'Battery unknown' : `Battery ${lv}%`} className="ic-batt">
      <rect x="2.5" y="7" width="17" height="10" rx="2.6" opacity={level === null ? 0.45 : 1} />
      <path d="M21.5 10.5v3" strokeWidth="2.2" />
      <motion.rect
        x="4.4"
        y="8.9"
        height="6.2"
        rx="1.2"
        stroke="none"
        fill={low ? RED : GREEN}
        initial={{ width: 0 }}
        animate={{ width: (13.2 * lv) / 100 }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
      />
      {charging ? (
        <motion.path d="M12 8.6l-2.4 3.8h2.6L10.6 15.6" stroke="#0b1a12" strokeWidth="1.6" animate={{ opacity: [1, 0.4, 1] }} transition={loop(1.4)} />
      ) : null}
      {level === null ? <path d="M9 12h5" strokeDasharray="1.2 1.6" /> : null}
    </Svg>
  );
}

export function PaperIcon({ sheets, feeding = false, size = 24 }: { sheets: number | null; feeding?: boolean; size?: number }) {
  const empty = sheets === 0;
  const stack = sheets === null ? 0 : Math.min(3, Math.ceil(sheets / 15));
  return (
    <Svg size={size} label={sheets === null ? 'Paper unknown' : empty ? 'Paper empty' : `About ${sheets} sheets`} className="ic-paper">
      {/* tray */}
      <path d="M3 15.5h18v4a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5z" strokeDasharray={empty ? '2 2' : undefined} stroke={empty ? RED : 'currentColor'} />
      {Array.from({ length: stack }, (_, i) => (
        <motion.path key={i} d={`M5 ${14 - i * 2.2}h14`} initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }} />
      ))}
      {feeding && !empty ? (
        <motion.g animate={{ y: [2, -8, -8], opacity: [0, 1, 0] }} transition={loop(1.4, { times: [0, 0.7, 1] })}>
          <rect x="7" y="4" width="10" height="7" rx="0.8" fill="currentColor" fillOpacity="0.14" />
        </motion.g>
      ) : null}
      {empty ? (
        <g stroke={RED}>
          <path d="M12 5v5" strokeWidth="2" />
          <circle cx="12" cy="12.6" r="0.5" fill={RED} />
        </g>
      ) : null}
    </Svg>
  );
}

export type SyncState = 'syncing' | 'synced' | 'offline';
export function CloudIcon({ state, size = 24 }: { state: SyncState; size?: number }) {
  return (
    <Svg size={size} label={state === 'syncing' ? 'Syncing' : state === 'synced' ? 'Synced' : 'This phone only'} className={`ic-cloud is-${state}`}>
      <path d="M7 18.5h10.2a4.3 4.3 0 0 0 .6-8.56A6 6 0 0 0 6.3 11.1 3.7 3.7 0 0 0 7 18.5z" strokeDasharray={state === 'offline' ? '2.2 2' : undefined} opacity={state === 'offline' ? 0.7 : 1} />
      {state === 'syncing' ? (
        <motion.g animate={{ rotate: 360 }} transition={{ duration: 1.3, repeat: Infinity, ease: 'linear' }} style={{ transformOrigin: '12px 13.8px' }}>
          <path d="M9.4 12.6a2.8 2.8 0 0 1 4.9-1.2M14.6 15a2.8 2.8 0 0 1-4.9 1.2" strokeWidth="1.5" />
          <path d="M14.6 10.2v1.6H13M9.4 17.4v-1.6H11" strokeWidth="1.5" />
        </motion.g>
      ) : null}
      {state === 'synced' ? (
        <motion.path d="M9.3 14l1.9 1.9 3.6-3.8" stroke={GREEN} strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} />
      ) : null}
      {state === 'offline' ? (
        <motion.g stroke={RED} strokeWidth="2" initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ transformOrigin: '12px 14px' }}>
          <path d="M10 12l4 4M14 12l-4 4" />
        </motion.g>
      ) : null}
    </Svg>
  );
}

export function LockIcon({ locked, size = 24, delay = 0.3 }: { locked: boolean; size?: number; delay?: number }) {
  return (
    <Svg size={size} label={locked ? 'Plus: locked' : 'Unlocked'} className="ic-lock">
      <motion.path
        d="M8 11V8a4 4 0 0 1 8 0v3"
        initial={{ y: locked ? -3.5 : 0, rotate: locked ? -18 : 0 }}
        animate={locked ? { y: 0, rotate: 0 } : { y: -3.5, rotate: -18 }}
        transition={{ type: 'spring', stiffness: 380, damping: 14, delay }}
        style={{ transformOrigin: '16px 11px' }}
      />
      <rect x="5" y="11" width="14" height="9.5" rx="2.4" fill="currentColor" fillOpacity="0.12" />
      <motion.circle cx="12" cy="15.6" r="1.3" fill="currentColor" stroke="none" initial={{ scale: 0.4 }} animate={{ scale: locked ? 1 : 0.4 }} transition={{ delay: delay + 0.2 }} />
    </Svg>
  );
}

export function InboxIcon({ count, size = 24 }: { count: number; size?: number }) {
  return (
    <span className="ic-inbox-wrap">
      <Svg size={size} label={`Print inbox, ${count} waiting`} className="ic-inbox">
        <motion.g initial={{ y: -9, opacity: 0 }} animate={{ y: [-9, 0, 0], opacity: [0, 1, 1] }} transition={{ duration: 2.6, repeat: Infinity, times: [0, 0.35, 1], repeatDelay: 1.2 }}>
          <rect x="8" y="5" width="8" height="8" rx="0.8" fill="currentColor" fillOpacity="0.16" />
          <path d="M10 8h4M10 10h3" strokeWidth="1.3" />
        </motion.g>
        <path d="M3 13.5l2.4-6h1.8M21 13.5l-2.4-6h-1.8M3 13.5v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5h-5.2a3.8 3.8 0 0 1-7.6 0z" />
      </Svg>
      {count > 0 ? (
        <motion.b key={count} className="ic-badge" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
          {count}
        </motion.b>
      ) : null}
    </span>
  );
}

/* ----------------------------------------------------------- tool glyphs */

export type GlyphName =
  | 'aff' | 'receipt' | 'cert' | 'worksheet' | 'trace' | 'pdf' | 'merge' | 'scan' | 'idphoto' | 'label' | 'canvas' | 'template' | 'ocr'
  | 'timetable' | 'kids' | 'stencil' | 'office' | 'legal' | 'study' | 'photo' | 'compress' | 'convert' | 'police' | 'rti' | 'card' | 'register'
  | 'agreement' | 'noc' | 'poa' | 'split' | 'rotate' | 'darken' | 'shop' | 'language' | 'help' | 'web' | 'ai' | 'sign' | 'colour' | 'chart' | 'sticker'
  | 'grid' | 'lined' | 'search';

const G: Record<GlyphName, ReactNode> = {
  aff: (<><path d="M6 3h8l4 4v8" /><path d="M6 3v18h7" /><path d="M9 8h5M9 11h6M9 14h3" /><circle cx="17.5" cy="18" r="3" /><path d="M16.4 18l.8.8 1.6-1.6" /></>),
  receipt: (<><path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21z" /><path d="M9 8h6M9 11h6" /><path d="M10 14.5h2.6a1.3 1.3 0 0 0 0-2.6" /></>),
  cert: (<><rect x="3" y="4" width="18" height="12" rx="1.6" /><path d="M7 8h7M7 11h5" /><circle cx="17" cy="15" r="2.6" /><path d="M15.6 17.2l-.8 3.8 2.2-1.2 2.2 1.2-.8-3.8" /></>),
  worksheet: (<><rect x="5" y="3" width="14" height="18" rx="1.6" /><path d="M8 8l1.2 1.2L11.4 7M13 8.2h3M8 13l1.2 1.2 2.2-2.2M13 13.2h3M8.4 17.5h2.6M13 17.5h3" /></>),
  trace: (<><path d="M5 20L11 4h2l6 16" strokeDasharray="2.2 2" /><path d="M8 14h8" /><path d="M17.5 3.5l3 3-7.5 7.5H10v-3z" /></>),
  pdf: (<><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /><path d="M8.5 16.5v-4h1.4a1.3 1.3 0 0 1 0 2.6H8.5M12.5 12.5v4h1a2 2 0 0 0 0-4zM16.5 12.5h-1.4v4M15.1 14.4h1.2" strokeWidth="1.3" /></>),
  merge: (<><rect x="3" y="5" width="7" height="10" rx="1" /><rect x="14" y="5" width="7" height="10" rx="1" /><path d="M6.5 18.5h11M12 15v6M9.5 18.5L12 21l2.5-2.5" /></>),
  split: (<><rect x="8.5" y="3" width="7" height="10" rx="1" /><path d="M12 13v3M12 16l-6 4M12 16l6 4" /></>),
  compress: (<><rect x="7" y="7" width="10" height="10" rx="1.4" /><path d="M3 3l4 4M21 3l-4 4M3 21l4-4M21 21l-4-4M7 4v3H4M17 4v3h3M7 20v-3H4M17 20v-3h3" /></>),
  convert: (<><path d="M4 4h7l3 3v6" /><path d="M4 4v12h5" /><path d="M14 13h6v8h-9v-4" /><path d="M7 19l3-3-3-3" /></>),
  scan: (<><path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" /><path d="M3 12h18" /></>),
  sign: (<><path d="M3 17c3-6 5-8 6-6s-3 6-1 6 3-4 5-4 1 3 3 3 3-2 5-2" /><path d="M3 21h18" /></>),
  idphoto: (<><rect x="4" y="3" width="16" height="18" rx="2" /><circle cx="12" cy="10" r="3" /><path d="M7 18c1-3 9-3 10 0" /></>),
  label: (<><path d="M3 12l9-9h8v8l-9 9z" /><circle cx="15.5" cy="8.5" r="1.6" /></>),
  canvas: (<><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2.4" /><path d="M13 19l3-6 3 6zM5 19l4-4 3 3" /></>),
  template: (<><rect x="3" y="3" width="8" height="10" rx="1.2" /><rect x="13" y="3" width="8" height="6" rx="1.2" /><rect x="13" y="11" width="8" height="10" rx="1.2" /><rect x="3" y="15" width="8" height="6" rx="1.2" /></>),
  ocr: (<><path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" /><path d="M8 8h8M12 8v9" /></>),
  timetable: (<><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M9 9v12M15 9v12M3 15h18M8 2v4M16 2v4" /></>),
  kids: (<><path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.4l-5.2 2.8 1-5.9L3.5 9.2l5.9-.8z" /></>),
  stencil: (<><path d="M12 21c-5-3-8-6.5-8-10a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 3.5-3 7-8 10z" strokeDasharray="2.4 1.8" /></>),
  office: (<><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M3 12.5h18" /></>),
  legal: (<><path d="M12 3v18M7 21h10M5 7h14" /><path d="M5 7l-2.5 6a2.8 2.8 0 0 0 5 0zM19 7l-2.5 6a2.8 2.8 0 0 0 5 0z" /></>),
  study: (<><path d="M3 5.5C6 4 9 4 12 6c3-2 6-2 9-.5V19c-3-1.5-6-1.5-9 .5-3-2-6-2-9-.5z" /><path d="M12 6v13.5" /></>),
  photo: (<><rect x="3" y="6" width="18" height="14" rx="2" /><path d="M8 6l1.6-2.5h4.8L16 6" /><circle cx="12" cy="13" r="3.6" /></>),
  police: (<><path d="M12 2.5l7.5 3v5.5c0 5-3.3 8.6-7.5 10.5C7.8 19.6 4.5 16 4.5 11V5.5z" /><path d="M12 8l1.2 2.4 2.6.4-1.9 1.8.5 2.6L12 14l-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" strokeWidth="1.3" /></>),
  rti: (<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>),
  card: (<><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="8" cy="11" r="2" /><path d="M5.5 15.5c.6-1.6 4.4-1.6 5 0M13.5 10h5M13.5 13h3.5" /></>),
  register: (<><rect x="5" y="3" width="14" height="18" rx="1.6" /><path d="M5 8h14M5 13h14M10 3v18" /></>),
  agreement: (<><path d="M6 3h12v18H6z" /><path d="M9 7h6M9 10h6M9 13h3" /><path d="M9 17.5c1-1 1.6 0 2.4-.6s1.2.6 2.6 0" /></>),
  noc: (<><path d="M6 3h12v18H6z" /><path d="M9 7h6M9 10h4" /><path d="M9.5 15l1.8 1.8 3.4-3.6" /></>),
  poa: (<><path d="M6 3h9l3 3v15H6z" /><circle cx="12" cy="11" r="2.4" /><path d="M8.5 17c.6-2 6.4-2 7 0" /></>),
  rotate: (<><rect x="4" y="9" width="10" height="12" rx="1.2" /><path d="M14 4.5a7 7 0 0 1 6.2 6.5M20.4 7.6l-.2 3.4-3.2-1.2" /></>),
  darken: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" /></>),
  shop: (<><path d="M4 8h16l-1.4 12H5.4z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>),
  language: (<><path d="M4 5h9M8.5 3v2M6 5c0 4 3 7 6 8M11 5c0 4-3 7-6 8" /><path d="M13 21l4-9 4 9M14.4 18h5.2" /></>),
  help: (<><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.4v.8" /><circle cx="12" cy="17" r="0.5" fill="currentColor" /></>),
  web: (<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>),
  ai: (<><path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" /><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z" /></>),
  colour: (<><path d="M4 20l3-1 10-10-2-2L5 17z" /><path d="M14 6l2-2 4 4-2 2" /><path d="M3 21h6" /></>),
  chart: (<><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M7 16v-4M12 16V8M17 16v-6" /></>),
  sticker: (<><path d="M20 12a8 8 0 1 1-8-8h8z" /><path d="M20 12h-5a3 3 0 0 1-3-3V4" /></>),
  grid: (<><rect x="4" y="3" width="16" height="18" rx="1.6" /><path d="M4 9h16M4 15h16M9.3 3v18M14.7 3v18" strokeWidth="1.2" /></>),
  lined: (<><rect x="4" y="3" width="16" height="18" rx="1.6" /><path d="M7 8h10M7 12h10M7 16h10" strokeWidth="1.3" /></>),
  search: (<><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>),
};

export function Glyph({ name, size = 22, draw = false }: { name: GlyphName; size?: number; draw?: boolean }) {
  if (!draw) return <Svg size={size}>{G[name]}</Svg>;
  return (
    <motion.svg
      className="ic"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      initial={{ opacity: 0, scale: 0.6, rotate: -12 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
      {G[name]}
    </motion.svg>
  );
}
