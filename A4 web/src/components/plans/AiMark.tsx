import { useId } from 'react';

import { AI_MARKS, AI_NAMES, GEMINI_GLOWS, type AiMark as Mark } from '@/lib/ai-marks';

/** The mark of an AI app people can connect. */
export function AiMark({ id, size = 24 }: { id: Mark; size?: number }) {
  const key = useId();
  const { d, color } = AI_MARKS[id];
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} role="img" aria-label={AI_NAMES[id]}>
      <path d={d} fill={color ?? 'currentColor'} fillRule="evenodd" />
      {id === 'gemini'
        ? GEMINI_GLOWS.map((g, i) => (
            <g key={g.color}>
              <linearGradient id={`${key}${i}`} gradientUnits="userSpaceOnUse" x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}>
                <stop stopColor={g.color} />
                <stop offset={g.end} stopColor={g.color} stopOpacity="0" />
              </linearGradient>
              <path d={d} fill={`url(#${key}${i})`} />
            </g>
          ))
        : null}
    </svg>
  );
}
