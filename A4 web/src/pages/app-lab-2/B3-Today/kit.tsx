/**
 * B3 "Today" building blocks: the large-title screen (App Store style header that hands over to a
 * blurred compact bar on scroll), story cards with a staggered entrance and press scale, small atoms.
 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { motion } from 'motion/react';

import { Dock } from '../shared/Dock';
import { StatusBar } from '../shared/parts';
import { USER } from '../shared/data';
import type { LabPage } from '../types';

/* ------------------------------------------------------------------ date line */

const NOW = new Date();
export const DATE_LINE = NOW.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '').toUpperCase();

/* ------------------------------------------------------------------ extra icons (24 x 24, 1.8 stroke) */

type XName = 'sparkle' | 'chevron' | 'mirror' | 'ruler' | 'info' | 'cloud' | 'bell' | 'refresh' | 'globe' | 'pause' | 'more' | 'lock' | 'star' | 'gear' | 'help' | 'lang' | 'logout' | 'arrow';

const X: Record<XName, ReactNode> = {
  sparkle: <><path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7-5.6-1.9L10.1 9z" /><path d="M19 3.5v3M17.5 5h3" stroke="#00B451" /></>,
  chevron: <path d="m9.5 6 6 6-6 6" />,
  mirror: <><path d="M12 3.5v17" strokeDasharray="2 2.6" stroke="#00B451" /><path d="M9 7 4 17h5zM15 7l5 10h-5z" /></>,
  ruler: <><path d="M3.5 15.5 15.5 3.5l5 5-12 12z" /><path d="m7.5 11.5 2 2M10.5 8.5l2 2M13.5 5.5l2 2" stroke="#00B451" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5" /><path d="M12 7.6v.2" stroke="#00B451" strokeWidth="2.4" /></>,
  cloud: <><path d="M7.5 18.5h9.8a3.7 3.7 0 0 0 .4-7.4 5.6 5.6 0 0 0-10.9 1.2A3.1 3.1 0 0 0 7.5 18.5z" /><path d="m9.6 14 1.8 1.8 3.4-3.4" stroke="#00B451" /></>,
  bell: <><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z" /><path d="M10 20.5h4" stroke="#00B451" /></>,
  refresh: <><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" /><path d="M19.5 4.5v4h-4" stroke="#00B451" /></>,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.6 9.5h16.8M3.6 14.5h16.8" /><path d="M12 3.5c-2.4 2.4-3.6 5.3-3.6 8.5s1.2 6.1 3.6 8.5c2.4-2.4 3.6-5.3 3.6-8.5S14.4 5.9 12 3.5z" stroke="#00B451" /></>,
  pause: <path d="M9 6.5v11M15 6.5v11" />,
  more: <path d="M6 12h.01M12 12h.01M18 12h.01" strokeWidth="3" />,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /><path d="M12 14.5v2" stroke="#00B451" /></>,
  star: <path d="m12 4 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.6-5 2.6.9-5.6-4-4 5.6-.8z" />,
  gear: <><circle cx="12" cy="12" r="3" stroke="#00B451" /><path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" /></>,
  help: <><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4" /><path d="M12 16.8v.2" stroke="#00B451" strokeWidth="2.4" /></>,
  lang: <><path d="M4 6h9M8.5 4v2M6 6c.6 3 2.6 5.4 5 6.5M11 6c-.6 3.4-3 6-6 7" /><path d="m12.5 20 3.5-8.5 3.5 8.5M13.7 17.3h4.6" stroke="#00B451" /></>,
  logout: <><path d="M14 4.5H7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7" /><path d="M11 12h9.5M17 8.5l3.5 3.5-3.5 3.5" stroke="#00B451" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
};

export function XIcon({ name, size = 22, color = 'currentColor', strokeWidth = 1.8, style }: { name: XName; size?: number; color?: string; strokeWidth?: number; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block', ...style }}>
      {X[name]}
    </svg>
  );
}

/* ------------------------------------------------------------------ atoms */

export function Avatar({ size = 36, onClick }: { size?: number; onClick?: () => void }) {
  return (
    <button className="b3-avatar" style={{ width: size, height: size, fontSize: size * 0.38 }} onClick={onClick} aria-label="Your account">
      {USER.initials}
    </button>
  );
}

export function Eyebrow({ children, tone, style }: { children: ReactNode; tone?: string; style?: CSSProperties }) {
  return (
    <p className="b3-eyebrow" style={{ color: tone, ...style }}>
      {children}
    </p>
  );
}

/** The App Store "GET" pill. */
export function OpenPill({ label = 'Open', light, onClick }: { label?: string; light?: boolean; onClick?: () => void }) {
  return (
    <button
      className={`b3-pill${light ? ' light' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}>
      {label}
    </button>
  );
}

export function PlusBadge({ dark }: { dark?: boolean }) {
  return <span className={`b3-plusbadge${dark ? ' dark' : ''}`}>PLUS</span>;
}

/* ------------------------------------------------------------------ story card */

export function Card({ i = 0, className = '', style, onClick, children }: { i?: number; className?: string; style?: CSSProperties; onClick?: () => void; children: ReactNode }) {
  return (
    <motion.article
      className={`b3-card ${className}`}
      style={style}
      initial={{ opacity: 0, y: 26, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: 0.06 + i * 0.07, type: 'spring', stiffness: 240, damping: 28 }}
      whileTap={onClick ? { scale: 0.972 } : undefined}
      onClick={onClick}>
      {children}
    </motion.article>
  );
}

/** Section title between cards (used on the other tabs). */
export function SectionTitle({ title, count, action, onAction }: { title: string; count?: number; action?: string; onAction?: () => void }) {
  return (
    <div className="b3-sect">
      <h2>
        {title}
        {count !== undefined && <span className="b3-sect-count">{count}</span>}
      </h2>
      {action && (
        <button className="b3-link" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ large-title screen */

interface ScreenProps {
  page: LabPage;
  onNavigate: (p: LabPage) => void;
  eyebrow: string;
  title: string;
  right?: ReactNode;
  children: ReactNode;
  /** Extra layer drawn over the screen (the create sheet). */
  overlay?: ReactNode;
}

export function Screen({ page, onNavigate, eyebrow, title, right, children, overlay }: ScreenProps) {
  const [scrolled, setScrolled] = useState(false);
  return (
    <div className="b3">
      <div className={`b3-top${scrolled ? ' on' : ''}`}>
        <StatusBar />
        <div className="b3-top-bar">
          <span className="b3-top-title">{title}</span>
        </div>
      </div>
      <div className="b3-scroll" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 34)}>
        <header className="b3-head">
          <div className="b3-head-text">
            <motion.p className="b3-head-date" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              {eyebrow}
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.04 }}>
              {title}
            </motion.h1>
          </div>
          <div className="b3-head-right">{right ?? <Avatar onClick={() => onNavigate('me')} />}</div>
        </header>
        {children}
      </div>
      {overlay}
      <Dock page={page} onNavigate={onNavigate} />
    </div>
  );
}
