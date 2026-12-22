import { useCallback, useId, type CSSProperties, type ReactNode } from 'react';

import './live.css';

/**
 * Base for the studio's "live" icons: a 24×24 stroke icon (rounded, 1.8 stroke, Seznik green accents)
 * whose parts run a slow CSS keyframe loop. Rules that keep them calm and cheap:
 *  - one loop per animated part, CSS only (no per-frame JS); each icon starts at a different point of its
 *    cycle (from its React id), so a screen of icons never moves in step;
 *  - hovering the link or button around an icon, or `active`, shortens the loop (more life);
 *  - paused while the icon is off screen (one shared IntersectionObserver) or the tab is hidden;
 *  - no animation at all under prefers-reduced-motion (the resting frame is the normal icon).
 */

export type LiveIconProps = {
  /** Pixel size (width and height). Default 24. */
  size?: number;
  /** Accessible name. Without it the icon is decorative (aria-hidden), as next to a visible label. */
  label?: string;
  /** Current page / selected: the loop runs faster. */
  active?: boolean;
  /** Freeze on the resting frame. */
  still?: boolean;
  /** Icon-specific state (printer: off|on|connecting|printing, sync: idle|syncing|done|error|off). */
  state?: string;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
};

export type LiveIcon = (props: LiveIconProps) => ReactNode;

let observer: IntersectionObserver | null | undefined;

function sharedObserver() {
  if (observer !== undefined) return observer;
  if (typeof IntersectionObserver === 'undefined') return (observer = null);
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) entry.target.toggleAttribute('data-off', !entry.isIntersecting);
    },
    { rootMargin: '48px' },
  );
  return observer;
}

if (typeof document !== 'undefined') {
  const mark = () => document.documentElement.toggleAttribute('data-li-hidden', document.hidden);
  document.addEventListener('visibilitychange', mark);
  mark();
}

/** Stable 0..1 number per React id, well spread even for neighbouring ids. */
function spread(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return ((h >>> 0) % 1000) / 1000;
}

export function LiveSvg({
  name,
  dur = 10,
  size = 24,
  label,
  active,
  still,
  state,
  strokeWidth = 1.8,
  className,
  style,
  children,
}: LiveIconProps & { name: string; dur?: number; children: ReactNode }) {
  const id = useId();
  const delay = -(spread(id) * dur);
  const ref = useCallback((el: SVGSVGElement | null) => {
    const io = sharedObserver();
    if (!el || !io) return;
    io.observe(el);
    return () => io.unobserve(el);
  }, []);
  return (
    <svg
      ref={ref}
      className={`li li-${name}${active ? ' is-active' : ''}${still ? ' is-still' : ''}${className ? ` ${className}` : ''}`}
      data-state={state}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      style={{ '--li-base': `${dur}s`, '--li-delay': `${delay.toFixed(2)}s`, ...style } as CSSProperties}>
      {children}
    </svg>
  );
}
