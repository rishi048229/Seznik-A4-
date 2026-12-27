/** A6 shared bits: tile tones, the pressable element that plays icons, the status bar. */
import { motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';

import type { Tone } from './content';

export const TONES: Record<Tone, { bg: string; ink: string; acc: string; sub: string }> = {
  lilac: { bg: '#ece6ff', ink: '#2b1d66', acc: '#6d4fd6', sub: '#5b4c8f' },
  sky: { bg: '#dff0ff', ink: '#0f3b63', acc: '#1d74c4', sub: '#41698f' },
  sun: { bg: '#fff1c7', ink: '#4d3300', acc: '#b07400', sub: '#7a5c1c' },
  peach: { bg: '#ffe2d9', ink: '#5c2412', acc: '#d4552f', sub: '#8a4a37' },
  mint: { bg: '#d9f1e3', ink: '#003d1c', acc: '#007a36', sub: '#2f6b48' },
  dark: { bg: '#18221d', ink: '#eef4f0', acc: '#2bd97a', sub: '#9fb0a7' },
  green: { bg: '#0d6b37', ink: '#ffffff', acc: '#7dffb3', sub: '#bfe9d0' },
};

export const toneVars = (t: Tone): CSSProperties =>
  ({ '--t-bg': TONES[t].bg, '--t-ink': TONES[t].ink, '--acc': TONES[t].acc, '--t-sub': TONES[t].sub, color: TONES[t].ink }) as CSSProperties;

type PressProps = { children: ReactNode; className?: string; onClick?: () => void; style?: CSSProperties; label?: string; shot?: string; layoutId?: string; disabled?: boolean };

/** Pressable whose icons act out on hover and press. `layoutId` makes it a shared-layout source. */
export function Press({ children, className, onClick, style, label, shot, layoutId, disabled }: PressProps) {
  return (
    <motion.button
      type="button"
      layoutId={layoutId}
      className={className}
      style={style}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      data-shot={shot}
      initial="rest"
      animate="rest"
      whileHover="hot"
      whileTap="press"
      variants={{ rest: { scale: 1 }, hot: { scale: 1 }, press: { scale: 0.96 } }}
    >
      {children}
    </motion.button>
  );
}

export function StatusBar() {
  return (
    <div className="a6-status" aria-hidden>
      <span>9:41</span>
      <span className="a6-status-r">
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
