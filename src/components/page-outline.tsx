import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { Colors, themedStyles } from '@/constants/theme';
import { useUiPrefs } from '@/lib/ui-prefs';
import { waitPage } from '@/lib/wait-tips';

import { WaitTips } from './wait-tips';

/** Shown while a page opens: its outline with a green print line passing over it. `path` picks what the tips are about. */
export function PageOutline({ path, sheet = false }: { path: string; sheet?: boolean }) {
  const { reduceMotion } = useUiPrefs();
  const [height, setHeight] = useState(0);
  const run = useSharedValue(0);
  useEffect(() => {
    if (!reduceMotion) run.set(withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(run);
  }, [reduceMotion, run]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: run.value * Math.max(0, height - 3) }] }));
  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityLabel="Opening">
      <WaitTips tips={waitPage(path).tips} ink={Colors.light.text} />
      <View style={styles.shape} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
        {sheet ? <View style={[styles.bone, styles.sheet]} /> : [0, 1, 2, 3, 4].map((i) => <View key={i} style={[styles.bone, styles.row]} />)}
        {reduceMotion ? null : <Animated.View style={[styles.line, line]} />}
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { alignSelf: 'stretch', gap: 14 },
    shape: { gap: 12, overflow: 'hidden' },
    bone: { backgroundColor: Colors.light.border, borderRadius: 14 },
    row: { height: 64 },
    sheet: { alignSelf: 'center', width: '78%', aspectRatio: 210 / 297, borderRadius: 6 },
    line: { position: 'absolute', left: 0, right: 0, top: 0, height: 3, backgroundColor: '#00B451' },
  })
);
