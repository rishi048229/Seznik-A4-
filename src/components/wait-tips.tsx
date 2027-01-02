import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { BrandFonts } from '@/constants/theme';
import { useUiPrefs } from '@/lib/ui-prefs';
import { TIP_MS, type WaitTip } from '@/lib/wait-tips';

/** One thing people can do with the app, then the next one. Starts anywhere in the list, so short waits differ too. */
export function WaitTips({ tips, ink, line = false }: { tips: readonly WaitTip[]; ink: string; line?: boolean }) {
  const { reduceMotion } = useUiPrefs();
  const [at, setAt] = useState(() => Math.floor(Math.random() * tips.length));
  useEffect(() => {
    const timer = setInterval(() => setAt((n) => n + 1), TIP_MS);
    return () => clearInterval(timer);
  }, []);
  const tip = tips[at % tips.length];
  return (
    <View style={[styles.box, line && [styles.line, { borderTopColor: `${ink}38` }]]} accessible={false} importantForAccessibility="no-hide-descendants">
      <Animated.View key={at} entering={reduceMotion ? undefined : FadeInDown.duration(380)}>
        <Text maxFontSizeMultiplier={1.2} style={[styles.title, { color: ink }]}>{tip.title}</Text>
        <Text maxFontSizeMultiplier={1.2} style={[styles.text, { color: ink }]}>{tip.text}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Room for the longest tip, so that the card keeps its size.
  box: { minHeight: 68, overflow: 'hidden' },
  line: { minHeight: 82, paddingTop: 14, borderTopWidth: 1 },
  title: { fontFamily: BrandFonts.bold, fontSize: 16, lineHeight: 22 },
  text: { fontFamily: BrandFonts.medium, fontSize: 15, lineHeight: 21, opacity: 0.82 },
});
