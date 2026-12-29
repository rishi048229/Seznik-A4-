import { useFocusEffect } from 'expo-router';
import { useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Dimensions, StyleSheet, View, type ViewInstance } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { IconPressContext } from '@/components/animated-pressable';
import { glyphSourceOf, type AppIconName } from '@/components/app-icon';
import { takeTurns } from '@/components/icons/live-turns';
import { glyphState, parseGlyph, partShows } from '@/components/icons/parse';
import { STORY_MOTIONS, STORY_MS, StoryColors, isGroup, storyArt, storyFrame, storyOf, type StoryFrame, type StoryMotion, type StoryName, type StoryNode, type StoryPath } from '@/components/icons/story';
import { byScheme } from '@/constants/theme';
import { useUiPrefs } from '@/lib/ui-prefs';

type Palette = { line: string; green: string; paper: string; check: string; tag: string; tagInk: string };
const ON_GREEN: Palette = { line: '#FFFFFF', green: '#00B451', paper: 'rgba(255,255,255,0.16)', check: '#FFFFFF', tag: '#FFFFFF', tagInk: '#00592B' };

/** From this size up an icon is live; smaller ones (chips, form headings) stay still. */
const PLAYS_FROM = 26;
/** Before its story starts, an icon eases from how it rests into the first pose, so nothing jumps. */
const LEAD = 0.16;
const AnimatedPath = Animated.createAnimatedComponent(Path);

type Props = {
  name?: AppIconName;
  /** The drawing itself, where no glyph name stands for it. */
  story?: StoryName;
  size?: number;
  /** For icons that stand on a green card or button. */
  onGreen?: boolean;
  /** Set false to keep a large icon still. */
  play?: boolean;
  /** 'start' puts the icon's left edge exactly on the left edge of its place, for icons above left-aligned text. */
  align?: 'center' | 'start';
};

/**
 * A feature icon: Seznik green, drawn straight on the page with no circle or card behind it. The drawings are
 * shared with the website (components/icons/story.ts). Small controls (back, close, more) stay AppIcon.
 */
export function StoryIcon({ name, story: chosen, size = 44, onGreen = false, play, align }: Props) {
  const palette = onGreen ? ON_GREEN : byScheme(StoryColors.light, StoryColors.dark);
  const { iconsMove } = useUiPrefs();
  const source = name ? glyphSourceOf(name) : undefined;
  const story = chosen ?? (source ? storyOf(source.d) : undefined);
  if (!story && !source) return <View style={{ width: size, height: size }} />;
  const still = !iconsMove || !(play ?? size >= PLAYS_FROM);
  if (!story) {
    const glyph = { source: source!.d, state: source!.state, size, palette };
    return still ? <TintedGlyph {...glyph} /> : <LiveGlyph {...glyph} />;
  }
  const art = storyArt(story);
  const { x, y, side } = storyFrame(story, align);
  // The whole 96 grid is drawn larger and moved, so the drawing itself fills the place and nothing that moves is cut off.
  const grid = (size * 96) / side;
  const paint = { size: grid, palette, width: (strokeFor(size) * side) / 96 };
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <View style={{ position: 'absolute', left: (-x * grid) / 96, top: (-y * grid) / 96, width: grid, height: grid }}>
        {still ? <StillArt nodes={art} {...paint} /> : <LiveArt key={story} art={art} {...paint} />}
      </View>
    </View>
  );
}

/** Outline in grid units, so lines stay about 1.6 to 2 px at any size. */
const strokeFor = (size: number) => (size >= 56 ? 3.2 : size >= 40 ? 3.8 : size >= 30 ? 4.6 : 5.4);

function look(paint: StoryPath['paint'], c: Palette, width: number) {
  const line = { strokeWidth: width, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (paint) {
    case 'g': return { fill: c.green };
    case 'glow': return { fill: c.green, fillOpacity: 0.25 };
    case 'w': return { fill: c.paper };
    case 'k': return { fill: c.line };
    case 'gd': return { fill: c.green, stroke: c.line, ...line };
    case 'wd': return { fill: c.paper, stroke: c.line, ...line };
    case 't': return { fill: c.tag };
    // Letters keep their own weight at every size.
    case 'tl': return { fill: 'none', stroke: c.tagInk, ...line, strokeWidth: 4.3 };
    case 'gl': return { fill: 'none', stroke: c.green, ...line, strokeWidth: width + 1 };
    case 'wl': return { fill: 'none', stroke: '#FFFFFF', ...line };
    case 'dk': return { fill: 'none', stroke: c.check, ...line, strokeWidth: width + 1 };
    default: return { fill: 'none', stroke: c.line, ...line };
  }
}

type Paint = { size: number; palette: Palette; width: number };

/** Everything in one Svg, in order; a clipped group needs its own view. */
function StillArt({ nodes, ...paint }: { nodes: StoryNode[] } & Paint): ReactNode {
  return layers(nodes).map((layer, i) =>
    Array.isArray(layer) ? (
      <Sheet key={i} size={paint.size}>
        {layer.map((p, k) => (
          <Path key={k} d={p.d} {...look(p.paint, paint.palette, paint.width)} />
        ))}
      </Sheet>
    ) : (
      <Below key={i} at={layer.below} size={paint.size}>
        <StillArt nodes={layer.kids} {...paint} />
      </Below>
    )
  );
}

function layers(nodes: StoryNode[]) {
  const out: (StoryPath[] | { below: number; kids: StoryNode[] })[] = [];
  const add = (node: StoryNode) => {
    if (isGroup(node)) {
      if (node.below !== undefined) out.push({ below: node.below, kids: node.kids });
      else node.kids.forEach(add);
      return;
    }
    const last = out[out.length - 1];
    if (Array.isArray(last)) last.push(node);
    else out.push([node]);
  };
  nodes.forEach(add);
  return out;
}

function Sheet({ size, children }: { size: number; children: ReactNode }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" style={StyleSheet.absoluteFill}>
      {children}
    </Svg>
  );
}

function Below({ at, size, children }: { at: number; size: number; children: ReactNode }) {
  const top = (at / 96) * size;
  return (
    <View style={{ position: 'absolute', left: 0, top, width: size, height: size - top, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, top: -top, width: size, height: size }}>{children}</View>
    </View>
  );
}

/** Rests as one still drawing; plays when its turn comes (icons/live-turns.ts) or when its button is touched. */
function useTurns() {
  const [playing, setPlaying] = useState(false);
  const place = useRef<ViewInstance>(null);
  const press = useContext(IconPressContext);
  // Nothing outside a pressable reacts to touch; the hook still needs a value to watch.
  const idle = useSharedValue(0);
  const touch = press ?? idle;

  useFocusEffect(useCallback(() => takeTurns({ view: () => place.current, play: () => setPlaying(true) }, Dimensions.get('window').height), []));

  useAnimatedReaction(
    () => touch.value > 0.5,
    (down, was) => {
      if (down && !was) scheduleOnRN(setPlaying, true);
    }
  );

  return { place, playing, stop: () => setPlaying(false) };
}

function LiveArt({ art, ...paint }: { art: StoryNode[] } & Paint) {
  const { place, playing, stop } = useTurns();
  return (
    <View ref={place} collapsable={false} style={{ width: paint.size, height: paint.size }} pointerEvents="none">
      {playing ? <PlayingArt art={art} onEnd={stop} {...paint} /> : <StillArt nodes={art} {...paint} />}
    </View>
  );
}

/** An icon without its own story tips from side to side when its turn comes. */
function LiveGlyph(glyph: { source: string; state?: string; size: number; palette: Palette }) {
  const { place, playing, stop } = useTurns();
  return (
    <View ref={place} collapsable={false} style={{ width: glyph.size, height: glyph.size }} pointerEvents="none">
      {playing ? <TippingGlyph onEnd={stop} {...glyph} /> : <TintedGlyph {...glyph} />}
    </View>
  );
}

function TippingGlyph({ onEnd, ...glyph }: { onEnd: () => void; source: string; state?: string; size: number; palette: Palette }) {
  const t = useStoryTime(onEnd);
  return (
    <MovingGroup motion="tip" origin={[48, 48]} t={t} size={glyph.size}>
      <TintedGlyph {...glyph} />
    </MovingGroup>
  );
}

function PlayingArt({ art, onEnd, ...paint }: { art: StoryNode[]; onEnd: () => void } & Paint) {
  const t = useStoryTime(onEnd);
  return <Moving nodes={art} t={t} {...paint} />;
}

/** Runs from just before the story to its end. The person's "Moving icons" choice counts here, not the phone's setting. */
function useStoryTime(onEnd: () => void) {
  const t = useSharedValue(-LEAD);
  const end = useRef(onEnd);
  useEffect(() => {
    const ms = STORY_MS * (1 + LEAD);
    t.set(withTiming(1, { duration: ms, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
    const id = setTimeout(() => end.current(), ms + 40);
    return () => clearTimeout(id);
  }, [t]);
  return t;
}

function Moving({ nodes, t, ...paint }: { nodes: StoryNode[]; t: SharedValue<number> } & Paint): ReactNode {
  // Neighbours that stand still share one Svg.
  const runs: (StoryPath[] | StoryNode)[] = [];
  for (const node of nodes) {
    const last = runs[runs.length - 1];
    if (!isGroup(node) && !node.motion) {
      if (Array.isArray(last)) last.push(node);
      else runs.push([node]);
    } else runs.push(node);
  }
  return runs.map((run, i) => {
    if (Array.isArray(run)) {
      return (
        <Sheet key={i} size={paint.size}>
          {run.map((p, k) => (
            <Path key={k} d={p.d} {...look(p.paint, paint.palette, paint.width)} />
          ))}
        </Sheet>
      );
    }
    if (!isGroup(run)) return <DrawnLine key={i} path={run} t={t} {...paint} />;
    const kids = <Moving nodes={run.kids} t={t} {...paint} />;
    if (run.below !== undefined) return <Below key={i} at={run.below} size={paint.size}>{kids}</Below>;
    return run.motion ? (
      <MovingGroup key={i} motion={run.motion} origin={run.origin} t={t} size={paint.size}>
        {kids}
      </MovingGroup>
    ) : (
      <View key={i} style={StyleSheet.absoluteFill}>{kids}</View>
    );
  });
}

/** Value of one property at time t, easing in and out between the two poses around it. */
function sample(t: number, at: number[], values: number[]): number {
  'worklet';
  const last = at.length - 1;
  if (t <= at[0]) return values[0];
  if (t >= at[last]) return values[last];
  let i = 0;
  while (t > at[i + 1]) i++;
  const u = (t - at[i]) / (at[i + 1] - at[i]);
  return values[i] + (values[i + 1] - values[i]) * u * u * (3 - 2 * u);
}

/** One property of a motion, starting from how the icon rests. */
const pick = (frames: StoryFrame[], key: keyof StoryFrame, rest: number) => [key === 'at' ? -LEAD : rest, ...frames.map((f) => f[key] ?? rest)];

function MovingGroup({ motion, origin, t, size, children }: { motion: StoryMotion; origin: [number, number]; t: SharedValue<number>; size: number; children: ReactNode }) {
  const frames: StoryFrame[] = STORY_MOTIONS[motion];
  const unit = size / 96;
  const at = pick(frames, 'at', 0);
  const x = pick(frames, 'x', 0);
  const y = pick(frames, 'y', 0);
  const r = pick(frames, 'r', 0);
  const sx = pick(frames, 'sx', 1);
  const sy = pick(frames, 'sy', 1);
  const o = pick(frames, 'o', 1);
  const style = useAnimatedStyle(() => ({
    opacity: sample(t.value, at, o),
    transform: [
      { translateX: sample(t.value, at, x) * unit },
      { translateY: sample(t.value, at, y) * unit },
      { rotate: `${sample(t.value, at, r)}deg` },
      { scaleX: sample(t.value, at, sx) },
      { scaleY: sample(t.value, at, sy) },
    ],
  }));
  return <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: `${(origin[0] / 96) * 100}% ${(origin[1] / 96) * 100}%` }, style]}>{children}</Animated.View>;
}

/** Longer than any line in the set, so the dash always covers it. */
const REACH = 190;

function DrawnLine({ path, t, size, palette, width }: { path: StoryPath; t: SharedValue<number> } & Paint) {
  const frames: StoryFrame[] = STORY_MOTIONS[path.motion ?? 'write'];
  const at = pick(frames, 'at', 0);
  const dash = pick(frames, 'dash', 0);
  const line = useAnimatedProps(() => {
    const hidden = sample(t.value, at, dash);
    // A round cap would leave a dot at the start of a line that is not drawn yet.
    return { strokeDashoffset: hidden * REACH, strokeOpacity: hidden > 0.985 ? 0 : 1 };
  });
  return (
    <Sheet size={size}>
      <AnimatedPath d={path.d} {...look(path.paint, palette, width)} strokeDasharray={[REACH, REACH]} animatedProps={line} />
    </Sheet>
  );
}

/** A subject without its own story: its line glyph in the same three colours. */
function TintedGlyph({ source, state, size, palette }: { source: string; state?: string; size: number; palette: Palette }) {
  const glyph = parseGlyph(source);
  const now = glyphState(glyph, state, false);
  const width = strokeFor(size) / 4;
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Svg width={size} height={size} viewBox="2.2 2.2 19.6 19.6">
        {glyph.parts.filter((part) => partShows(part, now)).map((part, i) => {
          const solid = part.kind === 'fill' || part.kind === 'ink' || part.kind === 'redFill';
          const accent = part.kind === 'fill' || part.kind === 'accent';
          const tint = accent ? palette.green : palette.line;
          return (
            <Path
              key={i}
              d={part.d}
              fill={solid ? tint : part.kind === 'body' ? palette.paper : 'none'}
              stroke={solid ? 'none' : tint}
              strokeWidth={accent ? width + 0.35 : width}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}
      </Svg>
    </View>
  );
}
