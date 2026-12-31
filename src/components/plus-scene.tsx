import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { CloudFolder } from '@/components/cloud-folder';
import { ThemedText } from '@/components/themed-text';
import { Colors, Glass, themedStyles } from '@/constants/theme';
import type { PlanFeature } from '@/lib/plan';
import { FILE_COLORS, PLUS_SCENES, poseAt, printedAt, RATIO, STAGE, type Actor, type PlusPicture } from '@/lib/plus-scenes';
import { printerPhoto } from '@/lib/printer/models';
import { useUiPrefs } from '@/lib/ui-prefs';

const PICTURES: Record<PlusPicture, ImageSourcePropType> = {
  'phone-files': require('@/assets/images/plus/phone-files.webp'),
  'phone-home': require('@/assets/images/plus/phone-home.webp'),
  laptop: require('@/assets/images/plus/laptop.webp'),
  rent: require('@/assets/images/plus/rent.webp'),
  resume: require('@/assets/images/plus/resume.webp'),
  legal: require('@/assets/images/plus/legal.webp'),
  price: require('@/assets/images/plus/price.webp'),
  project: require('@/assets/images/plus/project.webp'),
};

type Props = { id: PlanFeature; width: number; from?: number; onStep?: (step: number) => void; onEnd?: () => void };

/**
 * One Plus feature as a short moving scene (the scenes are in src/lib/plus-scenes.ts, shared with the website).
 * One clock moves everything, and it stops at the end. Give it a new `key` to play it from another second.
 */
export function PlusScene({ id, width, from = 0, onStep, onEnd }: Props) {
  const { reduceMotion } = useUiPrefs();
  const scene = PLUS_SCENES[id];
  /** Where this run starts, and which run it is. */
  const [run, setRun] = useState({ from, n: 0 });
  const [over, setOver] = useState(false);
  const still = from ? Math.min(scene.seconds, from + 2) : scene.still;
  const t = useSharedValue(reduceMotion ? still : from);
  const say = useRef({ onStep, onEnd });
  useEffect(() => {
    say.current = { onStep, onEnd };
  });
  useEffect(() => {
    if (reduceMotion) {
      t.set(still);
      return;
    }
    t.set(run.from);
    t.set(withTiming(scene.seconds, { duration: (scene.seconds - run.from) * 1000, easing: Easing.linear }));
    const timers = scene.steps.flatMap((s, i) => (s.at >= run.from ? [setTimeout(() => say.current.onStep?.(i), (s.at - run.from) * 1000)] : []));
    timers.push(
      setTimeout(() => {
        setOver(true);
        say.current.onEnd?.();
      }, (scene.seconds - run.from) * 1000),
    );
    return () => {
      timers.forEach(clearTimeout);
      cancelAnimation(t);
    };
  }, [reduceMotion, run, scene, still, t]);
  const k = width / STAGE.width;
  return (
    <View style={{ width, height: STAGE.height * k }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, styles.stage]}>
        {scene.actors.map((actor, i) => (
          <Thing key={i} actor={actor} t={t} k={k} from={reduceMotion ? still : run.from} run={run.n} still={reduceMotion} />
        ))}
      </View>
      {over && !reduceMotion ? (
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel="Play again"
          onPress={() => {
            setOver(false);
            setRun((r) => ({ from: 0, n: r.n + 1 }));
          }}
          style={styles.again}>
          <AppIcon name="refresh" size={15} color={Colors.light.text} />
          <ThemedText type="caption">Play again</ThemedText>
        </AnimatedPressable>
      ) : null}
    </View>
  );
}

type ThingProps = { actor: Actor; t: SharedValue<number>; k: number; from: number; run: number; still: boolean };

function Thing({ actor, t, k, from, run, still }: ThingProps) {
  const ratio = actor.kind in RATIO ? RATIO[actor.kind as keyof typeof RATIO] : 0;
  const w = actor.w * k;
  const h = ratio ? w / ratio : 0;
  /** Bubbles and tags are as high as their words: measured once, to stay centred. */
  const [measured, setMeasured] = useState(0);
  const high = h || measured;
  const frames = actor.frames;
  const pose = useAnimatedStyle(() => {
    const [x, y, scale, turn, opacity] = poseAt(frames, t.get());
    return { opacity, transform: [{ translateX: x * k - w / 2 }, { translateY: y * k - high / 2 }, { rotate: `${turn}deg` }, { scale }] };
  });
  return (
    <Animated.View onLayout={h || actor.kind === 'path' ? undefined : (event) => setMeasured(event.nativeEvent.layout.height)} style={[styles.thing, { width: w, height: h || undefined }, pose]}>
      {actor.kind === 'print' ? <Print actor={actor} t={t} h={h} /> : actor.kind === 'folder' ? <SceneFolder key={run} actor={actor} width={w} from={from} still={still} /> : <Look actor={actor} k={k} w={w} h={h} />}
    </Animated.View>
  );
}

function Look({ actor, k, w, h }: { actor: Actor; k: number; w: number; h: number }) {
  switch (actor.kind) {
    case 'phone':
      return (
        <View style={[styles.phone, { width: w, height: h, padding: 2.7 * k, borderRadius: 9.4 * k }]}>
          <Image source={PICTURES[actor.picture]} style={[styles.fill, { borderRadius: 6.8 * k }]} resizeMode="cover" />
        </View>
      );
    case 'laptop':
      return (
        <View style={{ width: w, height: h }}>
          <View style={[styles.lid, { height: h - 5 * k, padding: 2.7 * k, borderTopLeftRadius: 5.4 * k, borderTopRightRadius: 5.4 * k }]}>
            <Image source={PICTURES[actor.picture]} style={[styles.fill, { borderRadius: 2 * k }]} resizeMode="cover" />
          </View>
          <View style={[styles.base, { height: 6 * k, marginHorizontal: -8.6 * k, borderBottomLeftRadius: 5 * k, borderBottomRightRadius: 5 * k }]} />
        </View>
      );
    case 'page':
      return (
        <View style={[styles.paper, { width: w, height: h, borderRadius: 1.8 * k }]}>
          <Image source={PICTURES[actor.picture]} style={[styles.fill, { borderRadius: 1.8 * k }]} resizeMode="cover" />
        </View>
      );
    case 'printer':
      return <Image source={printerPhoto('a4-lite')!} style={{ width: w, height: h }} resizeMode="contain" />;
    case 'path':
      return <View style={styles.path} />;
    case 'swap':
      return (
        <View style={[styles.swap, { width: w, height: w, borderRadius: w / 2 }]}>
          <AppIcon name="refresh" size={w * 0.54} color="#FFFFFF" />
        </View>
      );
    case 'file':
      return (
        <View style={[styles.paper, styles.file, { width: w, height: h, padding: 4.3 * k, gap: 3 * k, borderRadius: 1.8 * k }]}>
          <View style={{ paddingHorizontal: 2.5 * k, borderRadius: 1.8 * k, backgroundColor: FILE_COLORS[actor.mark] }}>
            <ThemedText maxFontSizeMultiplier={1} style={{ color: '#FFFFFF', fontSize: 6.8 * k, lineHeight: 10.5 * k, fontWeight: '700' }}>
              {actor.mark}
            </ThemedText>
          </View>
          {(['100%', '100%', '60%'] as const).map((line, i) => (
            <View key={i} style={{ width: line, height: 2.5 * k, borderRadius: 2 * k, backgroundColor: '#CFD7D2' }} />
          ))}
        </View>
      );
    case 'bubble':
      return (
        <View style={[styles.card, { paddingVertical: 7 * k, paddingHorizontal: 9.4 * k, borderRadius: 12 * k }, actor.mine ? [styles.mine, { borderBottomRightRadius: 3 * k }] : { borderBottomLeftRadius: 3 * k }]}>
          <ThemedText maxFontSizeMultiplier={1} style={{ color: actor.mine ? '#04140A' : '#14211A', fontSize: 11.2 * k, lineHeight: 14.6 * k, fontWeight: '600' }}>
            {actor.text}
          </ThemedText>
        </View>
      );
    case 'tag':
      return (
        <View style={[styles.card, { paddingVertical: 4 * k, borderRadius: 14 * k }, actor.strong && styles.strong]}>
          <ThemedText maxFontSizeMultiplier={1} numberOfLines={1} style={{ textAlign: 'center', color: actor.strong ? '#04140A' : '#14211A', fontSize: 9.7 * k, lineHeight: 13 * k, fontWeight: '600' }}>
            {actor.text}
          </ThemedText>
        </View>
      );
    default:
      return null;
  }
}

function Print({ actor, t, h }: { actor: Extract<Actor, { kind: 'print' }>; t: SharedValue<number>; h: number }) {
  const out = actor.out;
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - printedAt(out, t.get())) * h }] }));
  return (
    <View style={[styles.fill, styles.clip]}>
      <Animated.View style={[styles.fill, style]}>
        <Image source={PICTURES[actor.picture]} style={styles.fill} resizeMode="cover" />
      </Animated.View>
    </View>
  );
}

function SceneFolder({ actor, width, from, still }: { actor: Extract<Actor, { kind: 'folder' }>; width: number; from: number; still: boolean }) {
  const times = actor.open;
  const [open, setOpen] = useState(times.some(([a, b]) => from >= a && from < b));
  useEffect(() => {
    if (still) return;
    const timers = times.flatMap(([a, b]) => [
      ...(a >= from ? [setTimeout(() => setOpen(true), (a - from) * 1000)] : []),
      ...(b >= from ? [setTimeout(() => setOpen(false), (b - from) * 1000)] : []),
    ]);
    return () => timers.forEach(clearTimeout);
  }, [from, still, times]);
  return <CloudFolder folder={actor} files={[]} width={width} open={open} />;
}

const styles = themedStyles(() =>
  StyleSheet.create({
    stage: { overflow: 'hidden', borderRadius: 18, backgroundColor: 'rgba(0, 180, 81, 0.1)', experimental_backgroundImage: 'linear-gradient(180deg, rgba(0, 180, 81, 0.16), rgba(0, 180, 81, 0))' },
    thing: { position: 'absolute', left: 0, top: 0 },
    fill: { width: '100%', height: '100%' },
    clip: { overflow: 'hidden' },
    phone: { backgroundColor: '#14211A', boxShadow: '0 6px 12px rgba(0, 16, 8, 0.3)' },
    lid: { backgroundColor: '#14211A' },
    base: { backgroundColor: '#A9B3AD' },
    paper: { backgroundColor: '#FFFFFF', boxShadow: '0 2px 7px rgba(0, 16, 8, 0.32)' },
    file: { alignItems: 'flex-start' },
    path: { borderTopWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(0, 180, 81, 0.5)' },
    swap: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#00B451', boxShadow: '0 0 0 5px rgba(0, 180, 81, 0.24)' },
    card: { backgroundColor: '#FFFFFF', boxShadow: '0 3px 9px rgba(0, 16, 8, 0.24)' },
    mine: { backgroundColor: '#00B451' },
    strong: { backgroundColor: '#00B451' },
    again: { position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: Glass.border, backgroundColor: Colors.light.surface },
  }),
);
