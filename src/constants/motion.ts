import { Easing } from 'react-native-reanimated';

/**
 * One motion language for the whole app: short eased timings that settle without
 * overshoot. No springs or elastic easing; they bounce past the target and read as wobble.
 */
export const Motion = {
  /** Finger down: quick and slight. */
  pressIn: { duration: 110, easing: Easing.out(Easing.quad) },
  /** Finger up: a little slower, eases into place. */
  pressOut: { duration: 200, easing: Easing.out(Easing.cubic) },
  /** State changes (selected tab, open menu, toggles). */
  change: { duration: 240, easing: Easing.out(Easing.cubic) },
  /** One-shot icon motions (out and back). */
  gesture: { duration: 380, easing: Easing.inOut(Easing.sin) },
  /** How far a pressed button shrinks. */
  pressScale: 0.97,
  /** Entrance durations for layout animations. */
  enterMs: 200,
  exitMs: 150,
} as const;
