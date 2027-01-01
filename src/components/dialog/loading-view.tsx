import { useEffect } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BrandFonts, Colors, themedStyles } from '@/constants/theme';
import { dialogs } from '@/lib/dialog';
import type { LoadingState } from '@/lib/dialog-types';

import { DIALOG_BACKDROP, DialogButton, useCardStyle, useFadeStyle, useRetained } from './parts';
import { PrintingLines, Slip } from './slip';

/** Paper that keeps printing over a dimmed screen. It blocks taps; Back cancels it only when it has a Cancel button. */
export function LoadingLayer({ state }: { state: LoadingState | null }) {
  const { shown, progress } = useRetained(state);
  const fade = useFadeStyle(progress);
  const card = useCardStyle(progress);

  const cancellable = Boolean(state?.cancellable);
  const id = state?.id;
  useEffect(() => {
    if (!cancellable || id === undefined) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dialogs.cancelLoading(id);
      return true;
    });
    return () => sub.remove();
  }, [cancellable, id]);

  if (!shown) return null;
  return (
    <View style={styles.fill} pointerEvents={state ? 'auto' : 'none'}>
      <Animated.View style={[styles.backdrop, fade]} />
      <Animated.View style={[styles.card, card]} accessibilityRole="progressbar" accessibilityLiveRegion="polite" accessibilityLabel={shown.message}>
        <Slip label={shown.message} busy width={290}>
          <PrintingLines />
          <Text maxFontSizeMultiplier={1.3} style={styles.text}>
            {shown.message}
          </Text>
          {shown.cancellable ? <DialogButton label="Cancel" emphasis="secondary" style="cancel" fill={false} onPress={() => dialogs.cancelLoading(shown.id)} /> : null}
        </Slip>
      </Animated.View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    fill: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      zIndex: 1050,
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: DIALOG_BACKDROP,
    },
    card: {
      width: '100%',
      maxWidth: 290,
    },
    text: {
      fontFamily: BrandFonts.semibold,
      fontSize: 16,
      lineHeight: 22,
      color: Colors.light.text,
    },
  })
);
