import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Circle, Svg } from 'react-native-svg';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Brand, Colors, themedStyles } from '@/constants/theme';
import { useUiPrefs } from '@/lib/ui-prefs';

export type RadarState = 'idle' | 'searching' | 'found' | 'connecting' | 'connected' | 'failed' | 'timeout';

export type RadarBlip = { id: string; label: string; likely: boolean };

type Props = {
  state: RadarState;
  blips: RadarBlip[];
  onBlip: (id: string) => void;
  size?: number;
};

/** Animation shows state only: pulses while searching, a spinning arc while connecting, a burst on success. */
export function BluetoothRadar({ state, blips, onBlip, size = 260 }: Props) {
  const { reduceMotion } = useUiPrefs();
  const pulse = useSharedValue(0);
  const spin = useSharedValue(0);
  const burst = useSharedValue(0);
  const searching = state === 'searching' && !reduceMotion;

  useEffect(() => {
    if (searching) {
      pulse.set(0);
      pulse.set(withRepeat(withTiming(1, { duration: 2400, easing: Easing.out(Easing.quad) }), -1, false));
    } else {
      cancelAnimation(pulse);
      pulse.set(withTiming(0, { duration: 300 }));
    }
  }, [pulse, searching]);

  useEffect(() => {
    if (state === 'connecting' && !reduceMotion) {
      spin.set(0);
      spin.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1, false));
    } else {
      cancelAnimation(spin);
    }
  }, [reduceMotion, spin, state]);

  useEffect(() => {
    if (state === 'connected' && !reduceMotion) {
      burst.set(0);
      burst.set(withSequence(withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }), withTiming(0, { duration: 0 })));
    }
  }, [burst, reduceMotion, state]);

  const arc = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 360}deg` }] }));
  const burstStyle = useAnimatedStyle(() => ({
    opacity: burst.value > 0 ? 0.5 * (1 - burst.value) : 0,
    transform: [{ scale: 1 + burst.value * 1.4 }],
  }));

  const core = 104;
  const connected = state === 'connected';
  const failed = state === 'failed' || state === 'timeout';

  return (
    <View style={[styles.wrap, { width: size, height: size }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Static guide rings */}
      {[0.98, 0.72, 0.46].map((ratio) => (
        <View
          key={ratio}
          style={[
            styles.guide,
            {
              width: size * ratio,
              height: size * ratio,
              borderRadius: (size * ratio) / 2,
              borderColor: failed ? Colors.light.borderStrong : 'rgba(0, 180, 81, 0.18)',
            },
          ]}
        />
      ))}
      {/* Search pulses */}
      {[0, 1, 2].map((index) => (
        <PulseRing key={index} pulse={pulse} delay={index / 3} size={size} />
      ))}
      {/* Success burst */}
      <Animated.View style={[styles.burst, { width: core, height: core, borderRadius: core / 2 }, burstStyle]} />
      {/* Connecting arc */}
      {state === 'connecting' ? (
        <Animated.View style={[styles.arc, { width: core + 22, height: core + 22 }, arc]}>
          <Svg width={core + 22} height={core + 22}>
            <Circle
              cx={(core + 22) / 2}
              cy={(core + 22) / 2}
              r={(core + 22) / 2 - 3}
              stroke={Brand.greenInk}
              strokeWidth={4}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={[90, 400]}
            />
          </Svg>
        </Animated.View>
      ) : null}
      {/* Core */}
      <View
        style={[
          styles.core,
          { width: core, height: core, borderRadius: core / 2 },
          connected && styles.coreConnected,
          failed && styles.coreFailed,
        ]}>
        <AppIcon
          key={connected ? 'connected' : state === 'searching' ? 'searching' : 'idle'}
          name={connected ? 'checkmark-circle' : state === 'searching' || state === 'connecting' ? 'bluetooth' : 'print'}
          size={48}
          color={connected ? Colors.light.white : Colors.light.text}
          accent={connected ? Colors.light.white : Colors.light.primaryInk}
          selected
          live={state === 'searching' || state === 'connecting'}
        />
      </View>
      {/* Found printers */}
      {blips.slice(0, 6).map((blip, index) => {
        const angle = blipAngle(blip.id, index);
        const radius = size * (blip.likely ? 0.36 : 0.45);
        const x = size / 2 + Math.cos(angle) * radius;
        const y = size / 2 + Math.sin(angle) * radius;
        return (
          <Animated.View
            key={blip.id}
            entering={reduceMotion ? undefined : FadeIn.duration(260)}
            style={[styles.blipWrap, { left: x - 22, top: y - 22 }]}>
            <AnimatedPressable accessibilityLabel={`Connect to ${blip.label}`} onPress={() => onBlip(blip.id)} style={[styles.blip, blip.likely && styles.blipLikely]}>
              <AppIcon name="print" size={20} color={blip.likely ? Colors.light.white : Colors.light.text} accent={blip.likely ? Colors.light.white : Colors.light.primaryInk} />
            </AnimatedPressable>
            <ThemedText type="caption" numberOfLines={1} style={styles.blipLabel}>
              {blip.label}
            </ThemedText>
          </Animated.View>
        );
      })}
    </View>
  );
}

function PulseRing({ pulse, delay, size }: { pulse: SharedValue<number>; delay: number; size: number }) {
  const style = useAnimatedStyle(() => {
    const t = (pulse.value + delay) % 1;
    const active = pulse.value > 0.001 ? 1 : 0;
    return {
      opacity: active * (1 - t) * 0.55,
      transform: [{ scale: 0.4 + t * 0.6 }],
    };
  });
  return <Animated.View style={[styles.pulse, { width: size, height: size, borderRadius: size / 2 }, style]} />;
}

function blipAngle(id: string, index: number) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) % 360;
  return ((hash + index * 67) % 360) * (Math.PI / 180);
}

export function useRadarTimeout(active: boolean, ms: number, onTimeout: () => void) {
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(onTimeout, ms);
    return () => clearTimeout(timer);
  }, [active, ms, onTimeout]);
}

const styles = themedStyles(() =>
  StyleSheet.create({
  wrap: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guide: {
    position: 'absolute',
    borderWidth: 1,
  },
  pulse: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: Brand.green,
    backgroundColor: 'rgba(0, 180, 81, 0.06)',
  },
  burst: {
    position: 'absolute',
    backgroundColor: Brand.green,
  },
  arc: {
    position: 'absolute',
  },
  core: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: 'rgba(0, 180, 81, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 12px 30px rgba(0, 92, 42, 0.18)',
  },
  coreConnected: {
    backgroundColor: Colors.light.primaryInk,
    borderColor: Colors.light.primaryInk,
  },
  coreFailed: {
    borderColor: Colors.light.borderStrong,
  },
  blipWrap: {
    position: 'absolute',
    width: 44,
    alignItems: 'center',
  },
  blip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 14px rgba(0, 92, 42, 0.14)',
  },
  blipLikely: {
    backgroundColor: Colors.light.primaryInk,
    borderColor: Colors.light.primaryInk,
  },
  blipLabel: {
    width: 84,
    textAlign: 'center',
    marginTop: 2,
    color: Colors.light.text,
  },
})
);
