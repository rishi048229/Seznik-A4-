import { type ComponentProps, type ReactNode, createContext, use, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { controlStyles } from '@/components/print-controls';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Spacing, themedStyles } from '@/constants/theme';
import { type FieldKind, KINDS, fieldError } from '@/lib/forms/fields';

type InputProps = Omit<ComponentProps<typeof TextInput>, 'value' | 'onChangeText' | 'style'>;

export type FormFieldProps = InputProps & {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  /** Decides keyboard, capitals, length, clean-up and the check on leaving. Default 'text'. */
  kind?: FieldKind;
  required?: boolean;
  /** Help under the box (hidden while an error shows). */
  hint?: string;
  /** An error the screen decided (e.g. after Print was pressed). Shown straight away. */
  error?: string;
  /** Extra check run on leaving the field, after the kind's own. Return a plain message. */
  validate?: (value: string) => string | undefined;
  /** A small action at the right of the label, e.g. "Today" or "Use saved". */
  action?: { label: string; onPress: () => void };
  /** Shown at the right inside the row, e.g. a computed amount. */
  trailing?: ReactNode;
  style?: ComponentProps<typeof View>['style'];
  inputStyle?: ComponentProps<typeof TextInput>['style'];
};

/** Set by FieldRow. Only fields side by side share the width; stacked ones must keep their own height. */
const InRow = createContext(false);

/**
 * The one text field every form uses: label above, required mark, example placeholder, the right
 * keyboard for the kind, and a plain message when the value is wrong. Checks run when the person
 * leaves the field, never while they type.
 */
export function FormField({
  label,
  value,
  onChangeText,
  kind = 'text',
  required,
  hint,
  error,
  validate,
  action,
  trailing,
  style,
  inputStyle,
  placeholder,
  multiline,
  onBlur,
  ...rest
}: FormFieldProps) {
  const inRow = use(InRow);
  const spec = KINDS[kind];
  const [touched, setTouched] = useState(false);
  const shownError = error ?? (touched ? fieldError(kind, value ?? '', { required, label, validate }) : undefined);
  const isMultiline = multiline ?? kind === 'multiline';

  return (
    <View style={[styles.field, inRow && styles.inRow, style]}>
      <View style={styles.labelRow}>
        <ThemedText type="smallBold" style={styles.label}>
          {label}
          {required ? <ThemedText type="smallBold" style={styles.required}>{'  *'}</ThemedText> : null}
        </ThemedText>
        {action ? (
          <AnimatedPressable accessibilityRole="button" accessibilityLabel={`${action.label} for ${label}`} onPress={action.onPress} hitSlop={6} style={styles.action}>
            <ThemedText type="caption" themeColor="primaryDark">
              {action.label}
            </ThemedText>
          </AnimatedPressable>
        ) : null}
      </View>
      <View style={[controlStyles.input, styles.box, isMultiline && styles.multilineBox, shownError ? styles.boxError : null]}>
        {spec.prefix ? (
          <ThemedText type="default" themeColor="textSecondary" style={styles.affix}>
            {spec.prefix}
          </ThemedText>
        ) : null}
        <TextInput
          value={value ?? ''}
          onChangeText={(text) => onChangeText(spec.clean ? spec.clean(text) : text)}
          onBlur={(event) => {
            setTouched(true);
            onBlur?.(event);
          }}
          placeholder={placeholder ?? spec.example}
          placeholderTextColor={Colors.light.muted}
          keyboardType={spec.keyboard}
          autoCapitalize={spec.capitalize}
          autoCorrect={kind === 'text' || kind === 'multiline'}
          maxLength={spec.maxLength}
          multiline={isMultiline}
          textAlignVertical={isMultiline ? 'top' : 'center'}
          accessibilityLabel={required ? `${label}, required` : label}
          accessibilityHint={shownError ?? hint}
          style={[styles.input, isMultiline && styles.multiline, inputStyle]}
          {...rest}
        />
        {spec.suffix ? (
          <ThemedText type="default" themeColor="textSecondary" style={styles.suffix}>
            {spec.suffix}
          </ThemedText>
        ) : null}
        {trailing}
      </View>
      {shownError ? (
        <ThemedText type="caption" style={styles.error} accessibilityLiveRegion="polite" accessibilityRole="alert">
          {shownError}
        </ThemedText>
      ) : hint ? (
        <ThemedText type="caption" themeColor="textSecondary">
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Two (or three) fields side by side on one row. */
export function FieldRow({ children }: { children: ReactNode }) {
  return (
    <InRow value>
      <View style={styles.row}>{children}</View>
    </InRow>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    field: { gap: 6 },
    inRow: { flex: 1, minWidth: 0 },
    labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
    label: { flexShrink: 1 },
    required: { color: Colors.light.danger },
    // Taller than the label but takes only its height, so boxes side by side stay level.
    action: { minHeight: 32, marginVertical: -6, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 10, backgroundColor: Colors.light.backgroundElement },
    box: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 0 },
    multilineBox: { alignItems: 'flex-start' },
    boxError: { borderColor: Colors.light.danger, borderWidth: 1.5 },
    input: {
      flex: 1,
      minHeight: 50,
      paddingHorizontal: 16,
      color: Colors.light.text,
      fontFamily: BrandFonts.medium,
      fontSize: 16,
    },
    multiline: { minHeight: 96, paddingTop: 14, paddingBottom: 14 },
    affix: { paddingLeft: 14, marginRight: -8 },
    suffix: { paddingRight: 14, marginLeft: -8 },
    error: { color: Colors.light.danger },
    row: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  }),
);
