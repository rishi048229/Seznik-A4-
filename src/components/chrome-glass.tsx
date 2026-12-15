import { BlurView } from 'expo-blur';
import { type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { type GlassTarget } from '@/components/glass-card';
import { Glass, themedStyles, Colors } from '@/constants/theme';
import { useUiPrefs } from '@/lib/ui-prefs';

type Props = {
  children: ReactNode;
  target: GlassTarget;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
};

/**
 * T1 true glass for floating chrome only (dock, + button, quick-create panel).
 * Real blur on Android 12+ with enough memory; a 92% frosted fill otherwise,
 * and solid white in Simple view.
 */
export function ChromeGlass({ children, target, style, intensity = 50 }: Props) {
  const { realBlur, simple } = useUiPrefs();
  return (
    <View style={[styles.clip, simple ? styles.solid : realBlur ? styles.glass : styles.frost, style]}>
      {realBlur ? (
        <>
          <BlurView
            intensity={intensity}
            tint="extraLight"
            blurReductionFactor={2}
            {...(Platform.OS === 'android'
              ? { blurMethod: 'dimezisBlurViewSdk31Plus' as const, blurTarget: target }
              : {})}
            style={StyleSheet.absoluteFill}
          />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.veil]} />
        </>
      ) : null}
      {children}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  clip: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Glass.border,
  },
  glass: {
    backgroundColor: Glass.chromeFill,
  },
  frost: {
    backgroundColor: Glass.fillStrong,
  },
  solid: {
    backgroundColor: Colors.light.surface,
    borderColor: Glass.solidBorder,
  },
  veil: {
    backgroundColor: Glass.chromeVeil,
  },
})
);
