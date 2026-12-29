import * as g from '@/components/icons/glyphs';

import { Glyph, type GlyphIcon, type IconProps } from './Glyph';

/** Pairs of different icons that are really two states of one glyph: [shown when true, shown when false, glyph, states]. */
const PAIRS: [on: string, off: string, glyph: string, onState: string, offState: string][] = [
  [g.check, g.copy, g.copy, 'done', 'idle'],
  [g.check, g.printer, g.printer, 'done', 'idle'],
  [g.check, g.bag, g.bag, 'done', 'idle'],
  [g.check, g.download, g.download, 'done', 'idle'],
  [g.loader, g.download, g.download, 'busy', 'idle'],
  [g.loader, g.upload, g.upload, 'busy', 'idle'],
  [g.loader, g.printer, g.printer, 'printing', 'idle'],
];

/**
 * One icon or another by a condition. When both are states of one drawing (eye / eye off, lock / unlock, menu /
 * close, copy / copied, sun / moon…) it morphs; otherwise the new one fades in.
 */
export function Morph({ when, on, off, className, ...props }: IconProps & { when: unknown; on: GlyphIcon; off: GlyphIcon }) {
  const yes = Boolean(when);
  if (on.glyph === off.glyph) return <Glyph source={on.glyph} className={className} {...props} state={(yes ? on : off).state} />;
  if (off.glyph === g.menu && on.state === 'x') return <Glyph source={g.menu} className={className} {...props} state={yes ? 'x' : 'menu'} />;
  const pair = PAIRS.find(([a, b]) => a === on.glyph && b === off.glyph);
  if (pair) return <Glyph source={pair[2]} className={className} {...props} state={yes ? pair[3] : pair[4]} />;
  const Now = yes ? on : off;
  return <Now key={yes ? 1 : 0} className={`gi-in${className ? ` ${className}` : ''}`} {...props} />;
}
