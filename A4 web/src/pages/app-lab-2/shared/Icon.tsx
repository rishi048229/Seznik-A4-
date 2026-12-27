/**
 * The phone app's own line icons (24 x 24, round 1.8 px strokes, green accent) as web SVG.
 * `active` plays the icon's motion once (like a focused tab); `live` keeps its idle motion going.
 */
import type { CSSProperties } from 'react';

import { GLYPHS, type GlyphName, type Layer, type Tone } from './glyphs';

export type { GlyphName };

interface Props {
  name: GlyphName;
  size?: number;
  color?: string;
  accent?: string;
  soft?: string;
  active?: boolean;
  live?: boolean;
  strokeWidth?: number;
  className?: string;
}

function paint(tone: Tone | undefined, color: string, accent: string, soft: string) {
  switch (tone) {
    case 'accentLine':
      return { fill: 'none', stroke: accent };
    case 'accentFill':
      return { fill: accent, stroke: 'none' };
    case 'softFill':
      return { fill: soft, stroke: 'none' };
    default:
      return { fill: 'none', stroke: color };
  }
}

export function Icon({ name, size = 24, color = 'currentColor', accent = '#00B451', soft = '#D9F1E3', active, live, strokeWidth = 1.8, className }: Props) {
  const glyph = GLYPHS[name] as { layers: Layer[] };
  return (
    <svg
      className={`lab2-ico${active ? ' is-active' : ''}${live ? ' is-live' : ''}${className ? ` ${className}` : ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      {glyph.layers.map((layer, i) => (
        <g
          key={i}
          className={`m-${layer.motion ?? 'none'}${layer.idle ? ' idle' : ''}`}
          style={{ transformOrigin: layer.origin ? `${layer.origin[0]}px ${layer.origin[1]}px` : '12px 12px' } as CSSProperties}>
          {layer.parts.map((p, j) => (
            <path key={j} d={p.d} {...paint(p.tone, color, accent, soft)} />
          ))}
        </g>
      ))}
    </svg>
  );
}
