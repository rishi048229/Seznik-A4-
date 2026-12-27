/**
 * Paper-cut icons for the Paper Stack direction. Each one is layered paper (soft shadow under every layer)
 * with a few ink marks, and each one acts out its tool:
 *   printer  idle / printing (paper feeds out) / done (check) / off (red slash)
 *   cloud    syncing (arrows turn) / synced (tick draws) / offline (cross)
 *   scan     a line sweeps the page          convert  a Word page flips into a PDF
 *   stamp    a stamp lands, a seal appears   ocr      text lines grow out of a photo
 *   merge    two pages slide into one        lock     shackle closes (Plus) or opens
 *   battery  level animates, low turns red   + worksheet, certificate, kids, canvas, templates, id photo,
 *            label, inbox, shop, stack, cabinet, me, bluetooth, plus, search
 * `active` plays the loop. Loops stop with prefers-reduced-motion.
 */
import { motion, useReducedMotion } from 'motion/react';
import { useId, type ReactNode } from 'react';

export const INK = '#1c2420';
const PAPER = '#fffdf8';
const GREEN = '#00b451';
const GREEN_D = '#007a36';
const MINT = '#d9f1e3';
const PEACH = '#ffd3c4';
const LILAC = '#e2d9ff';
const SKY = '#cfe7ff';
const SUN = '#ffe9a8';
const RED = '#c93d26';

export interface IconProps {
  size?: number;
  active?: boolean;
  label?: string;
}

function useLoop(active?: boolean) {
  const reduce = useReducedMotion();
  return !!active && !reduce;
}

/** Shared frame: a 48 x 48 sheet. `sh` is the paper shadow filter for each layer. */
function Cut({ size = 40, label, children }: { size?: number; label?: string; children: (sh: string, uid: string) => ReactNode }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const sh = `url(#a3sh${uid})`;
  return (
    <svg className="a3-ic" width={size} height={size} viewBox="0 0 48 48" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <filter id={`a3sh${uid}`} x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="0.8" floodColor="#4a3a1c" floodOpacity="0.3" />
        </filter>
      </defs>
      {children(sh, uid)}
    </svg>
  );
}

const rep = (duration: number, extra: object = {}) => ({ duration, repeat: Infinity, ease: 'easeInOut' as const, ...extra });

/* --------------------------------------------------------------- printer */

export type PrinterState = 'idle' | 'printing' | 'done' | 'off';

export function PrinterIcon({ size, state = 'idle', active, label = 'Printer' }: IconProps & { state?: PrinterState }) {
  const loop = useLoop(state === 'printing' || active);
  const off = state === 'off';
  return (
    <Cut size={size} label={label}>
      {(sh, uid) => (
        <>
          <defs>
            <clipPath id={`a3pc${uid}`}>
              <rect x="0" y="31" width="48" height="17" />
            </clipPath>
          </defs>
          <rect x="14" y="5" width="20" height="16" rx="1.5" fill={PAPER} filter={sh} />
          <rect x="17" y="9" width="12" height="1.6" rx=".8" fill={INK} opacity=".25" />
          <rect x="5" y="15" width="38" height="18" rx="5" fill={off ? '#c9c2b4' : GREEN} filter={sh} />
          <rect x="5" y="15" width="38" height="6" rx="3" fill={off ? '#ddd7ca' : '#3fd07f'} opacity=".7" />
          <rect x="11" y="28" width="26" height="3.2" rx="1.6" fill={off ? '#857e70' : '#0b3d22'} />
          <motion.circle
            cx="37"
            cy="22"
            r="1.8"
            fill={off ? '#857e70' : state === 'printing' ? SUN : '#eafff2'}
            animate={loop ? { opacity: [1, 0.3, 1] } : { opacity: 1 }}
            transition={loop ? rep(0.9) : { duration: 0.2 }}
          />
          <g clipPath={`url(#a3pc${uid})`}>
            <motion.g
              initial={false}
              animate={
                state === 'done' ? { y: 0 } : loop ? { y: [-15, 0, 0, -15] } : { y: off ? -16 : -9 }
              }
              transition={loop ? rep(2.2, { times: [0, 0.6, 0.85, 1] }) : { type: 'spring', stiffness: 160, damping: 18 }}
            >
              <rect x="13" y="30" width="22" height="16" rx="1" fill={PAPER} filter={sh} />
              <rect x="16" y="35" width="14" height="1.5" rx=".7" fill={INK} opacity=".55" />
              <rect x="16" y="38.5" width="11" height="1.5" rx=".7" fill={INK} opacity=".4" />
              <rect x="16" y="42" width="13" height="1.5" rx=".7" fill={INK} opacity=".4" />
            </motion.g>
          </g>
          {state === 'done' && (
            <motion.g initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }} style={{ transformBox: 'view-box', originX: '39px', originY: '9px' }}>
              <circle cx="39" cy="9" r="7.5" fill={SUN} filter={sh} />
              <motion.path d="M35.5 9.2l2.4 2.4 4.6-4.8" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.15, duration: 0.35 }} />
            </motion.g>
          )}
          {off && (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <motion.path d="M8 42L41 7" stroke={PAPER} strokeWidth="6" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35 }} />
              <motion.path d="M8 42L41 7" stroke={RED} strokeWidth="3.2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35 }} />
            </motion.g>
          )}
        </>
      )}
    </Cut>
  );
}

/* ----------------------------------------------------------------- cloud */

export type CloudState = 'syncing' | 'synced' | 'offline';

const CLOUD = 'M14 38h21a8.5 8.5 0 0 0 1.4-16.9A11 11 0 0 0 15.3 18.6 9.7 9.7 0 0 0 14 38z';

export function CloudIcon({ size, state = 'synced', label = 'Cloud sync' }: IconProps & { state?: CloudState }) {
  const loop = useLoop(state === 'syncing');
  const fill = state === 'offline' ? '#ded8cb' : state === 'syncing' ? MINT : SKY;
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <motion.path d={CLOUD} fill={fill} filter={sh} animate={{ fill }} />
          <path d="M18 24a7 7 0 0 1 8-4" fill="none" stroke={PAPER} strokeWidth="2" strokeLinecap="round" opacity=".8" />
          {state === 'syncing' && (
            <motion.g animate={loop ? { rotate: 360 } : { rotate: 0 }} transition={loop ? { duration: 1.4, repeat: Infinity, ease: 'linear' } : undefined} style={{ transformBox: 'view-box', originX: '24px', originY: '29px' }}>
              <path d="M18.5 28a5.5 5.5 0 0 1 9.6-3.6" fill="none" stroke={GREEN_D} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M28.6 21.6v3.4h-3.4" fill="none" stroke={GREEN_D} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M29.5 30a5.5 5.5 0 0 1-9.6 3.6" fill="none" stroke={GREEN_D} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M19.4 36.4V33h3.4" fill="none" stroke={GREEN_D} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </motion.g>
          )}
          {state === 'synced' && (
            <motion.path d="M18.5 29.5l4 4 8-8.5" fill="none" stroke={GREEN_D} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, ease: 'easeOut' }} />
          )}
          {state === 'offline' && (
            <motion.g initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ transformBox: 'view-box', originX: '24px', originY: '29px' }}>
              <path d="M20 25l8 8M28 25l-8 8" stroke={RED} strokeWidth="2.8" strokeLinecap="round" />
            </motion.g>
          )}
        </>
      )}
    </Cut>
  );
}

/* ------------------------------------------------------------------ scan */

export function ScanIcon({ size, active, label = 'Scan & sign' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <path d="M12 6h18l7 7v29H12z" fill={PAPER} filter={sh} />
          <path d="M30 6v7h7" fill="#efe8da" />
          {[17, 21, 25, 29].map((y, i) => (
            <rect key={y} x="16" y={y} width={i === 3 ? 10 : 16} height="1.6" rx=".8" fill={INK} opacity=".3" />
          ))}
          <path d="M16 35c3-3 5 2 8-1s3 1 5 0" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          <motion.g animate={loop ? { y: [0, 30, 0] } : { y: 12 }} transition={loop ? rep(2.4) : { duration: 0.3 }}>
            <rect x="7" y="8" width="34" height="2.6" rx="1.3" fill={GREEN} filter={sh} />
            <rect x="9" y="10.6" width="30" height="5" fill={GREEN} opacity=".14" />
          </motion.g>
          {['M6 12V6h6', 'M42 12V6h-6', 'M6 36v6h6', 'M42 36v6h-6'].map((d) => (
            <path key={d} d={d} fill="none" stroke={GREEN_D} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </>
      )}
    </Cut>
  );
}

/* --------------------------------------------------------------- convert */

export function ConvertIcon({ size, active, label = 'Convert to PDF' }: IconProps) {
  const loop = useLoop(active);
  const times = [0, 0.35, 0.45, 0.55, 0.85, 0.95, 1];
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <motion.g animate={loop ? { scaleX: [1, 1, 0, 1, 1, 0, 1] } : { scaleX: 1 }} transition={loop ? rep(3.2, { times }) : undefined} style={{ transformBox: 'view-box', originX: '24px', originY: '24px' }}>
          <motion.g animate={loop ? { opacity: [1, 1, 0, 0, 0, 1, 1] } : { opacity: 1 }} transition={loop ? rep(3.2, { times }) : undefined}>
            <path d="M11 6h19l7 7v29H11z" fill={SKY} filter={sh} />
            <path d="M30 6v7h7" fill="#a9d2f7" />
            <text x="15.5" y="31" fontSize="15" fontWeight="800" fill="#1d5d94" fontFamily="Switzer, system-ui">W</text>
            <rect x="15" y="35" width="16" height="1.6" rx=".8" fill="#1d5d94" opacity=".4" />
          </motion.g>
          <motion.g animate={loop ? { opacity: [0, 0, 1, 1, 1, 0, 0] } : { opacity: 0 }} transition={loop ? rep(3.2, { times }) : undefined}>
            <path d="M11 6h19l7 7v29H11z" fill={PEACH} filter={sh} />
            <path d="M30 6v7h7" fill="#f5ad97" />
            <text x="13.2" y="30" fontSize="10.5" fontWeight="900" fill="#9a3f24" fontFamily="Switzer, system-ui">PDF</text>
            <rect x="15" y="35" width="16" height="1.6" rx=".8" fill="#9a3f24" opacity=".4" />
          </motion.g>
        </motion.g>
      )}
    </Cut>
  );
}

/* ----------------------------------------------------------------- stamp */

export function StampIcon({ size, active, label = 'Affidavit' }: IconProps) {
  const loop = useLoop(active);
  const times = [0, 0.35, 0.45, 0.7, 1];
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <path d="M8 16h26l6 6v22H8z" fill={PAPER} filter={sh} />
          {[22, 26, 30].map((y) => (
            <rect key={y} x="12" y={y} width="14" height="1.6" rx=".8" fill={INK} opacity=".3" />
          ))}
          <motion.g animate={loop ? { scale: [0, 0, 1.15, 1, 0] , opacity: [0, 0, 1, 1, 0]} : { scale: 1, opacity: 1 }} transition={loop ? rep(2.4, { times }) : undefined} style={{ transformBox: 'view-box', originX: '30px', originY: '35px' }}>
            <circle cx="30" cy="35" r="6.5" fill="none" stroke={GREEN_D} strokeWidth="2" />
            <circle cx="30" cy="35" r="3" fill={GREEN_D} opacity=".5" />
          </motion.g>
          <motion.g animate={loop ? { y: [-12, -12, 0, -2, -12] } : { y: -12 }} transition={loop ? rep(2.4, { times }) : undefined}>
            <rect x="23" y="20" width="14" height="5" rx="1.5" fill={SUN} filter={sh} />
            <rect x="27.5" y="9" width="5" height="12" rx="2" fill="#c6884b" filter={sh} />
            <circle cx="30" cy="8" r="4.5" fill={PEACH} filter={sh} />
          </motion.g>
        </>
      )}
    </Cut>
  );
}

/* ------------------------------------------------------------------- ocr */

export function OcrIcon({ size, active, label = 'Text from photo' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <g transform="rotate(-8 15 20)">
            <rect x="4" y="9" width="20" height="18" rx="2" fill={SKY} filter={sh} />
            <path d="M6 25l6-7 4 4 3-3 4 6z" fill={GREEN} />
            <circle cx="18" cy="14" r="2.2" fill={SUN} />
          </g>
          <rect x="18" y="18" width="24" height="24" rx="2" fill={PAPER} filter={sh} />
          {[24, 29, 34, 39].map((y, i) => (
            <motion.rect
              key={y}
              x="22"
              y={y - 1}
              width={i === 3 ? 10 : 16}
              height="2"
              rx="1"
              fill={INK}
              opacity=".7"
              style={{ transformBox: 'view-box', originX: '22px' }}
              animate={loop ? { scaleX: [0, 0, 1, 1, 0] } : { scaleX: 1 }}
              transition={loop ? rep(2.6, { times: [0, 0.1 + i * 0.12, 0.25 + i * 0.12, 0.9, 1], ease: 'easeOut' }) : undefined}
            />
          ))}
          <text x="31" y="14" fontSize="9" fontWeight="800" fill={GREEN_D} fontFamily="Switzer, system-ui">अ</text>
        </>
      )}
    </Cut>
  );
}

/* ----------------------------------------------------------------- merge */

export function MergeIcon({ size, active, label = 'Merge PDF' }: IconProps) {
  const loop = useLoop(active);
  const t = { times: [0, 0.4, 0.6, 1] };
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <motion.g animate={loop ? { x: [-7, 0, 0, -7], rotate: [-10, 0, 0, -10] } : { x: -7, rotate: -10 }} transition={loop ? rep(2.4, t) : undefined} style={{ transformBox: 'view-box', originX: '24px', originY: '40px' }}>
            <rect x="13" y="8" width="20" height="28" rx="2" fill={LILAC} filter={sh} />
            <rect x="17" y="14" width="12" height="1.6" rx=".8" fill="#5b3fb3" opacity=".45" />
            <rect x="17" y="18" width="9" height="1.6" rx=".8" fill="#5b3fb3" opacity=".45" />
          </motion.g>
          <motion.g animate={loop ? { x: [7, 0, 0, 7], rotate: [10, 0, 0, 10] } : { x: 7, rotate: 10 }} transition={loop ? rep(2.4, t) : undefined} style={{ transformBox: 'view-box', originX: '24px', originY: '40px' }}>
            <rect x="15" y="11" width="20" height="28" rx="2" fill={MINT} filter={sh} />
            <rect x="19" y="17" width="12" height="1.6" rx=".8" fill={GREEN_D} opacity=".5" />
            <rect x="19" y="21" width="9" height="1.6" rx=".8" fill={GREEN_D} opacity=".5" />
          </motion.g>
          <motion.g animate={loop ? { scale: [0, 1, 1, 0] } : { scale: 0 }} transition={loop ? rep(2.4, t) : undefined} style={{ transformBox: 'view-box', originX: '36px', originY: '38px' }}>
            <circle cx="36" cy="38" r="6" fill={GREEN} filter={sh} />
            <path d="M33 38h6M36 35v6" stroke={PAPER} strokeWidth="2" strokeLinecap="round" />
          </motion.g>
        </>
      )}
    </Cut>
  );
}

/* ------------------------------------------------------------------ lock */

export function LockIcon({ size, locked = true, label }: IconProps & { locked?: boolean }) {
  return (
    <Cut size={size} label={label ?? (locked ? 'Plus, locked' : 'Unlocked')}>
      {(sh) => (
        <>
          <motion.path
            d="M16 23v-6a8 8 0 0 1 16 0v6"
            fill="none"
            stroke="#8a7a5c"
            strokeWidth="4"
            strokeLinecap="round"
            initial={false}
            animate={locked ? { y: 0, rotate: 0 } : { y: -6, rotate: -14 }}
            transition={{ type: 'spring', stiffness: 260, damping: 12 }}
            style={{ transformBox: 'view-box', originX: '16px', originY: '23px' }}
          />
          <rect x="10" y="22" width="28" height="21" rx="5" fill={locked ? LILAC : SUN} filter={sh} />
          <circle cx="24" cy="31" r="3" fill={INK} opacity=".75" />
          <rect x="23" y="32" width="2" height="6" rx="1" fill={INK} opacity=".75" />
        </>
      )}
    </Cut>
  );
}

/* --------------------------------------------------------------- battery */

export function BatteryIcon({ size, level = 80, charging, label }: IconProps & { level?: number; charging?: boolean }) {
  const c = level <= 20 ? RED : level <= 40 ? '#e0a100' : GREEN;
  return (
    <Cut size={size} label={label ?? `Battery ${level}%`}>
      {(sh) => (
        <>
          <rect x="5" y="15" width="34" height="18" rx="4" fill={PAPER} filter={sh} />
          <rect x="39" y="20" width="4" height="8" rx="1.5" fill="#d8d0bf" filter={sh} />
          <motion.rect x="8" y="18" height="12" rx="2" fill={c} initial={{ width: 0 }} animate={{ width: Math.max(2, (28 * level) / 100), fill: c }} transition={{ type: 'spring', stiffness: 90, damping: 16 }} />
          {charging && <path d="M23 17l-5 8h5l-2 7 6-9h-5z" fill={SUN} stroke={INK} strokeWidth=".8" strokeLinejoin="round" />}
        </>
      )}
    </Cut>
  );
}


export function CompressIcon({ size, active, label = 'Compress' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <motion.g animate={loop ? { scaleY: [1, 0.62, 0.62, 1] } : { scaleY: 0.85 }} transition={loop ? rep(2.2, { times: [0, 0.4, 0.7, 1] }) : undefined} style={{ transformBox: 'view-box', originX: '24px', originY: '24px' }}>
            <rect x="13" y="7" width="22" height="34" rx="2" fill={SKY} filter={sh} />
            {[13, 18, 23, 28, 33].map((y) => (
              <rect key={y} x="17" y={y} width="14" height="1.8" rx=".9" fill="#1d5d94" opacity=".4" />
            ))}
          </motion.g>
          <motion.g animate={loop ? { y: [0, 7, 7, 0] } : { y: 2 }} transition={loop ? rep(2.2, { times: [0, 0.4, 0.7, 1] }) : undefined}>
            <path d="M24 1v6M20.5 4L24 7.5 27.5 4" fill="none" stroke={GREEN_D} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </motion.g>
          <motion.g animate={loop ? { y: [0, -7, -7, 0] } : { y: -2 }} transition={loop ? rep(2.2, { times: [0, 0.4, 0.7, 1] }) : undefined}>
            <path d="M24 47v-6M20.5 44l3.5-3.5 3.5 3.5" fill="none" stroke={GREEN_D} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </motion.g>
        </>
      )}
    </Cut>
  );
}

export function RotateIcon({ size, active, label = 'Rotate' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <motion.g animate={loop ? { rotate: [0, 90, 90, 0] } : { rotate: 0 }} transition={loop ? rep(2.6, { times: [0, 0.35, 0.75, 1] }) : undefined} style={{ transformBox: 'view-box', originX: '24px', originY: '25px' }}>
            <rect x="14" y="11" width="20" height="28" rx="2" fill={PAPER} filter={sh} />
            <rect x="17" y="15" width="12" height="2" rx="1" fill={INK} opacity=".5" />
            <rect x="17" y="20" width="9" height="1.6" rx=".8" fill={INK} opacity=".3" />
          </motion.g>
          <path d="M38 14a16 16 0 0 0-10-7" fill="none" stroke={GREEN_D} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M39.5 8.5L38.3 14.4 32.6 12.8" fill="none" stroke={GREEN_D} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </Cut>
  );
}

/* -------------------------------------------------------- simpler tools */

export function WorksheetIcon({ size, active, label = 'Worksheet' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <rect x="9" y="6" width="26" height="36" rx="2" fill={PAPER} filter={sh} />
          {[13, 19, 25, 31].map((y) => (
            <g key={y}>
              <rect x="13" y={y} width="4" height="4" rx="1" fill="none" stroke={INK} strokeWidth="1.2" opacity=".5" />
              <rect x="19" y={y + 1.2} width="11" height="1.6" rx=".8" fill={INK} opacity=".3" />
            </g>
          ))}
          <motion.g animate={loop ? { x: [0, 6, 0, 6, 0], y: [0, 1, 6, 7, 0] } : { x: 0 }} transition={loop ? rep(2.4) : undefined}>
            <path d="M28 40l3-9 12-12 4 4-12 12z" fill={SUN} filter={sh} />
            <path d="M28 40l3-9 6 6z" fill="#f0c98e" />
            <path d="M40 22l4 4" stroke={PEACH} strokeWidth="3" />
          </motion.g>
        </>
      )}
    </Cut>
  );
}

export function CertificateIcon({ size, active, label = 'Certificate' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <rect x="5" y="9" width="38" height="26" rx="2" fill={PAPER} filter={sh} />
          <rect x="8" y="12" width="32" height="20" rx="1" fill="none" stroke={GREEN} strokeWidth="1.2" />
          <rect x="14" y="17" width="20" height="2" rx="1" fill={INK} opacity=".5" />
          <rect x="17" y="22" width="14" height="1.5" rx=".7" fill={INK} opacity=".3" />
          <motion.g animate={loop ? { rotate: [-6, 6, -6] } : { rotate: 0 }} transition={loop ? rep(1.6) : undefined} style={{ transformBox: 'view-box', originX: '34px', originY: '32px' }}>
            <path d="M31 36l-2 9 5-3 5 3-2-9z" fill={GREEN_D} filter={sh} />
            <circle cx="34" cy="32" r="6" fill={SUN} filter={sh} />
            <circle cx="34" cy="32" r="3" fill="none" stroke="#c6884b" strokeWidth="1.2" />
          </motion.g>
        </>
      )}
    </Cut>
  );
}

export function KidsIcon({ size, active, label = 'Kids' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <motion.path d="M24 5l5.3 11 12 1.6-8.8 8.3 2.2 12L24 32l-10.7 5.9 2.2-12L6.7 17.6l12-1.6z" fill={SUN} filter={sh} animate={loop ? { rotate: [0, 12, -8, 0], scale: [1, 1.08, 1] } : { rotate: 0 }} transition={loop ? rep(1.8) : undefined} style={{ transformBox: 'view-box', originX: '24px', originY: '24px' }} />
          <circle cx="20" cy="21" r="1.6" fill={INK} />
          <circle cx="28" cy="21" r="1.6" fill={INK} />
          <path d="M20 26c2 2 6 2 8 0" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          <rect x="33" y="33" width="6" height="12" rx="1" transform="rotate(30 36 39)" fill={PEACH} filter={sh} />
        </>
      )}
    </Cut>
  );
}

export function CanvasIcon({ size, active, label = 'Canvas designer' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <motion.circle cx="17" cy="17" r="9" fill={PEACH} filter={sh} animate={loop ? { x: [0, 14, 0], y: [0, 14, 0] } : { x: 0 }} transition={loop ? rep(3) : undefined} />
          <motion.rect x="24" y="8" width="16" height="16" rx="2" fill={SKY} filter={sh} animate={loop ? { rotate: [0, 90, 0] } : { rotate: 0 }} transition={loop ? rep(3) : undefined} style={{ transformBox: 'view-box', originX: '32px', originY: '16px' }} />
          <motion.path d="M9 41l9-15 9 15z" fill={GREEN} filter={sh} animate={loop ? { x: [0, 14, 0] } : { x: 0 }} transition={loop ? rep(3, { delay: 0.3 }) : undefined} />
        </>
      )}
    </Cut>
  );
}

export function TemplatesIcon({ size, active, label = 'Templates' }: IconProps) {
  const loop = useLoop(active);
  const fan = (r: number) => (loop ? { rotate: [0, r, r, 0] } : { rotate: r / 3 });
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          {[
            [-18, LILAC],
            [0, SKY],
            [18, MINT],
          ].map(([r, f]) => (
            <motion.g key={String(r)} animate={fan(Number(r))} transition={loop ? rep(2.4, { times: [0, 0.35, 0.75, 1] }) : undefined} style={{ transformBox: 'view-box', originX: '24px', originY: '42px' }}>
              <rect x="15" y="8" width="18" height="26" rx="2" fill={String(f)} filter={sh} />
              <rect x="18" y="12" width="12" height="7" rx="1" fill={PAPER} opacity=".8" />
              <rect x="18" y="22" width="10" height="1.5" rx=".7" fill={INK} opacity=".3" />
            </motion.g>
          ))}
        </>
      )}
    </Cut>
  );
}

export function IdPhotoIcon({ size, active, label = 'ID & passport photo' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <rect x="11" y="7" width="26" height="34" rx="2" fill={SKY} filter={sh} />
          <circle cx="24" cy="20" r="6" fill={PEACH} />
          <path d="M14 38c1-7 5-10 10-10s9 3 10 10z" fill={GREEN_D} />
          <motion.g animate={loop ? { scale: [1.12, 0.94, 1.12] } : { scale: 1.12 }} transition={loop ? rep(1.8) : undefined} style={{ transformBox: 'view-box', originX: '24px', originY: '24px' }}>
            {['M9 13V5h8', 'M39 13V5h-8', 'M9 35v8h8', 'M39 35v8h-8'].map((d) => (
              <path key={d} d={d} fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            ))}
          </motion.g>
        </>
      )}
    </Cut>
  );
}

export function LabelIcon({ size, active, label = 'Labels' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <motion.g animate={loop ? { rotate: [-12, 10, -12] } : { rotate: -6 }} transition={loop ? rep(1.8) : undefined} style={{ transformBox: 'view-box', originX: '14px', originY: '14px' }}>
          <path d="M8 8h18l16 16-18 18L8 26z" fill={SUN} filter={sh} />
          <circle cx="15" cy="15" r="3" fill="#efe8da" />
          <rect x="20" y="25" width="12" height="2" rx="1" transform="rotate(45 26 26)" fill={INK} opacity=".4" />
        </motion.g>
      )}
    </Cut>
  );
}

export function InboxIcon({ size, active, count, label = 'Print inbox' }: IconProps & { count?: number }) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <motion.g animate={loop ? { y: [-14, 2, 2, -14], opacity: [0, 1, 1, 0] } : { y: 0, opacity: 1 }} transition={loop ? rep(2.2, { times: [0, 0.4, 0.8, 1] }) : undefined}>
            <rect x="15" y="10" width="18" height="20" rx="1.5" fill={PAPER} filter={sh} />
            <rect x="18" y="14" width="12" height="1.5" rx=".7" fill={INK} opacity=".35" />
            <rect x="18" y="18" width="9" height="1.5" rx=".7" fill={INK} opacity=".35" />
          </motion.g>
          <path d="M6 28l5-8h26l5 8v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill={MINT} filter={sh} />
          <path d="M6 28h11a7 7 0 0 0 14 0h11" fill="none" stroke={GREEN_D} strokeWidth="2" strokeLinejoin="round" />
          {!!count && (
            <g>
              <circle cx="39" cy="11" r="7" fill={RED} filter={sh} />
              <text x="39" y="14.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#fff" fontFamily="Switzer, system-ui">
                {count}
              </text>
            </g>
          )}
        </>
      )}
    </Cut>
  );
}

export function ShopIcon({ size, active, label = 'Long-life paper' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <motion.rect x="12" y="20" width="22" height="20" fill={PAPER} filter={sh} style={{ originY: '20px' }} animate={loop ? { scaleY: [0.3, 1, 0.3] } : { scaleY: 1 }} transition={loop ? rep(2.4) : undefined} />
          <rect x="6" y="10" width="36" height="12" rx="6" fill={SUN} filter={sh} />
          <ellipse cx="12" cy="16" rx="4" ry="6" fill="#f0d27a" />
          <circle cx="12" cy="16" r="1.6" fill="#c6884b" />
          <path d="M37 33l3 3 5-6" fill="none" stroke={GREEN_D} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </Cut>
  );
}

export function StackIcon({ size, active, label = 'My stack' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          {[
            [-10, '#efe4cc'],
            [-4, '#f6efe0'],
            [2, PAPER],
          ].map(([r, f], i) => (
            <motion.g key={i} animate={loop ? { rotate: [Number(r), Number(r) * 1.6, Number(r)] } : { rotate: Number(r) }} transition={loop ? rep(1.8) : undefined} style={{ transformBox: 'view-box', originX: '24px', originY: '42px' }}>
              <rect x="12" y="7" width="24" height="33" rx="2" fill={String(f)} filter={sh} />
            </motion.g>
          ))}
          <rect x="16" y="13" width="16" height="2" rx="1" fill={INK} opacity=".45" />
          <rect x="16" y="18" width="12" height="1.6" rx=".8" fill={INK} opacity=".25" />
          <rect x="16" y="22" width="14" height="1.6" rx=".8" fill={INK} opacity=".25" />
        </>
      )}
    </Cut>
  );
}

export function CabinetIcon({ size, active, label = 'Paper cabinet' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <path d="M6 14h13l3 4h20v22H6z" fill="#e9c98f" filter={sh} />
          <motion.rect x="11" y="10" width="22" height="22" rx="1.5" fill={PAPER} filter={sh} animate={loop ? { y: [0, -5, 0] } : { y: 0 }} transition={loop ? rep(1.6) : undefined} />
          <motion.path d="M6 22h36l-3 18H9z" fill="#f3d9a6" filter={sh} animate={loop ? { skewX: [0, -6, 0] } : { skewX: 0 }} transition={loop ? rep(1.6) : undefined} />
        </>
      )}
    </Cut>
  );
}

export function MeIcon({ size, label = 'Me' }: IconProps) {
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          <circle cx="24" cy="17" r="8" fill={PEACH} filter={sh} />
          <path d="M9 42c1.5-9 7.5-13 15-13s13.5 4 15 13z" fill={GREEN} filter={sh} />
        </>
      )}
    </Cut>
  );
}

export function BluetoothIcon({ size, active, label = 'Bluetooth' }: IconProps) {
  const loop = useLoop(active);
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <>
          {[0, 0.5].map((d) => (
            <motion.circle key={d} cx="24" cy="24" r="12" fill="none" stroke={GREEN} strokeWidth="2" animate={loop ? { scale: [0.6, 1.6], opacity: [0.8, 0] } : { opacity: 0 }} transition={loop ? { duration: 1.4, repeat: Infinity, delay: d } : undefined} style={{ transformBox: 'view-box', originX: '24px', originY: '24px' }} />
          ))}
          <circle cx="24" cy="24" r="12" fill={SKY} filter={sh} />
          <path d="M19.5 19l9 9-4.5 4V16l4.5 4-9 9" fill="none" stroke="#1d5d94" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </Cut>
  );
}

export function PlusIcon({ size, active, label = 'New page' }: IconProps) {
  return (
    <Cut size={size} label={label}>
      {(sh) => (
        <motion.g animate={{ rotate: active ? 45 : 0 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }} style={{ transformBox: 'view-box', originX: '24px', originY: '24px' }}>
          <rect x="20" y="8" width="8" height="32" rx="4" fill={PAPER} filter={sh} />
          <rect x="8" y="20" width="32" height="8" rx="4" fill={PAPER} filter={sh} />
        </motion.g>
      )}
    </Cut>
  );
}

export function SearchIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="a3-ic">
      <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke={INK} strokeWidth="2.2" />
      <path d="M15.5 15.5l5 5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Pick a tool icon by key (the cabinet and drawer use this). */
export function ToolIcon({ k, size, active }: { k: string; size?: number; active?: boolean }) {
  const p = { size, active };
  switch (k) {
    case 'stamp':
      return <StampIcon {...p} />;
    case 'scan':
      return <ScanIcon {...p} />;
    case 'convert':
      return <ConvertIcon {...p} />;
    case 'ocr':
      return <OcrIcon {...p} />;
    case 'merge':
      return <MergeIcon {...p} />;
    case 'compress':
      return <CompressIcon {...p} />;
    case 'rotate':
      return <RotateIcon {...p} />;
    case 'worksheet':
      return <WorksheetIcon {...p} />;
    case 'certificate':
      return <CertificateIcon {...p} />;
    case 'kids':
      return <KidsIcon {...p} />;
    case 'canvas':
      return <CanvasIcon {...p} />;
    case 'templates':
      return <TemplatesIcon {...p} />;
    case 'idphoto':
      return <IdPhotoIcon {...p} />;
    case 'label':
      return <LabelIcon {...p} />;
    case 'inbox':
      return <InboxIcon {...p} />;
    case 'shop':
      return <ShopIcon {...p} />;
    case 'lock':
      return <LockIcon size={size} locked />;
    case 'printer':
      return <PrinterIcon size={size} state={active ? 'printing' : 'idle'} />;
    case 'cloud':
      return <CloudIcon size={size} state={active ? 'syncing' : 'synced'} />;
    default:
      return <StackIcon {...p} />;
  }
}
