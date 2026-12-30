/** Home's printer: one low card. Not connected: a signal goes out from the printer. Connected: a page comes out of it. */
import { type Href, router } from 'expo-router';
import { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { StoryIcon } from '@/components/story-icon';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';
import { PHOTO_ASPECT, familyLabel, printerFamily, printerPhoto } from '@/lib/printer/models';
import { useLastPrinter } from '@/lib/printer/last-printer';
import { batteryLabel, type PrinterStatus } from '@/lib/printer/use-printer';
import { useUiPrefs } from '@/lib/ui-prefs';

const PHOTO_W = 92;

export function PrinterCard({ printer }: { printer: PrinterStatus }) {
  const last = useLastPrinter();
  // Not connected: the printer used last, not always the A4 Lite.
  const known = printer.connected ? printerFamily(printer.model as never, printer.name) : (last?.family ?? null);
  const family = known === 'a4-hd' ? 'a4-hd' : 'a4-lite';
  const battery = batteryLabel(printer.info);
  const percent = battery?.endsWith('%') ? Math.max(0, Math.min(100, Number.parseFloat(battery))) : null;
  const paper = printer.info?.paper?.trim();
  const name = printer.connected ? (familyLabel(known) ?? printer.name ?? 'Your printer') : (familyLabel(known) ?? last?.name ?? 'Connect printer');
  const line = printer.connected ? [battery ? null : 'Ready to print', paper].filter(Boolean).join(' · ') : last ? 'Used last. Tap to connect' : 'A4 Lite or A4 HD';
  const label = printer.connected ? `${name} connected${battery ? `, battery ${battery}` : ''}. Open printer` : last ? `${name}, used last, not connected. Connect` : 'Connect your Seznik printer';
  return (
    <AnimatedPressable accessibilityLabel={label} onPress={() => router.push('/connect' as Href)} style={styles.card}>
      <View style={styles.plate}>
        {printer.connected ? <PageOut key="page" /> : <Signal key="signal" />}
        <Image source={printerPhoto(family)!} style={{ width: PHOTO_W, height: PHOTO_W / PHOTO_ASPECT[family] }} resizeMode="contain" accessibilityIgnoresInvertColors />
      </View>
      <Animated.View key={String(printer.connected)} entering={FadeIn.duration(260)} style={styles.words}>
        <View style={styles.state}>
          <View style={[styles.stateDot, !printer.connected && styles.stateDotOff]} />
          <Text maxFontSizeMultiplier={1.2} style={styles.stateText}>
            {printer.connected ? 'Connected' : 'Not connected'}
          </Text>
        </View>
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.name}>
          {name}
        </Text>
        <View style={styles.meta}>
          {percent !== null ? (
            <View style={styles.battery}>
              <View style={[styles.batteryFill, { width: `${percent}%` }, percent <= 20 && styles.batteryLow]} />
            </View>
          ) : null}
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.line}>
            {[percent !== null ? battery : null, line].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </Animated.View>
      <View style={styles.go}>
        <AppIcon name={printer.connected ? 'chevron-forward' : 'bluetooth'} size={20} color="#00592B" />
      </View>
    </AnimatedPressable>
  );
}

/** Two rings leave the printer three times, then rest. */
function Signal() {
  const { reduceMotion } = useUiPrefs();
  const a = useSharedValue(1);
  const b = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) return;
    const go = () => withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), 3, false);
    a.set(0);
    b.set(0);
    a.set(go());
    b.set(withDelay(600, go()));
    return () => {
      cancelAnimation(a);
      cancelAnimation(b);
    };
  }, [a, b, reduceMotion]);
  return (
    <>
      <SignalRing at={a} />
      <SignalRing at={b} />
    </>
  );
}

function SignalRing({ at }: { at: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: at.get() === 0 ? 0 : (1 - at.get()) * 0.7, transform: [{ scale: 0.35 + at.get() * 0.9 }] }));
  return <Animated.View pointerEvents="none" style={[styles.ring, style]} />;
}

/** A page slides out under the printer and stays there while it is connected. */
function PageOut() {
  const { reduceMotion } = useUiPrefs();
  const at = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) return;
    at.set(withDelay(250, withTiming(1, { duration: 1300, easing: Easing.out(Easing.cubic) })));
    return () => cancelAnimation(at);
  }, [at, reduceMotion]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -34 + at.get() * 34 }] }));
  return (
    <View pointerEvents="none" style={styles.slot}>
      <Animated.View style={[styles.page, style]}>
        <View style={[styles.ink, styles.inkTitle]} />
        <View style={styles.ink} />
        <View style={[styles.ink, styles.inkShort]} />
      </Animated.View>
    </View>
  );
}

export type HomeAction = { key: string; label: string; icon: AppIconName; onPress: () => void; primary?: boolean };

/** Four round actions under the card, like a banking app's Send / Request row. */
export function ActionRow({ actions }: { actions: HomeAction[] }) {
  return (
    <View style={styles.actions}>
      {actions.map((a) => (
        <AnimatedPressable key={a.key} accessibilityLabel={a.label} onPress={a.onPress} style={styles.action}>
          <View style={styles.actionDisc}>
            <StoryIcon name={a.icon} size={42} />
          </View>
          <Text maxFontSizeMultiplier={1.15} style={styles.actionLabel} numberOfLines={1}>
            {a.label}
          </Text>
        </AnimatedPressable>
      ))}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      borderRadius: 26,
      backgroundColor: '#0B7A3B',
      experimental_backgroundImage: 'radial-gradient(circle at 85% 0%, rgba(120, 255, 180, 0.28), transparent 55%), linear-gradient(160deg, #13924A 0%, #0B7A3B 45%, #00652D 100%)',
      boxShadow: '0 12px 24px -14px rgba(0, 101, 45, 0.6)',
    },
    plate: { width: 112, height: 92, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F6F3' },
    ring: { position: 'absolute', width: 104, height: 104, borderRadius: 52, borderWidth: 2, borderColor: '#00B451' },
    // The page is cut off at the slot, so it really seems to come out of the printer.
    slot: { position: 'absolute', top: 50, width: 58, height: 36, overflow: 'hidden' },
    page: { width: 58, height: 34, paddingTop: 10, paddingHorizontal: 8, gap: 4, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D5DED9' },
    ink: { height: 2, borderRadius: 1, backgroundColor: '#9FB0A7' },
    inkTitle: { width: 20, height: 3, backgroundColor: '#00B451' },
    inkShort: { width: 26 },
    words: { flex: 1, gap: 2 },
    state: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    stateDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#7CF5B0' },
    stateDotOff: { backgroundColor: '#FFB7A4' },
    stateText: { fontFamily: BrandFonts.semibold, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.84)' },
    name: { fontFamily: BrandFonts.bold, fontSize: 17, lineHeight: 22, letterSpacing: -0.3, color: '#FFFFFF' },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 18 },
    battery: { width: 34, height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.24)' },
    batteryFill: { height: 8, borderRadius: 4, backgroundColor: '#7CF5B0' },
    batteryLow: { backgroundColor: '#FFB7A4' },
    line: { flexShrink: 1, fontFamily: BrandFonts.medium, fontSize: 12.5, lineHeight: 17, color: 'rgba(255,255,255,0.8)' },
    go: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
    actions: { flexDirection: 'row', justifyContent: 'space-between' },
    // As wide as the disc, so the first and last disc sit on the card's edges.
    action: { width: 64, alignItems: 'center', gap: 8 },
    actionDisc: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
    actionLabel: { fontFamily: BrandFonts.semibold, fontSize: 13.5, lineHeight: 18, color: Colors.light.text },
  })
);
