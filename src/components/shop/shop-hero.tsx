import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInRight, FadeOutLeft, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { openProduct, ShopPhoto } from '@/components/shop/shop-ui';
import { findProduct, priceLabel } from '@/constants/store';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';
import { useUiPrefs } from '@/lib/ui-prefs';

const SLIDES = [
  { id: 'a4-lite', title: 'A4 prints, no ink', text: 'The slim printer this app is made for.' },
  { id: 'a4-rolls', title: 'Keep a spare roll', text: 'A4 rolls for your printer, two in a pack.' },
  { id: 'a4-sheets', title: '200 sheets ready', text: 'Joined A4 sheets for longer print runs.' },
  { id: 'minix', title: 'Small prints, big fun', text: 'Notes, photos and stickers from your pocket.' },
];
const EVERY_MS = 4200;
/** Goes round twice, then stays where it is until someone taps. */
const MOVES = SLIDES.length * 2;

export function ShopHero() {
  const { reduceMotion } = useUiPrefs();
  const [at, setAt] = useState(0);
  const [moves, setMoves] = useState(0);
  const slide = SLIDES[at];
  const product = findProduct(slide.id)!;

  useFocusEffect(
    useCallback(() => {
      if (reduceMotion || moves >= MOVES) return;
      const id = setTimeout(() => {
        setAt((value) => (value + 1) % SLIDES.length);
        setMoves((value) => value + 1);
      }, EVERY_MS);
      return () => clearTimeout(id);
    }, [moves, reduceMotion])
  );

  const pick = (index: number) => {
    setMoves(MOVES);
    setAt(index);
  };

  return (
    <View style={styles.card}>
      <AnimatedPressable accessibilityLabel={`${product.name}. ${slide.title}. ${priceLabel(product)}`} onPress={() => openProduct(product)} style={styles.slide}>
        <Animated.View key={`w${slide.id}`} entering={FadeIn.duration(320)} style={styles.words}>
          <Text maxFontSizeMultiplier={1.2} style={styles.title}>
            {slide.title}
          </Text>
          <Text maxFontSizeMultiplier={1.3} style={styles.text}>
            {slide.text}
          </Text>
          <View style={styles.button}>
            <Text maxFontSizeMultiplier={1.2} style={styles.buttonText}>
              {priceLabel(product)}
            </Text>
            <AppIcon name="arrow-forward" size={16} color="#00592B" />
          </View>
        </Animated.View>
        <View style={styles.plate}>
          <Animated.View key={slide.id} entering={reduceMotion ? undefined : FadeInRight.duration(380)} exiting={reduceMotion ? undefined : FadeOutLeft.duration(220)} style={styles.photo}>
            <ShopPhoto name={product.options[0].image} size="100%" />
          </Animated.View>
        </View>
      </AnimatedPressable>
      <View style={styles.dots}>
        {SLIDES.map((item, index) => (
          <AnimatedPressable key={item.id} accessibilityLabel={`Show ${item.title}`} hitSlop={12} onPress={() => pick(index)} style={[styles.dot, index === at && styles.dotOn]}>
            {null}
          </AnimatedPressable>
        ))}
      </View>
    </View>
  );
}

const STOPS: { icon: AppIconName; label: string }[] = [
  { icon: 'search', label: 'Pick it here' },
  { icon: 'cart', label: 'Pay on Amazon' },
  { icon: 'home-outline', label: 'Gets to you' },
];

/** How buying works, with a parcel that travels the line twice. */
export function OrderFlow() {
  const { reduceMotion } = useUiPrefs();
  const [width, setWidth] = useState(0);
  const at = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion || !width) return;
    at.set(0);
    const leg = (to: number) => withDelay(450, withTiming(to, { duration: 800, easing: Easing.inOut(Easing.cubic) }));
    at.set(withRepeat(withSequence(leg(0.5), leg(1)), 2, false));
    return () => cancelAnimation(at);
  }, [at, reduceMotion, width]);
  const parcel = useAnimatedStyle(() => ({ transform: [{ translateX: at.get() * width }] }));
  const filled = useAnimatedStyle(() => ({ transform: [{ scaleX: at.get() }] }));
  return (
    <View style={styles.flow} accessible accessibilityLabel="Pick it here, pay on Amazon, it gets to you">
      <View style={styles.line} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <Animated.View style={[styles.lineFill, filled]} />
      </View>
      <View style={styles.parcelRow} pointerEvents="none">
        <Animated.View style={[styles.parcel, parcel]} />
      </View>
      <View style={styles.stops}>
        {STOPS.map((stop) => (
          <View key={stop.label} style={styles.stop}>
            <View style={styles.stopIcon}>
              <AppIcon name={stop.icon} size={18} color={Colors.light.text} />
            </View>
            <Text maxFontSizeMultiplier={1.2} style={styles.stopText}>
              {stop.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: {
      borderRadius: 28,
      padding: 16,
      gap: 12,
      overflow: 'hidden',
      backgroundColor: '#0B7A3B',
      experimental_backgroundImage: 'radial-gradient(circle at 85% 0%, rgba(120, 255, 180, 0.28), transparent 55%), linear-gradient(160deg, #13924A 0%, #0B7A3B 45%, #00652D 100%)',
    },
    slide: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    words: { flex: 1, gap: 6 },
    title: { fontFamily: BrandFonts.bold, fontSize: 23, lineHeight: 28, letterSpacing: -0.5, color: '#FFFFFF' },
    text: { fontFamily: BrandFonts.medium, fontSize: 13.5, lineHeight: 19, color: 'rgba(255,255,255,0.84)' },
    button: { marginTop: 6, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#FFFFFF' },
    buttonText: { fontFamily: BrandFonts.bold, fontSize: 14.5, lineHeight: 19, color: '#00592B' },
    plate: { width: 146, aspectRatio: 1, borderRadius: 22, overflow: 'hidden', backgroundColor: '#FFFFFF' },
    photo: { position: 'absolute', top: 8, left: 8, right: 8, bottom: 8 },
    dots: { flexDirection: 'row', gap: 6 },
    dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.34)' },
    dotOn: { width: 22, backgroundColor: '#FFFFFF' },
    flow: { paddingVertical: 4 },
    // From the middle of the first stop to the middle of the last one.
    line: { position: 'absolute', top: 25, left: '16.66%', right: '16.66%', height: 2, borderRadius: 1, backgroundColor: Colors.light.borderStrong },
    lineFill: { height: 2, borderRadius: 1, backgroundColor: '#00B451', transformOrigin: 'left' },
    parcelRow: { position: 'absolute', top: 20, left: '16.66%', right: '16.66%', zIndex: 1 },
    parcel: { width: 12, height: 12, marginLeft: -6, borderRadius: 4, backgroundColor: '#00B451' },
    stops: { flexDirection: 'row' },
    stop: { flex: 1, alignItems: 'center', gap: 6 },
    stopIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border },
    stopText: { fontFamily: BrandFonts.semibold, fontSize: 12.5, lineHeight: 17, color: Colors.light.text },
  })
);
