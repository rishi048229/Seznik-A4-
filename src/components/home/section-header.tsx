/** Section title row used across Home and the tabs: bold title, optional count pill and a "See all" link. */
import { StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';

type Props = {
  title: string;
  /** Small green pill after the title, e.g. "2 waiting". */
  badge?: string;
  action?: string;
  onAction?: () => void;
  caption?: string;
};

export function SectionHeader({ title, badge, action, onAction, caption }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.titleRow}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            {title}
          </ThemedText>
          {badge ? (
            <View style={styles.badge}>
              <ThemedText style={styles.badgeText}>{badge}</ThemedText>
            </View>
          ) : null}
        </View>
        {action && onAction ? (
          <AnimatedPressable accessibilityLabel={`${action}: ${title}`} onPress={onAction} hitSlop={{ top: 6, bottom: 6, right: 8 }} style={styles.action}>
            <ThemedText style={styles.actionText}>{action}</ThemedText>
            <AppIcon name="chevron-forward" size={14} color={Colors.light.primaryInk} />
          </AnimatedPressable>
        ) : null}
      </View>
      {caption ? (
        <ThemedText type="small" themeColor="textSecondary">
          {caption}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: {
      marginTop: 10,
      gap: 2,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flexShrink: 1,
    },
    title: {
      flexShrink: 1,
      fontFamily: BrandFonts.bold,
      fontSize: 20,
      lineHeight: 26,
      letterSpacing: -0.4,
      color: Colors.light.text,
    },
    badge: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: Colors.light.backgroundElement,
    },
    badgeText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 12,
      lineHeight: 16,
      color: Colors.light.primaryDark,
    },
    action: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      minHeight: 32,
      paddingLeft: 8,
    },
    actionText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 14,
      lineHeight: 20,
      color: Colors.light.primaryInk,
    },
  })
);
