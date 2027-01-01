import { useEffect, useRef, useState } from 'react';
import { Keyboard, StyleSheet, Text } from 'react-native';
import { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedPressable } from '@/components/animated-pressable';
import { BrandFonts, Colors, Radius, themedStyles } from '@/constants/theme';
import type { ButtonEmphasis, AlertButtonStyle } from '@/lib/dialog-types';
import { useUiPrefs } from '@/lib/ui-prefs';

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

/** Only the fade: the card itself opens from its top edge (poster.tsx). */
export function useCardStyle(progress: SharedValue<number>) {
  return useAnimatedStyle(() => ({
    opacity: progress.value,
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

// ---- buttons -----------------------------------------------------------------------------------

export function DialogButton({
  label,
  emphasis,
  style,
  onPress,
  fill = true,
  on,
}: {
  label: string;
  emphasis: ButtonEmphasis;
  style: AlertButtonStyle;
  onPress: () => void;
  /** Takes the row's width (flex 1) instead of sizing to its text. */
  fill?: boolean;
  /** On a coloured card: the card's colour and its ink. Left out on a white sheet. */
  on?: { card: string; ink: string };
}) {
  const filled = emphasis === 'primary';
  const danger = style === 'destructive';
  const ink = on?.ink ?? Colors.light.text;
  // On green and red the main button is white; on the black card it is the card turned inside out, or red to delete.
  const fillColor = danger ? '#D63A2B' : on && on.ink !== '#FFFFFF' && on.card !== '#00B451' ? on.ink : '#FFFFFF';
  const color = filled ? (fillColor === '#FFFFFF' ? '#111513' : '#FFFFFF') : danger && !on ? Colors.light.danger : ink;
  return (
    <AnimatedPressable
      onPress={onPress}
      accessibilityLabel={label}
      style={[styles.button, fill && styles.buttonFill, filled ? { backgroundColor: fillColor } : [styles.buttonLine, { borderColor: ink }]]}>
      <Text maxFontSizeMultiplier={1.3} numberOfLines={2} style={[styles.buttonText, { color }]}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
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
    buttonLine: {
      borderWidth: 1.5,
    },
    buttonText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 16,
      lineHeight: 21,
      textAlign: 'center',
    },
  })
);

export const DIALOG_BACKDROP = 'rgba(0, 0, 0, 0.55)';
