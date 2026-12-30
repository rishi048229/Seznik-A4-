import { type ComponentProps, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type LayoutChangeEvent, type ViewInstance } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { controlStyles } from '@/components/print-controls';
import { useScreenScroll } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, themedStyles, byScheme } from '@/constants/theme';
import { FormField } from '@/components/form/form-field';
import { STATES, stateName } from '@/lib/bills/gst';
import type { FieldKind } from '@/lib/forms/fields';

/**
 * A labelled text box. Kept for the screens that use it; it is the shared FormField
 * (src/components/form) with the kind worked out from the keyboard type.
 */
export function Field({
  label,
  hint,
  error,
  style,
  kind,
  required,
  validate,
  action,
  value,
  onChangeText,
  ...rest
}: {
  label: string;
  hint?: string;
  error?: string;
  kind?: FieldKind;
  required?: boolean;
  validate?: (value: string) => string | undefined;
  action?: { label: string; onPress: () => void };
} & ComponentProps<typeof TextInput>) {
  const guessed: FieldKind =
    kind ??
    (rest.keyboardType === 'phone-pad'
      ? 'phone'
      : rest.keyboardType === 'email-address'
        ? 'email'
        : rest.keyboardType === 'decimal-pad'
          ? 'decimal'
          : rest.keyboardType === 'number-pad'
            ? 'number'
            : rest.multiline
              ? 'multiline'
              : 'text');
  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      kind={guessed}
      required={required}
      validate={validate}
      action={action}
      value={value ?? ''}
      onChangeText={onChangeText ?? (() => undefined)}
      inputStyle={style}
      {...rest}
    />
  );
}

/** Pick a GST state by typing a few letters. */
export function StatePicker({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (code: string) => void; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const matches = STATES.filter((state) => !q || state.name.toLowerCase().includes(q) || state.code.startsWith(q));
  const shown = matches.slice(0, 8);

  // The list opens under the box, where the keyboard would cover it: bring the whole picker to the top.
  const { scrollToView } = useScreenScroll();
  const opening = useRef(false);
  function onLayout(event: LayoutChangeEvent) {
    if (!opening.current) return;
    opening.current = false;
    scrollToView(event.currentTarget as unknown as ViewInstance);
  }

  return (
    <View onLayout={onLayout} style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${stateName(value) || 'not set'}`}
        onPress={() => {
          opening.current = !open;
          setOpen(!open);
        }}
        style={[controlStyles.input, styles.pickerRow]}>
        <ThemedText type="default" style={styles.flex} themeColor={value ? 'text' : 'muted'}>
          {value ? `${stateName(value)} (${value})` : placeholder ?? 'Choose a state'}
        </ThemedText>
        <AppIcon name={open ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.light.text} />
      </Pressable>
      {open ? (
        <View style={styles.list}>
          <TextInput
            autoFocus
            value={query}
            onChangeText={setQuery}
            placeholder="Type a state name"
            placeholderTextColor={Colors.light.muted}
            style={controlStyles.input}
          />
          {shown.map((state) => (
            <AnimatedPressable
              key={state.code}
              accessibilityRole="button"
              onPress={() => {
                onChange(state.code);
                setOpen(false);
                setQuery('');
              }}
              style={[styles.option, state.code === value && styles.optionOn]}>
              <ThemedText type="small">{state.name}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {state.code}
              </ThemedText>
            </AnimatedPressable>
          ))}
          {shown.length < matches.length || shown.length === 0 ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {shown.length === 0 ? 'No state has that name. Check the spelling.' : `${matches.length - shown.length} more. Type a few letters to find yours.`}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Small round-cornered choice chips (GST rates, units). */
export function ChipRow<T extends string | number>({
  options,
  value,
  onChange,
  format,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  format?: (value: T) => string;
}) {
  return (
    <View style={styles.chips}>
      {options.map((option) => {
        const on = option === value;
        return (
          <AnimatedPressable
            key={String(option)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(option)}
            style={[styles.chip, on && styles.chipOn]}>
            <ThemedText type="smallBold" style={on ? styles.onInk : null}>
              {format ? format(option) : String(option)}
            </ThemedText>
          </AnimatedPressable>
        );
      })}
    </View>
  );
}

export function Badge({ label, tone }: { label: string; tone: 'paid' | 'due' | 'neutral' }) {
  return (
    <View style={[styles.badge, tone === 'paid' ? styles.badgePaid : tone === 'due' ? styles.badgeDue : styles.badgeNeutral]}>
      <ThemedText type="caption" style={tone === 'paid' ? styles.paidText : tone === 'due' ? styles.dueText : null}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  field: {
    gap: 6,
  },
  flex: {
    flex: 1,
  },
  multiline: {
    minHeight: 84,
    paddingTop: 14,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: Colors.light.danger,
  },
  error: {
    color: Colors.light.danger,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  list: {
    gap: 4,
  },
  option: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  optionOn: {
    backgroundColor: Colors.light.backgroundElement,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 44,
    minWidth: 52,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    backgroundColor: Colors.light.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: {
    backgroundColor: Colors.light.primarySolid,
    borderColor: Colors.light.primarySolid,
  },
  onInk: {
    color: Colors.light.onPrimary,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  badgePaid: {
    backgroundColor: Colors.light.backgroundElement,
  },
  paidText: {
    color: Colors.light.primaryDark,
  },
  badgeDue: {
    backgroundColor: Colors.light.accentSoft,
  },
  dueText: {
    color: byScheme('#9A2F1A', '#FF8A70'),
  },
  badgeNeutral: {
    backgroundColor: Colors.light.border,
  },
})
);
