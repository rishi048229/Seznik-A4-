import { useContext, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Path, Svg } from 'react-native-svg';

import { IconPressContext } from '@/components/animated-pressable';
import { Motion } from '@/constants/motion';
import { Brand } from '@/constants/theme';
import { useUiPrefs } from '@/lib/ui-prefs';

/*
 * "Live" icons: 24×24 line icons in the Seznik style (round 1.8px strokes, green accent).
 * Every icon draws itself in when it appears, plays its own motion when tapped or
 * selected, and can keep a gentle idle motion with `live`.
 */

type Tone = 'line' | 'accentLine' | 'accentFill' | 'softFill';

type MotionKind =
  | 'none'
  | 'lift' // hop up
  | 'drop' // slide down (paper out of a printer)
  | 'pop' // scale up and back
  | 'beat' // gentle grow and settle
  | 'tilt' // lean once and back
  | 'swing' // swing once from origin and back
  | 'spin' // full turn
  | 'tick' // clock hand sweep
  | 'blink' // fade out and in
  | 'sweep' // scan line up/down
  | 'squash' // globe meridian turning
  | 'nudge' // slide right
  | 'ripple'; // radio waves

type Part = { d: string; tone?: Tone };
type Layer = { parts: Part[]; motion?: MotionKind; origin?: [number, number]; idle?: boolean };
type Glyph = { layers: Layer[]; loopMs?: number };

const GLYPHS = {
  home: {
    layers: [
      { parts: [{ d: 'M3.5 10.6 12 3.8l8.5 6.8' }], motion: 'lift', origin: [12, 8] },
      { parts: [{ d: 'M6 9.4V19a1.2 1.2 0 0 0 1.2 1.2h9.6A1.2 1.2 0 0 0 18 19V9.4' }] },
      { parts: [{ d: 'M10 20.2v-5.4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5.4z', tone: 'accentFill' }], motion: 'pop', origin: [12, 20], idle: true },
    ],
  },
  tattoo: {
    layers: [
      {
        parts: [
          { d: 'M12 20c-4.8-3.3-8.3-6.4-8.3-10.4A4.1 4.1 0 0 1 8 5.3c1.6 0 3 .9 4 2.2 1-1.3 2.4-2.2 4-2.2a4.1 4.1 0 0 1 4.3 4.3c0 4-3.5 7.1-8.3 10.4z', tone: 'softFill' },
          { d: 'M12 20c-4.8-3.3-8.3-6.4-8.3-10.4A4.1 4.1 0 0 1 8 5.3c1.6 0 3 .9 4 2.2 1-1.3 2.4-2.2 4-2.2a4.1 4.1 0 0 1 4.3 4.3c0 4-3.5 7.1-8.3 10.4z' },
        ],
        motion: 'beat',
        origin: [12, 12],
        idle: true,
      },
      { parts: [{ d: 'M2.4 11.2h19.2l-1.5 2 1.5 2H2.4l1.5-2z', tone: 'accentFill' }], motion: 'swing', origin: [12, 13] },
    ],
    loopMs: 1800,
  },
  jobs: {
    layers: [
      { parts: [{ d: 'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z', tone: 'softFill' }, { d: 'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z' }] },
      { parts: [{ d: 'M12 12V7.2', tone: 'accentLine' }], motion: 'tick', origin: [12, 12], idle: true },
      { parts: [{ d: 'm12 12 3.2 2.1' }], motion: 'none' },
    ],
    loopMs: 6000,
  },
  me: {
    layers: [
      { parts: [{ d: 'M5 20.3c.4-3.6 3.3-6 7-6s6.6 2.4 7 6' }] },
      { parts: [{ d: 'M12 11.6a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4z', tone: 'softFill' }, { d: 'M12 11.6a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4z' }], motion: 'tilt', origin: [12, 11.6] },
    ],
  },
  plus: {
    layers: [{ parts: [{ d: 'M12 5v14M5 12h14' }], motion: 'spin', origin: [12, 12] }],
  },
  document: {
    layers: [
      { parts: [{ d: 'M7 3h7.2L19 7.8V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', tone: 'softFill' }, { d: 'M7 3h7.2L19 7.8V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z' }, { d: 'M14 3.2v4.8h4.8' }], motion: 'lift', origin: [12, 21] },
      { parts: [{ d: 'M8.6 12.5h6.8M8.6 16h4.4', tone: 'accentLine' }], motion: 'nudge', origin: [12, 14], idle: true },
    ],
  },
  text: {
    layers: [
      { parts: [{ d: 'M5 7V5h12v2M11 5v14M8.6 19h4.8' }], motion: 'pop', origin: [11, 12] },
      { parts: [{ d: 'M18.5 11.5V20', tone: 'accentLine' }], motion: 'blink', idle: true },
    ],
    loopMs: 1100,
  },
  photo: {
    layers: [
      { parts: [{ d: 'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z' }] },
      { parts: [{ d: 'm4.6 17.4 5-5.2 3.6 3.6 2.4-2.4 3.8 4v.6a1 1 0 0 1-1 1H5.6a1 1 0 0 1-1-1z', tone: 'accentFill' }] },
      { parts: [{ d: 'M15.5 7.4a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z', tone: 'accentFill' }], motion: 'lift', origin: [15.5, 9], idle: true },
    ],
  },
  scan: {
    layers: [
      { parts: [{ d: 'M4 8.2V6a2 2 0 0 1 2-2h2.2M15.8 4H18a2 2 0 0 1 2 2v2.2M20 15.8V18a2 2 0 0 1-2 2h-2.2M8.2 20H6a2 2 0 0 1-2-2v-2.2' }], motion: 'pop', origin: [12, 12] },
      { parts: [{ d: 'M6.8 12h10.4', tone: 'accentLine' }], motion: 'sweep', idle: true },
    ],
    loopMs: 1600,
  },
  map: {
    layers: [
      { parts: [{ d: 'M9 4.2 15 6.6v13.2l-6-2.4z', tone: 'softFill' }, { d: 'M3.5 6.4 9 4.2l6 2.4 5.5-2.2v13.4L15 20l-6-2.4-5.5 2.2z' }, { d: 'M9 4.2v13.4M15 6.6V20' }], motion: 'squash', origin: [12, 12] },
      { parts: [{ d: 'M5.8 21.6h12.4M5.8 20.4v2.4M18.2 20.4v2.4', tone: 'accentLine' }], motion: 'none' },
    ],
  },
  label: {
    layers: [
      {
        parts: [{ d: 'M3.6 12.2V5.1a1.5 1.5 0 0 1 1.5-1.5h7.1l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.6 6.6a1.5 1.5 0 0 1-2.1 0z', tone: 'softFill' }, { d: 'M3.6 12.2V5.1a1.5 1.5 0 0 1 1.5-1.5h7.1l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.6 6.6a1.5 1.5 0 0 1-2.1 0z' }, { d: 'M8.3 6.9a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8z', tone: 'accentFill' }],
        motion: 'swing',
        origin: [8.3, 8.3],
        idle: true,
      },
    ],
    loopMs: 2400,
  },
  invoice: {
    layers: [
      { parts: [{ d: 'M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z', tone: 'softFill' }, { d: 'M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z' }], motion: 'lift', origin: [12, 21] },
      { parts: [{ d: 'M9 8h6M9 11.5h6M9 15h3.5', tone: 'accentLine' }] },
    ],
  },
  web: {
    layers: [
      { parts: [{ d: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z' }, { d: 'M3.6 9h16.8M3.6 15h16.8' }] },
      { parts: [{ d: 'M12 3.2c-2.6 2.5-3.8 5.5-3.8 8.8s1.2 6.3 3.8 8.8c2.6-2.5 3.8-5.5 3.8-8.8S14.6 5.7 12 3.2z', tone: 'accentLine' }], motion: 'squash', origin: [12, 12], idle: true },
    ],
    loopMs: 2600,
  },
  printer: {
    layers: [
      { parts: [{ d: 'M7.2 13.6h9.6v6.6a.8.8 0 0 1-.8.8H8a.8.8 0 0 1-.8-.8z', tone: 'softFill' }, { d: 'M7.2 13.6h9.6v6.6a.8.8 0 0 1-.8.8H8a.8.8 0 0 1-.8-.8z' }, { d: 'M9.6 16.6h4.8M9.6 18.8h3', tone: 'accentLine' }], motion: 'drop', origin: [12, 14], idle: true },
      { parts: [{ d: 'M6.8 9V4.4a.9.9 0 0 1 .9-.9h8.6a.9.9 0 0 1 .9.9V9' }, { d: 'M6.6 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-1.6' }] },
      { parts: [{ d: 'M17.4 11.4a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8z', tone: 'accentFill' }], motion: 'blink', idle: true },
    ],
    loopMs: 2200,
  },
  bluetooth: {
    layers: [
      { parts: [{ d: 'm7 7.5 10 9L12 21V3l5 4.5-10 9' }], motion: 'pop', origin: [12, 12] },
      { parts: [{ d: 'M19.6 9.4c.9 1.6.9 3.6 0 5.2M4.4 9.4c-.9 1.6-.9 3.6 0 5.2', tone: 'accentLine' }], motion: 'ripple', origin: [12, 12], idle: true },
    ],
    loopMs: 1500,
  },
  sliders: {
    layers: [
      { parts: [{ d: 'M4 7h16M4 12h16M4 17h16' }] },
      { parts: [{ d: 'M8 5.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM15 15.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z', tone: 'accentFill' }], motion: 'nudge', idle: true },
      { parts: [{ d: 'M13 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z', tone: 'accentFill' }], motion: 'drop' },
    ],
    loopMs: 2400,
  },
  check: {
    layers: [
      { parts: [{ d: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z', tone: 'softFill' }, { d: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z' }], motion: 'pop', origin: [12, 12] },
      { parts: [{ d: 'm8 12.3 2.7 2.7L16.2 9.4', tone: 'accentLine' }] },
    ],
  },
  search: {
    layers: [
      { parts: [{ d: 'M10.8 4a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6z', tone: 'softFill' }, { d: 'M10.8 4a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6z' }, { d: 'm15.8 15.8 4.4 4.4', tone: 'accentLine' }], motion: 'tilt', origin: [10.8, 10.8] },
    ],
  },
  heart: {
    layers: [
      {
        parts: [
          { d: 'M12 20c-4.8-3.3-8.3-6.4-8.3-10.4A4.1 4.1 0 0 1 8 5.3c1.6 0 3 .9 4 2.2 1-1.3 2.4-2.2 4-2.2a4.1 4.1 0 0 1 4.3 4.3c0 4-3.5 7.1-8.3 10.4z', tone: 'accentFill' },
        ],
        motion: 'beat',
        origin: [12, 12],
      },
    ],
  },
  upload: {
    layers: [
      { parts: [{ d: 'M4 15.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5' }] },
      { parts: [{ d: 'M12 15V4.5M7.8 8.5 12 4.3l4.2 4.2', tone: 'accentLine' }], motion: 'lift', idle: true },
    ],
    loopMs: 1600,
  },
  battery: {
    layers: [
      { parts: [{ d: 'M5 7h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM21 10.5v3' }] },
      { parts: [{ d: 'M6 9.6h7.5v4.8H6z', tone: 'accentFill' }], motion: 'blink' },
    ],
  },
  grid: {
    layers: [
      { parts: [{ d: 'M4 4h6.5v6.5H4zM13.5 13.5H20V20h-6.5z', tone: 'softFill' }, { d: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z' }], motion: 'pop', origin: [12, 12] },
    ],
  },
  close: {
    layers: [{ parts: [{ d: 'M6.5 6.5l11 11M17.5 6.5l-11 11' }], motion: 'spin', origin: [12, 12] }],
  },
  layers: {
    layers: [
      { parts: [{ d: 'M12 4 3.5 8.5 12 13l8.5-4.5z', tone: 'softFill' }, { d: 'M12 4 3.5 8.5 12 13l8.5-4.5z' }], motion: 'lift', origin: [12, 8.5] },
      { parts: [{ d: 'm3.5 12.5 8.5 4.5 8.5-4.5M3.5 16 12 20.5l8.5-4.5', tone: 'accentLine' }] },
    ],
  },
} satisfies Record<string, Glyph>;

export type LiveIconName = keyof typeof GLYPHS;

export function isLiveIcon(name: string): name is LiveIconName {
  return name in GLYPHS;
}

type Props = {
  name: LiveIconName;
  size?: number;
  /** Line colour. */
  color?: string;
  /** Accent colour (fills and highlight strokes). */
  accent?: string;
  /** Plays the icon's motion when this turns true (e.g. a focused tab). */
  selected?: boolean;
  /** Keeps a gentle idle animation running. */
  live?: boolean;
  /** Draw the lines in on mount. */
  draw?: boolean;
  strokeWidth?: number;
};

const AnimatedPath = Animated.createAnimatedComponent(Path);
const DASH = 80;
/** Icons draw themselves in once per app session, then appear instantly. */
const drawnThisSession = new Set<string>();

export function LiveIcon({
  name,
  size = 24,
  color = Brand.ink,
  accent = Brand.green,
  selected,
  live = false,
  draw = true,
  strokeWidth = 1.8,
}: Props) {
  const glyph: Glyph = GLYPHS[name];
  const { reduceMotion } = useUiPrefs();
  const [shouldDraw] = useState(() => draw && !reduceMotion && !drawnThisSession.has(name));
  const trigger = useSharedValue(0);
  const loop = useSharedValue(0);
  const drawn = useSharedValue(shouldDraw ? 0 : 1);
  const looping = live && !reduceMotion;
  const press = useContext(IconPressContext);
  const firstSelect = useRef(true);

  useEffect(() => {
    if (shouldDraw) {
      drawnThisSession.add(name);
      drawn.set(withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) }));
    }
  }, [drawn, name, shouldDraw]);

  useEffect(() => {
    if (looping) {
      loop.set(0);
      loop.set(withRepeat(
        withTiming(1, { duration: glyph.loopMs ?? 2000, easing: Easing.inOut(Easing.sin) }),
        -1,
        false
      ));
    } else {
      cancelAnimation(loop);
      loop.set(withTiming(0, { duration: 200 }));
    }
    return () => cancelAnimation(loop);
  }, [glyph.loopMs, looping, loop]);

  useEffect(() => {
    if (firstSelect.current) {
      firstSelect.current = false;
      if (!selected) return;
    }
    if (selected && !reduceMotion) {
      play(trigger);
    }
  }, [reduceMotion, selected, trigger]);

  // Replay the motion when the surrounding AnimatedPressable is pressed.
  useAnimatedReaction(
    () => (press && !reduceMotion ? press.value > 0.6 : false),
    (pressed, previous) => {
      if (pressed && !previous) {
        trigger.set(0);
        trigger.set(withTiming(1, Motion.gesture));
      }
    },
    [press, reduceMotion]
  );

  const colors: Record<Tone, { stroke?: string; fill?: string; opacity?: number }> = {
    line: { stroke: color },
    accentLine: { stroke: accent },
    accentFill: { fill: accent },
    softFill: { fill: accent, opacity: 0.16 },
  };

  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      {glyph.layers.map((layer, index) => (
        <IconLayer
          key={index}
          layer={layer}
          size={size}
          trigger={trigger}
          loop={loop}
          drawn={drawn}
          colors={colors}
          strokeWidth={strokeWidth}
        />
      ))}
    </View>
  );
}

function play(trigger: SharedValue<number>) {
  trigger.set(0);
  trigger.set(withDelay(40, withTiming(1, Motion.gesture)));
}

type LayerProps = {
  layer: Layer;
  size: number;
  trigger: SharedValue<number>;
  loop: SharedValue<number>;
  drawn: SharedValue<number>;
  colors: Record<Tone, { stroke?: string; fill?: string; opacity?: number }>;
  strokeWidth: number;
};

function IconLayer({ layer, size, trigger, loop, drawn, colors, strokeWidth }: LayerProps) {
  const motion = layer.motion ?? 'none';
  const unit = size / 24;
  const [ox, oy] = layer.origin ?? [12, 12];
  const idle = Boolean(layer.idle);

  // Keep this callback free of nested helper functions: the React Compiler hoists them
  // to plain JS, and calling one on the UI thread crashes the app.
  const style = useAnimatedStyle(() => {
    const t = trigger.value;
    const l = idle ? loop.value : 0;
    // Bell curve 0 → 1 → 0 over the trigger, and a gentler one for the idle loop.
    const bump = Math.sin(t * Math.PI);
    const idleBump = Math.sin(l * Math.PI);
    switch (motion) {
      // Every motion goes out once and eases back: no shaking or overshoot.
      case 'lift':
        return { transform: [{ translateY: -(bump * 2 + idleBump * 1) * unit }] };
      case 'drop':
        return { transform: [{ translateY: (bump * 2 + idleBump * 1.2) * unit }] };
      case 'pop':
        return { transform: [{ scale: 1 + bump * 0.12 + idleBump * 0.05 }] };
      case 'beat':
        return { transform: [{ scale: 1 + bump * 0.12 + idleBump * 0.06 }] };
      case 'tilt':
        return { transform: [{ rotate: `${-(bump * 8 + idleBump * 3)}deg` }] };
      case 'swing':
        return { transform: [{ rotate: `${bump * 10 + idleBump * 4}deg` }] };
      case 'spin':
        return { transform: [{ rotate: `${t * 180}deg` }] };
      case 'tick':
        return { transform: [{ rotate: `${t * 360 + l * 360}deg` }] };
      case 'blink':
        return { opacity: 1 - Math.max(bump, idleBump) * 0.85 };
      case 'sweep':
        return { transform: [{ translateY: (Math.sin((t + l) * Math.PI * 2) * 5) * unit }] };
      case 'squash':
        return { transform: [{ scaleX: 1 - Math.max(bump, idleBump) * 0.5 }] };
      case 'nudge':
        return { transform: [{ translateX: (bump * 2 + idleBump * 1.2) * unit }] };
      case 'ripple':
        return {
          opacity: 1 - Math.max(bump, l) * 0.7,
          transform: [{ scale: 1 + Math.max(bump, l) * 0.18 }],
        };
      default:
        return {};
    }
  });

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { transformOrigin: `${(ox / 24) * 100}% ${(oy / 24) * 100}%` },
        style,
      ]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {layer.parts.map((part, index) => (
          <IconPath key={index} part={part} drawn={drawn} colors={colors} strokeWidth={strokeWidth} />
        ))}
      </Svg>
    </Animated.View>
  );
}

type PathProps = {
  part: Part;
  drawn: SharedValue<number>;
  colors: LayerProps['colors'];
  strokeWidth: number;
};

function IconPath({ part, drawn, colors, strokeWidth }: PathProps) {
  const tone = part.tone ?? 'line';
  const paint = colors[tone];
  const stroked = Boolean(paint.stroke);
  const animatedProps = useAnimatedProps((): { strokeDashoffset?: number; fillOpacity?: number } =>
    stroked
      ? { strokeDashoffset: DASH * (1 - drawn.value) }
      : { fillOpacity: (paint.opacity ?? 1) * interpolate(drawn.value, [0.35, 1], [0, 1], 'clamp') }
  );

  return (
    <AnimatedPath
      d={part.d}
      stroke={paint.stroke ?? 'none'}
      strokeWidth={stroked ? strokeWidth : 0}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={stroked ? [DASH, DASH] : undefined}
      fill={paint.fill ?? 'none'}
      animatedProps={animatedProps}
    />
  );
}
