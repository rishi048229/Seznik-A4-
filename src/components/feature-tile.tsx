import { StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { GlassCard } from '@/components/glass-card';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles, byScheme, Glass } from '@/constants/theme';

type Props = {
  label: string;
  icon: AppIconName;
  onPress: () => void;
  hint?: string;
};

/** A glass tile with a live icon, used in feature grids. */
export function FeatureTile({ label, icon, onPress, hint }: Props) {
  return (
    <AnimatedPressable onPress={onPress}>
      <GlassCard radius={22} style={styles.tile}>
        <View style={styles.icon}>
          <AppIcon name={icon} size={26} color={Colors.light.text} />
        </View>
        <ThemedText type="smallBold" numberOfLines={1} style={styles.label}>
          {label}
        </ThemedText>
        {hint ? (
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1} style={styles.label}>
            {hint}
          </ThemedText>
        ) : null}
      </GlassCard>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  tile: {
    width: '100%',
    paddingVertical: Spacing.three,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 8,
  },
  icon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: byScheme('rgba(217, 241, 227, 0.9)', 'rgba(21, 40, 30, 0.9)'),
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
    fontSize: 12.5,
  },
})
);
