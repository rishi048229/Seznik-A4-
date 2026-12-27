/** A1 shared bits: desk colours, the pressable button that plays icons, the fake status bar. */
import { motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';

import type { DeskId } from './data';

export const DESK_TONE: Record<DeskId, { bg: string; ink: string; mid: string }> = {
  office: { bg: '#dff0ff', ink: '#1d5d94', mid: '#9cc8f2' },
  legal: { bg: '#ece6ff', ink: '#5b3fb3', mid: '#c9bbff' },
  study: { bg: '#fff1c7', ink: '#8a5a00', mid: '#ffd772' },
  kids: { bg: '#ffe2d9', ink: '#9a3f24', mid: '#ffb7a4' },
};

export const deskVars = (id: DeskId): CSSProperties =>
  ({ '--d-bg': DESK_TONE[id].bg, '--d-ink': DESK_TONE[id].ink, '--d-mid': DESK_TONE[id].mid, '--ic-tint': DESK_TONE[id].mid, '--ic-ink': DESK_TONE[id].ink }) as CSSProperties;

/** A motion button whose icons play their action on hover and press. */
export function Press({ children, className, onClick, style, label, shot }: { children: ReactNode; className?: string; onClick?: () => void; style?: CSSProperties; label?: string; shot?: string }) {
  return (
    <motion.button
      type="button"
      className={className}
      style={style}
      onClick={onClick}
      aria-label={label}
      data-shot={shot}
      initial="rest"
      animate="rest"
      whileHover="hot"
      whileTap="press"
      variants={{ rest: { scale: 1 }, hot: { scale: 1 }, press: { scale: 0.95 } }}
    >
      {children}
    </motion.button>
  );
}

export function StatusBar({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`a1-status${dark ? ' dark' : ''}`} aria-hidden>
      <span>9:41</span>
      <span className="a1-status-r">
        <svg width="18" height="12" viewBox="0 0 18 12">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12">
          <path d="M8 11.5l2.2-2.6a3.2 3.2 0 0 0-4.4 0zM3.6 6.6a6.4 6.4 0 0 1 8.8 0l1.5-1.7a8.8 8.8 0 0 0-11.8 0zM.6 3.2a10.8 10.8 0 0 1 14.8 0L16 2.4A12 12 0 0 0 0 2.4z" />
        </svg>
        <svg width="26" height="12" viewBox="0 0 26 12">
          <rect x="0.5" y="0.5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor" opacity="0.4" />
          <rect x="2" y="2" width="16" height="8" rx="2" />
          <rect x="23.5" y="4" width="2" height="4" rx="1" opacity="0.4" />
        </svg>
      </span>
    </div>
  );
}

