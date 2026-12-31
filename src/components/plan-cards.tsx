import { useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeInDown, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { AiMark } from '@/components/ai-mark';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Colors, themedStyles } from '@/constants/theme';
import { AI_ASKS, AI_NAMES, type AiMark as Mark } from '@/lib/ai-marks';
import { GST_PERCENT, PRICE_INR, priceOf, rupeesOf } from '@/lib/plan';
import { PLAN_GROUPS, PRO_NUMBERS, PRO_POINTS, STARTER_NOT, STARTER_POINTS, type PlanCell } from '@/lib/plus-tour';

const AIS: readonly Mark[] = ['claude', 'chatgpt', 'gemini'];
const YEAR_SAVES = Math.round((1 - PRICE_INR.year / (PRICE_INR.month * 12)) * 100);

/** Professional is a black card in light and dark, so its colours do not follow the theme. */
const INK = '#F2F2F2';
const SOFT = '#B4B4B4';

/** The green light that runs around the card: a turning gradient behind it, of which only the edge shows. */
function Edge({ children }: { children: ReactNode }) {
  const calm = useReducedMotion();
  const turn = useSharedValue(35);
  useFocusEffect(
    useCallback(() => {
      if (calm) return;
      turn.set(35);
      turn.set(withRepeat(withTiming(395, { duration: 7000, easing: Easing.linear }), -1));
      return () => cancelAnimation(turn);
    }, [calm, turn]),
  );
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  return (
    <Animated.View entering={FadeInDown.duration(420)} style={styles.edge}>
      <Animated.View pointerEvents="none" style={[styles.edgeLight, spin]}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="edge" x1="0" y1="0" x2="1" y2="0">
              <Stop offset={0} stopColor="#00B451" />
              <Stop offset={0.36} stopColor="#00B451" />
              <Stop offset={0.42} stopColor="#FFFFFF" />
              <Stop offset={0.48} stopColor="#00B451" />
              <Stop offset={0.62} stopColor="#1F1F1F" />
              <Stop offset={1} stopColor="#14532F" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#edge)" />
        </Svg>
      </Animated.View>
      <View style={styles.pro}>{children}</View>
    </Animated.View>
  );
}

/** Professional first, then Starter: the same two cards as on the website. `pro` and `starter` stand under the price. */
export function PlanCards({ starter, pro }: { starter: ReactNode; pro: ReactNode }) {
  const [period, setPeriod] = useState<'month' | 'year'>('year');
  const price = priceOf(period);
  return (
    <>
      <Edge>
        <View style={styles.head}>
          <ThemedText type="subheading" style={[styles.name, styles.ink]}>
            Professional
          </ThemedText>
          <View style={styles.badge}>
            <AppIcon name="star" size={13} color="#04140A" />
            <ThemedText type="caption" style={styles.badgeText}>
              All included
            </ThemedText>
          </View>
        </View>
        <ThemedText type="small" style={styles.soft}>
          For work every day, on all your devices.
        </ThemedText>
        <View accessibilityRole="radiogroup" style={styles.periods}>
          {(['month', 'year'] as const).map((p) => (
            <AnimatedPressable key={p} accessibilityRole="radio" accessibilityState={{ checked: p === period }} onPress={() => setPeriod(p)} style={[styles.period, p === period && styles.periodOn]}>
              <ThemedText type="smallBold" style={p === period ? styles.onGreen : styles.ink}>
                {p === 'month' ? 'Monthly' : `Yearly · save ${YEAR_SAVES}%`}
              </ThemedText>
            </AnimatedPressable>
          ))}
        </View>
        <View accessible accessibilityLiveRegion="polite">
          <View style={styles.price}>
            <ThemedText style={[styles.amount, styles.ink]}>{rupeesOf(price.base)}</ThemedText>
            <ThemedText type="small" style={styles.soft}>
              a {period}
            </ThemedText>
            <ThemedText type="smallBold" style={styles.ink}>+ {GST_PERCENT}% GST</ThemedText>
          </View>
          <ThemedText type="caption" style={styles.soft}>
            {rupeesOf(price.total)} a {period} in all ({rupeesOf(price.base)} + {rupeesOf(price.gst)} GST)
          </ThemedText>
        </View>
        <View style={styles.action}>{pro}</View>
        <View style={styles.numbers}>
          {PRO_NUMBERS.map((n, i) => (
            <Animated.View key={n.text} entering={FadeInDown.duration(320).delay(120 + i * 80)} style={styles.number}>
              <ThemedText numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={[styles.big, styles.ink]}>
                {n.big}
              </ThemedText>
              <ThemedText type="caption" style={styles.soft}>
                {n.text}
              </ThemedText>
            </Animated.View>
          ))}
        </View>
        <View style={styles.points}>
          {PRO_POINTS.map(({ text, soon }, i) => (
            <Point key={text} text={soon ? `${text} · coming soon` : text} dim={soon} dark i={i} />
          ))}
        </View>
        <AiStrip />
      </Edge>

      <Animated.View entering={FadeInDown.duration(420).delay(90)} style={styles.card}>
        <ThemedText type="subheading" style={styles.name}>
          Starter
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Everything you need to print, on one device.
        </ThemedText>
        <View style={styles.price}>
          <ThemedText style={styles.amount}>₹0</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            free, for always
          </ThemedText>
        </View>
        <View style={styles.action}>{starter}</View>
        <View style={styles.points}>
          {STARTER_POINTS.map((text, i) => (
            <Point key={text} text={text} i={i} />
          ))}
        </View>
        <View style={styles.not}>
          <ThemedText type="smallBold">Not in Starter</ThemedText>
          {STARTER_NOT.map((text) => (
            <View key={text} style={styles.point}>
              <AppIcon name="close" size={19} color={Colors.light.textSecondary} />
              <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
                {text}
              </ThemedText>
            </View>
          ))}
        </View>
      </Animated.View>
    </>
  );
}

function Point({ text, dim, dark, i }: { text: string; dim?: boolean; dark?: boolean; i: number }) {
  return (
    <Animated.View entering={FadeInDown.duration(300).delay(160 + i * 45)} style={styles.point}>
      <AppIcon name={dim ? 'time' : 'checkmark-circle'} size={19} color={dim ? (dark ? SOFT : Colors.light.textSecondary) : '#00B451'} />
      <ThemedText type="small" themeColor={dim ? 'textSecondary' : undefined} style={[styles.flex, dark && (dim ? styles.soft : styles.ink)]}>
        {text}
      </ThemedText>
    </Animated.View>
  );
}

/** How far step `from`-`to` of request `i` has come, 0 to 1. After the last round the first request stays, finished. */
function part(t: number, i: number, from: number, to: number) {
  'worklet';
  const at = (t >= AIS.length ? 0.8 : t) - i;
  return at < 0 || at >= 1 ? 0 : Math.min(1, Math.max(0, (at - from) / (to - from)));
}

/** A request goes to one AI after another and comes back as a page. A few rounds, then it rests. */
function AiStrip() {
  const calm = useReducedMotion();
  const t = useSharedValue(0.8);
  useFocusEffect(
    useCallback(() => {
      if (calm) return;
      t.set(0);
      t.set(withRepeat(withTiming(AIS.length, { duration: AIS.length * 3600, easing: Easing.linear }), 5));
      return () => cancelAnimation(t);
    }, [calm, t]),
  );
  const ok = useAnimatedStyle(() => {
    const on = AIS.reduce((sum, _, i) => sum + part(t.get(), i, 0.68, 0.76), 0);
    return { opacity: on, transform: [{ scale: 0.4 + 0.6 * on }] };
  });
  return (
    <View accessible accessibilityLabel={`Connect your own AI: ${AIS.map((id) => AI_NAMES[id]).join(', ')}`} style={styles.ai}>
      <ThemedText type="caption" style={styles.soft}>
        Connect your own AI (MCP). It makes the page, you print it.
      </ThemedText>
      <View style={styles.say}>
        {AI_ASKS.map((ask, i) => (
          <Shown key={ask.id} t={t} i={i} from={0} to={0.08} style={styles.sayText}>
            <ThemedText type="caption" numberOfLines={1} style={styles.ink}>
              {ask.say}
            </ThemedText>
          </Shown>
        ))}
      </View>
      <View style={styles.stage}>
        <View style={styles.chips}>
          {AIS.map((id, i) => (
            <Chip key={id} t={t} i={i}>
              <AiMark id={id} size={21} ink={INK} />
            </Chip>
          ))}
        </View>
        <View style={styles.wires}>
          <Svg width="100%" height={STAGE} viewBox={`0 0 300 ${STAGE}`} preserveAspectRatio="none">
            {WIRES.map((d) => (
              <Path key={d} d={d} fill="none" stroke="#333333" strokeWidth={1.6} />
            ))}
            {WIRES.map((d, i) => (
              <Pulse key={d} t={t} i={i} d={d} />
            ))}
          </Svg>
        </View>
        <View style={styles.page}>
          {AI_ASKS.map((ask, i) => (
            <Shown key={ask.id} t={t} i={i} from={0.5} to={0.53} style={styles.doc}>
              <ThemedText numberOfLines={1} maxFontSizeMultiplier={1} style={styles.docTitle}>
                {ask.makes}
              </ThemedText>
              {[1, 1, 0.62, 1, 0.46].map((width, k) => (
                <DocLine key={k} t={t} i={i} k={k} width={width} />
              ))}
            </Shown>
          ))}
          <Animated.View style={[styles.okDot, ok]}>
            <AppIcon name="checkmark" size={14} color="#04140A" />
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

const STAGE = 132;
const WIRES = ['M0 20 C 110 20, 130 66, 300 66', 'M0 66 L 300 66', 'M0 112 C 110 112, 130 66, 300 66'];
/** Longer than any wire, so one dash is one pulse. */
const WIRE = 330;
const AnimatedPath = Animated.createAnimatedComponent(Path);

type Turn = { t: SharedValue<number>; i: number };

/** Seen from its step until its AI's turn is over. */
function Shown({ t, i, from, to, style, children }: Turn & { from: number; to: number; style: object; children: ReactNode }) {
  const shown = useAnimatedStyle(() => ({ opacity: part(t.get(), i, from, to) * (1 - part(t.get(), i, 0.94, 1)) }));
  return <Animated.View style={[style, shown]}>{children}</Animated.View>;
}

function Chip({ t, i, children }: Turn & { children: ReactNode }) {
  const box = useAnimatedStyle(() => {
    const on = part(t.get(), i, 0, 0.08) * (1 - part(t.get(), i, 0.92, 1));
    return { transform: [{ scale: 1 + 0.13 * on }], borderColor: on > 0.5 ? '#00B451' : '#3D3D3D' };
  });
  const mark = useAnimatedStyle(() => ({ transform: [{ rotate: `${(i === 1 ? 120 : 180) * part(t.get(), i, 0.03, 0.45)}deg` }] }));
  return (
    <Animated.View style={[styles.chip, box]}>
      <Animated.View style={mark}>{children}</Animated.View>
    </Animated.View>
  );
}

function Pulse({ t, i, d }: Turn & { d: string }) {
  const props = useAnimatedProps(() => {
    const at = part(t.get(), i, 0.26, 0.5);
    return { strokeDashoffset: 70 - at * (WIRE + 70), strokeOpacity: at > 0 && at < 1 ? 1 : 0 };
  });
  return <AnimatedPath animatedProps={props} d={d} fill="none" stroke="#00B451" strokeWidth={3.4} strokeLinecap="round" strokeDasharray={[66, WIRE * 2]} />;
}

function DocLine({ t, i, k, width }: Turn & { k: number; width: number }) {
  const drawn = useAnimatedStyle(() => ({ width: `${width * 100 * part(t.get(), i, 0.52 + k * 0.025, 0.6 + k * 0.025)}%` }));
  return <Animated.View style={[styles.docLine, k === 4 && styles.docGreen, drawn]} />;
}

const spoken = (value: PlanCell) => (typeof value === 'string' ? value : value ? 'yes' : 'no');

/** What each plan has: the free core first, then what needs Professional. */
export function PlanCompare() {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <ThemedText type="subheading" style={styles.label}>
          Compare
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.cell}>
          Starter
        </ThemedText>
        <ThemedText type="caption" style={[styles.cell, styles.strong]}>
          Professional
        </ThemedText>
      </View>
      {PLAN_GROUPS.map((group) => (
        <View key={group.title}>
          <View style={styles.group}>
            <ThemedText type="smallBold">{group.title}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {group.text}
            </ThemedText>
          </View>
          {group.rows.map((row) => (
            <View key={row.label} accessible accessibilityLabel={`${row.label}. Starter: ${spoken(row.free)}. Professional: ${spoken(row.plus)}.`} style={[styles.row, styles.rule]}>
              <ThemedText type="small" style={styles.label}>
                {row.label}
              </ThemedText>
              <Cell value={row.free} />
              <Cell value={row.plus} strong />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function Cell({ value, strong }: { value: PlanCell; strong?: boolean }) {
  return (
    <View style={styles.cellBox}>
      {value === true ? (
        <AppIcon name="checkmark-circle" size={20} color={Colors.light.primary} />
      ) : (
        <ThemedText type="caption" themeColor={strong ? undefined : 'textSecondary'} style={[styles.center, strong && styles.strong]}>
          {value || '–'}
        </ThemedText>
      )}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { padding: 18, borderRadius: 22, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.surface, gap: 4 },
    edge: { borderRadius: 24, padding: 2, overflow: 'hidden', backgroundColor: '#1F1F1F' },
    edgeLight: { position: 'absolute', left: '-75%', right: '-75%', top: '50%', height: 1100, marginTop: -550 },
    pro: { padding: 18, borderRadius: 22, backgroundColor: '#0A0A0A', gap: 4 },
    ink: { color: INK },
    soft: { color: SOFT },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
    badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 9, backgroundColor: '#00B451' },
    badgeText: { color: '#04140A', fontWeight: '700' },
    numbers: { flexDirection: 'row', gap: 8, marginTop: 14 },
    number: { flex: 1, paddingVertical: 11, paddingHorizontal: 9, gap: 2, borderRadius: 14, borderWidth: 1, borderColor: '#2C2C2C', backgroundColor: '#141414' },
    action: { marginTop: 14 },
    big: { fontSize: 19, lineHeight: 25, fontWeight: '700' },
    not: { gap: 8, paddingTop: 14, borderTopWidth: 1, borderTopColor: Colors.light.border },
    name: { fontSize: 22, lineHeight: 28 },
    periods: { flexDirection: 'row', gap: 6, marginTop: 12 },
    period: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: '#3D3D3D' },
    periodOn: { backgroundColor: '#00B451', borderColor: '#00B451' },
    onGreen: { color: '#04140A' },
    price: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6, marginTop: 12 },
    amount: { fontSize: 38, lineHeight: 46, fontWeight: '700' },
    points: { gap: 10, marginTop: 16, marginBottom: 14 },
    point: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    ai: { gap: 12, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#2C2C2C' },
    say: { height: 38, borderRadius: 12, borderWidth: 1, borderColor: '#2C2C2C', backgroundColor: '#141414' },
    sayText: { position: 'absolute', left: 12, right: 12, top: 0, bottom: 0, justifyContent: 'center' },
    stage: { flexDirection: 'row', height: STAGE, alignItems: 'center' },
    chips: { width: 40, height: STAGE, justifyContent: 'space-between' },
    chip: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: '#3D3D3D', backgroundColor: '#141414' },
    wires: { flex: 1, height: STAGE, marginLeft: 3 },
    page: { width: 90, height: 118, borderRadius: 9, backgroundColor: '#FFFFFF' },
    doc: { position: 'absolute', left: 11, right: 11, top: 12, bottom: 8, gap: 8 },
    docTitle: { fontSize: 11.5, lineHeight: 14, fontWeight: '700', color: '#0A0A0A' },
    docLine: { height: 4, borderRadius: 4, backgroundColor: '#CFD6D2' },
    docGreen: { height: 9, marginTop: 4, backgroundColor: '#00B451' },
    okDot: { position: 'absolute', right: -6, bottom: -6, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00B451', borderWidth: 3, borderColor: '#0A0A0A' },
    row: { flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingVertical: 6 },
    rule: { borderTopWidth: 1, borderTopColor: Colors.light.border },
    group: { paddingTop: 16, paddingBottom: 8 },
    label: { flex: 1, paddingRight: 8 },
    cell: { width: 86, textAlign: 'center' },
    cellBox: { width: 86, alignItems: 'center', justifyContent: 'center' },
    center: { textAlign: 'center' },
    strong: { fontWeight: '700' },
  }),
);
