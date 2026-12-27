/**
 * Status-dot icons for Inbox & Timeline. A small line glyph sits in a tinted tile, and a state badge in the corner
 * says what is happening right now:
 *   ok (green check draws)  busy (blue arc spins)  wait (amber clock)  err (red cross)
 *   new (green dot pings)   lock (lilac padlock)   off (grey slash)    a number (count)
 * The glyphs act out their tool while busy or active:
 *   printer  paper lines feed out        cloud    arrows turn while syncing
 *   scan     a line sweeps the page      convert  DOC turns into PDF
 *   stamp    the stamp comes down        ocr      text lines grow next to the picture
 *   merge    two pages slide into one    lock     shackle closes
 *   battery  level fills, low goes red   clock    hand turns (scheduled)
 */
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

export type Badge = 'ok' | 'busy' | 'wait' | 'err' | 'new' | 'lock' | 'off' | number | null;
export type Tint = 'green' | 'peach' | 'lilac' | 'sky' | 'sun' | 'grey' | 'red';

const BADGE_LABEL: Record<string, string> = { ok: 'done', busy: 'working', wait: 'waiting', err: 'needs attention', new: 'new', lock: 'Plus', off: 'off' };

function useLoop(on?: boolean) {
  const reduce = useReducedMotion();
  return !!on && !reduce;
}

const loopT = (duration: number, extra: object = {}) => ({ duration, repeat: Infinity, ease: 'easeInOut' as const, ...extra });
const VB = { transformBox: 'view-box' as const };

/* ---------------------------------------------------------------- glyphs */

export type GlyphName =
  | 'printer'
  | 'cloud'
  | 'scan'
  | 'convert'
  | 'stamp'
  | 'ocr'
  | 'merge'
  | 'split'
  | 'compress'
  | 'rotate'
  | 'lock'
  | 'battery'
  | 'inbox'
  | 'ai'
  | 'web'
  | 'draft'
  | 'clock'
  | 'worksheet'
  | 'certificate'
  | 'kids'
  | 'canvas'
  | 'templates'
  | 'idphoto'
  | 'label'
  | 'shop'
  | 'feed'
  | 'library'
  | 'queue'
  | 'me'
  | 'search'
  | 'bluetooth'
  | 'page'
  | 'office'
  | 'study'
  | 'plus';

export function Glyph({ name, size = 20, active, level = 80 }: { name: GlyphName; size?: number; active?: boolean; level?: number }) {
  const loop = useLoop(active);
  const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  let g: ReactNode;
  switch (name) {
    case 'printer':
      g = (
        <>
          <path d="M7 8V4h10v4" {...S} />
          <rect x="3" y="8" width="18" height="9" rx="2.5" {...S} />
          <path d="M17 12h.01" {...S} strokeWidth={2.4} />
          <motion.g animate={loop ? { y: [-3, 1, -3] } : { y: 0 }} transition={loop ? loopT(1.2) : undefined}>
            <path d="M7 14h10v6H7z" {...S} fill="var(--a8-tile, #111a15)" />
            <path d="M9.5 17h5" {...S} strokeWidth={1.3} />
          </motion.g>
        </>
      );
      break;
    case 'cloud':
      g = (
        <>
          <path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 9.3 4.4 4.4 0 0 0 7 18z" {...S} />
          <motion.g animate={loop ? { rotate: 360 } : { rotate: 0 }} transition={loop ? { duration: 1.3, repeat: Infinity, ease: 'linear' } : undefined} style={{ ...VB, originX: '12px', originY: '13.5px' }}>
            <path d="M9.6 13.5a2.4 2.4 0 0 1 4.2-1.6M14.4 13.5a2.4 2.4 0 0 1-4.2 1.6" {...S} strokeWidth={1.4} />
          </motion.g>
        </>
      );
      break;
    case 'scan':
      g = (
        <>
          <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" {...S} />
          <path d="M8 8h8M8 11.5h6M8 15h7" {...S} strokeWidth={1.3} opacity={0.6} />
          <motion.path d="M3 12h18" {...S} stroke="var(--a8-green-l, #5bde93)" strokeWidth={2} animate={loop ? { y: [-6, 6, -6] } : { y: 0 }} transition={loop ? loopT(2) : undefined} />
        </>
      );
      break;
    case 'convert':
      g = (
        <>
          <path d="M6 3h8l4 4v14H6z" {...S} />
          <path d="M14 3v4h4" {...S} />
          <motion.text x="7.6" y="16.5" fontSize="5.6" fontWeight="800" fill="currentColor" fontFamily="Switzer, system-ui" animate={loop ? { opacity: [1, 1, 0, 0, 1] } : { opacity: 1 }} transition={loop ? loopT(2.6, { times: [0, 0.4, 0.5, 0.9, 1] }) : undefined}>
            DOC
          </motion.text>
          <motion.text x="7.8" y="16.5" fontSize="5.6" fontWeight="800" fill="var(--a8-peach, #ffb7a4)" fontFamily="Switzer, system-ui" animate={loop ? { opacity: [0, 0, 1, 1, 0] } : { opacity: 0 }} transition={loop ? loopT(2.6, { times: [0, 0.4, 0.5, 0.9, 1] }) : undefined}>
            PDF
          </motion.text>
        </>
      );
      break;
    case 'stamp':
      g = (
        <>
          <path d="M4 21h16" {...S} />
          <motion.g animate={loop ? { y: [-4, 0, 0, -4] } : { y: 0 }} transition={loop ? loopT(1.6, { times: [0, 0.3, 0.6, 1] }) : undefined}>
            <path d="M9.5 11.5 9 7.5a3 3 0 1 1 6 0l-.5 4" {...S} />
            <path d="M5 14.5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1V17H5z" {...S} />
          </motion.g>
        </>
      );
      break;
    case 'ocr':
      g = (
        <>
          <rect x="2.5" y="5" width="9" height="9" rx="1.5" {...S} />
          <path d="M3.5 12.5 6.5 9.5l2 2 1.5-1.5 1.5 1.5" {...S} strokeWidth={1.3} />
          {[7, 11, 15, 19].map((y, i) => (
            <motion.path
              key={y}
              d={`M14 ${y}h${i === 3 ? 4 : 7}`}
              {...S}
              style={{ ...VB, originX: '14px' }}
              animate={loop ? { scaleX: [0, 0, 1, 1, 0] } : { scaleX: 1 }}
              transition={loop ? loopT(2.4, { times: [0, 0.1 + i * 0.12, 0.25 + i * 0.12, 0.9, 1] }) : undefined}
            />
          ))}
          <path d="M5 19h5" {...S} opacity={0.5} />
        </>
      );
      break;
    case 'merge':
      g = (
        <>
          <motion.rect x="3" y="5" width="9" height="13" rx="1.5" {...S} animate={loop ? { x: [0, 3, 3, 0] } : { x: 0 }} transition={loop ? loopT(2, { times: [0, 0.4, 0.7, 1] }) : undefined} />
          <motion.rect x="12" y="6" width="9" height="13" rx="1.5" {...S} animate={loop ? { x: [0, -3, -3, 0] } : { x: 0 }} transition={loop ? loopT(2, { times: [0, 0.4, 0.7, 1] }) : undefined} />
        </>
      );
      break;
    case 'split':
      g = (
        <>
          <motion.rect x="4" y="5" width="7.5" height="14" rx="1.5" {...S} animate={loop ? { x: [0, -2, -2, 0] } : { x: 0 }} transition={loop ? loopT(2) : undefined} />
          <motion.rect x="12.5" y="5" width="7.5" height="14" rx="1.5" {...S} animate={loop ? { x: [0, 2, 2, 0] } : { x: 0 }} transition={loop ? loopT(2) : undefined} />
        </>
      );
      break;
    case 'compress':
      g = (
        <>
          <motion.rect x="6" y="6" width="12" height="12" rx="1.5" {...S} animate={loop ? { scale: [1, 0.7, 1] } : { scale: 1 }} transition={loop ? loopT(1.8) : undefined} style={{ ...VB, originX: '12px', originY: '12px' }} />
          <path d="M3 3l3 3M21 3l-3 3M3 21l3-3M21 21l-3-3" {...S} />
        </>
      );
      break;
    case 'rotate':
      g = (
        <>
          <motion.rect x="7" y="6" width="10" height="13" rx="1.5" {...S} animate={loop ? { rotate: [0, 90, 90, 0] } : { rotate: 0 }} transition={loop ? loopT(2.4, { times: [0, 0.35, 0.75, 1] }) : undefined} style={{ ...VB, originX: '12px', originY: '12.5px' }} />
          <path d="M19 6a9 9 0 0 0-5-3M19.5 2.5 19 6l-3.4-.6" {...S} />
        </>
      );
      break;
    case 'lock':
      g = (
        <>
          <motion.path d="M8 11V8a4 4 0 0 1 8 0v3" {...S} initial={{ y: -2.5 }} animate={{ y: 0 }} transition={{ delay: 0.4, type: 'spring', stiffness: 300, damping: 12 }} />
          <rect x="5" y="11" width="14" height="10" rx="2" {...S} />
          <path d="M12 15v2" {...S} />
        </>
      );
      break;
    case 'battery': {
      const c = level <= 20 ? 'var(--a8-red, #ff6b55)' : level <= 40 ? 'var(--a8-sun, #f4cd6a)' : 'var(--a8-green-l, #5bde93)';
      g = (
        <>
          <rect x="2.5" y="7" width="17" height="10" rx="2.5" {...S} />
          <path d="M21.5 10.5v3" {...S} strokeWidth={2.2} />
          <motion.rect x="4.5" y="9" height="6" rx="1" fill={c} initial={{ width: 0 }} animate={{ width: Math.max(1, (13 * level) / 100) }} transition={{ type: 'spring', stiffness: 80, damping: 16 }} />
        </>
      );
      break;
    }
    case 'inbox':
      g = (
        <>
          <motion.path d="M9 3h6v7H9z" {...S} strokeWidth={1.4} animate={loop ? { y: [-4, 3, 3, -4], opacity: [0, 1, 1, 0] } : { y: 0, opacity: 0 }} transition={loop ? loopT(1.8, { times: [0, 0.4, 0.8, 1] }) : undefined} />
          <path d="M3 13l2.5-6h13L21 13v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" {...S} />
          <path d="M3 13h5a4 4 0 0 0 8 0h5" {...S} />
        </>
      );
      break;
    case 'ai':
      g = (
        <>
          <path d="M4 5h16v11H9l-5 4z" {...S} />
          {[8.5, 12, 15.5].map((x, i) => (
            <motion.circle key={x} cx={x} cy="10.5" r="1.1" fill="currentColor" animate={loop ? { y: [0, -1.6, 0] } : { y: 0 }} transition={loop ? loopT(0.9, { delay: i * 0.15 }) : undefined} />
          ))}
        </>
      );
      break;
    case 'web':
      g = (
        <>
          <rect x="3" y="4" width="18" height="15" rx="2" {...S} />
          <path d="M3 8.5h18M6 6.3h.01M8.5 6.3h.01" {...S} />
          <motion.path d="M8 15l3-3 2 2 3-3" {...S} strokeWidth={1.4} initial={{ pathLength: 0.2 }} animate={loop ? { pathLength: [0.2, 1, 1] } : { pathLength: 1 }} transition={loop ? loopT(1.8) : undefined} />
        </>
      );
      break;
    case 'draft':
      g = (
        <>
          <path d="M5 3h9l5 5v13H5z" {...S} opacity={0.6} />
          <motion.g animate={loop ? { x: [0, 3, 0], y: [0, 1, 0] } : { x: 0 }} transition={loop ? loopT(1.4) : undefined}>
            <path d="M9 18l1-3.5 7-7 2.5 2.5-7 7z" {...S} />
          </motion.g>
        </>
      );
      break;
    case 'clock':
      g = (
        <>
          <circle cx="12" cy="12" r="8.5" {...S} />
          <motion.path d="M12 12V7.5" {...S} animate={loop ? { rotate: 360 } : { rotate: 0 }} transition={loop ? { duration: 3, repeat: Infinity, ease: 'linear' } : undefined} style={{ ...VB, originX: '12px', originY: '12px' }} />
          <path d="M12 12l3 2" {...S} />
        </>
      );
      break;
    case 'worksheet':
      g = (
        <>
          <rect x="5" y="3" width="14" height="18" rx="1.5" {...S} />
          <path d="M8 8h1.5M8 12h1.5M8 16h1.5M11.5 8H16M11.5 12H16M11.5 16h3" {...S} strokeWidth={1.4} />
        </>
      );
      break;
    case 'certificate':
      g = (
        <>
          <rect x="3" y="4" width="18" height="12" rx="1.5" {...S} />
          <path d="M7 8h10M8.5 11h7" {...S} strokeWidth={1.3} />
          <motion.g animate={loop ? { rotate: [-8, 8, -8] } : { rotate: 0 }} transition={loop ? loopT(1.4) : undefined} style={{ ...VB, originX: '12px', originY: '16px' }}>
            <circle cx="12" cy="16" r="2.6" {...S} fill="var(--a8-tile, #111a15)" />
            <path d="M10.6 18.2 10 22l2-1 2 1-.6-3.8" {...S} strokeWidth={1.3} />
          </motion.g>
        </>
      );
      break;
    case 'kids':
      g = <motion.path d="M12 3l2.6 5.5 6 .8-4.4 4.1 1.1 6L12 16.5 6.7 19.4l1.1-6L3.4 9.3l6-.8z" {...S} animate={loop ? { rotate: [0, 14, -10, 0] } : { rotate: 0 }} transition={loop ? loopT(1.6) : undefined} style={{ ...VB, originX: '12px', originY: '12px' }} />;
      break;
    case 'canvas':
      g = (
        <>
          <motion.circle cx="8" cy="8" r="4" {...S} animate={loop ? { x: [0, 8, 0] } : { x: 0 }} transition={loop ? loopT(2.4) : undefined} />
          <path d="M13 21l4-7 4 7z" {...S} />
          <motion.rect x="3" y="14" width="7" height="7" rx="1" {...S} animate={loop ? { rotate: [0, 90, 0] } : { rotate: 0 }} transition={loop ? loopT(2.4) : undefined} style={{ ...VB, originX: '6.5px', originY: '17.5px' }} />
        </>
      );
      break;
    case 'templates':
      g = (
        <>
          <rect x="3" y="3" width="8" height="8" rx="1.5" {...S} />
          <rect x="13" y="3" width="8" height="8" rx="1.5" {...S} />
          <rect x="3" y="13" width="8" height="8" rx="1.5" {...S} />
          <motion.rect x="13" y="13" width="8" height="8" rx="1.5" {...S} animate={loop ? { opacity: [0.3, 1, 0.3] } : { opacity: 1 }} transition={loop ? loopT(1.4) : undefined} />
        </>
      );
      break;
    case 'idphoto':
      g = (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2" {...S} />
          <circle cx="12" cy="10" r="3" {...S} />
          <path d="M7.5 18a4.5 4.5 0 0 1 9 0" {...S} />
        </>
      );
      break;
    case 'label':
      g = (
        <motion.g animate={loop ? { rotate: [-10, 8, -10] } : { rotate: 0 }} transition={loop ? loopT(1.6) : undefined} style={{ ...VB, originX: '7px', originY: '7px' }}>
          <path d="M3 3h8l10 10-8 8L3 11z" {...S} />
          <circle cx="7.5" cy="7.5" r="1.4" {...S} />
        </motion.g>
      );
      break;
    case 'shop':
      g = (
        <>
          <rect x="3" y="5" width="18" height="6" rx="3" {...S} />
          <motion.path d="M6 11v9h12v-9" {...S} animate={loop ? { scaleY: [0.4, 1, 0.4] } : { scaleY: 1 }} transition={loop ? loopT(2) : undefined} style={{ ...VB, originY: '11px' }} />
          <circle cx="6" cy="8" r="1" fill="currentColor" />
        </>
      );
      break;
    case 'feed':
      g = (
        <>
          <path d="M6 3v18" {...S} opacity={0.5} />
          <circle cx="6" cy="6" r="2" {...S} fill="var(--a8-tile, #0a110d)" />
          <circle cx="6" cy="13" r="2" {...S} fill="var(--a8-tile, #0a110d)" />
          <path d="M11 6h9M11 13h7M11 19.5h5" {...S} />
        </>
      );
      break;
    case 'library':
      g = (
        <>
          <rect x="3" y="4" width="4" height="16" rx="1" {...S} />
          <rect x="9" y="4" width="4" height="16" rx="1" {...S} />
          <path d="M15.5 5.2l3.8-1 3.6 14.5-3.8 1z" {...S} />
        </>
      );
      break;
    case 'queue':
      g = (
        <>
          <path d="M4 6h11M4 11h11M4 16h7" {...S} />
          <motion.path d="M17 14v6M14.5 17.5 17 20l2.5-2.5" {...S} animate={loop ? { y: [-2, 1, -2] } : { y: 0 }} transition={loop ? loopT(1.2) : undefined} />
        </>
      );
      break;
    case 'me':
      g = (
        <>
          <circle cx="12" cy="8.5" r="4" {...S} />
          <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" {...S} />
        </>
      );
      break;
    case 'search':
      g = (
        <>
          <circle cx="10.5" cy="10.5" r="6.5" {...S} />
          <path d="M15.5 15.5 20 20" {...S} />
        </>
      );
      break;
    case 'bluetooth':
      g = <path d="M7 7l10 10-5 4V3l5 4L7 17" {...S} />;
      break;
    case 'office':
      g = (
        <>
          <rect x="3" y="7" width="18" height="13" rx="2" {...S} />
          <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18" {...S} />
        </>
      );
      break;
    case 'study':
      g = (
        <>
          <path d="M2.5 9 12 4.5 21.5 9 12 13.5z" {...S} />
          <path d="M6.5 11v4.5c3 2.4 8 2.4 11 0V11M21.5 9v5" {...S} />
        </>
      );
      break;
    case 'plus':
      g = <path d="M12 5v14M5 12h14" {...S} strokeWidth={2.2} />;
      break;
    default:
      g = (
        <>
          <path d="M6 3h8l4 4v14H6z" {...S} />
          <path d="M14 3v4h4" {...S} />
        </>
      );
  }
  return (
    <svg className="a8-glyph" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {g}
    </svg>
  );
}

/* ----------------------------------------------------------------- badge */

export function StateBadge({ state, size = 14 }: { state: Badge; size?: number }) {
  const reduce = useReducedMotion();
  if (state === null || state === undefined) return null;
  const S = { fill: 'none', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (typeof state === 'number') {
    return (
      <motion.span className="a8-badge count" key={state} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}>
        {state}
      </motion.span>
    );
  }
  let inner: ReactNode = null;
  if (state === 'ok') inner = <motion.path d="M4 8.2l2.6 2.6L12 5.4" {...S} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: 0.1 }} />;
  else if (state === 'err') inner = <path d="M5 5l6 6M11 5l-6 6" {...S} />;
  else if (state === 'off') inner = <path d="M4 12L12 4" {...S} />;
  else if (state === 'wait')
    inner = (
      <>
        <path d="M8 4.5V8l2.2 1.4" {...S} strokeWidth={1.8} />
      </>
    );
  else if (state === 'lock')
    inner = (
      <>
        <path d="M5.8 7.2V6a2.2 2.2 0 0 1 4.4 0v1.2" {...S} strokeWidth={1.5} />
        <rect x="4.6" y="7.2" width="6.8" height="4.8" rx="1" fill="#fff" />
      </>
    );
  else if (state === 'busy')
    inner = (
      <motion.path d="M8 3a5 5 0 0 1 5 5" {...S} animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }} style={{ ...VB, originX: '8px', originY: '8px' }} />
    );
  return (
    <span className={`a8-badge s-${state}`} style={{ width: size, height: size }} aria-label={BADGE_LABEL[state]}>
      {state === 'new' && !reduce && <motion.i className="a8-ping" animate={{ scale: [1, 2.4], opacity: [0.7, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />}
      {inner && (
        <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden>
          {inner}
        </svg>
      )}
    </span>
  );
}

/** A glyph in a tinted tile with a state badge. */
export function Tile({ name, tint = 'green', badge = null, size = 38, active, level, label }: { name: GlyphName; tint?: Tint; badge?: Badge; size?: number; active?: boolean; level?: number; label?: string }) {
  return (
    <span className={`a8-tile t-${tint}`} style={{ width: size, height: size }} role={label ? 'img' : undefined} aria-label={label}>
      <Glyph name={name} size={Math.round(size * 0.55)} active={active ?? badge === 'busy'} level={level} />
      <StateBadge state={badge} size={size >= 34 ? 15 : 12} />
    </span>
  );
}
