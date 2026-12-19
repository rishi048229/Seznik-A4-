import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Circle, Defs, G, Path, Rect, Svg, Text as SvgText, TextPath, TSpan } from 'react-native-svg';

import { SeznikMark } from '@/components/brand-logo';

/*
 * The sign-in scene's marks: rubber stamps (SIGNED IN / REJECTED / SENT), the round SEZNIK seal and the
 * paper plane. Each plays its own entrance once when it mounts (re-mount with a new key to replay).
 * The worn-ink look is a sprinkle of paper-coloured specks over the stamp (no filters, no Skia needed).
 */

export type StampKind = 'signed' | 'rejected' | 'sent';

/** Tiny seeded random numbers, so the specks are the same on every render. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function specks(seed: number, w: number, h: number, count: number) {
  const r = rng(seed);
  return Array.from({ length: count }, () => ({ x: r() * w, y: r() * h, r: 0.5 + r() * 1.3 }));
}

const SPECKS_BIG = specks(7, 230, 96, 70);
const SPECKS_SMALL = specks(11, 184, 80, 55);
const SPECKS_SEAL = specks(4, 96, 96, 40);

const STAMPS: Record<StampKind, { text: string; sub: string; rotate: number }> = {
  signed: { text: 'SIGNED IN', sub: 'SEZNIK A4', rotate: -9 },
  rejected: { text: 'REJECTED', sub: 'TRY AGAIN', rotate: 8 },
  sent: { text: 'SENT', sub: 'CODE ON ITS WAY', rotate: -6 },
};

/** Drop, squash, settle: the thump every stamp and the seal share. */
function useThump(still: boolean, delay = 0) {
  const p = useSharedValue(still ? 1 : 0);
  const ring = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    p.value = withDelay(delay, withTiming(1, { duration: 560, easing: Easing.out(Easing.quad) }));
    ring.value = withDelay(delay + 300, withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) }));
  }, [still, delay, p, ring]);
  const body = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.4, 1], [0, 1, 1]),
    transform: [{ translateY: interpolate(p.value, [0, 0.55, 0.8, 1], [-60, 6, -2, 0]) }, { scale: interpolate(p.value, [0, 0.55, 0.8, 1], [2.6, 0.9, 1.05, 1]) }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.value === 0 || ring.value === 1 ? 0 : interpolate(ring.value, [0, 1], [0.55, 0]),
    transform: [{ scale: interpolate(ring.value, [0, 1], [0.7, 1.9]) }],
  }));
  return { body, ringStyle };
}

export function Stamp({ kind, color, paper, still }: { kind: StampKind; color: string; paper: string; still: boolean }) {
  const spec = STAMPS[kind];
  const big = kind === 'signed';
  const w = big ? 230 : 184;
  const h = big ? 96 : 80;
  const { body, ringStyle } = useThump(still);
  return (
    <View style={[styles.stampSlot, { width: w, height: h }]} pointerEvents="none">
      <Animated.View style={[styles.ring, { borderColor: color, width: 150, height: 150, left: w / 2 - 75, top: h / 2 - 75 }, ringStyle]} />
      <Animated.View style={[{ width: w, height: h, transform: [{ rotate: `${spec.rotate}deg` }] }]}>
        <Animated.View style={body}>
          <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
            <Rect x={3} y={3} width={w - 6} height={h - 6} rx={12} stroke={color} strokeWidth={4} fill="none" />
            <Rect x={10} y={10} width={w - 20} height={h - 20} rx={8} stroke={color} strokeWidth={1.6} fill="none" />
            <SvgText x={w / 2} y={h / 2 + (big ? 6 : 5)} textAnchor="middle" fontSize={big ? 30 : 26} fontWeight="900" letterSpacing={3} fill={color}>
              {spec.text}
            </SvgText>
            <SvgText x={w / 2} y={h - 18} textAnchor="middle" fontSize={9} fontWeight="700" letterSpacing={3.2} fill={color}>
              {spec.sub}
            </SvgText>
            <G>
              {(big ? SPECKS_BIG : SPECKS_SMALL).map((s, i) => (
                <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill={paper} opacity={0.85} />
              ))}
            </G>
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** The round SEZNIK seal on the sheet's corner. */
export function Seal({ color, paper, still, delay, size = 72 }: { color: string; paper: string; still: boolean; delay: number; size?: number }) {
  const { body, ringStyle } = useThump(still, delay);
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Animated.View style={[styles.ring, { borderColor: color, width: size, height: size, left: 0, top: 0 }, ringStyle]} />
      <Animated.View style={[{ width: size, height: size, transform: [{ rotate: '-14deg' }] }, body]}>
        <Svg width={size} height={size} viewBox="0 0 96 96">
          <Defs>
            <Path id="seal-arc" d="M48 48 m-32 0 a32 32 0 1 1 64 0 a32 32 0 1 1 -64 0" />
          </Defs>
          <Circle cx={48} cy={48} r={45} stroke={color} strokeWidth={3.4} fill="none" />
          <Circle cx={48} cy={48} r={38.5} stroke={color} strokeWidth={1.2} fill="none" />
          <Circle cx={48} cy={48} r={23} stroke={color} strokeWidth={1.2} fill="none" />
          <SvgText fontSize={9.6} fontWeight="800" letterSpacing={1.9} fill={color}>
            <TextPath href="#seal-arc" startOffset="0">
              <TSpan>SEZNIK A4 · VERIFIED ·</TSpan>
            </TextPath>
          </SvgText>
          <G>
            {SPECKS_SEAL.map((s, i) => (
              <Circle key={i} cx={s.x} cy={s.y} r={s.r * 0.8} fill={paper} opacity={0.8} />
            ))}
          </G>
        </Svg>
        <View style={[styles.sealMark, { left: size / 2 - size * 0.15, top: size / 2 - size * 0.15, transform: [{ rotate: '14deg' }] }]}>
          <SeznikMark size={size * 0.3} />
        </View>
      </Animated.View>
    </View>
  );
}

/** The two-tone paper plane, pointing right. */
function PlaneIcon({ size, ink }: { size: number; ink: string }) {
  return (
    <Svg width={size} height={size * 0.62} viewBox="0 0 120 74">
      <Path d="M2 36 L118 3 L84 71 L58 49 Z" fill="#FFFFFF" stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
      <Path d="M58 49 L118 3 L64 58 Z" fill="#CFE0D4" stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
      <Path d="M58 49 L62 70 L84 71 Z" fill="#A9C8B4" stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
      <Path d="M2 36 L58 49" stroke={ink} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

const PLANE_T = [0, 0.18, 0.45, 0.75, 1];

/** The paper plane that glides off after a sign-in. Starts when it mounts. */
export function Plane({ ink }: { ink: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) });
  }, [p]);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, PLANE_T, [0, 1, 1, 1, 0]),
    transform: [
      { translateX: interpolate(p.value, PLANE_T, [-10, 60, 160, 280, 430]) },
      { translateY: interpolate(p.value, PLANE_T, [8, -30, -110, -220, -360]) },
      { rotate: `${interpolate(p.value, PLANE_T, [6, -10, -24, -30, -34])}deg` },
      { scale: interpolate(p.value, PLANE_T, [0.35, 0.95, 1.08, 0.95, 0.6]) },
    ],
  }));
  return (
    <Animated.View style={[styles.plane, style]} pointerEvents="none">
      <PlaneIcon size={96} ink={ink} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stampSlot: {},
  ring: { position: 'absolute', borderWidth: 3, borderRadius: 999 },
  sealMark: { position: 'absolute' },
  plane: { position: 'absolute', left: -48, top: -30 },
});
