import { type Href, router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Dimensions, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Defs, LinearGradient, RadialGradient, Rect, Stop, Svg } from 'react-native-svg';

import { AppIcon } from '@/components/app-icon';
import { SeznikMark } from '@/components/brand-logo';
import { ScreenErrorBoundary } from '@/components/screen-error-boundary';
import { BrandFonts, byScheme } from '@/constants/theme';
import { syncController } from '@/lib/sync/manager';
import { useUiPrefs } from '@/lib/ui-prefs';
import { DOC_RATIO, SceneDoc, type SceneDocKind } from './doc-art';
import { Plane, Seal, Stamp } from './marks';
import { sheetColors } from './scene-fields';

/*
 * The sign-in scene on the phone ("Stamped Stack", the same design as the website's auth pages):
 * a strip of real A4 documents drifting above a paper sheet that holds the form.
 *   - a SEZNIK seal thumps onto the sheet's corner on arrival and on every step,
 *   - busy: the documents gather into a pile behind the sheet; the button writes a signature (scene-fields),
 *   - error: the sheet shakes, the documents shudder, a red REJECTED stamp lands,
 *   - done 'sent': a SENT stamp; done 'signed': SIGNED IN, the sheet folds away and a paper plane flies off
 *     while the documents fan out.
 * Screens drive it with busy / error / done; it never touches the auth logic. Reduce motion (system or
 * Simple view) shows every state without movement.
 */

export type SceneDone = 'signed' | 'sent' | null;

/** How long the finishes take, so a screen can wait before moving on. */
export const SCENE_TIMING = { signed: 2400, sent: 1100, stillSigned: 700, stillSent: 450 } as const;

type Phase = 'idle' | 'gather' | 'fan' | 'shudder';

type DocDef = { kind: SceneDocKind; x: number; y: number; depth: number; rot: number; drift: [number, number, number]; dur: number };

const DOCS: DocDef[] = [
  { kind: 'worksheet', x: 0.27, y: 6, depth: 0.5, rot: -8, drift: [-4, 6, -1], dur: 10600 },
  { kind: 'certificate', x: -0.05, y: 14, depth: 0.78, rot: 13, drift: [5, 6, -1.2], dur: 9100 },
  { kind: 'label', x: 0.13, y: 22, depth: 0.72, rot: -12, drift: [-5, -6, 1.5], dur: 8800 },
  { kind: 'invoice', x: -0.3, y: 30, depth: 1, rot: -9, drift: [6, -7, 1.6], dur: 7500 },
  { kind: 'resume', x: 0.31, y: 34, depth: 1, rot: 8, drift: [-7, 7, -1.4], dur: 8200 },
  { kind: 'biodata', x: 0.44, y: 62, depth: 0.62, rot: 6, drift: [-4, 7, -1.1], dur: 10000 },
  { kind: 'idcard', x: -0.43, y: 70, depth: 0.9, rot: -6, drift: [6, 5, 1.2], dur: 7900 },
];

/** Where each document floats, piles up and fans out (plain numbers, worked out on the JS side). */
function docLayout(def: DocDef, i: number, width: number, top: number, sheetTop: number) {
  const base = Math.max(88, Math.min(130, width * 0.28));
  const w = base * (0.55 + 0.45 * def.depth) * (def.kind === 'idcard' ? 1.15 : 1);
  const h = w * DOC_RATIO[def.kind];
  const cx = width / 2 + def.x * width;
  const cy = top + def.y + h * 0.3;
  const slot = [4, 1, 6, 0, 3, 5, 2][i];
  const a = ((-70 + (140 * slot) / (DOCS.length - 1)) * Math.PI) / 180;
  return {
    w,
    h,
    left: cx - w / 2,
    top: cy - h / 2,
    rot: def.rot,
    op: 0.55 + 0.4 * def.depth,
    // pile: behind the top of the sheet
    gx: width / 2 + ((i % 3) - 1) * 4 - cx,
    gy: sheetTop + 30 + i * 2 - cy,
    grot: ((i * 37) % 9) - 4,
    // fan: an arc across the strip
    fx: width / 2 + Math.sin(a) * width * 0.4 - cx,
    fy: top + 46 - Math.cos(a) * 22 + 22 - cy,
    frot: (a * 180) / Math.PI,
  };
}

function FloatingDoc({ def, index, width, top, sheetTop, phase, still, warm }: { def: DocDef; index: number; width: number; top: number; sheetTop: number; phase: Phase; still: boolean; warm: boolean }) {
  const L = docLayout(def, index, width, top, sheetTop);
  const drift = useSharedValue(0);
  const enter = useSharedValue(still || warm ? 1 : 0);
  const gather = useSharedValue(0);
  const fan = useSharedValue(0);
  const shake = useSharedValue(0);

  useEffect(() => {
    if (still) return;
    if (!warm) enter.value = withDelay(80 * index + 100, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }));
    drift.value = withRepeat(withTiming(1, { duration: def.dur, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [still, warm, index, def.dur, enter, drift]);

  useEffect(() => {
    if (still) return;
    const move = { duration: 520, easing: Easing.out(Easing.cubic) };
    gather.value = withDelay(index * 35, withTiming(phase === 'gather' ? 1 : 0, move));
    fan.value = withDelay(index * 45, withTiming(phase === 'fan' ? 1 : 0, move));
    if (phase === 'shudder') {
      const k = 6 + 6 * def.depth;
      shake.value = withSequence(withTiming(k, { duration: 90 }), withTiming(-k * 0.9, { duration: 110 }), withTiming(k * 0.5, { duration: 100 }), withTiming(0, { duration: 120 }));
    }
  }, [phase, still, index, def.depth, gather, fan, shake]);

  const style = useAnimatedStyle(() => {
    const g = gather.value;
    const f = fan.value;
    const d = drift.value;
    const e = enter.value;
    const x = L.gx * g + L.fx * f + def.drift[0] * d + shake.value;
    const y = L.gy * g + L.fy * f + def.drift[1] * d + (1 - e) * 140;
    const rot = L.rot + (L.grot - L.rot) * g + (L.frot - L.rot) * f + def.drift[2] * d + (1 - e) * (index % 2 ? 16 : -16) + shake.value * 0.25;
    const scale = (1 - 0.25 * g - 0.12 * f) * (0.72 + 0.28 * e);
    return {
      opacity: e * (L.op + (1 - L.op) * Math.max(g, f)),
      transform: [{ translateX: x }, { translateY: y }, { rotate: `${rot}deg` }, { scale }],
    };
  });

  return (
    <Animated.View pointerEvents="none" style={[styles.doc, { left: L.left, top: L.top, width: L.w, height: L.h, zIndex: Math.round(def.depth * 10) }, style]}>
      <SceneDoc kind={def.kind} />
    </Animated.View>
  );
}

function Background() {
  const { width, height } = useWindowDimensions();
  const dark = byScheme(false, true);
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={width} height={height}>
      <Defs>
        <LinearGradient id="as-bg" x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0" stopColor={dark ? '#000000' : '#CFEEDD'} />
          <Stop offset="1" stopColor={dark ? '#0A0A0A' : '#F9F2E7'} />
        </LinearGradient>
        <RadialGradient id="as-a" cx="0.1" cy="0.08" r="0.55">
          <Stop offset="0" stopColor="#00B451" stopOpacity={dark ? 0.3 : 0.32} />
          <Stop offset="1" stopColor="#00B451" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="as-b" cx="0.95" cy="0.95" r="0.55">
          <Stop offset="0" stopColor={dark ? '#FF8C6E' : '#FFB7A4'} stopOpacity={dark ? 0.12 : 0.42} />
          <Stop offset="1" stopColor="#FFB7A4" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#as-bg)" />
      <Rect width={width} height={height} fill="url(#as-a)" />
      <Rect width={width} height={height} fill="url(#as-b)" />
    </Svg>
  );
}

/** When the scene was last on screen: moving between sign-in steps should not replay the whole entrance. */
let lastSeenAt = 0;

type Props = {
  title: string;
  subtitle?: string;
  /** Show the back arrow (default true). */
  back?: boolean;
  /** Changing it turns the page and re-stamps the seal (a new step on the same screen). Defaults to the title. */
  screenKey?: string;
  busy?: boolean;
  /** Each new error (it was empty, now it has text) shakes the sheet and stamps REJECTED. */
  error?: string | null;
  done?: SceneDone;
  doneTitle?: string;
  doneSub?: string;
  children: ReactNode;
};

export function AuthShell({ title, subtitle, back = true, screenKey, busy = false, error = null, done = null, doneTitle, doneSub, children }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { reduceMotion: still } = useUiPrefs();
  const c = sheetColors();
  const key = screenKey ?? title;
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const [keyboard, setKeyboard] = useState(0);
  const [warm] = useState(() => Date.now() - lastSeenAt < 20_000);
  const [planeOn, setPlaneOn] = useState(false);

  // A new error: shake + REJECTED. Tracked while rendering (not in an effect) so every failed attempt counts.
  const [prevError, setPrevError] = useState(error);
  const [rejectSeq, setRejectSeq] = useState(0);
  const [rejectOn, setRejectOn] = useState(false);
  const [shudder, setShudder] = useState(false);
  if (error !== prevError) {
    setPrevError(error);
    if (error) {
      setRejectSeq((n) => n + 1);
      setRejectOn(true);
      setShudder(!still);
    }
  }

  const sheetShake = useSharedValue(0);
  const sheetIn = useSharedValue(still ? 1 : 0);
  const fold = useSharedValue(0);
  const celebrate = done === 'signed' && !still;

  useEffect(
    () => () => {
      lastSeenAt = Date.now();
    },
    [],
  );

  useEffect(() => {
    if (still) return;
    sheetIn.value = withDelay(warm ? 60 : 300, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));
  }, [still, warm, sheetIn]);

  useEffect(() => {
    if (rejectSeq === 0) return;
    if (!still) {
      sheetShake.value = withSequence(
        withTiming(-12, { duration: 70 }),
        withTiming(11, { duration: 90 }),
        withTiming(-8, { duration: 80 }),
        withTiming(5, { duration: 80 }),
        withTiming(0, { duration: 90 }),
      );
    }
    const a = setTimeout(() => setShudder(false), 700);
    const b = setTimeout(() => setRejectOn(false), 1700);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [rejectSeq, still, sheetShake]);

  useEffect(() => {
    fold.value = celebrate ? withDelay(1250, withTiming(1, { duration: 700, easing: Easing.in(Easing.quad) })) : 0;
    if (!celebrate) return;
    const on = setTimeout(() => setPlaneOn(true), 1450);
    const off = setTimeout(() => setPlaneOn(false), 3000);
    return () => {
      clearTimeout(on);
      clearTimeout(off);
    };
  }, [celebrate, fold]);

  // The window does not resize for the keyboard (edge-to-edge): lift the content and scroll the field into view.
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      const height = event.endCoordinates.height;
      setKeyboard(height);
      const field = TextInput.State.currentlyFocusedInput?.();
      if (!field || !scrollRef.current) return;
      field.measureInWindow((_x, y, _w, h) => {
        const visibleBottom = Dimensions.get('window').height - height - 24;
        const overlap = y + h - visibleBottom;
        if (overlap > 0) scrollRef.current?.scrollTo({ y: scrollY.current + overlap, animated: true });
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const stripTop = insets.top + 4;
  const sheetTop = insets.top + 132;
  const phase: Phase = still ? 'idle' : celebrate ? 'fan' : busy || done === 'sent' ? 'gather' : shudder ? 'shudder' : 'idle';
  const doneKind = done === 'sent' ? 'sent' : 'signed';

  const sheetStyle = useAnimatedStyle(() => ({
    opacity: interpolate(sheetIn.value, [0, 1], [0, 1]) * interpolate(fold.value, [0, 0.7, 1], [1, 0.9, 0]),
    transform: [
      { perspective: 1000 },
      { translateX: sheetShake.value },
      { translateY: interpolate(sheetIn.value, [0, 1], [110, 0]) + interpolate(fold.value, [0, 1], [0, -70]) },
      { rotateX: `${interpolate(fold.value, [0, 0.4, 1], [0, 30, 72])}deg` },
      { rotate: `${interpolate(fold.value, [0, 1], [0, -18])}deg` },
      { scale: interpolate(fold.value, [0, 0.5, 1], [1, 0.6, 0.1]) },
    ],
  }));

  // The SIGNED IN stamp goes with the sheet as it folds away.
  const doneStampStyle = useAnimatedStyle(() => ({
    opacity: interpolate(fold.value, [0, 0.5], [1, 0], 'clamp'),
    transform: [{ scale: interpolate(fold.value, [0, 0.5], [1, 0.45], 'clamp') }, { rotate: `${interpolate(fold.value, [0, 0.5], [0, -12], 'clamp')}deg` }],
  }));

  return (
    <View style={[styles.root, { backgroundColor: byScheme('#E6F4EA', '#000000') }, keyboard > 0 && { paddingBottom: keyboard }]}>
      <Background />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {DOCS.map((def, i) => (
          <FloatingDoc key={def.kind} def={def} index={i} width={width} top={stripTop} sheetTop={sheetTop} phase={phase} still={still} warm={warm} />
        ))}
      </View>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={{ paddingTop: sheetTop, paddingBottom: insets.bottom + 28, paddingHorizontal: 10, flexGrow: 1 }}
        onScroll={(event) => {
          scrollY.current = event.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={32}
        keyboardShouldPersistTaps="handled">
        <View style={styles.wrap}>
          <Animated.View style={[styles.sheet, { backgroundColor: c.paper, borderColor: byScheme('rgba(0,122,54,0.1)', 'rgba(255,255,255,0.12)') }, sheetStyle]}>
            <View style={[styles.brand, { borderBottomColor: c.line }]}>
              <SeznikMark size={24} />
              <Text style={[styles.brandText, { color: c.ink }]}>Seznik A4</Text>
            </View>
            <Animated.View key={key} entering={still ? undefined : FadeInDown.duration(380)} style={done ? styles.hidden : undefined} pointerEvents={done ? 'none' : 'auto'}>
              {back ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                  hitSlop={8}
                  onPress={() => (router.canGoBack() ? router.back() : router.replace((syncController().getSnapshot().signedIn ? '/' : '/welcome') as Href))}
                  style={styles.back}>
                  <AppIcon name="arrow-back" size={20} color={c.sub} />
                </Pressable>
              ) : null}
              <Text style={[styles.title, { color: c.ink }]} accessibilityRole="header">
                {title}
              </Text>
              {subtitle ? <Text style={[styles.subtitle, { color: c.sub }]}>{subtitle}</Text> : null}
              <ScreenErrorBoundary>{children}</ScreenErrorBoundary>
            </Animated.View>
            {done ? (
              <View style={styles.done} accessibilityLiveRegion="polite">
                <Text style={[styles.doneTitle, { color: c.ink }]}>{doneTitle ?? (doneKind === 'signed' ? 'You’re signed in' : 'Code sent')}</Text>
                <Text style={[styles.doneSub, { color: c.sub }]}>{doneSub ?? (doneKind === 'signed' ? 'Opening the app…' : 'Check your messages.')}</Text>
              </View>
            ) : null}
          </Animated.View>

          <View style={styles.overlay} pointerEvents="none">
            <Animated.View style={[styles.sealSlot, doneStampStyle]}>
              <Seal key={key} color={c.stampGreen} paper={c.paper} still={still} delay={warm ? 300 : 800} />
            </Animated.View>
            {rejectOn && !done ? (
              <View style={styles.rejectSlot}>
                <Stamp key={rejectSeq} kind="rejected" color={c.stampRed} paper={c.paper} still={still} />
              </View>
            ) : null}
            {done ? (
              <Animated.View style={[styles.doneSlot, doneStampStyle]}>
                <Stamp key={done} kind={doneKind} color={c.stampGreen} paper={c.paper} still={still} />
              </Animated.View>
            ) : null}
            {planeOn ? (
              <View style={styles.planeSlot}>
                <Plane ink={c.greenInk} />
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1, backgroundColor: 'transparent' },
  doc: { position: 'absolute', borderRadius: 5, overflow: 'hidden', backgroundColor: '#FFFFFF', boxShadow: '0 10px 22px -8px rgba(10, 30, 20, 0.4)' },
  wrap: { width: '100%', maxWidth: 520, alignSelf: 'center' },
  sheet: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 24,
    minHeight: 520,
    boxShadow: '0 18px 40px -16px rgba(8, 40, 22, 0.45)',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingBottom: 12, borderBottomWidth: 1.5 },
  brandText: { fontFamily: BrandFonts.bold, fontSize: 15 },
  hidden: { opacity: 0 },
  back: { width: 36, height: 36, marginTop: 10, marginLeft: -6, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: 8, fontFamily: BrandFonts.black, fontSize: 27, lineHeight: 31, letterSpacing: -0.6 },
  subtitle: { marginTop: 6, fontFamily: BrandFonts.regular, fontSize: 14, lineHeight: 20 },
  done: { position: 'absolute', left: 0, right: 0, top: 262, alignItems: 'center', gap: 4, paddingHorizontal: 20 },
  doneTitle: { fontFamily: BrandFonts.black, fontSize: 23, letterSpacing: -0.5, textAlign: 'center' },
  doneSub: { fontFamily: BrandFonts.regular, fontSize: 14.5, textAlign: 'center' },
  overlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  sealSlot: { position: 'absolute', right: 8, top: -30 },
  rejectSlot: { position: 'absolute', right: 2, top: 46 },
  doneSlot: { position: 'absolute', left: 0, right: 0, top: 150, alignItems: 'center' },
  planeSlot: { position: 'absolute', left: '50%', top: 220, width: 0, height: 0 },
});
