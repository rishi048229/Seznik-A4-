import { Image } from 'expo-image';
import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { byScheme, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { LOW_BATTERY, stopPrint, usePrintWatch, type PrintWatch } from '@/lib/printer/print-watch';

/** Screens with their own words for a print. */
const OWN_WINDOW = ['/calibrate'];

/**
 * What people see while the printer works: the page number, and why a thermal print needs a photocopy (the website has
 * the same one, PrintWindow.tsx). Mounted once, in the root layout.
 */
export function PrintingWindow() {
  const watch = usePrintWatch();
  const pathname = usePathname();
  if (!watch || OWN_WINDOW.includes(pathname)) return null;
  return <OpenWindow watch={watch} />;
}

/** Lives as long as one print, so the next one starts large again. */
function OpenWindow({ watch }: { watch: PrintWatch }) {
  const [small, setSmall] = useState(false);
  const [stopping, setStopping] = useState(false);
  const insets = useSafeAreaInsets();
  // It comes back when the printer needs a sheet.
  const [waited, setWaited] = useState(watch.waiting);
  if (waited !== watch.waiting) {
    setWaited(watch.waiting);
    if (watch.waiting) setSmall(false);
  }
  useEffect(() => {
    if (small) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setSmall(true);
      return true;
    });
    return () => back.remove();
  }, [small]);
  if (small) return null;

  const { page, total, waiting, cooling, battery } = watch;
  const which = total > 1 ? `page ${page} of ${total}` : 'your page';
  const title = cooling ? 'Letting the printer cool down' : waiting ? `Put in a sheet for ${which}` : `Printing ${which}`;
  const line = cooling
    ? 'The print head is hot after many pages. It goes on by itself in a minute.'
    : total >= 20
      ? 'A long print. Keep the printer plugged in and enough paper ready.'
      : '';

  return (
    <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(160)} style={[styles.scrim, { paddingBottom: insets.bottom + Spacing.three }]} accessibilityViewIsModal>
      <Animated.View entering={FadeInDown.duration(260)} style={styles.card}>
        <FadeScene />
        <View style={styles.keep}>
          <ThemedText type="subheading" style={styles.center} accessibilityRole="header">
            Thermal paper fades with time
          </ThemedText>
          <ThemedText style={styles.center}>Keep a photocopy of this document.</ThemedText>
        </View>
        <View style={styles.job}>
          <ThemedText type="smallBold" accessibilityLiveRegion="polite">
            {title}
          </ThemedText>
          <View style={styles.bar}>
            <View style={[styles.fill, { width: `${Math.max(4, Math.round(((page - (waiting || cooling ? 1 : 0.5)) / total) * 100))}%` }]} />
          </View>
          {line ? (
            <ThemedText type="small" themeColor="textSecondary">
              {line}
            </ThemedText>
          ) : null}
          {battery !== null && battery < LOW_BATTERY ? (
            <View style={styles.low}>
              <AppIcon name="battery-half" size={20} color={LOW_TEXT()} />
              <ThemedText type="smallBold" style={[styles.flex, { color: LOW_TEXT() }]}>
                {`Printer battery is low (${battery}%). Plug it in now.`}
              </ThemedText>
            </View>
          ) : null}
        </View>
        <View style={styles.actions}>
          {total > 1 || waiting || cooling ? (
            <PrimaryButton
              label={stopping ? 'Stopping…' : 'Stop'}
              accessibilityLabel="Stop after this page"
              variant="secondary"
              disabled={stopping}
              onPress={() => {
                if (stopPrint()) setStopping(true);
              }}
              style={styles.button}
            />
          ) : null}
          <PrimaryButton label="Hide" accessibilityLabel="Hide this and keep printing" onPress={() => setSmall(true)} style={styles.button} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const LOW_TEXT = () => byScheme('#8a5a00', '#f4cd6a');

const SCENES = {
  light: { moving: require('../../assets/images/print/fade-light.webp'), still: require('../../assets/images/print/fade-light-still.webp') },
  dark: { moving: require('../../assets/images/print/fade-dark.webp'), still: require('../../assets/images/print/fade-dark-still.webp') },
};

/** The print comes out of the A4 Lite, a photocopy is laid beside it, days pass: the print fades and the copy stays. */
function FadeScene() {
  const still = useReducedMotion();
  const scene = byScheme(SCENES.light, SCENES.dark);
  return (
    <Image
      source={still ? scene.still : scene.moving}
      style={styles.scene}
      contentFit="cover"
      accessible
      accessibilityRole="image"
      accessibilityLabel="The thermal print fades with time. Its photocopy stays clear."
    />
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    scrim: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', paddingHorizontal: Spacing.three, backgroundColor: byScheme('rgba(8, 18, 12, 0.5)', 'rgba(0, 0, 0, 0.7)') },
    card: { gap: Spacing.three, padding: Spacing.three, borderRadius: 28, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.surface, boxShadow: Glass.shadow },
    scene: { width: '100%', aspectRatio: 1.6, borderRadius: 18, backgroundColor: byScheme('#dfe3da', '#232422') },
    keep: { gap: 2 },
    center: { textAlign: 'center' },
    job: { gap: 10, paddingTop: Spacing.three, borderTopWidth: 1, borderTopColor: Colors.light.border },
    bar: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: byScheme('#e6ebe8', '#2c2c2c') },
    fill: { height: 8, borderRadius: 4, backgroundColor: '#00b451' },
    low: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, backgroundColor: byScheme('#fff1c7', '#33290f') },
    flex: { flex: 1 },
    actions: { flexDirection: 'row', gap: 10 },
    button: { flex: 1 },
  })
);
