import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Path, Svg } from 'react-native-svg';

import { SeznikPill } from '@/components/brand-logo';
import { Brand, currentScheme } from '@/constants/theme';
import { PILL_RATIO } from '@/lib/brand-paths';

/** Same size as the still logo on the system's own splash (app.json, expo-splash-screen imageWidth), so nothing jumps. */
const WIDTH = 188;
const HEIGHT = WIDTH / PILL_RATIO;
const CREST = 9;
const WAVE = WIDTH / 1.5;
const FILL_MS = 950;
const OUT_MS = 240;

/** A strip of ink with a wavy top, wide enough to slide by one wave and still cover the pill. */
const waveStrip = () => {
  let d = `M0 ${CREST}`;
  for (let i = 0; i < 3; i++) {
    const x = i * WAVE;
    d += `C${x + WAVE * 0.18} ${CREST * 0.1} ${x + WAVE * 0.32} ${CREST * 0.1} ${x + WAVE * 0.5} ${CREST}S${x + WAVE * 0.82} ${CREST * 1.9} ${x + WAVE} ${CREST}`;
  }
  return `${d}V${CREST * 2 + 1}H0Z`;
};
const WAVE_PATH = waveStrip();

/**
 * The opening: the Seznik A4 pill fills up with ink, then the app shows.
 * Only views are moved (no path is redrawn), so it stays smooth while the app is still starting.
 */
export function AnimatedSplashOverlay() {
  const still = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const ink = useSharedValue(0);
  const out = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;
    void SplashScreen.hideAsync().catch(() => undefined);
    const fill = still ? 0 : FILL_MS;
    ink.set(withDelay(still ? 0 : 120, withTiming(1, { duration: fill, easing: Easing.inOut(Easing.cubic) })));
    out.set(
      withDelay(
        fill + (still ? 350 : 330),
        withTiming(1, { duration: OUT_MS, easing: Easing.out(Easing.quad) }, (finished) => {
          'worklet';
          if (finished) scheduleOnRN(setVisible, false);
        })
      )
    );
    // If the animation is ever cut short, the app must still open.
    const safety = setTimeout(() => setVisible(false), fill + 1500);
    return () => clearTimeout(safety);
  }, [visible, still, ink, out]);

  const travel = HEIGHT + CREST * 2;
  const cover = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - ink.get()) * travel }] }));
  const counter = useAnimatedStyle(() => ({ transform: [{ translateY: -(1 - ink.get()) * travel }] }));
  const crest = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - ink.get()) * travel - CREST * 2 }, { translateX: -WAVE * ((ink.get() * 1.6) % 1) }] }));
  const edge = useAnimatedStyle(() => ({ opacity: interpolate(ink.get(), [0, 0.12], [0, 1], 'clamp') }));
  const overlay = useAnimatedStyle(() => ({ opacity: 1 - out.get() }));
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: 1 + out.get() * 0.06 }] }));

  if (!visible) return null;
  const dark = currentScheme() === 'dark';

  return (
    <Animated.View style={[styles.overlay, { backgroundColor: dark ? '#000000' : '#FFFFFF' }, overlay]} pointerEvents="none">
      <Animated.View style={[styles.pill, pop]}>
        <SeznikPill height={HEIGHT} fill="none" name={Brand.green} a4={dark ? '#FFFFFF' : '#393939'} />
        <View style={styles.clip}>
          <Animated.View style={[styles.cover, cover]}>
            <Animated.View style={counter}>
              <SeznikPill height={HEIGHT} />
            </Animated.View>
          </Animated.View>
          <Animated.View style={[styles.crest, crest]}>
            <Svg width={WAVE * 3} height={CREST * 2 + 1}>
              <Path d={WAVE_PATH} fill={Brand.green} />
            </Svg>
          </Animated.View>
        </View>
        <Animated.View style={[styles.edge, edge]} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  pill: { width: WIDTH, height: HEIGHT },
  clip: { ...StyleSheet.absoluteFill, borderRadius: HEIGHT / 2, overflow: 'hidden' },
  cover: { position: 'absolute', left: 0, top: 0, width: WIDTH, height: HEIGHT, overflow: 'hidden' },
  crest: { position: 'absolute', left: 0, top: 0 },
  edge: { ...StyleSheet.absoluteFill, borderRadius: HEIGHT / 2, borderWidth: 1.6, borderColor: Brand.green },
});
