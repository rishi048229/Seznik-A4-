import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Glass, themedStyles } from '@/constants/theme';

/* Solid (T3) controls for settings people choose before spending paper. */

type Option<T> = { value: T; label: string; hint?: string; icon?: AppIconName };

export function SettingGroup({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return (
    <View style={styles.group}>
      <ThemedText type="smallBold">{title}</ThemedText>
      {children}
      {note ? (
        <ThemedText type="caption" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** One choice from a few, as a row of solid segments. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  columns,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  columns?: number;
}) {
  return (
    <View accessibilityRole="radiogroup" style={[styles.segments, columns ? styles.wrap : null]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <AnimatedPressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={option.hint ? `${option.label}. ${option.hint}` : option.label}
            onPress={() => onChange(option.value)}
            style={[
              styles.segment,
              columns ? { width: `${100 / columns - 2}%` as `${number}%`, flexGrow: 1 } : styles.segmentFlex,
              selected && styles.segmentOn,
            ]}>
            {option.icon ? (
              <AppIcon
                name={option.icon}
                size={20}
                selected={selected}
                color={selected ? Colors.light.white : Colors.light.text}
                accent={selected ? Colors.light.white : Colors.light.primaryInk}
              />
            ) : null}
            <ThemedText type="smallBold" style={[styles.segmentLabel, selected && styles.onInk]} numberOfLines={1}>
              {option.label}
            </ThemedText>
            {option.hint ? (
              <ThemedText type="caption" style={[styles.segmentHint, selected && styles.onInkSoft]} numberOfLines={1}>
                {option.hint}
              </ThemedText>
            ) : null}
          </AnimatedPressable>
        );
      })}
    </View>
  );
}

/** − n + with 48dp buttons. */
export function Stepper({
  value,
  min = 1,
  max = 9,
  step = 1,
  onChange,
  label,
}: {
  value: number;
  min?: number;
  max?: number;
  /** How much − and + change the value by. */
  step?: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <View style={styles.stepper} accessibilityLabel={`${label}: ${value}`}>
      <StepButton icon="remove" label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onPress={() => onChange(Math.max(min, round(value - step)))} />
      <ThemedText type="heading" style={styles.stepValue} accessibilityLiveRegion="polite">
        {value}
      </ThemedText>
      <StepButton icon="add" label={`More ${label.toLowerCase()}`} disabled={value >= max} onPress={() => onChange(Math.min(max, round(value + step)))} />
    </View>
  );
}

/** Keeps 0.2 steps from drifting to 0.6000000000000001. */
function round(value: number) {
  return Math.round(value * 100) / 100;
}

function StepButton({ icon, label, disabled, onPress }: { icon: AppIconName; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.stepButton, disabled && styles.dim]}>
      <AppIcon name={icon} size={22} color={Colors.light.text} />
    </AnimatedPressable>
  );
}

/** A labelled on/off switch row. */
export function ToggleRow({
  title,
  hint,
  value,
  onChange,
  icon,
}: {
  title: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  icon?: AppIconName;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={hint ? `${title}. ${hint}` : title}
      onPress={() => onChange(!value)}
      style={styles.toggleRow}>
      {icon ? <AppIcon name={icon} size={22} color={Colors.light.text} /> : null}
      <View style={styles.flex}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {hint ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {hint}
          </ThemedText>
        ) : null}
      </View>
      <View style={[styles.track, value && styles.trackOn]}>
        <Animated.View layout={LinearTransition.duration(160)} style={[styles.knob, value ? styles.knobOn : styles.knobOff]} />
      </View>
    </Pressable>
  );
}

/** Five steps from lighter to darker. */
export function LevelPicker({ value, onChange }: { value: number; onChange: (value: 1 | 2 | 3 | 4 | 5) => void }) {
  return (
    <View style={styles.levels}>
      <ThemedText type="caption" themeColor="textSecondary">
        Lighter
      </ThemedText>
      <View style={styles.levelRow} accessibilityRole="adjustable" accessibilityLabel={`Contrast ${value} of 5`}>
        {([1, 2, 3, 4, 5] as const).map((level) => (
          <Pressable
            key={level}
            accessibilityLabel={`Contrast ${level}`}
            onPress={() => onChange(level)}
            hitSlop={6}
            style={styles.levelHit}>
            <View
              style={[
                styles.level,
                { height: 14 + level * 5, backgroundColor: level <= value ? Colors.light.primaryInk : Colors.light.borderStrong },
              ]}
            />
          </Pressable>
        ))}
      </View>
      <ThemedText type="caption" themeColor="textSecondary">
        Darker
      </ThemedText>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  group: {
    gap: 8,
  },
  segments: {
    flexDirection: 'row',
    gap: 8,
  },
  wrap: {
    flexWrap: 'wrap',
  },
  segment: {
    minHeight: 52,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  segmentFlex: {
    flex: 1,
  },
  segmentOn: {
    backgroundColor: Colors.light.primaryInk,
    borderColor: Colors.light.primaryInk,
  },
  segmentLabel: {
    textAlign: 'center',
  },
  segmentHint: {
    textAlign: 'center',
    color: Colors.light.textSecondary,
  },
  onInk: {
    color: Colors.light.white,
  },
  onInkSoft: {
    color: 'rgba(255,255,255,0.92)',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  stepButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    minWidth: 28,
    textAlign: 'center',
  },
  dim: {
    opacity: 0.4,
  },
  toggleRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  track: {
    width: 52,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.borderStrong,
    padding: 3,
    flexDirection: 'row',
  },
  trackOn: {
    backgroundColor: Colors.light.primaryInk,
  },
  knob: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.light.white,
    boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
  },
  knobOn: {
    marginLeft: 20,
  },
  knobOff: {
    marginLeft: 0,
  },
  levels: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  levelRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 48,
  },
  levelHit: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  level: {
    width: '70%',
    borderRadius: 6,
  },
})
);

export const controlStyles = themedStyles(() =>
  StyleSheet.create({
  input: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 16,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    color: Colors.light.text,
    fontFamily: BrandFonts.medium,
    fontSize: 16,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    padding: 16,
    gap: 18,
    boxShadow: Glass.shadow,
  },
})
);
