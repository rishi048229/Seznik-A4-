import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { Brand, byScheme, currentScheme, themedStyles } from '@/constants/theme';
import { useUiPrefs } from '@/lib/ui-prefs';

type Blob = { color: string; opacity: number; size: number; x: number; y: number };

/**
 * home:  brand light, the strongest light. Still, like the others: a moving one made the whole page draw again every frame.
 * quiet: the same light, static (Jobs, Me, Connect).
 * peach: peach-led and static (Tattoo studio).
 * flat:  plain #F5F5F5, no light (preview, settings, forms, site plans).
 */
export type BackdropTone = 'home' | 'quiet' | 'peach' | 'flat';

const TONES: Record<Exclude<BackdropTone, 'flat'>, Blob[]> = themedStyles(() => {
  const k = 1.25;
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
  const { simple } = useUiPrefs();
  // Dark mode is plain black: a glow would turn it green.
  if (tone === 'flat' || simple || currentScheme() === 'dark') {
    return <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flat]} />;
  }
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.base]}>
      {TONES[tone].map((blob, index) => (
        <LightBlob key={index} blob={blob} width={width} height={height} />
      ))}
    </View>
  );
}

/** A gradient the graphics chip paints by itself: no picture to build when a page opens, nothing to redraw after. */
function LightBlob({ blob, width, height }: { blob: Blob; width: number; height: number }) {
  const diameter = width * blob.size;
  const rgb = [1, 3, 5].map((at) => parseInt(blob.color.slice(at, at + 2), 16)).join(', ');
  return (
    <View
      style={[
        styles.blob,
        {
          width: diameter,
          height: diameter,
          left: width * blob.x - diameter / 4,
          top: height * blob.y,
          experimental_backgroundImage: `radial-gradient(circle at 50% 50%, rgba(${rgb}, ${blob.opacity.toFixed(3)}) 0%, rgba(${rgb}, 0) 70.7%)`,
        },
      ]}
    />
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  base: {
    backgroundColor: byScheme('#EEF2F0', '#000000'),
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
