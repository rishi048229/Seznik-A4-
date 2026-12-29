import { useContext, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { IconPressContext } from '@/components/animated-pressable';
import { isGlyphName, type GlyphName } from '@/components/icons/drawn';
import * as Glyphs from '@/components/icons/glyphs';
import { glyphState, parseGlyph, partPlace, partRuns, partShows, pathReach, type GlyphPart, type GlyphRun } from '@/components/icons/parse';
import { Motion } from '@/constants/motion';
import { Colors } from '@/constants/theme';
import { useUiPrefs } from '@/lib/ui-prefs';

export { isGlyphName, type GlyphName };

const SOURCES: Record<string, string> = Glyphs;

export const glyphSource = (name: GlyphName) => SOURCES[name];

/** The states a glyph can be in ("printer": idle, printing, done, error, …). */
export function glyphStates(name: GlyphName): string[] {
  return parseGlyph(SOURCES[name]).states;
}

type Props = {
  name: GlyphName;
  /** Named state of the glyph. Changing it morphs the drawing. */
  state?: string;
  /** Selected / current: closed shapes get a soft fill, and on/off icons switch to "on". */
  selected?: boolean;
  size?: number;
  /** Line colour. */
  color: string;
  /** Colour of the accent part. */
  accent: string;
  strokeWidth?: number;
};

const AnimatedPath = Animated.createAnimatedComponent(Path);
const FILLED = new Set(['fill', 'ink', 'redFill']);
const SPIN = { duration: 1000, easing: Easing.linear };
const PULSE = { duration: 1100, easing: Easing.inOut(Easing.sin) };
const FEED = { duration: 1300, easing: Easing.inOut(Easing.cubic) };
const INSTANT = { duration: 0 };

/**
 * Draws one of the shared Seznik glyphs (components/icons/glyphs.ts). When the state changes, lines draw in
 * or out, fills fade and parts turn or slide; nothing repeats unless the glyph is in a working state
 * (printing, syncing, searching). Parts that never move share one Svg, so plain icons stay cheap in lists.
 */
export function LiveIcon(props: Props) {
  const { parts } = parseGlyph(SOURCES[props.name]);
  const moves = props.selected !== undefined || parts.some((part) => part.shows || part.places || part.run);
  return moves ? <MovingIcon {...props} /> : <PlainIcon parts={parts} {...props} />;
}

/** Most small icons (arrows, close, search) have one look only: a plain drawing without any animation set-up. */
function PlainIcon({ parts, size = 24, color, accent, strokeWidth = 1.8 }: Props & { parts: GlyphPart[] }) {
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {parts.map((part, at) => (
          <Path key={at} d={part.d} {...look(part, { color, accent, strokeWidth })} />
        ))}
      </Svg>
    </View>
  );
}

function MovingIcon({ name, state, selected, size = 24, color, accent, strokeWidth = 1.8 }: Props) {
  const glyph = parseGlyph(SOURCES[name]);
  const now = glyphState(glyph, state, selected);
  const { reduceMotion } = useUiPrefs();
  const press = useContext(IconPressContext);
  const pop = useSharedValue(0);
  const wasSelected = useRef(selected);

  useEffect(() => {
    const turnedOn = selected && !wasSelected.current;
    wasSelected.current = selected;
    if (turnedOn && !reduceMotion) pop.set(withSequence(withTiming(1, Motion.pressIn), withTiming(0, Motion.pressOut)));
  }, [pop, reduceMotion, selected]);

  // One small answer to the finger and to being selected, then still.
  const settle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pop.value * 0.1 + (press && !reduceMotion ? press.value * 0.06 : 0) }],
  }));

  const paint = { color, accent, strokeWidth };
  const groups: GlyphPart[][] = [];
  let open = false;
  for (const part of glyph.parts) {
    const still = !part.shows && !part.places && !part.run;
    if (still && open) groups[groups.length - 1].push(part);
    else groups.push([part]);
    open = still;
  }

  return (
    <Animated.View style={[{ width: size, height: size }, settle]} pointerEvents="none">
      {selected === undefined ? null : <SoftFill parts={glyph.parts} state={now} size={size} accent={accent} on={selected} still={reduceMotion} />}
      {groups.map((parts, index) => {
        const [part] = parts;
        if (!part.shows && !part.places && !part.run) {
          return (
            <Svg key={index} width={size} height={size} viewBox="0 0 24 24" style={StyleSheet.absoluteFill}>
              {parts.map((item, at) => (
                <Path key={at} d={item.d} {...look(item, paint)} />
              ))}
            </Svg>
          );
        }
        const layer = <StateLayer key={index} part={part} state={now} size={size} paint={paint} still={reduceMotion} />;
        return part.run ? (
          <RunLayer key={index} run={part.run} on={partRuns(part, now) && !reduceMotion} origin={part.origin} unit={size / 24}>
            {layer}
          </RunLayer>
        ) : (
          layer
        );
      })}
    </Animated.View>
  );
}

type Paint = { color: string; accent: string; strokeWidth: number };

function look(part: GlyphPart, { color, accent, strokeWidth }: Paint) {
  const red = part.kind === 'red' || part.kind === 'redFill';
  const tint = red ? Colors.light.danger : part.kind === 'accent' || part.kind === 'fill' ? accent : color;
  if (FILLED.has(part.kind)) return { fill: tint, stroke: 'none' };
  return {
    fill: 'none',
    stroke: tint,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    strokeOpacity: part.kind === 'faint' ? 0.32 : 1,
  };
}

/** The tint inside closed shapes while the icon is selected. */
function SoftFill({ parts, state, size, accent, on, still }: { parts: GlyphPart[]; state?: string; size: number; accent: string; on: boolean; still: boolean }) {
  const style = useAnimatedStyle(() => ({ opacity: withTiming(on ? 0.18 : 0, still ? INSTANT : Motion.change) }));
  const bodies = parts.filter((part) => part.kind === 'body' && !part.places && partShows(part, state));
  if (!bodies.length) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {bodies.map((part, index) => (
          <Path key={index} d={part.d} fill={accent} />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** One part that appears, leaves, turns or slides with the state. */
function StateLayer({ part, state, size, paint, still }: { part: GlyphPart; state?: string; size: number; paint: Paint; still: boolean }) {
  const shown = partShows(part, state);
  const { x, y, turn, sx, sy } = partPlace(part, state);
  const unit = size / 24;
  const timing = still ? INSTANT : Motion.change;
  const drawn = Boolean(part.shows) && !FILLED.has(part.kind);
  const reach = drawn ? pathReach(part.d) : 0;

  const style = useAnimatedStyle(() => ({
    opacity: withTiming(shown ? 1 : 0, timing),
    transform: [
      { translateX: withTiming(x * unit, timing) },
      { translateY: withTiming(y * unit, timing) },
      { rotate: withTiming(`${turn}deg`, timing) },
      { scaleX: withTiming(sx, timing) },
      { scaleY: withTiming(sy, timing) },
    ],
  }));
  const line = useAnimatedProps(() => ({ strokeDashoffset: withTiming(shown ? 0 : reach, timing) }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: originOf(part.origin) }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {drawn ? <AnimatedPath d={part.d} {...look(part, paint)} strokeDasharray={[reach, reach]} animatedProps={line} /> : <Path d={part.d} {...look(part, paint)} />}
      </Svg>
    </Animated.View>
  );
}

const originOf = ([x, y]: [number, number]) => `${(x / 24) * 100}% ${(y / 24) * 100}%`;

/** Motion that repeats only while the work it stands for is going on. */
function RunLayer({ run, on, origin, unit, children }: { run: GlyphRun; on: boolean; origin: [number, number]; unit: number; children: React.ReactNode }) {
  const loop = useSharedValue(0);

  useEffect(() => {
    if (!on) return;
    loop.set(0);
    loop.set(withRepeat(withTiming(1, run === 'spin' ? SPIN : run === 'pulse' ? PULSE : FEED), -1, run === 'pulse'));
    return () => {
      cancelAnimation(loop);
      loop.set(0);
    };
  }, [loop, on, run]);

  const style = useAnimatedStyle(() => {
    const t = loop.value;
    if (!on) return { opacity: 1, transform: [{ translateY: 0 }, { rotate: '0deg' }] };
    if (run === 'spin') return { opacity: 1, transform: [{ translateY: 0 }, { rotate: `${t * 360}deg` }] };
    if (run === 'pulse') return { opacity: 1 - t * 0.75, transform: [{ translateY: 0 }, { rotate: '0deg' }] };
    // Feed: paper slides in, rests, and leaves.
    const slide = t < 0.35 ? -4 * (1 - t / 0.35) : t > 0.75 ? 3 * ((t - 0.75) / 0.25) : 0;
    const seen = t < 0.35 ? t / 0.35 : t > 0.75 ? 1 - (t - 0.75) / 0.25 : 1;
    return { opacity: seen, transform: [{ translateY: slide * unit }, { rotate: '0deg' }] };
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: originOf(origin) }, style]}>
      <View style={StyleSheet.absoluteFill}>{children}</View>
    </Animated.View>
  );
}
