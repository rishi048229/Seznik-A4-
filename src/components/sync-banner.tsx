import { StyleSheet } from 'react-native';

import { GlassCard } from '@/components/glass-card';
import { ThemedText } from '@/components/themed-text';
import { AnimatedPressable } from '@/components/animated-pressable';
import { Spacing, themedStyles } from '@/constants/theme';
import { dismissConflicts, useSync } from '@/lib/sync/manager';

/** "Edited on two devices": says which copy was kept. Tap to dismiss. */
export function SyncBanner() {
  const { conflicts } = useSync();
  if (conflicts.length === 0) return null;
  const copies = conflicts.filter((c) => c.copyId).length;
  return (
    <AnimatedPressable onPress={dismissConflicts} accessibilityRole="button" accessibilityLabel="Dismiss sync notice">
      <GlassCard radius={18} style={styles.card}>
        <ThemedText type="smallBold">Edited on two devices</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {copies > 0
            ? `The newest version was kept. Your version of ${copies === 1 ? 'one item' : `${copies} items`} was saved as a copy. Tap to dismiss.`
            : 'The newest version was kept. Tap to dismiss.'}
        </ThemedText>
      </GlassCard>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() => StyleSheet.create({ card: { padding: Spacing.three, gap: 2 } }));
