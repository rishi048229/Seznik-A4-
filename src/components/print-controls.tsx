import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { LinearTransition, ZoomIn } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Glass, themedStyles } from '@/constants/theme';

/* Solid (T3) controls for settings people choose before spending paper. */

type Option<T> = { value: T; label: string; hint?: string; /** A small line icon. */ icon?: AppIconName; /** A picture: the feature icon of that name. */ art?: AppIconName };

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

/**
 * One choice from a few. Words alone share one track; choices with a picture are cards with a tick on the chosen
 * one. The hint of the chosen option is written once below, so nothing is cut off inside a button.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  columns,
  small = false,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  columns?: number;
  /** Smaller words on one line, for five choices in one row. */
  small?: boolean;
}) {
  const cards = options.some((option) => option.icon || option.art);
  const hint = options.find((option) => option.value === value)?.hint;
  return (
    <View style={styles.choice}>
      <View accessibilityRole="radiogroup" style={cards ? styles.cards : styles.track}>
        {rowsOf(options, columns).map((row, index) => (
          <View key={index} style={[styles.row, cards && styles.cardRow]}>
            {row.map((option) => {
              const selected = option.value === value;
              return (
                <AnimatedPressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={option.hint ? `${option.label}. ${option.hint}` : option.label}
                  onPress={() => onChange(option.value)}
                  style={cards ? [styles.card, option.art ? styles.cardTall : null, selected && styles.cardOn] : [styles.segment, small && styles.segmentSmall, selected && styles.segmentOn]}>
                  {option.art ? <StoryIcon name={option.art} size={36} /> : null}
                  {option.icon ? <AppIcon name={option.icon} size={22} selected={selected} color={Colors.light.text} accent={Colors.light.primaryInk} /> : null}
                  <ThemedText type={small ? 'caption' : 'smallBold'} maxFontSizeMultiplier={small ? 1.1 : undefined} style={[styles.segmentLabel, selected && (cards ? styles.cardLabelOn : styles.onInk)]} numberOfLines={small ? 1 : 2}>
                    {option.label}
                  </ThemedText>
                  {cards && selected ? (
                    <Animated.View entering={ZoomIn.duration(160)} style={styles.tick}>
                      <AppIcon name="checkmark" size={12} color={Colors.light.onPrimary} />
                    </Animated.View>
                  ) : null}
                </AnimatedPressable>
              );
            })}
          </View>
        ))}
      </View>
      {hint ? (
        <ThemedText type="caption" themeColor="textSecondary" accessibilityLiveRegion="polite">
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Full rows; one lonely button is never left on a row of its own. */
function rowsOf<T>(options: Option<T>[], columns = options.length) {
  const n = options.length;
  let across = Math.max(1, columns);
  if (n > across && n % across === 1) {
    if (across > 2 && n % (across - 1) !== 1) across -= 1;
    else if (across < 3 && options.every((option) => option.label.length <= 16)) across += 1;
  }
  return Array.from({ length: Math.ceil(n / across) }, (_, i) => options.slice(i * across, (i + 1) * across));
}

/** A row that opens something: a picture, what it is, how it stands now. */
export function ActionRow({ art, title, hint, onPress }: { art: AppIconName; title: string; hint: string; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityLabel={`${title}. ${hint}`} onPress={onPress} style={styles.action}>
      <StoryIcon name={art} size={34} />
      <View style={styles.flex}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {hint}
        </ThemedText>
      </View>
      <AppIcon name="chevron-forward" size={18} color={Colors.light.textSecondary} />
    </AnimatedPressable>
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
      <View style={[styles.switch, value && styles.switchOn]}>
        <Animated.View layout={LinearTransition.duration(160)} style={[styles.knob, value ? styles.knobOn : styles.knobOff]} />
      </View>
    </Pressable>
  );
}

const INK = ['#B4BBB7', '#868E8A', '#5A625E', '#303633', '#000000'];

/** Five steps from lighter to darker, each shown as the ink it gives. */
export function LevelPicker({ value, onChange }: { value: number; onChange: (value: 1 | 2 | 3 | 4 | 5) => void }) {
  return (
    <View style={styles.choice}>
      <View style={styles.levelRow} accessibilityRole="radiogroup" accessibilityLabel={`Contrast ${value} of 5`}>
        {([1, 2, 3, 4, 5] as const).map((level) => (
          <AnimatedPressable
            key={level}
            accessibilityRole="radio"
            accessibilityState={{ selected: level === value }}
            accessibilityLabel={`Contrast ${level} of 5`}
            onPress={() => onChange(level)}
            style={[styles.level, level === value && styles.cardOn]}>
            <ThemedText style={[styles.sample, { color: INK[level - 1] }]}>Aa</ThemedText>
          </AnimatedPressable>
        ))}
      </View>
      <View style={styles.levelEnds}>
        <ThemedText type="caption" themeColor="textSecondary">
          Lighter
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          Darker
        </ThemedText>
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  group: {
    gap: 8,
  },
  choice: {
    gap: 8,
  },
  track: {
    gap: 4,
    padding: 4,
    borderRadius: 16,
    backgroundColor: Colors.light.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  row: {
    flexDirection: 'row',
    gap: 4,
  },
  cards: {
    gap: 10,
  },
  cardRow: {
    gap: 10,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentSmall: {
    paddingHorizontal: 0,
  },
  segmentOn: {
    backgroundColor: Colors.light.primarySolid,
    boxShadow: '0 2px 6px rgba(0, 60, 27, 0.25)',
  },
  card: {
    flex: 1,
    minHeight: 68,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 16,
    backgroundColor: Colors.light.surface,
    borderWidth: 2,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cardTall: {
    minHeight: 88,
  },
  cardOn: {
    borderColor: Colors.light.primarySolid,
    boxShadow: '0 4px 12px rgba(0, 60, 27, 0.12)',
  },
  cardLabelOn: {
    color: Colors.light.primaryDark,
  },
  tick: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.light.primarySolid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: {
    textAlign: 'center',
  },
  action: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: Colors.light.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  onInk: {
    color: Colors.light.onPrimary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: 26,
    backgroundColor: Colors.light.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    minWidth: 48,
    paddingHorizontal: 6,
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
  switch: {
    width: 52,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.borderStrong,
    padding: 3,
    flexDirection: 'row',
  },
  switchOn: {
    backgroundColor: Colors.light.primarySolid,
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
  levelRow: {
    flexDirection: 'row',
    gap: 8,
  },
  level: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    backgroundColor: Colors.light.paper,
    borderWidth: 2,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sample: {
    fontFamily: BrandFonts.bold,
    fontSize: 20,
    lineHeight: 26,
  },
  levelEnds: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
