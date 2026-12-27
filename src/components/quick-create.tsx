import { type Href, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ChromeGlass } from '@/components/chrome-glass';
import { type GlassTarget } from '@/components/glass-card';
import { A4Sheet, artForCategory } from '@/components/home/a4-sheet';
import { SectionHeader } from '@/components/home/section-header';
import { TileTints, TintedToolGrid, TintedToolTile } from '@/components/home/tinted-tool-tile';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { BrandFonts, Colors, Glass, Gradients, Spacing, themedStyles, byScheme } from '@/constants/theme';
import { TEMPLATES, type CanvasTemplate } from '@/lib/canvas/templates';
import { useQuickActions } from '@/lib/quick-actions';
import { useUiPrefs } from '@/lib/ui-prefs';

type Props = {
  open: boolean;
  onClose: () => void;
  target: GlassTarget;
};

/** A pastel tile colour per action, so the grid reads like Home's Top tools. */
const TINTS: Record<string, string> = {
  document: TileTints.blue,
  photo: TileTints.pink,
  whatsapp: TileTints.green,
  bills: TileTints.yellow,
  shop: TileTints.peach,
  office: TileTints.violet,
  biodata: TileTints.pink,
  agreements: TileTints.green,
  canvas: TileTints.teal,
  cards: TileTints.peach,
  kids: TileTints.yellow,
  scan: TileTints.yellow,
  extract: TileTints.grey,
  id: TileTints.pink,
  paper: TileTints.grey,
  text: TileTints.blue,
  map: TileTints.teal,
  tattoo: TileTints.violet,
  collage: TileTints.pink,
  poster: TileTints.peach,
  label: TileTints.teal,
  web: TileTints.blue,
  store: TileTints.green,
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
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { actions } = useQuickActions();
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
                  <AppIcon name="layers" size={24} color="#FFFFFF" />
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

            <SectionHeader title="Start from" />
            <TintedToolGrid columns={3}>
              {actions.map((action, index) => (
                <Animated.View key={action.key} entering={enter(index + 1)} style={styles.flex}>
                  <TintedToolTile
                    label={action.label}
                    hint={action.hint}
                    icon={action.icon}
                    tint={TINTS[action.key] ?? TileTints.grey}
                    onPress={() => {
                      onClose();
                      action.run();
                    }}
                  />
                </Animated.View>
              ))}
            </TintedToolGrid>

            <SectionHeader title="Popular templates" action="All" onAction={go('/canvas')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.tplRow}>
              {templates.map((tpl) => (
                <AnimatedPressable
                  key={tpl.id}
                  accessibilityLabel={`Template: ${tpl.label}${tpl.premium ? ', Plus' : ''}`}
                  onPress={go(`/canvas?preview=${tpl.id}`)}
                  style={styles.tpl}>
                  <View style={styles.tplArt}>
                    <A4Sheet art={artForCategory(tpl.category)} width={60} />
                    {tpl.premium ? (
                      <View style={styles.plusBadge}>
                        <ThemedText style={styles.plusBadgeText}>Plus</ThemedText>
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
      backgroundColor: byScheme('rgba(236, 242, 239, 0.6)', 'rgba(14, 21, 18, 0.6)'),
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
      backgroundColor: Colors.light.primaryInk,
      experimental_backgroundImage: Gradients.brand,
    },
    blankIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.18)',
    },
    blankTitle: {
      fontFamily: BrandFonts.bold,
      fontSize: 17,
      lineHeight: 22,
      letterSpacing: -0.2,
      color: '#FFFFFF',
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
      backgroundColor: Colors.light.primaryDeep,
    },
    plusBadgeText: {
      fontFamily: BrandFonts.bold,
      fontSize: 10,
      lineHeight: 13,
      color: '#FFFFFF',
    },
  })
);
