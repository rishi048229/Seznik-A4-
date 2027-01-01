import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandFonts, byScheme, themedStyles } from '@/constants/theme';
import { dialogs } from '@/lib/dialog';
import { TOAST_ART } from '@/lib/dialog-art';
import type { ToastItem } from '@/lib/dialog-types';

import { useRetained } from './parts';
import { SlipArt } from './slip';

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
          <SlipArt key={shown.id} art={TOAST_ART[tone]} size={22} delay={60} ink="#FFFFFF" accent={tone === 'danger' || tone === 'warning' ? '#FF8A70' : '#00D060'} />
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
      borderRadius: 16,
      backgroundColor: byScheme('#161A18', '#2C302E'),
    },
    text: {
      flexShrink: 1,
      fontFamily: BrandFonts.semibold,
      fontSize: 15,
      lineHeight: 20,
      color: '#FFFFFF',
    },
    action: {
      fontFamily: BrandFonts.bold,
      fontSize: 15,
      color: '#00D060',
      paddingLeft: 6,
    },
  })
);
