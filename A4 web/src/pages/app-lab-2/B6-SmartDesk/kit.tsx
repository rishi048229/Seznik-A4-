/**
 * B6 "Smart Desk" building blocks: the screen shell (status bar, scroll area that tells the header when it
 * is stuck, the real dock), extra line icons, section heads, the cloud meter and the paper note.
 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { motion } from 'motion/react';

import { Dock } from '../shared/Dock';
import { StatusBar } from '../shared/parts';
import { CLOUD, THERMAL_NOTE, USER } from '../shared/data';
import type { LabPage } from '../types';

/* ------------------------------------------------------------------ extra icons (24 x 24, 1.8 stroke) */

export type XName = 'sparkle' | 'chevron' | 'mirror' | 'ruler' | 'info' | 'cloud' | 'bell' | 'refresh' | 'pause' | 'more' | 'star' | 'gear' | 'help' | 'lang' | 'logout' | 'arrow' | 'send' | 'cart' | 'eye' | 'mic' | 'x' | 'link';

const X: Record<XName, ReactNode> = {
  sparkle: <><path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7-5.6-1.9L10.1 9z" /><path d="M19 3.5v3M17.5 5h3" stroke="#00B451" /></>,
  chevron: <path d="m9.5 6 6 6-6 6" />,
  mirror: <><path d="M12 3.5v17" strokeDasharray="2 2.6" stroke="#00B451" /><path d="M9 7 4 17h5zM15 7l5 10h-5z" /></>,
  ruler: <><path d="M3.5 15.5 15.5 3.5l5 5-12 12z" /><path d="m7.5 11.5 2 2M10.5 8.5l2 2M13.5 5.5l2 2" stroke="#00B451" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5" /><path d="M12 7.6v.2" stroke="#00B451" strokeWidth="2.4" /></>,
  cloud: <><path d="M7.5 18.5h9.8a3.7 3.7 0 0 0 .4-7.4 5.6 5.6 0 0 0-10.9 1.2A3.1 3.1 0 0 0 7.5 18.5z" /><path d="m9.6 14 1.8 1.8 3.4-3.4" stroke="#00B451" /></>,
  bell: <><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z" /><path d="M10 20.5h4" stroke="#00B451" /></>,
  refresh: <><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" /><path d="M19.5 4.5v4h-4" stroke="#00B451" /></>,
  pause: <path d="M9 6.5v11M15 6.5v11" />,
  more: <path d="M6 12h.01M12 12h.01M18 12h.01" strokeWidth="3" />,
  star: <path d="m12 4 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.6-5 2.6.9-5.6-4-4 5.6-.8z" />,
  gear: <><circle cx="12" cy="12" r="3" stroke="#00B451" /><path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" /></>,
  help: <><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4" /><path d="M12 16.8v.2" stroke="#00B451" strokeWidth="2.4" /></>,
  lang: <><path d="M4 6h9M8.5 4v2M6 6c.6 3 2.6 5.4 5 6.5M11 6c-.6 3.4-3 6-6 7" /><path d="m12.5 20 3.5-8.5 3.5 8.5M13.7 17.3h4.6" stroke="#00B451" /></>,
  logout: <><path d="M14 4.5H7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7" /><path d="M11 12h9.5M17 8.5l3.5 3.5-3.5 3.5" stroke="#00B451" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  send: <><path d="M4 12 20 4l-6 16-3-7z" /><path d="m11 13 9-9" stroke="#00B451" /></>,
  cart: <><path d="M3.5 4.5h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h7.6a1.5 1.5 0 0 0 1.5-1.1l1.6-6.3H6.6" /><path d="M10 20h.01M17 20h.01" strokeWidth="2.6" stroke="#00B451" /></>,
  eye: <><path d="M2.8 12S6.2 5.5 12 5.5 21.2 12 21.2 12 17.8 18.5 12 18.5 2.8 12 2.8 12z" /><circle cx="12" cy="12" r="2.8" stroke="#00B451" /></>,
  mic: <><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" stroke="#00B451" /></>,
  x: <path d="M7 7l10 10M17 7 7 17" />,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke="#00B451" /></>,
};

export function XIcon({ name, size = 22, color = 'currentColor', strokeWidth = 1.8, style }: { name: XName; size?: number; color?: string; strokeWidth?: number; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block', ...style }}>
      {X[name]}
    </svg>
  );
}

/* ------------------------------------------------------------------ atoms */

export function Avatar({ size = 40, ring, onClick }: { size?: number; ring?: boolean; onClick?: () => void }) {
  return (
    <button className={`b6-avatar${ring ? ' ring' : ''}`} style={{ width: size, height: size, fontSize: size * 0.36 }} onClick={onClick} aria-label="Your account">
      {USER.initials}
    </button>
  );
}

export function SectionHead({ title, count, action, onAction, sub, children }: { title: string; count?: number; action?: string; onAction?: () => void; sub?: string; children?: ReactNode }) {
  return (
    <div className="b6-sh">
      <div className="b6-sh-l">
        <h2>
          {title}
          {count !== undefined && <span className="b6-count">{count}</span>}
          {children}
        </h2>
        {sub && <p>{sub}</p>}
      </div>
      {action && (
        <button className="b6-link" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}

/** Rises into place with a small delay (sections stagger in). */
export function Rise({ i = 0, className, children, style }: { i?: number; className?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <motion.section className={className} style={style} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.06, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
      {children}
    </motion.section>
  );
}

export function PlusTag() {
  return <span className="b6-plustag">PLUS</span>;
}

/* ------------------------------------------------------------------ cloud meter */

const SEGMENTS = [
  { label: 'Pages', mb: 24, color: '#00B451' },
  { label: 'Photos', mb: 10, color: '#FF9B82' },
  { label: 'Templates', mb: 4, color: '#3D6BE0' },
];

export function CloudMeter({ onAction }: { onAction?: () => void }) {
  return (
    <div className="b6-card b6-cloud">
      <div className="b6-cloud-top">
        <span className="b6-tile" style={{ background: '#E4ECFF' }}>
          <XIcon name="cloud" size={22} color="#141B18" />
        </span>
        <div className="b6-cloud-text">
          <b>Cloud storage</b>
          <small>
            {CLOUD.usedMb} of {CLOUD.totalMb} MB · synced {CLOUD.lastSync}
          </small>
        </div>
        <button className="b6-btn ghost sm" onClick={onAction}>
          Manage
        </button>
      </div>
      <div className="b6-meter" role="img" aria-label={`${CLOUD.usedMb} of ${CLOUD.totalMb} MB used`}>
        {SEGMENTS.map((s, k) => (
          <motion.i key={s.label} style={{ background: s.color }} initial={{ width: 0 }} animate={{ width: `${(s.mb / CLOUD.totalMb) * 100}%` }} transition={{ delay: 0.4 + k * 0.12, duration: 0.7, ease: 'easeOut' }} />
        ))}
      </div>
      <div className="b6-legend">
        {SEGMENTS.map((s) => (
          <span key={s.label}>
            <i style={{ background: s.color }} />
            {s.label} {s.mb} MB
          </span>
        ))}
      </div>
    </div>
  );
}

export function PaperNote() {
  return (
    <div className="b6-note">
      <XIcon name="info" size={20} color="#A4492F" />
      <p>
        {THERMAL_NOTE} <button className="b6-link sm">Long-life paper</button>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ shell */

interface ShellProps {
  page: LabPage;
  onNavigate: (p: LabPage) => void;
  /** Scroll distance after which the sticky header gets its glass background. */
  stickAt?: number;
  children: ReactNode;
  overlay?: ReactNode;
}

export function Shell({ page, onNavigate, stickAt = 70, children, overlay }: ShellProps) {
  const [stuck, setStuck] = useState(false);
  return (
    <div className={`b6${stuck ? ' stuck' : ''}`}>
      <div className="b6-statusbar">
        <StatusBar />
      </div>
      <div className="b6-scroll" onScroll={(e) => setStuck(e.currentTarget.scrollTop > stickAt)}>
        <div className="b6-wash" aria-hidden="true" />
        {children}
      </div>
      {overlay}
      <Dock page={page} onNavigate={onNavigate} />
    </div>
  );
}

/** Title header for the other tabs: big title, a context line and actions; sticks with glass on scroll. */
export function TabHeader({ title, sub, actions }: { title: string; sub: ReactNode; actions?: ReactNode }) {
  return (
    <header className="b6-tabhead">
      <div className="b6-tabhead-text">
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      <div className="b6-tabhead-act">{actions}</div>
    </header>
  );
}
