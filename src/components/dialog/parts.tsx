import { useEffect, useRef, useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { AnimatedPressable } from '@/components/animated-pressable';
import { BrandFonts, byScheme, Colors, Glass, Gradients, Radius, themedStyles } from '@/constants/theme';
import type { ButtonEmphasis, DialogTone, AlertButtonStyle } from '@/lib/dialog-types';
import { useUiPrefs } from '@/lib/ui-prefs';

type IconName = AppIconName;

export const ENTER_MS = 190;
export const EXIT_MS = 140;

// ---- animation ---------------------------------------------------------------------------------

/** Runs `done` on the JS thread once an animation has really finished (not when it was interrupted). */
function whenFinished(finished: boolean | undefined, done: () => void) {
  'worklet';
  if (finished) scheduleOnRN(done);
}

/**
 * Keeps drawing the last value while it animates out. `progress` goes 0 -> 1 on show and 1 -> 0 on
 * hide; `shown` is what to draw (null once the exit is over).
 */
export function useRetained<T>(value: T | null): { shown: T | null; progress: SharedValue<number> } {
  const { reduceMotion } = useUiPrefs();
  const [shown, setShown] = useState<T | null>(value);
  const progress = useSharedValue(value === null ? 0 : 1);
  const current = useRef<T | null>(value);

  // A new value is drawn straight away (this is "adjusting state while rendering", not an effect).
  if (value !== null && value !== shown) setShown(value);

  useEffect(() => {
    current.current = value;
    const clear = () => {
      if (current.current === null) setShown(null);
    };
    if (value !== null) {
      progress.set(withTiming(1, { duration: reduceMotion ? 0 : ENTER_MS, easing: Easing.out(Easing.cubic) }));
    } else {
      progress.set(
        withTiming(0, { duration: reduceMotion ? 0 : EXIT_MS, easing: Easing.in(Easing.quad) }, (finished) => {
          'worklet';
          whenFinished(finished, clear);
        })
      );
    }
  }, [value, reduceMotion, progress]);

  return { shown, progress };
}

export function useFadeStyle(progress: SharedValue<number>) {
  return useAnimatedStyle(() => ({ opacity: progress.value }));
}

/** Card pops up a little: fades in while rising 14 px and growing from 96 %. No overshoot. */
export function useCardStyle(progress: SharedValue<number>) {
  return useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 14 }, { scale: 0.96 + 0.04 * progress.value }],
  }));
}

/** Bottom sheets slide up from below. */
export function useSheetStyle(progress: SharedValue<number>) {
  return useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.value * 1.6),
    transform: [{ translateY: (1 - progress.value) * 56 }],
  }));
}

/** How tall the keyboard is right now (the window does not resize for it, see components/screen.tsx). */
export function useKeyboardHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => setHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

// ---- tone icon ---------------------------------------------------------------------------------

function toneLook(tone: DialogTone, failure: boolean): { icon: IconName; bg: string; fg: string } {
  if (failure) return { icon: 'close-circle', bg: byScheme('#FBE6E1', '#3A1F1A'), fg: Colors.light.danger };
  switch (tone) {
    case 'danger':
      return { icon: 'warning', bg: byScheme('#FBE6E1', '#3A1F1A'), fg: Colors.light.danger };
    case 'warning':
      return { icon: 'alert-circle', bg: Colors.light.accentSoft, fg: byScheme('#B3441F', '#FFB7A4') };
    case 'success':
      return { icon: 'checkmark-circle', bg: Glass.greenFill, fg: Colors.light.primaryInk };
    case 'question':
      return { icon: 'help-circle', bg: Colors.light.backgroundElement, fg: Colors.light.primaryInk };
    default:
      return { icon: 'information-circle', bg: Colors.light.backgroundElement, fg: Colors.light.primaryInk };
  }
}

export function toneColor(tone: DialogTone): string {
  return toneLook(tone, false).fg;
}

export function ToneIcon({ tone, failure = false, size = 56 }: { tone: DialogTone; failure?: boolean; size?: number }) {
  const look = toneLook(tone, failure);
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.toneCircle, { width: size, height: size, borderRadius: size / 2, backgroundColor: look.bg }]}>
      <AppIcon name={look.icon} size={Math.round(size * 0.55)} color={look.fg} />
    </View>
  );
}

// ---- buttons -----------------------------------------------------------------------------------

export function DialogButton({
  label,
  emphasis,
  style,
  onPress,
  fill = true,
  align = 'center',
}: {
  label: string;
  emphasis: ButtonEmphasis;
  style: AlertButtonStyle;
  onPress: () => void;
  /** Takes the row's width (flex 1) instead of sizing to its text. */
  fill?: boolean;
  align?: 'center' | 'left';
}) {
  const destructive = style === 'destructive';
  const filled = emphasis === 'primary';
  const color = filled
    ? destructive
      ? byScheme('#FFFFFF', '#2A0F0A')
      : Colors.light.onPrimary
    : destructive
      ? Colors.light.danger
      : emphasis === 'quiet'
        ? Colors.light.textSecondary
        : Colors.light.text;
  return (
    <AnimatedPressable
      onPress={onPress}
      accessibilityLabel={label}
      style={[
        styles.button,
        fill && styles.buttonFill,
        filled && (destructive ? styles.buttonDanger : styles.buttonPrimary),
        emphasis === 'secondary' && styles.buttonSecondary,
        emphasis === 'quiet' && styles.buttonQuiet,
        align === 'left' && styles.buttonLeft,
      ]}>
      <Text maxFontSizeMultiplier={1.3} numberOfLines={2} style={[styles.buttonText, { color }, align === 'left' && styles.buttonTextLeft]}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    toneCircle: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    button: {
      minHeight: 50,
      borderRadius: Radius.md,
      paddingHorizontal: 18,
      paddingVertical: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonFill: {
      flexGrow: 1,
      flexBasis: 0,
    },
    buttonPrimary: {
      backgroundColor: Colors.light.primarySolid,
      experimental_backgroundImage: Gradients.brand,
      boxShadow: '0 8px 20px rgba(0, 132, 59, 0.28)',
    },
    buttonDanger: {
      backgroundColor: Colors.light.danger,
      boxShadow: '0 8px 20px rgba(201, 61, 38, 0.26)',
    },
    buttonSecondary: {
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    buttonQuiet: {
      backgroundColor: 'transparent',
    },
    buttonLeft: {
      alignItems: 'flex-start',
    },
    buttonText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 16,
      lineHeight: 21,
      textAlign: 'center',
    },
    buttonTextLeft: {
      textAlign: 'left',
    },
  })
);

export const DIALOG_BACKDROP = 'rgba(0, 0, 0, 0.6)';
