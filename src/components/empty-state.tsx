import { StyleSheet, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { FadeIn } from '@/components/fade-in';
import { GlassCard } from '@/components/glass-card';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles, byScheme } from '@/constants/theme';

type Props = {
  title: string;
  message: string;
  icon?: AppIconName;
};

export function EmptyState({ title, message, icon = 'file-tray' }: Props) {
  return (
    <FadeIn>
      <GlassCard radius={24} style={styles.wrap}>
        <View style={styles.icon}>
          <AppIcon name={icon} size={32} color={Colors.light.text} />
        </View>
        <ThemedText type="subheading" style={styles.center}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {message}
        </ThemedText>
      </GlassCard>
    </FadeIn>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  wrap: {
    padding: Spacing.four,
    gap: Spacing.one,
    alignItems: 'center',
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: byScheme('rgba(217, 241, 227, 0.95)', 'rgba(21, 40, 30, 0.95)'),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  center: {
    textAlign: 'center',
  },
})
);
