import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandFonts, Colors, Glass, Radius, themedStyles } from '@/constants/theme';
import { dialogs } from '@/lib/dialog';
import type { DialogTone, ToastItem } from '@/lib/dialog-types';

import { toneColor, useRetained } from './parts';

const ICONS: Record<DialogTone, ComponentProps<typeof Ionicons>['name']> = {
  info: 'information-circle',
  success: 'checkmark-circle',
  warning: 'alert-circle',
  danger: 'close-circle',
  question: 'help-circle',
};

/** A short message at the bottom. It never blocks the screen; tap it to hide it. */
export function ToastLayer({ toast }: { toast: ToastItem | null }) {
  const { shown, progress } = useRetained(toast);
  const insets = useSafeAreaInsets();
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 18 }],
  }));
  if (!shown) return null;

  const tone = shown.tone;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 96 }]}>
      <Animated.View style={animated}>
        <Pressable
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          accessibilityLabel={shown.message}
          onPress={() => dialogs.dismissToast(shown.id)}
          style={styles.toast}>
          <Ionicons name={ICONS[tone]} size={22} color={toneColor(tone)} />
          <Text maxFontSizeMultiplier={1.3} numberOfLines={3} style={styles.text}>
            {shown.message}
          </Text>
          {shown.action ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => {
                const action = shown.action;
                dialogs.dismissToast(shown.id);
                action?.onPress();
              }}>
              <Text maxFontSizeMultiplier={1.3} style={styles.action}>
                {shown.action.label}
              </Text>
            </Pressable>
          ) : null}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      alignItems: 'center',
      paddingHorizontal: 16,
      zIndex: 1100,
    },
    toast: {
      maxWidth: 440,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: Radius.lg,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Glass.solidBorder,
      boxShadow: Glass.shadowStrong,
    },
    text: {
      flexShrink: 1,
      fontFamily: BrandFonts.semibold,
      fontSize: 15,
      lineHeight: 20,
      color: Colors.light.text,
    },
    action: {
      fontFamily: BrandFonts.bold,
      fontSize: 15,
      color: Colors.light.primaryDark,
      paddingLeft: 6,
    },
  })
);
