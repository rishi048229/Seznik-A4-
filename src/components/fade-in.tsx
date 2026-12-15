import { type ReactNode } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn as Fade, FadeInDown } from 'react-native-reanimated';

import { useUiPrefs } from '@/lib/ui-prefs';

type Props = {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
};

/** Entrance for content: a short rise, or a 150 ms fade when motion is reduced. */
export function FadeIn({ children, delay = 0, style }: Props) {
  const { reduceMotion } = useUiPrefs();
  return (
    <Animated.View
      entering={
        reduceMotion
          ? Fade.duration(150)
          : FadeInDown.delay(Math.min(delay, 300)).duration(320)
      }
      style={style}>
      {children}
    </Animated.View>
  );
}
