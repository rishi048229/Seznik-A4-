import { useState } from 'react';

import { A4_PATHS, A4_X, PILL, PILL_RATIO, WORDMARK_PATHS } from '@/lib/brand-paths';
import './seznik-logo.css';

function Letters({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={`0 0 ${PILL.width} ${PILL.height}`} aria-hidden="true">
      <g transform={`translate(${PILL.x} ${PILL.y})`}>
        {WORDMARK_PATHS.map((d) => (
          <path key={d} className="szl-name" d={d} />
        ))}
        <g transform={`translate(${A4_X} 0)`} fillRule="evenodd">
          {A4_PATHS.map((d) => (
            <path key={d} className="szl-a4" d={d} />
          ))}
        </g>
      </g>
    </svg>
  );
}

/**
 * The Seznik A4 pill. With `ink` it fills up with green once when it appears, and again when the pointer comes over it.
 * Without motion (or with "reduce motion" on) it is simply the finished pill.
 */
export function SeznikLogo({ height = 34, ink = false, className = '' }: { height?: number; ink?: boolean; className?: string }) {
  const [run, setRun] = useState(0);
  return (
    <span
      className={`szl ${ink ? 'is-ink' : ''} ${className}`}
      style={{ height, width: Math.round(height * PILL_RATIO) }}
      role="img"
      aria-label="Seznik A4"
      onPointerEnter={ink ? (event) => event.pointerType === 'mouse' && setRun((n) => n + 1) : undefined}
    >
      <span key={run} className="szl-in">
        {ink ? <Letters className="szl-dry" /> : null}
        <span className="szl-rise">
          <span className="szl-hold">
            <Letters className="szl-wet" />
          </span>
        </span>
        {ink ? (
          <svg className="szl-crest" viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 10C18 1 32 1 50 10S82 19 100 10S132 1 150 10S182 19 200 10S232 1 250 10S282 19 300 10V20H0Z" />
          </svg>
        ) : null}
      </span>
    </span>
  );
}
