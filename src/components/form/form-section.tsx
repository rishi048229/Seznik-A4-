import { type ReactNode, createContext, use, useState } from 'react';
import { ScrollView, StyleSheet, View, type ViewInstance } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { controlStyles } from '@/components/print-controls';
import { useReveal, useScreenScroll } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { StoryIcon } from '@/components/story-icon';
import { Motion } from '@/constants/motion';
import { bleed } from '@/constants/layout';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';

/* ---------- Section registry (for the jump bar) ---------- */

type Registry = Map<string, ViewInstance | null>;
const SectionRegistry = createContext<Registry | null>(null);

/**
 * Wrap a form in this when it has a jump bar: sections inside register themselves so the bar can
 * scroll to them. Holds refs only, never state, so typing does not re-render the bar.
 */
export function FormSections({ children }: { children: ReactNode }) {
  const [registry] = useState<Registry>(() => new Map());
  return <SectionRegistry value={registry}>{children}</SectionRegistry>;
}

export type JumpItem = { id: string; title: string; done?: boolean };

/** A row of chips, one per section, that scroll the page to it. For long forms. */
export function FormJumpBar({ items }: { items: JumpItem[] }) {
  const registry = use(SectionRegistry);
  const { scrollToView } = useScreenScroll();
  if (!registry || items.length < 3) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed.row} contentContainerStyle={styles.jump} accessibilityRole="tablist" accessibilityLabel="Jump to a part of the form">
      {items.map((item, index) => (
        <AnimatedPressable
          key={item.id}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}${item.done ? ', filled' : ''}`}
          hitSlop={{ top: 2, bottom: 2 }}
          onPress={() => scrollToView(registry.get(item.id) ?? null)}
          style={[styles.jumpChip, item.done && styles.jumpChipDone]}>
          <View style={[styles.jumpDot, item.done && styles.jumpDotDone]}>
            {item.done ? (
              <AppIcon name="checkmark" size={12} color={Colors.light.onPrimary} />
            ) : (
              <ThemedText type="caption" style={styles.jumpNumber}>
                {index + 1}
              </ThemedText>
            )}
          </View>
          <ThemedText type="caption" style={styles.jumpLabel}>
            {item.title}
          </ThemedText>
        </AnimatedPressable>
      ))}
    </ScrollView>
  );
}

/* ---------- Section ---------- */

type SectionProps = {
  /** Needed for the jump bar. */
  id?: string;
  title: string;
  /** One short line under the title: what this part is for. */
  hint?: string;
  icon?: AppIconName;
  /** e.g. "3 of 5" or a total, at the right of the title. */
  badge?: string;
  /**
   * Optional part of the form: closed it shows a single "Add …" button. It starts open when
   * `filled` is true (something is already typed in it).
   */
  optional?: { addLabel: string; filled: boolean; onClear?: () => void };
  children: ReactNode;
};

/** A titled card that groups related fields. Optional sections fold away behind an "Add …" button. */
export function FormSection({ id, title, hint, icon, badge, optional, children }: SectionProps) {
  const registry = use(SectionRegistry);
  // null = follow `filled`; once the person opens or closes it, their choice wins.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const { reveal, onLayout } = useReveal();
  const open = optional ? (chosen ?? optional.filled) : true;

  function register(view: ViewInstance | null) {
    if (id && registry) registry.set(id, view);
  }

  if (optional && !open) {
    return (
      <Animated.View ref={register} layout={LinearTransition.duration(Motion.change.duration)} entering={FadeIn.duration(Motion.enterMs)}>
        <AnimatedPressable accessibilityRole="button" accessibilityLabel={optional.addLabel} accessibilityHint={hint} onPress={() => {
            reveal();
            setChosen(true);
          }} style={styles.add}>
          <View style={styles.addIcon}>
            <AppIcon name="add" size={20} color={Colors.light.primaryDark} />
          </View>
          <View style={styles.flex}>
            <ThemedText type="smallBold">{optional.addLabel}</ThemedText>
            {hint ? (
              <ThemedText type="caption" themeColor="textSecondary">
                {hint}
              </ThemedText>
            ) : null}
          </View>
        </AnimatedPressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      ref={register}
      onLayout={onLayout}
      layout={LinearTransition.duration(Motion.change.duration)}
      entering={FadeIn.duration(Motion.enterMs)}
      exiting={FadeOut.duration(Motion.exitMs)}
      style={controlStyles.card}>
      <View style={styles.head}>
        {icon ? (
          <View style={styles.icon}>
            <StoryIcon name={icon} size={32} />
          </View>
        ) : null}
        <View style={styles.flex}>
          <ThemedText type="subheading" accessibilityRole="header">
            {title}
          </ThemedText>
          {hint ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {hint}
            </ThemedText>
          ) : null}
        </View>
        {badge ? (
          <View style={styles.badge}>
            <ThemedText type="caption" themeColor="primaryDark">
              {badge}
            </ThemedText>
          </View>
        ) : null}
        {optional ? (
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={`Hide ${title}`}
            accessibilityHint="What you typed is kept"
            hitSlop={4}
            onPress={() => setChosen(false)}
            style={styles.hide}>
            <AppIcon name="chevron-up" size={18} color={Colors.light.textSecondary} />
          </AnimatedPressable>
        ) : null}
      </View>
      {children}
    </Animated.View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    // At least as tall as the icon beside it, so a title without a hint sits on the icon's middle.
    flex: { flex: 1, minHeight: 32, justifyContent: 'center', gap: 2 },
    head: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
    icon: {
      width: 32,
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: Colors.light.backgroundElement },
    hide: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
    add: {
      minHeight: 64,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 22,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: Colors.light.borderStrong,
      backgroundColor: Glass.fill,
    },
    addIcon: {
      width: 40,
      height: 40,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.backgroundElement,
    },
    jump: { gap: Spacing.two, paddingVertical: 2, ...bleed.content },
    jumpChip: {
      minHeight: 40,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingLeft: 6,
      paddingRight: 14,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: Glass.solidBorder,
      backgroundColor: Colors.light.surface,
    },
    jumpChipDone: { borderColor: Colors.light.primary },
    jumpDot: {
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.backgroundElement,
    },
    jumpDotDone: { backgroundColor: Colors.light.primary },
    jumpNumber: { fontWeight: '700' },
    jumpLabel: { fontWeight: '600' },
  }),
);
