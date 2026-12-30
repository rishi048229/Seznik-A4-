import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { confirm } from '@/lib/dialog';

type Action = { label: string; icon?: AppIconName; onPress: () => void; disabled?: boolean };

/**
 * The bar pinned under every form (pass it as Screen's `footer`): an optional summary on the left
 * (a total, "2 pages"), small secondary actions (Save), then the main action (Preview & print).
 * `extra` is a slot for more buttons, e.g. "Send to my phone".
 */
export function FormActionBar({
  primary,
  secondary,
  summary,
  extra,
}: {
  /** `live`: the printer is working, so the icon moves. */
  primary: Action & { busy?: boolean; busyLabel?: string; live?: boolean };
  secondary?: Action[];
  summary?: { label: string; value: string };
  extra?: ReactNode;
}) {
  return (
    <View style={styles.bar}>
      {summary ? (
        <View style={styles.summary} accessibilityLiveRegion="polite">
          <ThemedText type="caption" themeColor="textSecondary">
            {summary.label}
          </ThemedText>
          <ThemedText type="smallBold" numberOfLines={1}>
            {summary.value}
          </ThemedText>
        </View>
      ) : null}
      {secondary?.map((action) => (
        <AnimatedPressable
          key={action.label}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          disabled={action.disabled}
          onPress={action.onPress}
          style={[styles.secondary, action.disabled && styles.disabled]}>
          {action.icon ? <AppIcon name={action.icon} size={20} color={Colors.light.text} /> : null}
          <ThemedText type="caption" style={styles.secondaryLabel}>
            {action.label}
          </ThemedText>
        </AnimatedPressable>
      ))}
      {extra}
      <PrimaryButton
        label={primary.busy ? (primary.busyLabel ?? 'Preparing…') : primary.label}
        icon={primary.icon ?? 'print'}
        live={primary.live}
        disabled={primary.disabled || primary.busy}
        onPress={primary.onPress}
        style={styles.primary}
      />
    </View>
  );
}

/** "Clear form" at the bottom of a form, with a confirm so nothing is lost by a stray tap. */
export function ClearFormButton({ what, detail, onClear }: { what: string; detail?: string; onClear: () => void }) {
  return (
    <PrimaryButton
      label="Clear form"
      icon="trash-outline"
      variant="ghost"
      onPress={() =>
        void confirm({
          title: `Clear the ${what}?`,
          message: detail ?? 'Every field will be emptied. This cannot be undone.',
          confirmLabel: 'Clear',
          cancelLabel: 'Keep',
          tone: 'danger',
        }).then((ok) => {
          if (ok) onClear();
        })
      }
    />
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    summary: { flexShrink: 1, minWidth: 72, gap: 0 },
    secondary: {
      minWidth: 56,
      minHeight: 54,
      paddingHorizontal: 8,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      backgroundColor: Colors.light.backgroundElement,
    },
    secondaryLabel: { fontWeight: '600' },
    disabled: { opacity: 0.45 },
    primary: { flex: 1 },
  }),
);
