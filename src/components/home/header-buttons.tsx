import { type Href, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';
import { usePaperReminder } from '@/lib/paper-reminder';
import { isDue } from '@/lib/paper-reminder-core';
import { useUiPrefs } from '@/lib/ui-prefs';

export type CloudState = 'free' | 'busy' | 'ok' | 'waiting' | 'problem';

const CLOUD: Record<Exclude<CloudState, 'free'>, { icon: AppIconName; dot: string }> = {
  busy: { icon: 'cloud-upload', dot: '#00B451' },
  ok: { icon: 'cloud-done', dot: '#00B451' },
  waiting: { icon: 'cloud-offline', dot: '#F2A33A' },
  problem: { icon: 'cloud-offline', dot: '#E5484D' },
};

/** Plus: the live state of the cloud, and the way to the files. Free: the way to Plus. */
export function CloudButton({ state, line }: { state: CloudState; line: string }) {
  if (state === 'free') return <PlusButton />;
  const look = CLOUD[state];
  return (
    <AnimatedPressable accessibilityLabel={`Cloud files. ${line}`} onPress={() => router.push('/files' as Href)} style={styles.round}>
      {state === 'busy' ? <Turning /> : null}
      <AppIcon name={look.icon} size={22} color={Colors.light.text} />
      <Beat key={state} color={look.dot} />
    </AnimatedPressable>
  );
}

/** Goes round only while something is really being saved. */
function Turning() {
  const { reduceMotion } = useUiPrefs();
  const at = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    at.set(withRepeat(withTiming(360, { duration: 1000, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(at);
  }, [at, reduceMotion]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${at.get()}deg` }] }));
  return (
    <Animated.View style={[styles.ring, style]} pointerEvents="none">
      <Svg width={46} height={46}>
        <Circle cx={23} cy={23} r={21.5} stroke="#00B451" strokeWidth={2.5} strokeLinecap="round" fill="none" strokeDasharray="40 95" />
      </Svg>
    </Animated.View>
  );
}

/** The status dot: three soft beats when the state changes, then still. */
function Beat({ color }: { color: string }) {
  const { reduceMotion } = useUiPrefs();
  const at = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) return;
    at.set(withRepeat(withSequence(withTiming(1.5, { duration: 420 }), withTiming(1, { duration: 420 })), 3, false));
    return () => cancelAnimation(at);
  }, [at, reduceMotion]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: at.get() }] }));
  return <Animated.View pointerEvents="none" style={[styles.dot, { backgroundColor: color }, style]} />;
}

/** One gleam runs over it when Home opens, and once more a little later. */
function PlusButton() {
  const { reduceMotion } = useUiPrefs();
  const at = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    at.set(withDelay(900, withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) }), withDelay(2600, withTiming(0, { duration: 0 }))), 2, false)));
    return () => cancelAnimation(at);
  }, [at, reduceMotion]);
  const gleam = useAnimatedStyle(() => ({ transform: [{ translateX: -40 + at.get() * 150 }, { rotate: '18deg' }] }));
  return (
    <AnimatedPressable accessibilityLabel="See what Professional adds" onPress={() => router.push('/plus' as Href)} style={styles.plus}>
      <Animated.View pointerEvents="none" style={[styles.gleam, gleam]} />
      <AppIcon name="sparkles" size={17} color={Colors.light.onPrimary} accent={Colors.light.onPrimary} />
      <Text maxFontSizeMultiplier={1.15} style={styles.plusText}>
        Pro
      </Text>
    </AnimatedPressable>
  );
}

/** The shop, with a dot when the paper reminder has come up. */
export function ShopButton() {
  const reminder = usePaperReminder();
  const [now] = useState(() => Date.now());
  const due = isDue(reminder, now);
  return (
    <AnimatedPressable accessibilityLabel={due ? 'Shop. Time to check your paper' : 'Shop paper and printers'} onPress={() => router.push('/store' as Href)} style={styles.round}>
      <AppIcon name="bag-handle" size={21} color={Colors.light.text} />
      {due ? <Beat color="#E5484D" /> : null}
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    round: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border },
    ring: { position: 'absolute', top: -1, left: -1, width: 46, height: 46 },
    dot: { position: 'absolute', top: 9, right: 8, width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: Colors.light.surface },
    plus: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 46, paddingHorizontal: 15, borderRadius: 23, overflow: 'hidden', backgroundColor: Colors.light.primarySolid },
    plusText: { fontFamily: BrandFonts.bold, fontSize: 14.5, lineHeight: 19, color: Colors.light.onPrimary },
    gleam: { position: 'absolute', top: -12, bottom: -12, left: 0, width: 18, backgroundColor: 'rgba(255,255,255,0.32)' },
  })
);
