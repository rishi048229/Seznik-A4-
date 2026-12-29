import { useState, type ComponentProps, type ReactNode } from 'react';
import { View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeIn } from 'react-native-reanimated';

import { LiveIcon, glyphSource, glyphStates, type GlyphName } from '@/components/live-icon';
import { drawingOf } from '@/components/icons/drawn';
import { Motion } from '@/constants/motion';
import { Colors } from '@/constants/theme';

/** A Seznik glyph ("merge", "stencil") or one of the older Ionicons names, which is drawn with its glyph. */
export type AppIconName = GlyphName | ComponentProps<typeof Ionicons>['name'];

/** What `live` means for the glyphs that can be busy. Other icons do not move on their own. */
const BUSY = ['printing', 'searching', 'syncing', 'busy'];

/** The drawing behind a name, for StoryIcon. */
export function glyphSourceOf(name: string): { d: string; state?: string } | undefined {
  const drawing = drawingOf(name);
  return drawing && { d: glyphSource(drawing.glyph), state: drawing.state };
}

/** True when `name` can be drawn; used where a caller may also pass an emoji. */
export function isAppIconName(name: string): name is AppIconName {
  return drawingOf(name) !== undefined || name in Ionicons.glyphMap;
}

type Props = {
  name: AppIconName;
  /** Selected / current: soft fill, and on/off icons (heart, star, bookmark) switch to "on". */
  selected?: boolean;
  /** Named state of the glyph, e.g. printer: idle, printing, done, error. Changing it morphs the icon. */
  state?: string;
  size?: number;
  /** Line colour. On a coloured background pass the foreground colour here. */
  color?: string;
  /** Accent colour; defaults to brand green beside neutral lines, else to `color`. */
  accent?: string;
  /** Work is going on: printer prints, Bluetooth searches, sync turns. Ignored by icons without such a state. */
  live?: boolean;
};

export function AppIcon({ name, selected, state, size = 22, color, accent, live = false }: Props) {
  const drawing = drawingOf(name);
  const shape = drawing?.glyph ?? name;
  // A different drawing in the same place fades in; the first one is simply there.
  const [seen, setSeen] = useState({ shape, changed: false });
  if (seen.shape !== shape) setSeen({ shape, changed: true });

  const palette = Colors.light;
  const line = color ?? (selected ? palette.text : palette.textSecondary);
  if (!drawing) {
    return (
      <Shown key={shape} fade={seen.changed}>
        <Ionicons name={name as ComponentProps<typeof Ionicons>['name']} size={size} color={line} />
      </Shown>
    );
  }
  const neutral = line === palette.text || line === palette.textSecondary || line === palette.muted || line === palette.neutral;
  const busy = live ? glyphStates(drawing.glyph).find((item) => BUSY.includes(item)) : undefined;
  return (
    <Shown key={shape} fade={seen.changed}>
      <LiveIcon
        name={drawing.glyph}
        state={state ?? busy ?? drawing.state}
        selected={selected}
        size={size}
        color={line}
        accent={accent ?? (neutral ? palette.primary : line)}
        strokeWidth={size <= 14 ? 2.3 : size <= 16 ? 2.1 : size <= 20 ? 1.9 : 1.8}
      />
    </Shown>
  );
}

/** An animated view only where a drawing really takes the place of another one. */
function Shown({ fade, children }: { fade: boolean; children: ReactNode }) {
  return fade ? <Animated.View entering={FadeIn.duration(Motion.enterMs)}>{children}</Animated.View> : <View>{children}</View>;
}
