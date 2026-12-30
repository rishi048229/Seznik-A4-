import { type ComponentRef, createContext, type ReactNode, type RefObject } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Glass, Gradients, themedStyles, byScheme } from '@/constants/theme';
import { useUiPrefs } from '@/lib/ui-prefs';

export type GlassTarget = RefObject<ComponentRef<typeof View> | null>;

/** Blur source for T1 chrome (the tab slot). Cards no longer blur. */
export const GlassBlurContext = createContext<GlassTarget | null>(null);

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  /**
   * clear: T2 frost (no blur) — cards and rows over the backdrop.
   * solid: T3 white — anything users read or set before printing.
   * mint:  frost washed with brand mint (selected / connected states).
   * green: the one green hero per screen (CTA gradient, white text passes 4.8:1).
   * peach: the Tattoo studio accent card.
   */
  tint?: 'clear' | 'solid' | 'mint' | 'green' | 'peach';
  /** Higher-opacity frost for text-heavy cards. */
  strong?: boolean;
};

export function GlassCard({ children, style, radius = 22, tint = 'clear', strong = false }: Props) {
  const { simple } = useUiPrefs();
  const frosted = tint === 'clear' || tint === 'mint';

  return (
    <View
      collapsable={false}
      style={[
        styles.shell,
        { borderRadius: radius },
        tint === 'clear' && (strong ? styles.frostStrong : styles.frost),
        tint === 'solid' && styles.solid,
        tint === 'mint' && styles.mint,
        tint === 'green' && styles.green,
        tint === 'peach' && styles.peach,
        simple && frosted && styles.solid,
        style,
      ]}>
      {frosted && !simple ? (
        <View pointerEvents="none" style={[styles.sheen, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]} />
      ) : null}
      {children}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  shell: {
    borderWidth: 1,
    boxShadow: Glass.shadow,
  },
  frost: {
    backgroundColor: Glass.fill,
    borderColor: Glass.border,
  },
  frostStrong: {
    backgroundColor: Glass.fillStrong,
    borderColor: Glass.border,
  },
  solid: {
    backgroundColor: Colors.light.surface,
    borderColor: Glass.solidBorder,
  },
  mint: {
    backgroundColor: byScheme('rgba(217, 241, 227, 0.92)', 'rgba(28, 28, 28, 0.96)'),
    borderColor: Glass.solidBorder,
  },
  green: {
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: Colors.light.primarySolid,
    experimental_backgroundImage: Gradients.brand,
    boxShadow: '0 14px 34px rgba(0, 92, 42, 0.28)',
  },
  peach: {
    borderColor: byScheme('rgba(255,255,255,0.7)', 'rgba(255,183,164,0.18)'),
    experimental_backgroundImage: Gradients.peach,
    boxShadow: byScheme('0 12px 30px rgba(217, 120, 90, 0.18)', '0 12px 30px rgba(0, 0, 0, 0.4)'),
  },
  sheen: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '45%',
    experimental_backgroundImage: byScheme(
      'linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 100%)',
      'linear-gradient(180deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0) 100%)'
    ),
  },
})
);
