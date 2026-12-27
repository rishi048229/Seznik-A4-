import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useEffect } from 'react';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Colors, Glass, themedStyles } from '@/constants/theme';
import { PrinterPhoto } from '@/components/printer-photo';
import { printerFamily, printerPhoto } from '@/lib/printer/models';
import { batteryLabel, usePrinterStatus } from '@/lib/printer/use-printer';
import type { PrinterModel } from 'thermal-printer';

/** Printer status chip: a breathing green dot when connected, tap to open Connect. */
export function PrinterPill() {
  const status = usePrinterStatus();
  const battery = batteryLabel(status.info);
  const family = status.connected ? printerFamily(status.model as PrinterModel | null, status.name) : null;
  const photo = printerPhoto(family);
  return (
    <AnimatedPressable onPress={() => router.push('/connect' as Href)} style={styles.pill}>
      {photo ? (
        <PrinterPhoto family={family} width={48} height={28} />
      ) : (
        <AppIcon name="print" size={20} color={Colors.light.text} />
      )}
      <View>
        <ThemedText type="smallBold" numberOfLines={1} style={styles.name}>
          {status.connected ? status.name ?? 'Printer' : 'Connect printer'}
        </ThemedText>
        <View style={styles.row}>
          <StatusDot on={status.connected} />
          <ThemedText type="caption" themeColor={status.connected ? 'primaryDark' : 'textSecondary'}>
            {status.connected ? (battery ? `Ready · ${battery}` : 'Ready') : 'Not connected'}
          </ThemedText>
        </View>
      </View>
    </AnimatedPressable>
  );
}

export function StatusDot({ on }: { on: boolean }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.set(on ? withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1, false) : 0);
  }, [on, pulse]);
  const ring = useAnimatedStyle(() => ({
    opacity: on ? 0.55 * (1 - pulse.value) : 0,
    transform: [{ scale: 1 + pulse.value * 1.6 }],
  }));
  return (
    <View style={styles.dotWrap}>
      <Animated.View style={[styles.dot, styles.ring, ring]} />
      <View style={[styles.dot, { backgroundColor: on ? Colors.light.primary : Colors.light.muted }]} />
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 10,
    paddingRight: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: Glass.fillStrong,
    borderWidth: 1,
    borderColor: Glass.border,
    boxShadow: Glass.shadow,
    maxWidth: 200,
  },
  name: {
    fontSize: 13,
    lineHeight: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dotWrap: {
    width: 8,
    height: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  ring: {
    position: 'absolute',
    backgroundColor: Colors.light.primary,
  },
})
);
