import type { ComponentType, CSSProperties, SVGProps } from 'react';

import { glyphState, parseGlyph, partPlace, partRuns, partShows, type GlyphPart } from '@/components/icons/parse';

import { StoryIcon, useStoryBox } from '../story/StoryIcon';

import './glyph.css';

/**
 * Draws one of the shared Seznik glyphs (src/components/icons/glyphs.ts). A state change morphs: lines draw
 * in or out, fills fade, parts turn or slide (glyph.css, 240 ms). Nothing repeats unless the glyph is in a
 * working state (syncing, printing, searching). Without a `label` the icon is decorative.
 */
export type IconProps = Omit<SVGProps<SVGSVGElement>, 'ref'> & {
  size?: number | string;
  /** Selected / current: closed shapes get a soft fill, and on/off icons switch to "on". */
  active?: boolean;
  /** Named state of the glyph, e.g. printer: idle, printing, done, error, off. */
  state?: string;
  label?: string;
};

export type GlyphIcon = ComponentType<IconProps> & { glyph: string; state?: string };
/** Same name as lucide's type, so files only change where they import from. */
export type LucideIcon = ComponentType<IconProps>;

const FILLED = new Set(['fill', 'ink', 'redFill']);

function partStyle(part: GlyphPart, state: string | undefined): CSSProperties | undefined {
  if (!part.places && !part.run) return undefined;
  const at = partPlace(part, state);
  return {
    transformOrigin: `${part.origin[0]}px ${part.origin[1]}px`,
    transform: part.places ? `translate(${at.x}px, ${at.y}px) rotate(${at.turn}deg) scale(${at.sx}, ${at.sy})` : undefined,
  };
}

export function Glyph({ source, size = 24, active, state, label, strokeWidth, className, fill, color, ...rest }: IconProps & { source: string }) {
  const inStory = useStoryBox();
  if (inStory) return <StoryIcon source={source} state={state} label={label ?? rest['aria-label']} />;
  const glyph = parseGlyph(source);
  // lucide's way to say "solid": <Star fill="currentColor" />
  const on = active ?? (fill !== undefined && fill !== 'none');
  const now = glyphState(glyph, state, on);
  const px = typeof size === 'number' ? size : 24;
  const named = label ?? rest['aria-label'];
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      color={color}
      strokeWidth={strokeWidth ?? (px <= 16 ? 2.1 : px <= 20 ? 1.9 : 1.8)}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={named ? 'img' : undefined}
      aria-label={named}
      aria-hidden={named ? undefined : true}
      focusable="false"
      {...rest}
      data-state={now}
      className={`gi${on ? ' is-active' : ''}${className ? ` ${className}` : ''}`}>
      {glyph.parts.map((part, index) => {
        const stateful = Boolean(part.shows || part.places);
        const drawn = Boolean(part.shows) && !FILLED.has(part.kind);
        const shown = partShows(part, now);
        return (
          <path
            key={index}
            d={part.d}
            pathLength={drawn ? 1 : undefined}
            style={partStyle(part, now)}
            className={`gi-${part.kind}${stateful ? ' gi-st' : part.run ? '' : ' gi-hop'}${drawn ? ' gi-draw' : ''}${shown ? '' : ' is-out'}${partRuns(part, now) ? ` gi-${part.run}` : ''}`}
          />
        );
      })}
    </svg>
  );
}

/** Makes a component for one glyph, optionally fixed to one of its states (EyeOff is `eye` in state "off"). */
export function icon(glyph: string, state?: string): GlyphIcon {
  const Icon = (props: IconProps) => <Glyph source={glyph} {...props} state={props.state ?? state} />;
  Icon.glyph = glyph;
  Icon.state = state;
  return Icon;
}
