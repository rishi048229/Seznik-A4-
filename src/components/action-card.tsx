import { StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { StoryIcon } from '@/components/story-icon';
import { Colors, Spacing, themedStyles } from '@/constants/theme';

type Props = {
  title: string;
  subtitle: string;
  icon: AppIconName;
  onPress: () => void;
};

export function ActionCard({ title, subtitle, icon, onPress }: Props) {
  return (
    <AnimatedPressable onPress={onPress} style={styles.card}>
      <View style={styles.iconWrap}>
        <StoryIcon name={icon} size={42} />
      </View>
      <View style={styles.copy}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {subtitle}
        </ThemedText>
      </View>
      <AppIcon name="chevron-forward" size={16} color={Colors.light.muted} />
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  card: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  iconWrap: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
})
);
