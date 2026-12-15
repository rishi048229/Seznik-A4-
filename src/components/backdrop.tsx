import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Defs, RadialGradient, Rect, Stop, Svg } from 'react-native-svg';

import { Brand, themedStyles, byScheme } from '@/constants/theme';
import { useUiPrefs } from '@/lib/ui-prefs';

type Blob = { color: string; opacity: number; size: number; x: number; y: number };

/**
 * home:  brand light, one green blob drifts slowly while the screen is focused.
 * quiet: the same light, static (Jobs, Me, Connect).
 * peach: peach-led and static (Tattoo studio).
 * flat:  plain #F5F5F5, no light (preview, settings, forms, site plans).
 */
export type BackdropTone = 'home' | 'quiet' | 'peach' | 'flat';

// Light: a touch stronger than before. Dark: softer glows on deep green-black.
const TONES: Record<Exclude<BackdropTone, 'flat'>, Blob[]> = themedStyles(() => {
  const k = byScheme(1.25, 0.7);
  return {
  home: [
    { color: Brand.green, opacity: 0.22 * k, size: 1.15, x: 0.72, y: -0.12 },
    { color: Brand.peach, opacity: 0.32 * k, size: 0.9, x: -0.28, y: 0.32 },
    { color: Brand.green, opacity: 0.12 * k, size: 1.1, x: 0.4, y: 0.78 },
  ],
  quiet: [
    { color: Brand.green, opacity: 0.14 * k, size: 1.15, x: 0.72, y: -0.12 },
    { color: Brand.peach, opacity: 0.2 * k, size: 0.9, x: -0.28, y: 0.32 },
  ],
  peach: [
    { color: Brand.peach, opacity: 0.4 * k, size: 1.2, x: 0.55, y: -0.1 },
    { color: Brand.peach, opacity: 0.26 * k, size: 0.95, x: -0.3, y: 0.45 },
    { color: Brand.green, opacity: 0.12 * k, size: 1.0, x: 0.5, y: 0.82 },
  ],
  };
});

export function Backdrop({ tone = 'quiet' }: { tone?: BackdropTone }) {
  const { width, height } = useWindowDimensions();
  const { simple, reduceMotion } = useUiPrefs();
  if (tone === 'flat' || simple) {
    return <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flat]} />;
  }
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.base]}>
      {TONES[tone].map((blob, index) => (
        <LightBlob
          key={index}
          blob={blob}
          width={width}
          height={height}
          id={`${tone}-${index}`}
          drift={tone === 'home' && index === 0 && !reduceMotion}
        />
      ))}
    </View>
  );
}

function LightBlob({ blob, width, height, id, drift }: { blob: Blob; width: number; height: number; id: string; drift: boolean }) {
  const focused = useIsFocused();
  const t = useSharedValue(0);
  useEffect(() => {
    if (drift && focused) {
      t.set(withRepeat(withTiming(1, { duration: 11000, easing: Easing.inOut(Easing.sin) }), -1, true));
    } else {
      cancelAnimation(t);
    }
    return () => cancelAnimation(t);
  }, [drift, focused, t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: (t.value - 0.5) * 48 }, { translateY: (0.5 - t.value) * 24 }],
  }));
  const diameter = width * blob.size;
  return (
    <Animated.View
      style={[
        styles.blob,
        { width: diameter, height: diameter, left: width * blob.x - diameter / 4, top: height * blob.y },
        drift ? style : null,
      ]}>
      <Svg width={diameter} height={diameter}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={blob.color} stopOpacity={blob.opacity} />
            <Stop offset="1" stopColor={blob.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={diameter} height={diameter} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  base: {
    backgroundColor: byScheme('#EEF2F0', '#0E1512'),
    overflow: 'hidden',
  },
  flat: {
    backgroundColor: Brand.grey100,
  },
  blob: {
    position: 'absolute',
  },
})
);
