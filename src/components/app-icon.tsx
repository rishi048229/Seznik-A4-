import { useContext, useEffect, useRef } from 'react';
import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { IconPressContext } from '@/components/animated-pressable';
import { LiveIcon, type LiveIconName } from '@/components/live-icon';
import { Motion } from '@/constants/motion';
import { Colors, themedStyles } from '@/constants/theme';

export type AppIconName = ComponentProps<typeof Ionicons>['name'];

/** Ionicons names that have a hand-drawn animated Seznik glyph. */
const LIVE: Partial<Record<string, LiveIconName>> = {
  home: 'home',
  sparkles: 'tattoo',
  brush: 'tattoo',
  time: 'jobs',
  'file-tray': 'jobs',
  person: 'me',
  add: 'plus',
  'add-circle': 'plus',
  'document-text': 'document',
  document: 'document',
  text: 'text',
  'color-wand': 'text',
  image: 'photo',
  images: 'photo',
  camera: 'scan',
  scan: 'scan',
  map: 'map',
  pricetag: 'label',
  pricetags: 'label',
  receipt: 'invoice',
  globe: 'web',
  print: 'printer',
  bluetooth: 'bluetooth',
  options: 'sliders',
  settings: 'sliders',
  'checkmark-circle': 'check',
  search: 'search',
  heart: 'heart',
  'cloud-upload': 'upload',
  'battery-half': 'battery',
  'battery-full': 'battery',
  grid: 'grid',
  apps: 'grid',
  close: 'close',
  'close-circle': 'close',
  layers: 'layers',
  copy: 'layers',
};

/** Selecting an icon: a small, smooth grow and settle (no bounce). */
const grow = () => withSequence(withTiming(1.08, Motion.pressIn), withTiming(1, Motion.pressOut));

function withOutline(name: AppIconName): AppIconName {
  if (name.endsWith('-outline') || name.endsWith('-sharp')) return name;
  const outline = `${name}-outline` as AppIconName;
  return outline in Ionicons.glyphMap ? outline : name;
}

export function iconPair(name: AppIconName) {
  const outline = name.endsWith('-outline') ? name : withOutline(name);
  const filled = name.endsWith('-outline') ? (name.replace(/-outline$/, '') as AppIconName) : name;
  return { outline, filled };
}

type Props = {
  name: AppIconName;
  selected?: boolean;
  size?: number;
  /** Line colour. On a coloured background pass the foreground colour here. */
  color?: string;
  /** Accent colour for live icons; defaults to brand green, or to `color` when one is given. */
  accent?: string;
  entrance?: boolean;
  /** Keep the live icon's idle animation running. */
  live?: boolean;
};

export function AppIcon({ name, selected = false, size = 22, color, accent, entrance = false, live = false }: Props) {
  const glyph = LIVE[name.replace(/-outline$/, '')];
  if (glyph) {
    const line = color ?? (selected ? Colors.light.text : Colors.light.textSecondary);
    return (
      <LiveIcon
        name={glyph}
        size={size}
        color={line}
        accent={accent ?? color ?? Colors.light.primary}
        selected={selected}
        live={live}
        strokeWidth={size >= 26 ? 1.7 : 1.9}
      />
    );
  }
  return <IonIcon name={name} selected={selected} size={size} color={color} entrance={entrance} />;
}

function IonIcon({ name, selected = false, size = 22, color, entrance = false }: Props) {
  const pair = iconPair(name);
  const iconPress = useContext(IconPressContext);
  const idlePress = useSharedValue(0);
  const press = iconPress ?? idlePress;
  const active = useSharedValue(selected ? 1 : 0);
  const pulse = useSharedValue(1);
  const mounted = useRef(false);
  const idleColor = color ?? Colors.light.textSecondary;
  const activeColor = color ?? Colors.light.primaryDark;
  const sameGlyph = pair.outline === pair.filled;

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      if (selected && entrance) {
        pulse.set(grow());
      }
      return;
    }
    active.set(withTiming(selected ? 1 : 0, Motion.change));
    pulse.set(selected ? grow() : withTiming(1, Motion.pressOut));
  }, [active, entrance, pulse, selected]);

  const motion = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value * (1 + press.value * 0.05) }],
  }));
  const outlineStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.max(active.value, press.value) }));
  const filledStyle = useAnimatedStyle(() => ({ opacity: Math.max(active.value, press.value) }));

  if (sameGlyph) {
    return (
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={motion}>
        <Ionicons name={pair.filled} size={size} color={selected ? activeColor : idleColor} />
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={[styles.box, { width: size, height: size }, motion]}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.layer, outlineStyle]} pointerEvents="none">
        <Ionicons name={pair.outline} size={size} color={idleColor} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, styles.layer, filledStyle]} pointerEvents="none">
        <Ionicons name={pair.filled} size={size} color={activeColor} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
})
);
