import { drawingOf } from '@/components/icons/drawn';
import * as g from '@/components/icons/glyphs';
import { icon, type LucideIcon } from '~/components/icons/glyph/Glyph';

const made = new Map<string, LucideIcon>();

/** The icon behind a tool's icon name: the same drawing as in the phone app. */
export function toolIcon(name: string): LucideIcon {
  let Icon = made.get(name);
  if (!Icon) {
    const drawing = drawingOf(name);
    Icon = drawing ? icon(g[drawing.glyph], drawing.state) : icon(g.page);
    made.set(name, Icon);
  }
  return Icon;
}
