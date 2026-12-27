/**
 * B5 local bits: extra line icons in the app style (24 x 24, 1.8 stroke, round caps), section heads,
 * the compact bar that fades in as the hero collapses, and small shared chips.
 */
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useRef, type ReactNode } from 'react';

import { StatusBar } from '../shared/parts';

export type IcoName =
  | 'bell' | 'chev' | 'search' | 'spark' | 'cloud' | 'mirror' | 'more' | 'info' | 'retry' | 'close' | 'globe'
  | 'ruler' | 'lock' | 'gear' | 'help' | 'logout' | 'star' | 'arrow' | 'shield' | 'roll' | 'check' | 'filter'
  | 'bt' | 'bolt' | 'user' | 'lang' | 'edit';

const PATHS: Record<IcoName, ReactNode> = {
  bell: (<><path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>),
  chev: <path d="m9.5 6 6 6-6 6" />,
  search: (<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>),
  spark: (<><path d="M11 3.5l1.9 5.1 5.1 1.9-5.1 1.9L11 17.5l-1.9-5.1L4 10.5l5.1-1.9z" /><path d="M18.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" /></>),
  cloud: <path d="M7 18.5h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 9.5a4.5 4.5 0 0 0 0 9z" />,
  mirror: (<><path d="M12 3.5v17" strokeDasharray="2 2.6" /><path d="M9 7.5 4 17h5zM15 7.5l5 9.5h-5z" /></>),
  more: (<><circle cx="6" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="18" cy="12" r="1.2" fill="currentColor" stroke="none" /></>),
  info: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 7.8v.1" /></>),
  retry: (<><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><path d="M4.5 4.2v3.9h3.9" /></>),
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  globe: (<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.4 2.6 3.4 5.4 3.4 8.5s-1 5.9-3.4 8.5c-2.4-2.6-3.4-5.4-3.4-8.5s1-5.9 3.4-8.5z" /></>),
  ruler: (<><rect x="3" y="8" width="18" height="8" rx="1.6" /><path d="M7 8v3M11 8v4.2M15 8v3" /></>),
  lock: (<><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>),
  gear: (<><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6" /></>),
  help: (<><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 16.8v.1" /></>),
  logout: (<><path d="M14 4.5H7A1.5 1.5 0 0 0 5.5 6v12A1.5 1.5 0 0 0 7 19.5h7" /><path d="M11 12h9M17 8.5l3.5 3.5-3.5 3.5" /></>),
  star: <path d="m12 4 2.4 5 5.4.7-4 3.7 1 5.4L12 16.2l-4.8 2.6 1-5.4-4-3.7 5.4-.7z" />,
  arrow: (<><path d="M5 12h13" /><path d="m13 6.5 5.5 5.5-5.5 5.5" /></>),
  shield: (<><path d="M12 3.5 19 6v5.6c0 4.2-3 7.4-7 8.9-4-1.5-7-4.7-7-8.9V6z" /><path d="m9 12 2.2 2.2L15.2 10" /></>),
  roll: (<><path d="M6 6.5h11a3 3 0 0 1 0 6H6" /><ellipse cx="6" cy="9.5" rx="2" ry="3" /><path d="M8 12.5v7h9v-7" /></>),
  check: <path d="m5.5 12.5 4 4 9-9" />,
  filter: <path d="M4.5 6.5h15M7.5 12h9M10.5 17.5h3" />,
  bt: <path d="m7 7.5 10 9-5 4v-17l5 4-10 9" />,
  bolt: <path d="M13 3.5 5.5 13.5H12l-1 7 7.5-10H12z" />,
  user: (<><circle cx="12" cy="8.5" r="3.8" /><path d="M5 20c.5-3.8 3.4-6 7-6s6.5 2.2 7 6" /></>),
  lang: (<><path d="M4 6h9M8.5 4v2M6 6c.6 3 2.6 5.6 5.5 7M11 6c-.6 3.4-2.8 6.3-6.5 8" /><path d="m12.5 20 3.5-8.5 3.5 8.5M13.8 17h4.4" /></>),
  edit: (<><path d="M4.5 19.5h4l10-10-4-4-10 10z" /><path d="m13 7 4 4" /></>),
};

export function Ico({ name, size = 20, color = 'currentColor', sw = 1.8 }: { name: IcoName; size?: number; color?: string; sw?: number }) {
  return (
    <svg className="b5-ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

/** Section title row: title, optional count pill, optional trailing link. */
export function SectionHead({ title, count, action, onAction }: { title: string; count?: string; action?: string; onAction?: () => void }) {
  return (
    <div className="b5-sec-head">
      <h2>{title}</h2>
      {count && <span className="b5-count">{count}</span>}
      {action && (
        <button className="b5-link" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}

/** Circular battery gauge that fills in on mount. */
export function BatteryRing({ value, size = 34, stroke = 3.2, track = 'rgba(255,255,255,0.18)', color = '#7BE3A5' }: { value: number; size?: number; stroke?: number; track?: string; color?: string }) {
  const r = (size - stroke) / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)', flex: 'none' }} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: value / 100 }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.35 }}
      />
    </svg>
  );
}

/** Letter avatar used for the user and for connected AI apps (no third-party logos). */
export function Monogram({ text, size = 40, bg = '#D9F1E3', fg = '#0B7A3B' }: { text: string; size?: number; bg?: string; fg?: string }) {
  return (
    <span className="b5-mono" style={{ width: size, height: size, background: bg, color: fg, fontSize: Math.round(size * 0.36) }}>
      {text}
    </span>
  );
}

/** Small "from" chip for inbox pages. */
export function SourceChip({ from }: { from: string }) {
  const web = from === 'Website';
  return (
    <span className={`b5-src${web ? '' : ' ai'}`}>
      <Ico name={web ? 'globe' : 'spark'} size={12} sw={2} />
      {from}
    </span>
  );
}

/** Entrance motion for a section: fade up, staggered by index. */
export const rise = (i: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const, delay: 0.06 + i * 0.06 },
});

/* ------------------------------------------------------------------ collapsing frame */

/** Scroll container ref + its scrollTop as a motion value (no re-render per frame). */
export function useHeroScroll() {
  const scroller = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: scroller });
  return { scroller, scrollY };
}

interface BarProps {
  scrollY: MotionValue<number>;
  /** scrollTop where the resting row has faded and the compact row starts. */
  from: number;
  /** scrollTop where the compact row is fully in. */
  to: number;
  /** scrollTop where the content sheet reaches the bar (shadow appears). */
  edge: number;
  restLeft?: ReactNode;
  restRight?: ReactNode;
  compactTitle: string;
  compactRight?: ReactNode;
  right?: ReactNode;
}

/** The slim deep-green bar pinned on top. The hero scrolls under it; its row crossfades to a compact title. */
export function TopBar({ scrollY, from, to, edge, restLeft, restRight, compactTitle, compactRight, right }: BarProps) {
  const restO = useTransform(scrollY, [0, from], [1, 0]);
  const restPe = useTransform(restO, (v) => (v > 0.5 ? 'auto' : 'none'));
  const compactO = useTransform(scrollY, [from, to], [0, 1]);
  const compactY = useTransform(scrollY, [from, to], [10, 0]);
  const compactPe = useTransform(compactO, (v) => (v > 0.5 ? 'auto' : 'none'));
  const shade = useTransform(scrollY, [edge - 30, edge], [0, 1]);
  return (
    <div className="b5-bar">
      <StatusBar dark />
      <div className="b5-bar-row">
        <div className="b5-bar-stack">
          <motion.div className="b5-bar-layer" style={{ opacity: restO, pointerEvents: restPe }}>
            {restLeft}
            <span className="b5-flex" />
            {restRight}
          </motion.div>
          <motion.div className="b5-bar-layer" style={{ opacity: compactO, y: compactY, pointerEvents: compactPe }} aria-hidden="true">
            <strong className="b5-bar-title">{compactTitle}</strong>
            <span className="b5-flex" />
            {compactRight}
          </motion.div>
        </div>
        {right}
      </div>
      <motion.i className="b5-bar-shade" style={{ opacity: shade }} />
    </div>
  );
}

/** Hero for the secondary tabs: a large title that lifts and fades into the bar. */
export function PageHero({ scrollY, title, sub, lead, children }: { scrollY: MotionValue<number>; title: string; sub: string; lead?: ReactNode; children?: ReactNode }) {
  const o = useTransform(scrollY, [0, 90], [1, 0]);
  const scale = useTransform(scrollY, [0, 120], [1, 0.92]);
  const extraO = useTransform(scrollY, [40, 170], [1, 0]);
  return (
    <div className="b5-hero b5-hero-page">
      <span className="b5-hero-glow" />
      <motion.div className="b5-page-title" style={{ opacity: o, scale }}>
        {lead}
        <span>
          <h1>{title}</h1>
          <p>{sub}</p>
        </span>
      </motion.div>
      {children && (
        <motion.div className="b5-hero-extra" style={{ opacity: extraO }}>
          {children}
        </motion.div>
      )}
    </div>
  );
}
