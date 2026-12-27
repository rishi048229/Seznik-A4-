import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Spacing, themedStyles } from '@/constants/theme';

/** Move an item one place up or down (pure). */
export function moveItem<T>(items: T[], index: number, by: -1 | 1): T[] {
  const to = index + by;
  if (to < 0 || to >= items.length) return items;
  const next = items.slice();
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/**
 * A list of repeating rows (items, earnings, people) with move up/down, duplicate and remove on
 * every row, and one "Add …" button under the list.
 */
export function RepeatRows<T>({
  items,
  onChange,
  renderRow,
  keyOf,
  make,
  addLabel,
  noun,
  max = 50,
  min = 0,
  duplicate,
  compact,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  renderRow: (item: T, index: number, update: (patch: Partial<T>) => void) => ReactNode;
  keyOf: (item: T, index: number) => string;
  /** A new empty row. */
  make: () => T;
  addLabel: string;
  /** "item", "earning": used in the accessibility labels. */
  noun: string;
  max?: number;
  min?: number;
  /** A copy of a row with a fresh key. Leave out to hide Duplicate. */
  duplicate?: (item: T) => T;
  /** Tools in one line at the right instead of a toolbar under the row. */
  compact?: boolean;
}) {
  function update(index: number, patch: Partial<T>) {
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <Animated.View
          key={keyOf(item, index)}
          entering={FadeIn.duration(Motion.enterMs)}
          exiting={FadeOut.duration(Motion.exitMs)}
          layout={LinearTransition.duration(Motion.change.duration)}
          style={[styles.row, compact && styles.rowCompact]}>
          <View style={compact ? styles.flex : null}>{renderRow(item, index, (patch) => update(index, patch))}</View>
          <View style={[styles.tools, compact && styles.toolsCompact]}>
            {!compact ? (
              <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
                {`${noun.charAt(0).toUpperCase()}${noun.slice(1)} ${index + 1}`}
              </ThemedText>
            ) : null}
            {items.length > 1 && !compact ? (
              <>
                <Tool icon="arrow-up" label={`Move ${noun} ${index + 1} up`} disabled={index === 0} onPress={() => onChange(moveItem(items, index, -1))} />
                <Tool icon="arrow-down" label={`Move ${noun} ${index + 1} down`} disabled={index === items.length - 1} onPress={() => onChange(moveItem(items, index, 1))} />
              </>
            ) : null}
            {duplicate && items.length < max ? (
              <Tool
                icon="copy-outline"
                label={`Duplicate ${noun} ${index + 1}`}
                onPress={() => onChange([...items.slice(0, index + 1), duplicate(item), ...items.slice(index + 1)])}
              />
            ) : null}
            <Tool
              icon={compact ? 'close' : 'trash-outline'}
              label={`Remove ${noun} ${index + 1}`}
              disabled={items.length <= min}
              onPress={() => onChange(items.filter((_, i) => i !== index))}
            />
          </View>
        </Animated.View>
      ))}
      {items.length < max ? <PrimaryButton label={addLabel} icon="add" variant="secondary" onPress={() => onChange([...items, make()])} /> : null}
    </View>
  );
}

function Tool({ icon, label, onPress, disabled }: { icon: AppIconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <AnimatedPressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={{ top: 2, bottom: 2 }} style={[styles.tool, disabled && styles.disabled]}>
      <AppIcon name={icon} size={18} color={Colors.light.text} />
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    list: { gap: Spacing.two },
    flex: { flex: 1 },
    row: {
      gap: Spacing.two,
      padding: Spacing.two,
      borderRadius: 18,
      backgroundColor: Colors.light.background,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    rowCompact: { flexDirection: 'row', alignItems: 'center', padding: 0, borderWidth: 0, backgroundColor: 'transparent' },
    tools: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    toolsCompact: { gap: 0 },
    tool: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    disabled: { opacity: 0.35 },
  }),
);
