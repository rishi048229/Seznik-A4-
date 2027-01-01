import { Image } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { Image as Photo, StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { BrandFonts, byScheme, themedStyles } from '@/constants/theme';
import { ART, ART_MS, POSTER, PRINT_SCENE, titleSize, type ArtName, type ArtStroke, type PosterColor, type PosterScene } from '@/lib/dialog-art';
import { useLastPrinter } from '@/lib/printer/last-printer';
import { printerPhoto } from '@/lib/printer/models';
import { useUiPrefs } from '@/lib/ui-prefs';

/** The card's colour and the colour of everything written on it. */
export function posterColors(color: PosterColor): { card: string; ink: string } {
  if (color === 'green') return { card: '#00B451', ink: '#04170C' };
  if (color === 'red') return { card: '#C93325', ink: '#FFFFFF' };
  return { card: byScheme('#111513', '#F4F6F5'), ink: byScheme('#FFFFFF', '#111513') };
}

/** One flat card that opens from its top edge, like a page being rolled down. */
export function Poster({ color, label, width = 380, scene = null, test = false, children }: { color: PosterColor; label: string; width?: number; scene?: PosterScene | null; test?: boolean; children: ReactNode }) {
  const { reduceMotion } = useUiPrefs();
  const [height, setHeight] = useState(0);
  const open = useSharedValue(reduceMotion ? 1 : 0);
  const ready = height > 0;
  useEffect(() => {
    if (ready) open.set(withTiming(1, { duration: reduceMotion ? 0 : POSTER.openMs, easing: Easing.bezier(0.2, 0.9, 0.25, 1) }));
  }, [open, ready, reduceMotion]);
  // The outer box moves down while the inner one moves up by the same amount: the card stays still and is uncovered.
  const outer = useAnimatedStyle(() => ({ opacity: height > 0 ? 1 : 0, transform: [{ translateY: (open.value - 1) * height }] }));
  const inner = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - open.value) * height }] }));
  return (
    <Animated.View style={[styles.card, { maxWidth: width }, outer]} accessibilityViewIsModal accessibilityLabel={label}>
      <Animated.View style={[{ backgroundColor: posterColors(color).card }, inner]} onLayout={(event) => setHeight(Math.round(event.nativeEvent.layout.height))}>
        {scene ? <PrintScene scene={scene} test={test} light={color === 'black'} /> : null}
        <View style={styles.body}>{children}</View>
      </Animated.View>
    </Animated.View>
  );
}

/** Words come up a moment after the card. */
export function Rise({ children, late = false }: { children: ReactNode; late?: boolean }) {
  const { reduceMotion } = useUiPrefs();
  const up = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    up.set(reduceMotion ? 1 : withDelay(POSTER.wordsDelay + (late ? 60 : 0), withTiming(1, { duration: POSTER.wordsMs, easing: Easing.bezier(0.2, 0.9, 0.25, 1) })));
  }, [late, reduceMotion, up]);
  const style = useAnimatedStyle(() => ({ opacity: up.value, transform: [{ translateY: (1 - up.value) * 24 }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

export function PosterTitle({ text, color, size }: { text: string; color: PosterColor; size?: number }) {
  const fontSize = size ?? titleSize(text);
  return (
    <Text
      accessibilityRole="header"
      accessibilityLiveRegion="assertive"
      maxFontSizeMultiplier={1.15}
      style={[styles.title, { color: posterColors(color).ink, fontSize, lineHeight: Math.round(fontSize * 1.06), letterSpacing: -fontSize * 0.03 }]}>
      {text}
    </Text>
  );
}

const PAGES = {
  bill: require('../../../assets/images/print/page-bill.webp'),
  test: require('../../../assets/images/print/page-test.webp'),
};

/** The person's own printer with a real page coming out of its slot. */
function PrintScene({ scene, test, light }: { scene: PosterScene; test: boolean; light: boolean }) {
  const { reduceMotion } = useUiPrefs();
  const family = useLastPrinter()?.family === 'a4-hd' ? 'a4-hd' : 'a4-lite';
  const model = PRINT_SCENE.models[family];
  const printer = { width: PRINT_SCENE.printer, height: PRINT_SCENE.printer / model.aspect };
  const page = { width: Math.round(printer.width * (model.x1 - model.x0)), height: Math.round(printer.width * (model.x1 - model.x0) * 1.414) };
  const slot = PRINT_SCENE.top + printer.height * model.y;
  const rest = scene === 'stuck' ? 0.4 : 1;
  const feed = useSharedValue(reduceMotion ? rest : 0);
  const tilt = useSharedValue(reduceMotion && scene === 'stuck' ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      feed.set(rest);
      return;
    }
    if (scene === 'printing') {
      feed.set(withRepeat(withTiming(1, { duration: POSTER.loopMs, easing: Easing.linear }), -1));
    } else if (scene === 'printed') {
      feed.set(withDelay(POSTER.feedDelay, withTiming(1, { duration: POSTER.feedMs, easing: Easing.bezier(0.35, 0.35, 0.45, 1) })));
    } else {
      const step = (to: number, duration: number) => withTiming(to, { duration, easing: Easing.inOut(Easing.quad) });
      feed.set(withDelay(POSTER.feedDelay, withSequence(withTiming(0.42, { duration: 950, easing: Easing.linear }), step(0.385, 110), step(0.425, 130), step(0.39, 110), step(rest, 120))));
      tilt.set(withDelay(POSTER.feedDelay + 950, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })));
    }
    return () => {
      cancelAnimation(feed);
      cancelAnimation(tilt);
    };
  }, [feed, reduceMotion, rest, scene, tilt]);

  const moving = useAnimatedStyle(() => ({ transform: [{ translateY: (feed.value - 1) * page.height }, { rotate: `${tilt.value * 2.2}deg` }] }));
  // Never longer than the paper that is out.
  const loop = scene === 'printing';
  const shadeHeight = scene === 'stuck' ? 26 : 70;
  const shading = useAnimatedStyle(() => ({ transform: [{ scaleY: loop ? 1 : Math.min(1, (feed.value * page.height) / shadeHeight) }] }));
  const picture = <Image source={test ? PAGES.test : PAGES.bill} style={{ width: page.width, height: page.height, backgroundColor: '#FFFFFF' }} contentFit="fill" />;
  return (
    <View style={[styles.scene, light && styles.sceneLight]} accessible={false} importantForAccessibility="no-hide-descendants">
      <Photo source={printerPhoto(family)!} style={[printer, { marginTop: PRINT_SCENE.top }]} resizeMode="contain" />
      <View style={[styles.mouth, { top: slot, width: page.width + 12 }]}>
        <Animated.View style={[styles.sheet, moving]}>
          {picture}
          {scene === 'printing' ? <View style={{ position: 'absolute', top: page.height }}>{picture}</View> : null}
        </Animated.View>
        <Animated.View style={[styles.shade, shading]}>
          <PaperShade width={page.width} height={shadeHeight} />
        </Animated.View>
      </View>
    </View>
  );
}

/** The curve of the paper as it leaves the slot: dark under the lip, then a soft light, then flat. */
function PaperShade({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="curl" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000000" stopOpacity={0.42} />
          <Stop offset="0.16" stopColor="#000000" stopOpacity={0.12} />
          <Stop offset="0.45" stopColor="#000000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width={width} height={height} fill="url(#curl)" />
    </Svg>
  );
}

// ---- busy --------------------------------------------------------------------------------------

const LINES = [0.92, 0.7, 0.84, 0.5, 0.92, 0.7, 0.84, 0.5];
const LINE_STEP = 15;

/** Lines of print running down while something is being prepared. */
export function PrintingLines({ ink }: { ink: string }) {
  const { reduceMotion } = useUiPrefs();
  const run = useSharedValue(0);
  useEffect(() => {
    if (!reduceMotion) run.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1));
  }, [reduceMotion, run]);
  const moving = useAnimatedStyle(() => ({ transform: [{ translateY: (run.value - 1) * LINE_STEP * 4 }] }));
  return (
    <View style={styles.lines} accessible={false}>
      <Animated.View style={moving}>
        {LINES.map((share, i) => (
          <View key={i} style={[styles.line, { width: `${share * 100}%`, backgroundColor: i % 4 === 0 ? '#00B451' : ink, opacity: i % 4 === 0 ? 1 : 0.28 }]} />
        ))}
      </Animated.View>
    </View>
  );
}

// ---- the small drawing on a toast --------------------------------------------------------------

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** One stroke that draws itself while `draw` passes its share of 0..1. */
function Stroke({ stroke, color, draw, from, to }: { stroke: ArtStroke; color: string; draw: SharedValue<number>; from: number; to: number }) {
  const { len } = stroke;
  const animatedProps = useAnimatedProps(() => {
    const part = Math.min(1, Math.max(0, (draw.value - from) / (to - from)));
    return { strokeDashoffset: len * (1 - part), strokeOpacity: part > 0 ? 1 : 0 };
  });
  return <AnimatedPath animatedProps={animatedProps} d={stroke.d} stroke={color} strokeWidth={3} strokeDasharray={[len, len]} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
}

export function InkArt({ art, size, ink, accent }: { art: ArtName; size: number; ink: string; accent: string }) {
  const { reduceMotion } = useUiPrefs();
  const draw = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    draw.set(reduceMotion ? 1 : withDelay(60, withTiming(1, { duration: ART_MS, easing: Easing.inOut(Easing.quad) })));
  }, [draw, reduceMotion]);
  const strokes = ART[art];
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        {strokes.map((stroke, i) => (
          <Stroke key={stroke.d} stroke={stroke} color={stroke.accent ? accent : ink} draw={draw} from={i / strokes.length} to={(i + 1) / strokes.length} />
        ))}
      </Svg>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { width: '100%', borderRadius: 22, overflow: 'hidden' },
    body: { paddingHorizontal: 22, paddingTop: 24, paddingBottom: 18, gap: 14 },
    title: { fontFamily: BrandFonts.black },
    scene: { height: PRINT_SCENE.height, alignItems: 'center', overflow: 'hidden' },
    sceneLight: { backgroundColor: '#CDD5D0' },
    mouth: { position: 'absolute', bottom: 0, alignItems: 'center', overflow: 'hidden' },
    sheet: { transformOrigin: 'top' },
    shade: { position: 'absolute', top: 0, transformOrigin: 'top' },
    lines: { height: LINE_STEP * 4 - 9, overflow: 'hidden' },
    line: { height: 6, borderRadius: 3, marginBottom: LINE_STEP - 6 },
  })
);
