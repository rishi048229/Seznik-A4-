import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { byScheme, Colors, themedStyles } from '@/constants/theme';
import { ART, ART_CROSS, SLIP, type ArtName, type ArtStroke } from '@/lib/dialog-art';
import { useUiPrefs } from '@/lib/ui-prefs';

/** On the black dark theme the paper is a step lighter than a card, so the slip stands out. */
const paperColor = () => byScheme(Colors.light.surface, '#1F2221');

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** One ink stroke that draws itself while `draw` passes its share of 0..1. */
function Stroke({ stroke, color, width, draw, from, to }: { stroke: ArtStroke; color: string; width: number; draw: SharedValue<number>; from: number; to: number }) {
  const { len } = stroke;
  const animatedProps = useAnimatedProps(() => {
    const part = Math.min(1, Math.max(0, (draw.value - from) / (to - from)));
    return { strokeDashoffset: len * (1 - part), strokeOpacity: part > 0 ? 1 : 0 };
  });
  return <AnimatedPath animatedProps={animatedProps} d={stroke.d} stroke={color} strokeWidth={width} strokeDasharray={[len, len]} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
}

/** The drawing of a popup: black ink with the important part in green (red when something is removed). */
export function SlipArt({ art, cross = false, red = false, size = 46, delay = SLIP.drawDelay, ink, accent, paper }: { art: ArtName; cross?: boolean; red?: boolean; size?: number; delay?: number; ink?: string; accent?: string; paper?: string }) {
  const { reduceMotion } = useUiPrefs();
  const draw = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) draw.set(1);
    else draw.set(withDelay(delay, withTiming(1, { duration: SLIP.drawMs, easing: Easing.inOut(Easing.quad) })));
  }, [delay, draw, reduceMotion]);
  const strokes = ART[art];
  const end = cross ? 0.72 : 1;
  const step = end / strokes.length;
  const line = ink ?? Colors.light.text;
  const mark = accent ?? (red ? Colors.light.danger : Colors.light.primary);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        {strokes.map((stroke, i) => (
          <Stroke key={stroke.d} stroke={stroke} color={stroke.accent ? mark : line} width={3} draw={draw} from={i * step} to={(i + 1) * step} />
        ))}
        {cross
          ? [
              ...ART_CROSS.map((stroke) => <Stroke key={`cut${stroke.d}`} stroke={stroke} color={paper ?? paperColor()} width={10} draw={draw} from={0.7} to={0.74} />),
              ...ART_CROSS.map((stroke, i) => <Stroke key={stroke.d} stroke={stroke} color={Colors.light.danger} width={3.6} draw={draw} from={0.74 + i * 0.13} to={0.87 + i * 0.13} />),
            ]
          : null}
      </Svg>
    </View>
  );
}

const TOOTH = 9;
const EDGE = 7;

/** The torn bottom edge of thermal paper. */
function TornEdge({ width }: { width: number }) {
  if (width <= 0) return <View style={{ height: EDGE }} />;
  const teeth = Math.round(width / TOOTH);
  const w = width / teeth;
  let d = 'M0 0';
  for (let i = 0; i < teeth; i++) d += `L${((i + 0.5) * w).toFixed(2)} ${EDGE}L${((i + 1) * w).toFixed(2)} 0`;
  return (
    <Svg width={width} height={EDGE} style={styles.edge}>
      <Path d={`${d}Z`} fill={paperColor()} />
    </Svg>
  );
}

/**
 * A popup is a slip that comes out of a slim Seznik printer: the bar appears, the paper is fed out in three short
 * pulls and stays still. Nothing keeps moving while the person reads.
 */
export function Slip({ children, label, failed = false, busy = false, width = 400 }: { children: ReactNode; label: string; failed?: boolean; busy?: boolean; width?: number }) {
  const { reduceMotion } = useUiPrefs();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const feed = useSharedValue(reduceMotion ? 1 : 0);
  const lamp = useSharedValue(1);
  const ready = size.height > 0;
  const { height } = size;

  useEffect(() => {
    if (!ready) return;
    if (reduceMotion) {
      feed.set(1);
      return;
    }
    const ease = Easing.out(Easing.quad);
    feed.set(
      withSequence(
        withTiming(SLIP.pulls[0], { duration: SLIP.pullMs[0], easing: ease }),
        withTiming(SLIP.pulls[1], { duration: SLIP.pullMs[1], easing: ease }),
        withTiming(SLIP.pulls[2], { duration: SLIP.pullMs[2], easing: Easing.out(Easing.cubic) })
      )
    );
    const blink = withSequence(withTiming(0.2, { duration: 90 }), withTiming(1, { duration: 90 }));
    lamp.set(busy ? withRepeat(withSequence(withTiming(0.25, { duration: 420 }), withTiming(1, { duration: 420 })), -1) : withSequence(blink, blink));
  }, [busy, feed, lamp, ready, reduceMotion]);

  const paper = useAnimatedStyle(() => ({ opacity: height > 0 ? 1 : 0, transform: [{ translateY: (feed.value - 1) * height }] }));
  const light = useAnimatedStyle(() => ({ opacity: lamp.value }));

  return (
    <View style={[styles.slip, { maxWidth: width }]} accessibilityViewIsModal accessibilityLabel={label}>
      <View style={styles.bar} accessible={false}>
        <View style={styles.slot} />
        <Animated.View style={[styles.lamp, failed && styles.lampFailed, light]} />
      </View>
      <View style={styles.mouth}>
        <Animated.View
          style={paper}
          onLayout={(event) => {
            const next = event.nativeEvent.layout;
            setSize((old) => (old.width === next.width && old.height === next.height ? old : { width: next.width, height: next.height }));
          }}>
          <View style={styles.paper}>{children}</View>
          <TornEdge width={size.width} />
        </Animated.View>
      </View>
    </View>
  );
}

const LINES = [0.92, 0.7, 0.84, 0.5, 0.92, 0.7, 0.84, 0.5];
const LINE_STEP = 13;

/** Lines of print running down the paper while something is being prepared. */
export function PrintingLines() {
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
          <View key={i} style={[styles.line, { width: `${share * 100}%` }, i % 4 === 0 && styles.lineGreen]} />
        ))}
      </Animated.View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    slip: { width: '100%' },
    bar: {
      zIndex: 2,
      height: 24,
      borderRadius: 12,
      backgroundColor: byScheme('#161A18', '#3B403D'),
      borderTopWidth: 1,
      borderTopColor: byScheme('#3A413D', '#5A605C'),
      justifyContent: 'center',
    },
    slot: { position: 'absolute', left: 14, right: 14, bottom: 4, height: 3, borderRadius: 2, backgroundColor: '#000000' },
    lamp: { position: 'absolute', right: 16, top: 6, width: 6, height: 6, borderRadius: 3, backgroundColor: '#00B451' },
    lampFailed: { backgroundColor: '#FF5A3C' },
    mouth: { marginTop: -6, marginHorizontal: 14, overflow: 'hidden' },
    paper: { backgroundColor: paperColor(), paddingHorizontal: 22, paddingTop: 30, paddingBottom: 18, gap: 14 },
    edge: { marginTop: -0.5 },
    lines: { height: LINE_STEP * 4 - 6, overflow: 'hidden' },
    line: { height: 5, borderRadius: 2.5, marginBottom: LINE_STEP - 5, backgroundColor: byScheme('#D5DAD7', '#3B403D') },
    lineGreen: { backgroundColor: '#00B451' },
  })
);
