import { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Motion } from '@/constants/motion';
import { BrandFonts, themedStyles } from '@/constants/theme';
import { PHOTO_ASPECT, SEZNIK_FAMILIES, familyLabel, printerPhoto, type SeznikFamily } from '@/lib/printer/models';
import { useUiPrefs } from '@/lib/ui-prefs';

/** What the printer page is doing. */
export type ConnectState = 'idle' | 'searching' | 'found' | 'connecting' | 'connected' | 'failed' | 'timeout';

const CHIP: Record<ConnectState, { text: string; dot: string }> = {
  idle: { text: 'Not connected', dot: '#FFB7A4' },
  searching: { text: 'Searching', dot: '#FFE08A' },
  found: { text: 'Found', dot: '#7CF5B0' },
  connecting: { text: 'Connecting', dot: '#FFE08A' },
  connected: { text: 'Connected', dot: '#7CF5B0' },
  failed: { text: 'Not connected', dot: '#FFB7A4' },
  timeout: { text: 'Not found', dot: '#FFB7A4' },
};
const STEPS = ['Find', 'Connect', 'Print'];
/** How many steps are done, and the one going on now. */
const DONE: Record<ConnectState, number> = { idle: 0, searching: 0, timeout: 0, found: 1, failed: 1, connecting: 1, connected: 3 };

type Props = {
  family: SeznikFamily | null;
  state: ConnectState;
  headline: string;
  subline: string | null;
  /** null while there is nothing to search for. */
  searchLabel: string | null;
  onSearch: () => void;
  onHelp?: () => void;
};

/** The top of the printer page: the person's own printer as a photo (both models while it is not known), what is going on, and what to do next. */
export function PrinterHero({ family, state, headline, subline, searchLabel, onSearch, onHelp }: Props) {
  const busy = state === 'searching' || state === 'connecting';
  const families = family ? [family] : SEZNIK_FAMILIES;
  const done = DONE[state];
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.model}>
          {family ? `Seznik ${familyLabel(family)}` : 'Seznik printers'}
        </Text>
        <View style={styles.chip}>
          <View style={[styles.dot, { backgroundColor: CHIP[state].dot }]} />
          <Text maxFontSizeMultiplier={1.2} style={styles.chipText}>
            {CHIP[state].text}
          </Text>
        </View>
      </View>

      <View style={styles.plate}>
        <Animated.View key={family ?? 'both'} entering={FadeIn.duration(260)} exiting={FadeOut.duration(120)} style={styles.photos}>
          {families.map((f) => (
            <View key={f} style={{ width: family ? '88%' : '46%', aspectRatio: PHOTO_ASPECT[f] }}>
              <Image source={printerPhoto(f)!} style={styles.photo} resizeMode="contain" accessibilityIgnoresInvertColors />
            </View>
          ))}
        </Animated.View>
        {busy ? <Sweep /> : null}
      </View>

      <View style={styles.steps} accessible accessibilityLabel={done === 3 ? 'All steps done' : `Step ${done + 1} of 3: ${STEPS[done]}`}>
        {STEPS.map((step, i) => (
          <View key={step} style={styles.step}>
            <View style={[styles.bar, i < done && styles.barDone, i === done && styles.barNow]} />
            <Text maxFontSizeMultiplier={1.2} style={[styles.stepText, i <= done && styles.stepOn]}>
              {step}
            </Text>
          </View>
        ))}
      </View>

      <Animated.View key={`${state}-${headline}`} entering={FadeIn.duration(Motion.enterMs)} style={styles.words}>
        <Text maxFontSizeMultiplier={1.3} style={styles.headline} accessibilityLiveRegion="polite">
          {headline}
        </Text>
        {subline ? (
          <Text maxFontSizeMultiplier={1.4} style={styles.subline}>
            {subline}
          </Text>
        ) : null}
      </Animated.View>

      {searchLabel ? (
        <View style={styles.actions}>
          <HeroButton label={searchLabel} icon="search" onPress={onSearch} />
          {onHelp ? <HeroButton label="Help" icon="help-circle" onPress={onHelp} quiet /> : null}
        </View>
      ) : null}
    </View>
  );
}

function HeroButton({ label, icon, onPress, quiet }: { label: string; icon: AppIconName; onPress: () => void; quiet?: boolean }) {
  return (
    <AnimatedPressable accessibilityLabel={label} onPress={onPress} style={[styles.button, quiet && styles.buttonQuiet]}>
      <AppIcon name={icon} size={19} color={quiet ? '#FFFFFF' : '#00592B'} />
      <Text maxFontSizeMultiplier={1.2} style={[styles.buttonText, quiet && styles.buttonTextQuiet]}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

/** A thin line that runs under the printer while the phone is searching or connecting. */
function Sweep() {
  const { reduceMotion } = useUiPrefs();
  const at = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    at.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) }), -1, true));
    return () => cancelAnimation(at);
  }, [at, reduceMotion]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: at.get() * 144 }] }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.runner, style]} />
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: {
      padding: 18,
      gap: 16,
      borderRadius: 28,
      overflow: 'hidden',
      backgroundColor: '#0B7A3B',
      experimental_backgroundImage: 'radial-gradient(circle at 85% 0%, rgba(120, 255, 180, 0.28), transparent 55%), linear-gradient(160deg, #13924A 0%, #0B7A3B 45%, #00652D 100%)',
    },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    model: { flexShrink: 1, fontFamily: BrandFonts.semibold, fontSize: 15, lineHeight: 20, color: '#FFFFFF' },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: 'rgba(0, 0, 0, 0.2)' },
    dot: { width: 7, height: 7, borderRadius: 4 },
    chipText: { fontFamily: BrandFonts.semibold, fontSize: 12.5, lineHeight: 16, color: '#FFFFFF' },
    plate: { height: 148, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F6F3' },
    photos: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    photo: { width: '100%', height: '100%' },
    track: { position: 'absolute', bottom: 16, width: 200, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: 'rgba(0, 89, 43, 0.14)' },
    runner: { width: 56, height: 4, borderRadius: 2, backgroundColor: '#00B451' },
    steps: { flexDirection: 'row', gap: 8 },
    step: { flex: 1, gap: 6 },
    bar: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255, 255, 255, 0.22)' },
    barDone: { backgroundColor: '#7CF5B0' },
    barNow: { backgroundColor: '#FFFFFF' },
    stepText: { fontFamily: BrandFonts.medium, fontSize: 12.5, lineHeight: 16, color: 'rgba(255, 255, 255, 0.72)' },
    stepOn: { fontFamily: BrandFonts.semibold, color: '#FFFFFF' },
    words: { gap: 4 },
    headline: { fontFamily: BrandFonts.bold, fontSize: 24, lineHeight: 29, letterSpacing: -0.5, color: '#FFFFFF' },
    subline: { fontFamily: BrandFonts.medium, fontSize: 14.5, lineHeight: 20, color: 'rgba(255, 255, 255, 0.86)' },
    actions: { flexDirection: 'row', gap: 10 },
    button: { flex: 1, minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 25, backgroundColor: '#FFFFFF' },
    buttonQuiet: { flex: 0, minWidth: 104, backgroundColor: 'rgba(255, 255, 255, 0.16)' },
    buttonText: { fontFamily: BrandFonts.semibold, fontSize: 16, lineHeight: 20, color: '#00592B' },
    buttonTextQuiet: { color: '#FFFFFF' },
  }),
);
