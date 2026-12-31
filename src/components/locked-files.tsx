import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { AnimatedPressable } from '@/components/animated-pressable';
import { CloudFolder } from '@/components/cloud-folder';
import { PlusScene } from '@/components/plus-scene';
import { ThemedText } from '@/components/themed-text';
import { Colors, Glass, themedStyles } from '@/constants/theme';
import type { FileKind } from '@/lib/cloud-files';
import { foldersOf } from '@/lib/cloud-folders';
import { EXAMPLE_FILES, PADLOCK, PEEK_MS } from '@/lib/cloud-intro';
import { PLUS_SCENES } from '@/lib/plus-scenes';
import { useUiPrefs } from '@/lib/ui-prefs';

const FOLDERS = foldersOf([]);
/** Names that do not fit on the folders of a small phone. */
const SHORT: Record<string, string> = { slides: 'Slides', other: 'Other' };
const GAP = 12;
const PAD = 16;

/** Cloud files on the Free plan: the real folders behind padlocks, and a short scene of what they do. */
export function LockedFiles() {
  /** Measured, so the folders and the scene fit every phone and tablet. */
  const [width, setWidth] = useState(0);
  /** The folder just tapped shows its papers and shakes its lock; `n` counts the taps. */
  const [peek, setPeek] = useState<{ id: string; n: number } | null>(null);
  useEffect(() => {
    if (!peek) return;
    const timer = setTimeout(() => setPeek(null), PEEK_MS);
    return () => clearTimeout(timer);
  }, [peek]);
  const inner = width - 2 * PAD - 2;
  const folderWidth = Math.floor((inner - 2 * GAP) / 3);
  return (
    <View style={styles.page} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={styles.card}>
        <View style={styles.head}>
          <View style={styles.big}>
            <Padlock size={30} color="#FFFFFF" hole={Colors.light.primarySolid} wait={200} />
          </View>
          <View style={styles.words}>
            <ThemedText type="subheading">Your folders are ready</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              Professional unlocks them. Tap one to look inside. The files are examples.
            </ThemedText>
          </View>
        </View>
        <View style={styles.grid}>
          {(width ? FOLDERS : []).map((f, i) => (
            <AnimatedPressable key={f.id} accessibilityRole="button" accessibilityLabel={`${f.label} folder, locked`} onPress={() => setPeek((p) => ({ id: f.id, n: (p?.n ?? 0) + 1 }))}>
              <CloudFolder folder={folderWidth < 100 ? { ...f, label: SHORT[f.id] ?? f.label } : f} files={EXAMPLE_FILES[f.id as FileKind]} width={folderWidth} open={peek?.id === f.id} />
              <FolderLock top={folderWidth * 0.41} wait={300 + i * 110} shake={peek?.id === f.id ? peek.n : 0} />
            </AnimatedPressable>
          ))}
        </View>
      </View>
      {width ? <Explainer width={inner} /> : null}
    </View>
  );
}

function FolderLock({ top, wait, shake }: { top: number; wait: number; shake: number }) {
  const { reduceMotion } = useUiPrefs();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (!shake || reduceMotion) return;
    turn.set(withSequence(...[-16, 16, -12, 12, 0].map((to) => withTiming(to, { duration: 90 }))));
  }, [reduceMotion, shake, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.lock, { top }, style]}>
      <Padlock size={14} color="#1B2420" hole="#FFFDF6" wait={wait} />
    </Animated.View>
  );
}

/** The shackle drops into the body once, when the page opens. */
function Padlock({ size, color, hole, wait }: { size: number; color: string; hole: string; wait: number }) {
  const { reduceMotion } = useUiPrefs();
  const up = useSharedValue(reduceMotion ? 0 : 1);
  useEffect(() => {
    up.set(reduceMotion ? 0 : withDelay(wait, withSpring(0, { damping: 9, stiffness: 190, mass: 0.7 })));
  }, [reduceMotion, up, wait]);
  const lift = (PADLOCK.lift * size) / 24;
  const shackle = useAnimatedStyle(() => ({ transform: [{ translateY: -lift * up.get() }] }));
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, shackle]}>
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d={PADLOCK.shackle} stroke={color} strokeWidth={2.2} strokeLinecap="round" fill="none" />
        </Svg>
      </Animated.View>
      <Svg width={size} height={size} viewBox="0 0 24 24" style={StyleSheet.absoluteFill}>
        <Rect x={4.5} y={10.5} width={15} height={10.5} rx={3} fill={color} />
        <Path d="M12 14.4v2.6" stroke={hole} strokeWidth={2.2} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

function Explainer({ width }: { width: number }) {
  const [step, setStep] = useState(0);
  /** A tapped step plays from its own second. */
  const [play, setPlay] = useState({ from: 0, n: 0 });
  return (
    <View style={styles.card}>
      <PlusScene key={play.n} id="cloud_sync" width={width} from={play.from} onStep={setStep} />
      <View>
        {PLUS_SCENES.cloud_sync.steps.map((s, i) => {
          const on = i === step;
          return (
            <AnimatedPressable
              key={s.title}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${s.title}. ${s.text}`}
              onPress={() => {
                setStep(i);
                setPlay((p) => ({ from: s.at, n: p.n + 1 }));
              }}
              style={[styles.step, on && styles.stepOn]}>
              <View style={[styles.number, on && styles.numberOn]}>
                <ThemedText type="smallBold" style={on ? styles.numberTextOn : undefined}>
                  {i + 1}
                </ThemedText>
              </View>
              <View style={styles.words}>
                <ThemedText type="smallBold">{s.title}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {s.text}
                </ThemedText>
              </View>
            </AnimatedPressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    page: { gap: 16 },
    card: { gap: 14, padding: PAD, borderRadius: 24, borderWidth: 1, borderColor: Glass.border, backgroundColor: Colors.light.surface },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    big: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.primarySolid },
    words: { flex: 1 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: 10 },
    lock: { position: 'absolute', left: 6, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFDF6', boxShadow: '0 1px 4px rgba(20, 30, 24, 0.28)' },
    step: { flexDirection: 'row', gap: 12, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 14 },
    stepOn: { backgroundColor: Glass.border },
    number: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: Glass.border },
    numberOn: { backgroundColor: '#00B451' },
    numberTextOn: { color: '#04140A' },
  }),
);
