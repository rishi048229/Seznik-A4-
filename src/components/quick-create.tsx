import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ChromeGlass } from '@/components/chrome-glass';
import { type GlassTarget } from '@/components/glass-card';
import { A4Sheet, artForCategory } from '@/components/home/a4-sheet';
import { SectionHeader } from '@/components/home/section-header';
import { ThemedText } from '@/components/themed-text';
import { StoryIcon } from '@/components/story-icon';
import { Motion } from '@/constants/motion';
import { BrandFonts, Colors, Glass, Gradients, Spacing, themedStyles, byScheme } from '@/constants/theme';
import { TEMPLATES, type CanvasTemplate } from '@/lib/canvas/templates';
import { MAKE_GROUPS, type MakeItem } from '@/lib/create-menu';
import { useQuickActions } from '@/lib/quick-actions';
import { useUiPrefs } from '@/lib/ui-prefs';
import { usePlus } from '@/lib/use-plus';

type Props = {
  open: boolean;
  onClose: () => void;
  target: GlassTarget;
};

/** A spread of templates, one per category, free ones first (the same picks as Home without a profession). */
function popularTemplates(): CanvasTemplate[] {
  const seen = new Set<string>();
  const picks: CanvasTemplate[] = [];
  for (const tpl of TEMPLATES) {
    if (seen.has(tpl.category)) continue;
    seen.add(tpl.category);
    picks.push(tpl);
    if (picks.length === 6) break;
  }
  return picks;
}

/** The panel that opens from the + button: a blank A4 canvas, every way to start a print, then templates. */
export function QuickCreate({ open, onClose, target }: Props) {
  const plus = usePlus();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { actions } = useQuickActions();
  const [tab, setTab] = useState(MAKE_GROUPS[0].id);
  const { reduceMotion } = useUiPrefs();
  if (!open) return null;

  const bottom = Math.max(insets.bottom, Spacing.two) + Spacing.two + 76;
  // Never taller than the space between the status bar and the dock: the rest scrolls.
  const maxHeight = Math.max(240, height - bottom - insets.top - Spacing.two);
  const enter = (index: number) =>
    reduceMotion ? FadeIn.duration(150) : FadeIn.delay(40 + index * 18).duration(Motion.enterMs);
  const templates = popularTemplates();

  const go = (href: string) => () => {
    onClose();
    router.push(href as Href);
  };

  const start = (item: MakeItem) => {
    onClose();
    if (item.do) actions.find((action) => action.key === item.do)?.run();
    else router.push(item.app as Href);
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(140)} style={StyleSheet.absoluteFill}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close the create menu"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, styles.scrim]}
        />
      </Animated.View>
      <Animated.View
        entering={reduceMotion ? FadeIn.duration(150) : FadeInDown.duration(Motion.enterMs)}
        exiting={reduceMotion ? FadeOut.duration(120) : FadeOut.duration(Motion.exitMs)}
        style={[styles.panelShadow, { bottom, maxHeight, right: Math.max(insets.right, Spacing.three) }]}>
        <ChromeGlass target={target} intensity={60} style={[styles.panel, { maxHeight }]}>
          <View style={styles.head}>
            <View style={styles.flex}>
              <ThemedText style={styles.title} accessibilityRole="header">
                Create
              </ThemedText>
              <ThemedText style={styles.sub} numberOfLines={1}>
                Start a page, open a file or scan paper
              </ThemedText>
            </View>
            <AnimatedPressable accessibilityLabel="Close the create menu" onPress={onClose} style={styles.close}>
              <AppIcon name="close" size={20} color={Colors.light.text} />
            </AnimatedPressable>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} bounces={false}>
            <Animated.View entering={enter(0)}>
              <AnimatedPressable accessibilityLabel="Blank A4 canvas. Text, shapes, photos and QR codes" onPress={go('/canvas/editor?preset=a4')} style={styles.blank}>
                <View style={styles.blankIcon}>
                  <StoryIcon name="layers" size={46} onGreen />
                </View>
                <View style={styles.flex}>
                  <ThemedText style={styles.blankTitle} numberOfLines={1}>
                    Blank A4 canvas
                  </ThemedText>
                  <ThemedText style={styles.blankSub} numberOfLines={1}>
                    Text, shapes, photos, QR
                  </ThemedText>
                </View>
                <View style={styles.blankArt} pointerEvents="none">
                  <A4Sheet art="poster" width={52} style={styles.blankSheet} />
                </View>
              </AnimatedPressable>
            </Animated.View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.tabs}>
              {MAKE_GROUPS.map((group) => {
                const on = group.id === tab;
                return (
                  <AnimatedPressable key={group.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setTab(group.id)} style={[styles.tab, on && styles.tabOn]}>
                    <ThemedText style={[styles.tabText, on && styles.tabTextOn]}>{group.title}</ThemedText>
                  </AnimatedPressable>
                );
              })}
            </ScrollView>
            <Animated.View key={tab} entering={FadeIn.duration(180)} style={styles.tools}>
              {(MAKE_GROUPS.find((group) => group.id === tab) ?? MAKE_GROUPS[0]).items
                .filter((item) => item.app || item.do)
                .map((item) => (
                  <AnimatedPressable key={item.label} accessibilityRole="button" onPress={() => start(item)} style={styles.tool}>
                    <StoryIcon story={item.icon} size={34} />
                    <ThemedText style={styles.toolText} numberOfLines={2} maxFontSizeMultiplier={1.2}>
                      {item.label}
                    </ThemedText>
                  </AnimatedPressable>
                ))}
            </Animated.View>

            <SectionHeader title="Popular templates" action="All" onAction={go('/canvas')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.tplRow}>
              {templates.map((tpl) => (
                <AnimatedPressable
                  key={tpl.id}
                  accessibilityLabel={`Template: ${tpl.label}${tpl.premium && !plus ? ', Professional' : ''}`}
                  onPress={go(`/canvas?preview=${tpl.id}`)}
                  style={styles.tpl}>
                  <View style={styles.tplArt}>
                    <A4Sheet art={artForCategory(tpl.category)} width={60} />
                    {tpl.premium && !plus ? (
                      <View style={styles.plusBadge}>
                        <ThemedText style={styles.plusBadgeText}>Pro</ThemedText>
                      </View>
                    ) : null}
                  </View>
                  <ThemedText type="caption" style={styles.tplLabel} numberOfLines={1}>
                    {tpl.label}
                  </ThemedText>
                </AnimatedPressable>
              ))}
            </ScrollView>
          </ScrollView>
        </ChromeGlass>
      </Animated.View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    scrim: {
      backgroundColor: byScheme('rgba(236, 242, 239, 0.6)', 'rgba(0, 0, 0, 0.6)'),
    },
    panelShadow: {
      position: 'absolute',
      left: Spacing.three,
      maxWidth: 440,
      marginLeft: 'auto',
      borderRadius: 28,
      boxShadow: Glass.chromeShadow,
      transformOrigin: 'bottom right',
    },
    panel: {
      borderRadius: 28,
      paddingTop: 16,
      paddingHorizontal: 12,
      paddingBottom: 4,
    },
    flex: {
      flex: 1,
    },
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingLeft: 6,
      paddingBottom: 12,
    },
    title: {
      fontFamily: BrandFonts.bold,
      fontSize: 24,
      lineHeight: 29,
      letterSpacing: -0.6,
      color: Colors.light.text,
    },
    sub: {
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: Colors.light.textSecondary,
    },
    close: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    scroll: {
      flexGrow: 0,
      flexShrink: 1,
    },
    body: {
      gap: 10,
      paddingBottom: 12,
    },
    blank: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 76,
      paddingLeft: 12,
      paddingRight: 84,
      borderRadius: 22,
      overflow: 'hidden',
      backgroundColor: Colors.light.primarySolid,
      experimental_backgroundImage: Gradients.brand,
    },
    blankIcon: {
      width: 48,
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    blankTitle: {
      fontFamily: BrandFonts.bold,
      fontSize: 17,
      lineHeight: 22,
      letterSpacing: -0.2,
      color: Colors.light.onPrimary,
    },
    blankSub: {
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: 'rgba(255, 255, 255, 0.8)',
    },
    blankArt: {
      position: 'absolute',
      right: 14,
      top: 10,
      bottom: 0,
      width: 60,
    },
    blankSheet: {
      transform: [{ rotate: '7deg' }],
    },
    tabs: { gap: 6, paddingHorizontal: 12 },
    tab: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 13, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.surface },
    tabOn: { backgroundColor: '#00B451', borderColor: '#00B451' },
    tabText: { fontFamily: BrandFonts.semibold, fontSize: 14, lineHeight: 19, color: Colors.light.text },
    tabTextOn: { color: '#04140A' },
    tools: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4 },
    tool: { width: '25%', minHeight: 84, alignItems: 'center', gap: 6, paddingTop: 10, paddingHorizontal: 3 },
    toolText: { fontFamily: BrandFonts.semibold, fontSize: 12, lineHeight: 15, textAlign: 'center', color: Colors.light.text },
    bleed: {
      marginHorizontal: -12,
    },
    tplRow: {
      gap: 10,
      paddingHorizontal: 12,
    },
    tpl: {
      width: 92,
      gap: 6,
    },
    tplArt: {
      height: 104,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    tplLabel: {
      fontFamily: BrandFonts.semibold,
      color: Colors.light.text,
    },
    plusBadge: {
      position: 'absolute',
      top: 6,
      right: 6,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 999,
      backgroundColor: Colors.light.primarySolid,
    },
    plusBadgeText: {
      fontFamily: BrandFonts.bold,
      fontSize: 10,
      lineHeight: 13,
      color: Colors.light.onPrimary,
    },
  })
);
