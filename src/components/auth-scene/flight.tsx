import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedProps, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Path, Svg } from 'react-native-svg';

/*
 * The end of a sign-in: a blank page folds into a paper plane and flies away along one curve (the website's
 * Flight.tsx does the same with GSAP). Everything is worked out from the scene's one clock, in milliseconds,
 * on the UI thread, so nothing can fall out of step.
 */

export const FLIGHT_MS = 2750;

/** The three faces of the page at each fold: page, roof, dart, plane. Every face keeps its number of corners. */
const FACES = [
  {
    fill: '#FFFFFF',
    folds: [
      [35, 0, 60, 0, 85, 0, 85, 70, 35, 70],
      [35, 25, 60, 0, 85, 25, 85, 70, 35, 70],
      [46, 58, 60, 0, 74, 58, 74, 70, 46, 70],
      [2, 36, 118, 3, 84, 71, 58, 49, 30, 42.5],
    ],
  },
  {
    fill: '#CFE0D4',
    folds: [
      [35, 0, 35, 0, 35, 0],
      [35, 25, 60, 0, 60, 25],
      [46, 58, 60, 0, 60, 62],
      [64, 58, 118, 3, 58, 49],
    ],
  },
  {
    fill: '#A9C8B4',
    folds: [
      [85, 0, 85, 0, 85, 0],
      [85, 25, 60, 0, 60, 25],
      [74, 58, 60, 0, 60, 62],
      [84, 71, 62, 70, 58, 49],
    ],
  },
];

/** Start and end of each fold. */
const FOLD_AT = [
  [1080, 1320],
  [1300, 1540],
  [1520, 1820],
];
const FLY_FROM = 1660;
const FLY_TO = 2700;
/** Drawn with its nose up; this turns it into the direction it flies. */
const NOSE = 28;

const COLOURS = ['#00B451', '#5BDE93', '#FFB7A4', '#D9F1E3', '#FFFFFF', '#00B451'];
const BITS = Array.from({ length: 14 }, (_, i) => ({
  side: Math.sin(i * 12.9898) * 0.9,
  high: 90 + ((i * 53) % 130),
  start: 1500 + (i % 7) * 20,
  w: 8 + (i % 4) * 2,
  h: 5 + (i % 3) * 2,
  round: i % 4 === 0,
  color: COLOURS[i % COLOURS.length],
}));

function part(ms: number, from: number, to: number) {
  'worklet';
  return Math.min(1, Math.max(0, (ms - from) / (to - from)));
}

function smooth(t: number) {
  'worklet';
  return t * t * (3 - 2 * t);
}

function faceAt(folds: number[][], ms: number) {
  'worklet';
  let i = 0;
  if (ms >= FOLD_AT[2][0]) i = 2;
  else if (ms >= FOLD_AT[1][0]) i = 1;
  const t = smooth(part(ms, FOLD_AT[i][0], FOLD_AT[i][1]));
  const a = folds[i];
  const b = folds[i + 1];
  let d = '';
  for (let k = 0; k < a.length; k += 2) {
    d += `${k === 0 ? 'M' : 'L'}${(a[k] + (b[k] - a[k]) * t).toFixed(1)} ${(a[k + 1] + (b[k + 1] - a[k + 1]) * t).toFixed(1)}`;
  }
  return `${d}Z`;
}

/** The curve: out along the nose, a small dip, then up through the top right corner. Eight numbers, x and y in turn. */
function curve(right: number, up: number) {
  return [0, 0, right * 0.42, up * 0.2, right * 0.5, -up * 0.12, right, -up];
}

function pointAt(c: number[], t: number) {
  'worklet';
  const n = 1 - t;
  const a = n * n * n;
  const b = 3 * n * n * t;
  const d = 3 * n * t * t;
  const e = t * t * t;
  const dx = 3 * n * n * (c[2] - c[0]) + 6 * n * t * (c[4] - c[2]) + 3 * t * t * (c[6] - c[4]);
  const dy = 3 * n * n * (c[3] - c[1]) + 6 * n * t * (c[5] - c[3]) + 3 * t * t * (c[7] - c[5]);
  return { x: a * c[0] + b * c[2] + d * c[4] + e * c[6], y: a * c[1] + b * c[3] + d * c[5] + e * c[7], angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

function Face({ clock, index, ink }: { clock: SharedValue<number>; index: number; ink: string }) {
  const { folds, fill } = FACES[index];
  const props = useAnimatedProps(() => ({ d: faceAt(folds, clock.value) }));
  return <AnimatedPath animatedProps={props} d={faceAt(folds, 0)} fill={fill} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />;
}

function Bit({ clock, bit }: { clock: SharedValue<number>; bit: (typeof BITS)[number] }) {
  const style = useAnimatedStyle(() => {
    const t = part(clock.value, bit.start, bit.start + 1150);
    const out = 1 - (1 - t) * (1 - t);
    const y = t < 0.37 ? -bit.high * (1 - (1 - t / 0.37) * (1 - t / 0.37)) : -bit.high + (bit.high + 150) * Math.pow((t - 0.37) / 0.63, 1.6);
    return {
      opacity: t <= 0 || t >= 1 ? 0 : interpolate(t, [0, 0.08, 0.5, 1], [0, 1, 1, 0]),
      transform: [{ translateX: bit.side * 190 * out }, { translateY: y }, { rotate: `${bit.side * 540 * out}deg` }],
    };
  });
  return <Animated.View style={[styles.bit, { width: bit.w, height: bit.h, borderRadius: bit.round ? 99 : 1.5, backgroundColor: bit.color }, style]} />;
}

export function Flight({ clock, ink, right, up }: { clock: SharedValue<number>; ink: string; right: number; up: number }) {
  const c = curve(right, up);
  const launch = (Math.atan2(c[3], c[2]) * 180) / Math.PI;
  const plane = useAnimatedStyle(() => {
    const ms = clock.value;
    const t = part(ms, FLY_FROM, FLY_TO);
    const at = pointAt(c, Math.pow(t, 1.5));
    const turn = smooth(part(ms, 1400, FLY_FROM));
    // The page starts as big as the shrunken sheet. The picture is drawn large and only ever made smaller, so it stays sharp.
    const size = 1 - 0.5 * smooth(part(ms, 1000, 1560)) - 0.14 * smooth(part(ms, 1560, 2060));
    return {
      opacity: part(ms, 1000, 1160) * (1 - part(ms, 2560, FLY_TO)),
      transform: [{ translateX: at.x }, { translateY: at.y }, { rotate: `${(t > 0 ? at.angle : launch) * turn + NOSE * turn}deg` }, { scale: size }],
    };
  });
  const trail = useAnimatedStyle(() => ({ opacity: 0.6 * part(clock.value, FLY_FROM + 100, FLY_FROM + 350) * (1 - part(clock.value, 2380, 2650)) }));
  const w = Math.ceil(right);
  const h = Math.ceil(up + 80);
  return (
    <View style={styles.origin} pointerEvents="none">
      <Animated.View style={[{ position: 'absolute', left: 0, top: -up }, trail]}>
        <Svg width={w} height={h}>
          <Path d={`M0 ${up}C${c[2]} ${up + c[3]} ${c[4]} ${up + c[5]} ${c[6]} ${up + c[7]}`} fill="none" stroke={ink} strokeWidth={2.4} strokeDasharray="2 10" strokeLinecap="round" />
        </Svg>
      </Animated.View>
      {BITS.map((bit, i) => (
        <Bit key={i} clock={clock} bit={bit} />
      ))}
      <Animated.View style={[styles.plane, plane]}>
        <Svg width={PLANE_W} height={PLANE_H} viewBox="-2 -2 124 78">
          <Face clock={clock} index={0} ink={ink} />
          <Face clock={clock} index={1} ink={ink} />
          <Face clock={clock} index={2} ink={ink} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const PLANE_W = 310;
const PLANE_H = 195;

const styles = StyleSheet.create({
  origin: { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 },
  plane: { position: 'absolute', left: -PLANE_W / 2, top: -PLANE_H / 2, width: PLANE_W, height: PLANE_H },
  bit: { position: 'absolute' },
});
