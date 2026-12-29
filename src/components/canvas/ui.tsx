import { useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text as RNText, TextInput as RNTextInput, View, type LayoutChangeEvent } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { PALETTE } from '@/lib/canvas/factory';

export type IconName = AppIconName;

/** Large system font sizes stop at 1.3x here (as ThemedText does), so the fixed-height tray and sheets never overflow. */
export const MAX_FONT_SCALE = 1.3;

export function Text(props: ComponentProps<typeof RNText>) {
  return <RNText maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}

export function TextInput({ ref, ...props }: ComponentProps<typeof RNTextInput>) {
  return <RNTextInput ref={ref} maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}

/** A compact toolbar button: icon over a short label. */
export function ToolButton({
  icon,
  label,
  onPress,
  active,
  disabled,
  danger,
  accessibilityLabel,
}: {
  icon: IconName;
  label?: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  danger?: boolean;
  accessibilityLabel?: string;
}) {
  const color = disabled ? Colors.light.muted : danger ? Colors.light.danger : active ? Colors.light.onPrimary : Colors.light.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled, selected: !!active }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.tool, active && styles.toolActive, pressed && styles.pressed, label ? null : styles.toolIconOnly]}>
      <AppIcon name={icon} size={21} color={color} />
      {label ? (
        <Text numberOfLines={1} style={[styles.toolLabel, { color }]}>
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** A button drawn as a letter: B, I, U, S. */
export function LetterButton({ letter, label, on, onPress }: { letter: string; label: string; on: boolean; onPress: () => void }) {
  const color = on ? Colors.light.onPrimary : Colors.light.text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} hitSlop={4} onPress={onPress} style={({ pressed }) => [styles.letter, on && styles.letterOn, pressed && styles.pressed]}>
      <Text
        style={[
          styles.letterText,
          { color },
          letter === 'I' ? styles.italic : null,
          letter === 'U' ? styles.underline : null,
          letter === 'S' ? styles.strike : null,
        ]}>
        {letter}
      </Text>
      <Text numberOfLines={1} style={[styles.letterLabel, { color }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Typing into a text on the page, above the keyboard: it changes on the page with every letter.
 * `fresh` marks sample words ("Add a heading") that the first letter replaces.
 */
export function TypeBar({ value, fresh, onText, onDone }: { value: string; fresh?: boolean; onText: (text: string) => void; onDone: () => void }) {
  return (
    <View style={styles.type}>
      <TextInput autoFocus multiline selectTextOnFocus={fresh} value={value} onChangeText={onText} placeholder="Type here…" placeholderTextColor={Colors.light.muted} style={styles.typeInput} accessibilityLabel="Text on the page" />
      <Pressable accessibilityRole="button" accessibilityLabel="Done typing" onPress={onDone} style={({ pressed }) => [styles.typeDone, pressed && styles.pressed]}>
        <AppIcon name="checkmark" size={22} color={Colors.light.onPrimary} />
      </Pressable>
    </View>
  );
}

/** Colour row: the palette plus "none" (for fills and outlines). */
export function Swatches({
  value,
  onPick,
  none,
  colors = PALETTE,
}: {
  value: string;
  onPick: (color: string) => void;
  none?: boolean;
  colors?: string[];
}) {
  return (
    <View style={styles.swatchRow}>
      {none ? (
        <Pressable accessibilityLabel="No colour" hitSlop={6} onPress={() => onPick('')} style={[styles.swatch, styles.swatchNone, value === '' && styles.swatchOn]}>
          <AppIcon name="ban" size={16} color={Colors.light.muted} />
        </Pressable>
      ) : null}
      {colors.map((color) => (
        <Pressable
          key={color}
          accessibilityLabel={`Colour ${color}`}
          hitSlop={6}
          onPress={() => onPick(color)}
          style={[styles.swatch, { backgroundColor: color }, value.toLowerCase() === color.toLowerCase() && styles.swatchOn]}
        />
      ))}
    </View>
  );
}

/** Pure: the slider value for a touch at x on a track of the given width. */
function sliderValueAt(x: number, width: number, lo: number, hi: number, st: number) {
  const ratio = Math.min(1, Math.max(0, x / width));
  const snapped = Math.round((lo + ratio * (hi - lo)) / st) * st;
  return Math.min(hi, Math.max(lo, Math.round(snapped * 1000) / 1000));
}

/** A slider with a label and value, dragged on its track. Pure JS: no extra native module. */
export function StepSlider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
  format?: (value: number) => string;
}) {
  const [width, setWidth] = useState(1);
  const apply = (x: number) => onChange(sliderValueAt(x, width, min, max, step));
  const onLayout = (event: LayoutChangeEvent) => setWidth(Math.max(1, event.nativeEvent.layout.width));

  const ratio = (Math.min(max, Math.max(min, value)) - min) / (max - min || 1);
  return (
    <View style={styles.sliderRow}>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.sliderLabel}>
        {label}
      </ThemedText>
      <View style={styles.sliderTrackWrap} onLayout={onLayout} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false} onResponderGrant={(event) => apply(event.nativeEvent.locationX)} onResponderMove={(event) => apply(event.nativeEvent.locationX)} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value }}>
        <View style={styles.sliderTrack} pointerEvents="none">
          <View style={[styles.sliderFill, { width: ratio * width }]} />
        </View>
        <View pointerEvents="none" style={[styles.sliderThumb, { left: ratio * width - 11 }]} />
      </View>
      <Text style={styles.sliderValue}>{format ? format(value) : `${Math.round(value * 10) / 10}`}</Text>
    </View>
  );
}

/** Plus / minus stepper. */
export function Stepper({ value, onChange, min, max, step = 1, label }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; label: string }) {
  return (
    <View style={styles.stepper}>
      <Pressable accessibilityLabel={`Decrease ${label}`} hitSlop={4} onPress={() => onChange(Math.max(min, Math.round((value - step) * 100) / 100))} style={styles.stepBtn}>
        <AppIcon name="remove" size={18} color={Colors.light.text} />
      </Pressable>
      <Text style={styles.stepValue}>{Math.round(value * 10) / 10}</Text>
      <Pressable accessibilityLabel={`Increase ${label}`} hitSlop={4} onPress={() => onChange(Math.min(max, Math.round((value + step) * 100) / 100))} style={styles.stepBtn}>
        <AppIcon name="add" size={18} color={Colors.light.text} />
      </Pressable>
    </View>
  );
}

export function PanelRow({ children }: { children: ReactNode }) {
  return <View style={styles.panelRow}>{children}</View>;
}

/**
 * A choice of a few options. The options share the width and wrap onto a second row when they
 * do not fit, so nothing is ever cut off on a narrow phone or with large text.
 */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { key: T; label: string; icon?: IconName }[]; onChange: (v: T) => void }) {
  return (
    <View style={styles.segmented} accessibilityRole="radiogroup">
      {options.map((option) => {
        const on = option.key === value;
        return (
          <Pressable key={option.key} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={option.label} hitSlop={{ top: 2, bottom: 2 }} onPress={() => onChange(option.key)} style={[styles.seg, on && styles.segOn]}>
            {option.icon ? <AppIcon name={option.icon} size={16} color={on ? Colors.light.onPrimary : Colors.light.text} /> : null}
            <Text numberOfLines={1} style={[styles.segText, on && styles.segTextOn]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const styles = themedStyles(() =>
  StyleSheet.create({
    tool: {
      minWidth: 52,
      minHeight: 48,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: Radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    },
    toolIconOnly: { minWidth: 44 },
    toolActive: { backgroundColor: Colors.light.primarySolid },
    pressed: { opacity: 0.6 },
    toolLabel: { fontFamily: BrandFonts.medium, fontSize: 11 },
    letter: { minWidth: 52, minHeight: 48, paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center', gap: 2 },
    letterOn: { backgroundColor: Colors.light.primarySolid },
    letterText: { fontFamily: BrandFonts.bold, fontSize: 17, lineHeight: 21 },
    letterLabel: { fontFamily: BrandFonts.medium, fontSize: 11 },
    italic: { fontStyle: 'italic' },
    underline: { textDecorationLine: 'underline' },
    strike: { textDecorationLine: 'line-through' },
    type: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
    typeInput: { flex: 1, minHeight: 48, maxHeight: 110, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Colors.light.primary, paddingHorizontal: 12, paddingVertical: 10, fontFamily: BrandFonts.medium, fontSize: 16, color: Colors.light.text, backgroundColor: Colors.light.surface },
    typeDone: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.primarySolid },
    swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    swatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: Colors.light.borderStrong },
    swatchNone: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.surfaceRaised },
    swatchOn: { borderWidth: 3, borderColor: Colors.light.primary },
    sliderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
    sliderLabel: { width: 70 },
    sliderTrackWrap: { flex: 1, height: 44, justifyContent: 'center' },
    sliderTrack: { height: 6, borderRadius: 3, backgroundColor: Colors.light.border, overflow: 'hidden' },
    sliderFill: { height: 6, backgroundColor: Colors.light.primary },
    sliderThumb: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: Colors.light.surface, borderWidth: 3, borderColor: Colors.light.primary },
    sliderValue: { width: 40, textAlign: 'right', fontFamily: BrandFonts.medium, fontSize: 12, color: Colors.light.textSecondary },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.light.surfaceRaised, borderRadius: Radius.pill, padding: 2 },
    stepBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    stepValue: { minWidth: 34, textAlign: 'center', fontFamily: BrandFonts.semibold, fontSize: 14, color: Colors.light.text },
    panelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
    segmented: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: Colors.light.surfaceRaised, borderRadius: Radius.lg, padding: 3, gap: 2 },
    seg: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, minHeight: 40, borderRadius: Radius.pill },
    segOn: { backgroundColor: Colors.light.primarySolid },
    segText: { fontFamily: BrandFonts.medium, fontSize: 13, color: Colors.light.text },
    segTextOn: { color: Colors.light.onPrimary },
  })
);
