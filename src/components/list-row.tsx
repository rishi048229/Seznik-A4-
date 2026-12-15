import { StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { GlassCard } from '@/components/glass-card';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles, byScheme } from '@/constants/theme';

type Props = {
  title: string;
  value?: string;
  icon: AppIconName;
  onPress: () => void;
  /** Kept for older call sites; rows are always glass now. */
  glass?: boolean;
  subtitle?: string;
};

export function ListRow({ title, value, icon, onPress, subtitle }: Props) {
  return (
    <AnimatedPressable onPress={onPress}>
      <GlassCard radius={18} style={styles.row}>
        <View style={styles.icon}>
          <AppIcon name={icon} size={20} color={Colors.light.text} />
        </View>
        <View style={styles.copy}>
          <ThemedText type="smallBold">{title}</ThemedText>
          {subtitle ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {subtitle}
            </ThemedText>
          ) : null}
        </View>
        {value ? (
          <ThemedText type="small" themeColor="primaryDark" numberOfLines={1} style={styles.value}>
            {value}
          </ThemedText>
        ) : null}
        <AppIcon name="chevron-forward" size={16} color={Colors.light.muted} />
      </GlassCard>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: 14,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: byScheme('rgba(217, 241, 227, 0.9)', 'rgba(21, 40, 30, 0.9)'),
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 1,
  },
  value: {
    maxWidth: 140,
  },
})
);
