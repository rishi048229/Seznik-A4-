import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ChromeGlass } from '@/components/chrome-glass';
import { type GlassTarget } from '@/components/glass-card';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles, byScheme } from '@/constants/theme';
import { useQuickActions } from '@/lib/quick-actions';
import { useUiPrefs } from '@/lib/ui-prefs';

type Props = {
  open: boolean;
  onClose: () => void;
  target: GlassTarget;
};

/** The glass grid that opens from the + button. Order is fixed: most-used first. */
export function QuickCreate({ open, onClose, target }: Props) {
  const insets = useSafeAreaInsets();
  const { actions } = useQuickActions();
  const { reduceMotion } = useUiPrefs();
  if (!open) return null;

  const bottom = Math.max(insets.bottom, Spacing.two) + Spacing.two + 76;
  const enter = (index: number) =>
    reduceMotion ? FadeIn.duration(150) : FadeIn.delay(40 + index * 18).duration(Motion.enterMs);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(140)} style={StyleSheet.absoluteFill}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close the create menu"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, styles.scrim]}
        />
      </Animated.View>
      <Animated.View
        entering={reduceMotion ? FadeIn.duration(150) : FadeInDown.duration(Motion.enterMs)}
        exiting={reduceMotion ? FadeOut.duration(120) : FadeOut.duration(Motion.exitMs)}
        style={[styles.panelShadow, { bottom, right: Math.max(insets.right, Spacing.three) }]}>
        <ChromeGlass target={target} intensity={60} style={styles.panel}>
          <ThemedText type="smallBold" style={styles.heading} accessibilityRole="header">
            What are we printing?
          </ThemedText>
          <View style={styles.grid}>
            {actions.map((action, index) => (
              <Animated.View key={action.key} entering={enter(index)} style={styles.cell}>
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={`${action.label}. ${action.hint}`}
                  onPress={() => {
                    onClose();
                    action.run();
                  }}
                  style={styles.tile}>
                  <AppIcon name={action.icon} size={28} color={Colors.light.text} />
                  <ThemedText type="smallBold" numberOfLines={2} style={styles.tileLabel}>
                    {action.label}
                  </ThemedText>
                </AnimatedPressable>
              </Animated.View>
            ))}
          </View>
        </ChromeGlass>
      </Animated.View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  scrim: {
    backgroundColor: byScheme('rgba(236, 242, 239, 0.6)', 'rgba(14, 21, 18, 0.6)'),
  },
  panelShadow: {
    position: 'absolute',
    left: Spacing.three,
    maxWidth: 440,
    marginLeft: 'auto',
    borderRadius: 28,
    boxShadow: Glass.chromeShadow,
    transformOrigin: 'bottom right',
  },
  panel: {
    borderRadius: 28,
    padding: 12,
  },
  heading: {
    paddingHorizontal: 6,
    paddingTop: 2,
    paddingBottom: 10,
    color: Colors.light.text,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  cell: {
    width: '31%',
    flexGrow: 1,
  },
  tile: {
    minHeight: 96,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 22,
    backgroundColor: Glass.fill,
    borderWidth: 1,
    borderColor: Glass.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tileLabel: {
    fontSize: 14,
    textAlign: 'center',
  },
})
);
