import { createContext, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { Motion } from '@/constants/motion';

const AnimatedTouchable = Animated.createAnimatedComponent(Pressable);

export const IconPressContext = createContext<SharedValue<number> | null>(null);


type Props = {
  children: ReactNode;
  onPress?: PressableProps['onPress'];
  onPressIn?: PressableProps['onPressIn'];
  onPressOut?: PressableProps['onPressOut'];
  disabled?: boolean;
  /** Extra touch area around a small button, so it is still 44 dp to the finger. */
  hitSlop?: PressableProps['hitSlop'];
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: PressableProps['accessibilityRole'];
  accessibilityState?: PressableProps['accessibilityState'];
};

export function AnimatedPressable({
  children,
  onPress,
  onPressIn,
  onPressOut,
  disabled,
  hitSlop,
  style,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
  accessibilityState,
}: Props) {
  const scale = useSharedValue(1);
  const iconPress = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <IconPressContext.Provider value={iconPress}>
      <AnimatedTouchable
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityRole={accessibilityRole}
        accessibilityState={{ disabled: Boolean(disabled), ...accessibilityState }}
        disabled={disabled}
        hitSlop={hitSlop}
        onPress={onPress}
        onPressIn={(event) => {
          scale.set(withTiming(Motion.pressScale, Motion.pressIn));
          iconPress.set(withTiming(1, Motion.pressIn));
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          scale.set(withTiming(1, Motion.pressOut));
          iconPress.set(withTiming(0, Motion.pressOut));
          onPressOut?.(event);
        }}
        style={[style, animated]}>
        {children}
      </AnimatedTouchable>
    </IconPressContext.Provider>
  );
}
