import { BlurTargetView } from 'expo-blur';
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabTriggerSlotProps,
  type TabListProps,
} from 'expo-router/ui';
import { type Href } from 'expo-router';
import { type ComponentProps, type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { IconPressContext } from '@/components/animated-pressable';
import { ChromeGlass } from '@/components/chrome-glass';
import { type GlassTarget } from '@/components/glass-card';
import { QuickCreate } from '@/components/quick-create';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';

const TABS: { name: string; href: Href; label: string; icon: AppIconName }[] = [
  { name: 'index', href: '/', label: 'Home', icon: 'home' },
  { name: 'tattoos', href: '/tattoos' as Href, label: 'Tattoos', icon: 'sparkles' },
  { name: 'jobs', href: '/jobs' as Href, label: 'Jobs', icon: 'time' },
  { name: 'profile', href: '/profile' as Href, label: 'Me', icon: 'person' },
];

export default function PillTabs() {
  const slotTarget = useRef<ComponentRef<typeof View> | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <Tabs>
      {/* The only blur source: the dock, + button and quick-create panel frost what scrolls under them. */}
      <BlurTargetView ref={slotTarget} collapsable={false} style={styles.slot}>
        <TabSlot style={styles.slot} />
      </BlurTargetView>
      <QuickCreate open={menuOpen} onClose={() => setMenuOpen(false)} target={slotTarget} />
      <TabList asChild>
        <Dock target={slotTarget} plus={<PlusButton open={menuOpen} onPress={() => setMenuOpen((value) => !value)} target={slotTarget} />}>
          {TABS.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <TabButton icon={tab.icon} onAnyPress={() => setMenuOpen(false)}>
                {tab.label}
              </TabButton>
            </TabTrigger>
          ))}
        </Dock>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = TabTriggerSlotProps & {
  icon: AppIconName;
  onAnyPress?: () => void;
};

/** Icon with its label always visible; the active tab sits in a white bubble. */
export function TabButton({ children, isFocused, icon, onAnyPress, ...props }: TabButtonProps) {
  const focused = Boolean(isFocused);
  const scale = useSharedValue(1);
  const iconPress = useSharedValue(0);
  const bubble = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    bubble.set(withTiming(focused ? 1 : 0, Motion.change));
  }, [bubble, focused]);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: bubble.value,
    transform: [{ scale: 0.94 + bubble.value * 0.06 }],
  }));

  return (
    <IconPressContext.Provider value={iconPress}>
      <Pressable
        {...(props as ComponentProps<typeof Pressable>)}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={String(children)}
        onPress={(event) => {
          onAnyPress?.();
          props.onPress?.(event);
        }}
        onPressIn={(event) => {
          scale.set(withTiming(Motion.pressScale, Motion.pressIn));
          iconPress.set(withTiming(1, Motion.pressIn));
          props.onPressIn?.(event);
        }}
        onPressOut={(event) => {
          scale.set(withTiming(1, Motion.pressOut));
          iconPress.set(withTiming(0, Motion.pressOut));
          props.onPressOut?.(event);
        }}
        style={styles.tab}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.bubble, bubbleStyle]} />
        <Animated.View style={[styles.tabInner, pressStyle]}>
          <AppIcon name={icon} selected={focused} size={24} color={focused ? Colors.light.text : Colors.light.textSecondary} />
          <ThemedText
            type="caption"
            numberOfLines={1}
            style={[styles.label, { color: focused ? Colors.light.text : Colors.light.textSecondary }]}>
            {children}
          </ThemedText>
        </Animated.View>
      </Pressable>
    </IconPressContext.Provider>
  );
}

function PlusButton({ open, onPress, target }: { open: boolean; onPress: () => void; target: GlassTarget }) {
  const turn = useSharedValue(0);
  const scale = useSharedValue(1);
  useEffect(() => {
    turn.set(withTiming(open ? 1 : 0, Motion.change));
  }, [open, turn]);
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.value * 135}deg` }, { scale: scale.value }],
  }));
  const fill = useAnimatedStyle(() => ({ opacity: turn.value }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={open ? 'Close the create menu' : 'Create something to print'}
      accessibilityState={{ expanded: open }}
      onPress={onPress}
      onPressIn={() => {
        scale.set(withTiming(0.94, Motion.pressIn));
      }}
      onPressOut={() => {
        scale.set(withTiming(1, Motion.pressOut));
      }}
      style={styles.plusShadow}>
      <ChromeGlass target={target} style={styles.disc}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.plusOpen, fill]} />
        <Animated.View style={style}>
          <AppIcon name="add" size={30} color={open ? Colors.light.white : Colors.light.text} />
        </Animated.View>
      </ChromeGlass>
    </Pressable>
  );
}

function Dock({ target, plus, children, style, ...props }: TabListProps & { target: GlassTarget; plus: ReactNode }) {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, Spacing.two) + Spacing.two;

  return (
    <View
      {...props}
      pointerEvents="box-none"
      style={[
        style,
        styles.dock,
        {
          bottom,
          paddingLeft: Math.max(insets.left, Spacing.three),
          paddingRight: Math.max(insets.right, Spacing.three),
        },
      ]}>
      <View style={styles.dockRow}>
        <View style={styles.pillShadow}>
          <ChromeGlass target={target} style={styles.pill}>
            <View accessibilityRole="tablist" style={styles.row}>
              {children}
            </View>
          </ChromeGlass>
        </View>
        {plus}
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  slot: {
    flex: 1,
    height: '100%',
  },
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  dockRow: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pillShadow: {
    flex: 1,
    borderRadius: 999,
    boxShadow: Glass.chromeShadow,
  },
  pill: {
    borderRadius: 999,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
    gap: 2,
  },
  tab: {
    flex: 1,
    minHeight: 54,
    borderRadius: 999,
    justifyContent: 'center',
  },
  bubble: {
    borderRadius: 999,
    backgroundColor: Colors.light.surface,
    boxShadow: '0 4px 12px rgba(0, 92, 42, 0.14)',
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  label: {
    fontSize: 12,
    lineHeight: 15,
    fontFamily: 'Switzer-Semibold',
  },
  plusShadow: {
    borderRadius: 999,
    boxShadow: Glass.chromeShadow,
  },
  disc: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusOpen: {
    backgroundColor: Colors.light.primaryInk,
  },
})
);
