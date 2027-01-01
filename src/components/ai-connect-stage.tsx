import { useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { AiMark } from '@/components/ai-mark';
import { AppIcon } from '@/components/app-icon';
import { SeznikPill } from '@/components/brand-logo';
import { ThemedText } from '@/components/themed-text';
import { AI_GUIDE_APPS, AI_SHOW_MS, SEZNIK_AI_ADDRESS, type AiGuideApp, type AiShow } from '@/lib/ai-guide';

/** Dark in light and dark, so the lights behind it can be seen: these colours do not follow the theme. */
const INK = '#17211B';
const LIGHTS: Record<AiGuideApp['id'], [string, string]> = { claude: ['#D97757', '#FFB38A'], chatgpt: ['#19C3B0', '#B9FFF2'], gemini: ['#3186FF', '#B06BFF'] };
/** After this many rounds it rests on the last step; a tap starts it again. */
const ROUNDS = 3;

/** How far the part from `from` to `to` of a step has come, 0 to 1. */
function part(t: number, from: number, to: number) {
  'worklet';
  return Math.min(1, Math.max(0, (t - from) / (to - from)));
}

/** One northern light: a soft round glow that drifts. Only its position changes, so it costs little. */
function Light({ id, color, drift, way, style, opacity }: { id: string; color: string; drift: SharedValue<number>; way: 1 | -1; style: object; opacity: number }) {
  const move = useAnimatedStyle(() => {
    const d = (drift.get() - 0.5) * 2 * way;
    return { transform: [{ translateX: d * 46 }, { translateY: d * 26 }, { rotate: `${d * 15}deg` }, { scale: 1.1 + d * 0.12 }] };
  });
  return (
    <Animated.View style={[styles.light, style, move]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id={id} cx="50" cy="50" rx="50" ry="50" gradientUnits="userSpaceOnUse">
            <Stop offset={0} stopColor={color} stopOpacity={opacity} />
            <Stop offset={1} stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx="50" cy="50" rx="50" ry="50" fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** Text that appears from left to right, as if typed. */
function Typed({ t, text, style, light }: { t: SharedValue<number>; text: string; style?: object; light?: boolean }) {
  const shown = useAnimatedStyle(() => ({ width: `${part(t.get(), 0.1, 0.36) * 100}%` }));
  return (
    <View style={[styles.typed, style]}>
      <ThemedText type="caption" numberOfLines={1} maxFontSizeMultiplier={1.1} style={styles.ghost}>
        {text}
      </ThemedText>
      <Animated.View style={[styles.typedIn, shown]}>
        <ThemedText type="caption" numberOfLines={1} ellipsizeMode="clip" maxFontSizeMultiplier={1.1} style={[styles.typedText, light ? styles.white : styles.ink]}>
          {text}
        </ThemedText>
      </Animated.View>
    </View>
  );
}

/** The button to press: a finger comes to it, and it answers. */
function Press({ t, label, middle }: { t: SharedValue<number>; label: string; middle?: boolean }) {
  const button = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.09 * part(t.get(), 0.56, 0.6) * (1 - part(t.get(), 0.6, 0.68)) }] }));
  const ring = useAnimatedStyle(() => {
    const r = part(t.get(), 0.59, 0.82);
    return { opacity: r > 0 ? 0.7 * (1 - r) : 0, transform: [{ scaleX: 1 + 0.35 * r }, { scaleY: 1 + 0.75 * r }] };
  });
  const finger = useAnimatedStyle(() => {
    const go = 1 - (1 - part(t.get(), 0.34, 0.56)) ** 3;
    return { opacity: part(t.get(), 0.34, 0.4) * (1 - part(t.get(), 0.86, 0.96)), transform: [{ translateX: 70 * (1 - go) }, { translateY: 62 * (1 - go) }] };
  });
  return (
    <View style={[styles.pressBox, middle && styles.pressMiddle]}>
      <Animated.View style={[styles.ring, ring]} />
      <Animated.View style={[styles.press, button]}>
        <ThemedText type="smallBold" maxFontSizeMultiplier={1.1} style={styles.pressText}>
          {label}
        </ThemedText>
      </Animated.View>
      <Animated.View style={[styles.finger, finger]} />
    </View>
  );
}

function Late({ t, from, to, rise = 0, style, children }: { t: SharedValue<number>; from: number; to: number; rise?: number; style?: object; children: ReactNode }) {
  const shown = useAnimatedStyle(() => {
    const p = part(t.get(), from, to);
    return { opacity: p, transform: [{ translateY: rise * (1 - p) }, { scale: 0.9 + 0.1 * p }] };
  });
  return <Animated.View style={[style, shown]}>{children}</Animated.View>;
}

function Scene({ app, show, t }: { app: AiGuideApp; show: AiShow; t: SharedValue<number> }) {
  if (show.kind === 'term')
    return (
      <View style={[styles.win, styles.term]}>
        <Typed t={t} text={`> ${show.line}`} light />
        <Late t={t} from={0.5} to={0.6} style={styles.done}>
          <AppIcon name="checkmark" size={17} color="#38E28A" />
          <ThemedText type="caption" style={styles.doneText}>
            Done
          </ThemedText>
        </Late>
      </View>
    );
  if (show.kind === 'allow')
    return (
      <View style={[styles.win, styles.allow]}>
        <SeznikPill height={26} />
        <ThemedText type="smallBold" maxFontSizeMultiplier={1.1} style={styles.ink}>
          Allow {app.name} to use Seznik?
        </ThemedText>
        <Press t={t} label="Allow" middle />
      </View>
    );
  if (show.kind === 'ask')
    return (
      <View style={styles.ask}>
        <View style={styles.bubble}>
          <Typed t={t} text={show.say} />
        </View>
        <Late t={t} from={0.42} to={0.62} rise={36} style={styles.paper}>
          <ThemedText maxFontSizeMultiplier={1} style={styles.paperTitle}>
            {show.makes}
          </ThemedText>
          {['100%', '100%', '70%'].map((width, i) => (
            <View key={i} style={[styles.line, { width: width as `${number}%` }]} />
          ))}
          <View style={styles.sign} />
        </Late>
      </View>
    );
  return (
    <View style={styles.win}>
      <View style={styles.bar}>
        <View style={styles.dot} />
        <View style={styles.dot} />
        <View style={styles.dot} />
        {show.kind === 'open' ? <Typed t={t} text={show.bar} style={styles.url} /> : null}
      </View>
      <View style={styles.body}>
        <View style={styles.title}>
          <AiMark id={app.id} size={19} ink={INK} />
          <ThemedText type="smallBold" maxFontSizeMultiplier={1.1} style={styles.ink}>
            {show.title}
          </ThemedText>
        </View>
        {show.kind === 'paste' ? <Typed t={t} text={SEZNIK_AI_ADDRESS.replace('https://', '')} style={styles.field} /> : <View style={styles.blank} />}
        <Press t={t} label={show.button} />
      </View>
    </View>
  );
}

function Bar({ t, state }: { t: SharedValue<number>; state: 'done' | 'now' | 'next' }) {
  const fill = useAnimatedStyle(() => ({ width: `${state === 'done' ? 100 : state === 'now' ? t.get() * 100 : 0}%` }));
  return (
    <View style={styles.time}>
      <Animated.View style={[styles.timeIn, fill]} />
    </View>
  );
}

/** How to connect an AI, as a moving picture over northern lights in its colours. Tap it for the next step. */
export function AiConnectStage({ id }: { id: AiGuideApp['id'] }) {
  const app = AI_GUIDE_APPS.find((a) => a.id === id) ?? AI_GUIDE_APPS[0];
  const calm = useReducedMotion();
  const count = app.shows.length;
  const [turn, setTurn] = useState(0);
  const t = useSharedValue(calm ? 0.8 : 0);
  const drift = useSharedValue(0.5);
  const step = turn % count;
  const last = turn >= ROUNDS * count - 1;

  // One step: play it, then go on. It stands still when the screen is left, and after the last round.
  useFocusEffect(
    useCallback(() => {
      if (calm) return;
      t.set(0);
      t.set(withTiming(last ? 0.84 : 1, { duration: AI_SHOW_MS * (last ? 0.84 : 1), easing: Easing.linear }));
      const next = last ? null : setTimeout(() => setTurn(turn + 1), AI_SHOW_MS);
      return () => {
        if (next) clearTimeout(next);
        cancelAnimation(t);
      };
    }, [calm, last, t, turn, setTurn]),
  );
  useFocusEffect(
    useCallback(() => {
      if (calm || last) return;
      drift.set(withRepeat(withTiming(1, { duration: 7000, easing: Easing.inOut(Easing.sin) }), -1, true));
      return () => cancelAnimation(drift);
    }, [calm, drift, last]),
  );

  const [a, b] = LIGHTS[app.id];
  const linked = app.shows.findIndex((s) => s.kind === 'allow');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Step ${step + 1} of ${count}: ${app.steps[step]}`}
      accessibilityHint="Shows the next step"
      onPress={() => setTurn(last ? 0 : turn + 1)}
      style={styles.stage}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Light id={`la-${app.id}`} color={a} drift={drift} way={1} style={styles.lightA} opacity={0.72} />
        <Light id="lb" color="#00B451" drift={drift} way={-1} style={styles.lightB} opacity={0.68} />
        <Light id={`lc-${app.id}`} color={b} drift={drift} way={1} style={styles.lightC} opacity={0.36} />
      </View>
      <View style={styles.link}>
        <View style={styles.ai}>
          <AiMark id={app.id} size={30} ink="#FFFFFF" />
        </View>
        <View style={styles.wire}>
          <View style={[styles.wireIn, { width: `${Math.min(1, (step + 1) / (linked + 1)) * 100}%` }]} />
          {step >= linked ? (
            <View style={styles.ok}>
              <AppIcon name="checkmark" size={15} color="#04140A" />
            </View>
          ) : null}
        </View>
        <SeznikPill height={34} />
      </View>
      <View style={styles.scene}>
        <Scene app={app} show={app.shows[step]} t={t} />
      </View>
      <View style={styles.times}>
        {app.shows.map((s, i) => (
          <Bar key={i} t={t} state={i < step ? 'done' : i === step ? 'now' : 'next'} />
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stage: { height: 330, padding: 16, gap: 12, borderRadius: 24, backgroundColor: '#050B08', overflow: 'hidden' },
  light: { position: 'absolute' },
  lightA: { left: -110, top: -90, width: 380, height: 270 },
  lightB: { right: -130, top: -50, width: 380, height: 290 },
  lightC: { left: 10, bottom: -150, width: 360, height: 280 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ai: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: '#4A524D', backgroundColor: '#101512' },
  wire: { flex: 1, height: 4, justifyContent: 'center', borderRadius: 4, backgroundColor: '#4A524D' },
  wireIn: { height: 4, borderRadius: 4, backgroundColor: '#00E06A' },
  ok: { position: 'absolute', alignSelf: 'center', width: 26, height: 26, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: '#00B451' },
  scene: { flex: 1, justifyContent: 'center' },
  win: { borderRadius: 16, backgroundColor: '#FFFFFF' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 38, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: '#E3E8E5' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#CDD6D1' },
  url: { flex: 1, marginLeft: 6, paddingVertical: 3, borderRadius: 8, backgroundColor: '#EEF2F0' },
  body: { padding: 14, gap: 10 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  field: { paddingVertical: 7, borderRadius: 10, borderWidth: 2, borderColor: '#00B451' },
  blank: { height: 28, borderRadius: 8, backgroundColor: '#EEF2F0' },
  typed: { overflow: 'hidden' },
  ghost: { opacity: 0, paddingHorizontal: 10 },
  typedIn: { ...StyleSheet.absoluteFill, right: undefined, justifyContent: 'center', overflow: 'hidden' },
  typedText: { width: 300, paddingHorizontal: 10 },
  ink: { color: INK },
  white: { color: '#E8EFEA' },
  pressBox: { alignSelf: 'flex-end', minWidth: 84 },
  pressMiddle: { alignSelf: 'center' },
  press: { minHeight: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, borderRadius: 12, backgroundColor: '#00B451' },
  pressText: { color: '#04140A' },
  ring: { ...StyleSheet.absoluteFill, borderRadius: 12, backgroundColor: '#00B451' },
  finger: { position: 'absolute', left: '70%', top: '55%', width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: 'rgba(4,20,10,0.55)' },
  allow: { alignItems: 'center', gap: 12, padding: 20 },
  term: { minHeight: 110, gap: 12, padding: 16, borderWidth: 1, borderColor: '#38423C', backgroundColor: '#0C110E' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10 },
  doneText: { color: '#38E28A' },
  ask: { alignItems: 'center', gap: 10 },
  bubble: { alignSelf: 'flex-end', paddingVertical: 9, paddingHorizontal: 6, borderRadius: 16, borderBottomRightRadius: 4, backgroundColor: '#FFFFFF' },
  paper: { width: 104, height: 132, gap: 8, padding: 13, borderRadius: 4, backgroundColor: '#FFFFFF' },
  paperTitle: { color: INK, fontSize: 12, lineHeight: 15, fontWeight: '800', textAlign: 'center' },
  line: { height: 4, borderRadius: 2, backgroundColor: '#C9D2CD' },
  sign: { alignSelf: 'flex-end', width: 34, height: 4, marginTop: 16, borderRadius: 2, backgroundColor: INK },
  times: { flexDirection: 'row', gap: 6 },
  time: { flex: 1, height: 5, borderRadius: 5, backgroundColor: '#4A524D', overflow: 'hidden' },
  timeIn: { height: 5, backgroundColor: '#00E06A' },
});
