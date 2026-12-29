import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Spacing } from '@/constants/theme';

/**
 * The tattoo studio's own look: deep ink black, stencil purple and a warm ink red, the same in light and
 * dark mode (a studio tool, like a dark-room). Shared by every screen under app/tattoo.
 */
export const Ink = {
  bg: '#0E0F12',
  card: '#17181D',
  raised: '#202229',
  line: 'rgba(255,255,255,0.09)',
  text: '#F4F1EC',
  sub: '#A9A49C',
  purple: '#9C8CFF',
  purpleSoft: 'rgba(156,140,255,0.16)',
  red: '#FF6B4A',
  redSoft: 'rgba(255,107,74,0.14)',
  green: '#4FD98A',
} as const;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** A rose drawn by a needle: the line draws itself, pauses, and draws again. */
const ROSE =
  'M60 70 C 40 60, 38 36, 58 30 C 76 25, 88 40, 80 54 C 74 64, 60 62, 60 52 C 60 44, 70 42, 72 48 M60 70 C 66 84, 64 100, 58 116 M60 92 C 48 86, 36 90, 32 100 C 44 102, 54 98, 60 92 M60 100 C 72 94, 86 98, 90 108 C 78 110, 66 106, 60 100';
const ROSE_LENGTH = 520;

export function NeedleArt({ size = 120 }: { size?: number }) {
  const reduce = useReducedMotion();
  const draw = useSharedValue(reduce ? 0 : ROSE_LENGTH);
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    draw.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 2600, easing: Easing.inOut(Easing.cubic) }),
        withDelay(1400, withTiming(0, { duration: 1 })),
        withTiming(ROSE_LENGTH, { duration: 700, easing: Easing.in(Easing.quad) })
      ),
      -1
    );
    pulse.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [draw, pulse, reduce]);

  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: draw.value }));
  const dotProps = useAnimatedProps(() => ({ r: 3 + pulse.value * 2.5, opacity: 0.55 + pulse.value * 0.45 }));

  return (
    <Svg width={size} height={size} viewBox="0 0 120 130" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={ROSE} stroke={Ink.purpleSoft} strokeWidth={6} fill="none" strokeLinecap="round" />
      <AnimatedPath d={ROSE} stroke={Ink.purple} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeDasharray={ROSE_LENGTH} animatedProps={lineProps} />
      <AnimatedCircle cx={60} cy={70} fill={Ink.red} animatedProps={dotProps} />
    </Svg>
  );
}

/** Dark hero card at the top of the studio screens. */
export function InkHero({ eyebrow, title, body, right, children }: { eyebrow: string; title: string; body?: string; right?: ReactNode; children?: ReactNode }) {
  return (
    <View style={styles.hero}>
      <View style={styles.heroRow}>
        <View style={styles.flex}>
          <ThemedText type="label" style={styles.eyebrow}>
            {eyebrow}
          </ThemedText>
          <ThemedText type="title" style={styles.heroTitle} accessibilityRole="header">
            {title}
          </ThemedText>
          {body ? (
            <ThemedText type="small" style={styles.sub}>
              {body}
            </ThemedText>
          ) : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

/** A tool tile on the dark studio grid; the light behind its icon comes up once. */
export function InkTool({
  icon,
  title,
  hint,
  tone = 'purple',
  onPress,
  index = 0,
}: {
  icon: AppIconName;
  title: string;
  hint: string;
  tone?: 'purple' | 'red' | 'green';
  onPress: () => void;
  index?: number;
}) {
  const reduce = useReducedMotion();
  const glow = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    glow.value = withDelay(index * 60, withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }));
  }, [glow, index, reduce]);
  const halo = useAnimatedStyle(() => ({ opacity: 0.35 + glow.value * 0.65, transform: [{ scale: 0.92 + glow.value * 0.12 }] }));
  const color = tone === 'red' ? Ink.red : tone === 'green' ? Ink.green : Ink.purple;
  const soft = tone === 'red' ? Ink.redSoft : tone === 'green' ? 'rgba(79,217,138,0.14)' : Ink.purpleSoft;
  return (
    <AnimatedPressable accessibilityLabel={`${title}. ${hint}`} onPress={onPress} style={styles.tool}>
      <View style={styles.toolIcon}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.toolHalo, { backgroundColor: soft }, halo]} />
        <AppIcon name={icon} size={24} color={color} accent={color} />
      </View>
      <ThemedText type="smallBold" style={styles.text}>
        {title}
      </ThemedText>
      <ThemedText type="caption" style={styles.sub} numberOfLines={2}>
        {hint}
      </ThemedText>
    </AnimatedPressable>
  );
}

/** A dark section card. */
export function InkCard({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function InkTitle({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="label" style={styles.sectionTitle}>
      {children}
    </ThemedText>
  );
}

/** Pill-shaped choice (placements, sizes, presets) on the dark cards. */
export function InkChip({ label, hint, selected, onPress }: { label: string; hint?: string; selected?: boolean; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityLabel={hint ? `${label}, ${hint}` : label} accessibilityState={{ selected: Boolean(selected) }} onPress={onPress} style={[styles.chip, selected && styles.chipOn]}>
      <ThemedText type="smallBold" style={selected ? styles.chipTextOn : styles.text}>
        {label}
      </ThemedText>
      {hint ? (
        <ThemedText type="caption" style={selected ? styles.chipTextOn : styles.sub}>
          {hint}
        </ThemedText>
      ) : null}
    </AnimatedPressable>
  );
}

export const inkStyles = StyleSheet.create({
  text: { color: Ink.text },
  sub: { color: Ink.sub },
  input: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: Ink.raised,
    borderWidth: 1,
    borderColor: Ink.line,
    color: Ink.text,
    fontFamily: BrandFonts.medium,
    fontSize: 16,
  },
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    borderRadius: 28,
    backgroundColor: Ink.bg,
    padding: Spacing.four,
    gap: Spacing.three,
    borderWidth: 1,
    borderColor: Ink.line,
    overflow: 'hidden',
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  eyebrow: { color: Ink.purple },
  heroTitle: { color: Ink.text, fontSize: 28, lineHeight: 34, marginTop: 4, marginBottom: 6 },
  text: { color: Ink.text },
  sub: { color: Ink.sub },
  tool: {
    flex: 1,
    minHeight: 128,
    borderRadius: 22,
    backgroundColor: Ink.card,
    borderWidth: 1,
    borderColor: Ink.line,
    padding: Spacing.three,
    gap: 4,
  },
  toolIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  toolHalo: { borderRadius: 16 },
  card: {
    borderRadius: 24,
    backgroundColor: Ink.card,
    borderWidth: 1,
    borderColor: Ink.line,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  sectionTitle: { color: Ink.sub, marginTop: Spacing.two },
  chip: {
    minHeight: 48,
    minWidth: 64,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: Ink.raised,
    borderWidth: 1,
    borderColor: Ink.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: Ink.green, borderColor: Ink.green },
  chipTextOn: { color: '#0E0F12' },
});
