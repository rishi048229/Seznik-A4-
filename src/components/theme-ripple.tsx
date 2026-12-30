import { useEffect, useRef, useState } from 'react';
import { Appearance, StyleSheet, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as SystemUI from 'expo-system-ui';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import {
  applyThemeMode,
  Brand,
  Colors,
  currentScheme,
  currentThemeMode,
  Glass,
  schemeFor,
  themedStyles,
  type Scheme,
} from '@/constants/theme';
import { saveThemeMode, type ThemeMode } from '@/lib/theme-store';
import { useUiPrefs } from '@/lib/ui-prefs';

/**
 * Switching light/dark: a circle in the new background colour grows from the finger, the screens
 * are rebuilt in the new colours underneath it, then the circle fades away.
 */

type Request = { mode: ThemeMode; x?: number; y?: number };

let host: ((request: Request) => void) | null = null;

/** Change the theme. Pass the tap position so the ripple starts under the finger. */
export function switchThemeMode(mode: ThemeMode, event?: GestureResponderEvent) {
  const request = { mode, x: event?.nativeEvent.pageX, y: event?.nativeEvent.pageY };
  if (host) {
    host(request);
  } else {
    saveThemeMode(mode);
    applyThemeMode(mode);
  }
}

const BACKGROUND: Record<Scheme, string> = { light: '#ECF0EE', dark: '#000000' };
const GROW_MS = 520;
const FADE_MS = 340;

type Ripple = { color: string; x: number; y: number; radius: number };

/** Mount once at the root. `onSwitch` rebuilds the screens (the root bumps a key). */
export function ThemeRippleHost({ onSwitch }: { onSwitch: () => void }) {
  const { width, height } = useWindowDimensions();
  const { reduceMotion } = useUiPrefs();
  const [ripple, setRipple] = useState<Ripple | null>(null);
  const grow = useSharedValue(0);
  const fade = useSharedValue(1);
  const busy = useRef(false);
  const pendingMode = useRef<ThemeMode>('system');

  const circle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ scale: grow.value }],
  }));

  function finishSwitch() {
    applyThemeMode(pendingMode.current);
    void SystemUI.setBackgroundColorAsync(BACKGROUND[currentScheme()]).catch(() => undefined);
    onSwitch();
    // Let the rebuilt screens draw, then lift the cover.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        fade.set(
          withTiming(0, { duration: FADE_MS, easing: Easing.out(Easing.quad) }, (finished) => {
            'worklet';
            if (finished) scheduleOnRN(clear);
          })
        );
      })
    );
  }

  function clear() {
    setRipple(null);
    busy.current = false;
  }

  function start(request: Request) {
    if (busy.current) return;
    saveThemeMode(request.mode);
    const next = schemeFor(request.mode);
    if (next === currentScheme()) {
      // Same colours (e.g. System while the phone is already in that mode): no ripple needed.
      applyThemeMode(request.mode);
      onSwitch();
      return;
    }
    busy.current = true;
    pendingMode.current = request.mode;
    if (reduceMotion) {
      finishSwitch();
      return;
    }
    const x = request.x ?? width / 2;
    const y = request.y ?? height / 2;
    const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 8;
    setRipple({ color: BACKGROUND[next], x, y, radius });
    fade.set(1);
    grow.set(0);
    grow.set(
      withTiming(1, { duration: GROW_MS, easing: Easing.bezier(0.33, 0, 0.15, 1) }, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(finishSwitch);
      })
    );
  }

  useEffect(() => {
    host = start;
    return () => {
      host = null;
    };
  });

  // In System mode, follow the phone when it changes between light and dark.
  useEffect(() => {
    const sub = Appearance.addChangeListener(() => {
      if (currentThemeMode() === 'system' && schemeFor('system') !== currentScheme()) {
        start({ mode: 'system' });
      }
    });
    return () => sub.remove();
  });

  if (!ripple) return null;
  const size = ripple.radius * 2;
  return (
    <View pointerEvents="auto" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          styles.circle,
          { width: size, height: size, borderRadius: ripple.radius, left: ripple.x - ripple.radius, top: ripple.y - ripple.radius, backgroundColor: ripple.color },
          circle,
        ]}
      />
    </View>
  );
}

const MODES: { mode: ThemeMode; label: string; icon: AppIconName }[] = [
  { mode: 'light', label: 'Light', icon: 'sunny' },
  { mode: 'dark', label: 'Dark', icon: 'moon' },
  { mode: 'system', label: 'Auto', icon: 'phone-portrait' },
];

/** Light / Dark / Auto, for the Me screen. */
export function ThemeSwitcher() {
  const active = currentThemeMode();
  return (
    <View accessibilityRole="radiogroup" style={switcher.row}>
      {MODES.map((item) => {
        const selected = item.mode === active;
        return (
          <AnimatedPressable
            key={item.mode}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`${item.label} theme`}
            onPress={(event) => switchThemeMode(item.mode, event)}
            style={[switcher.option, selected && switcher.optionOn]}>
            <AppIcon
              name={item.icon}
              size={20}
              color={selected ? Colors.light.onPrimary : Colors.light.text}
              accent={selected ? Colors.light.onPrimary : Colors.light.primaryInk}
            />
            <ThemedText type="smallBold" style={selected ? switcher.labelOn : undefined}>
              {item.label}
            </ThemedText>
          </AnimatedPressable>
        );
      })}
    </View>
  );
}

/** A round sun/moon button (Home header): flips between light and dark. */
export function ThemeToggleButton() {
  const dark = currentScheme() === 'dark';
  return (
    <AnimatedPressable
      accessibilityLabel={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      onPress={(event) => switchThemeMode(dark ? 'light' : 'dark', event)}
      style={switcher.round}>
      <AppIcon name={dark ? 'sunny' : 'moon'} size={20} color={Colors.light.text} accent={Brand.greenInk} />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  circle: { position: 'absolute' },
});

const switcher = themedStyles(() =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: 8 },
    option: {
      flex: 1,
      minHeight: 52,
      borderRadius: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    optionOn: { backgroundColor: Colors.light.primarySolid, borderColor: Colors.light.primarySolid },
    labelOn: { color: Colors.light.onPrimary },
    round: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Glass.fillStrong,
      borderWidth: 1,
      borderColor: Glass.solidBorder,
    },
  })
);
