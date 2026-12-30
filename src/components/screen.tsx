import { type ReactNode, createContext, use, useEffect, useRef, useState } from 'react';
import { Dimensions, Keyboard, ScrollView, StyleSheet, TextInput, View, type LayoutChangeEvent, type ScrollViewInstance, type ViewInstance, type ViewProps } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useRoute } from 'expo-router';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Backdrop, type BackdropTone } from '@/components/backdrop';
import { FadeIn } from '@/components/fade-in';
import { restIcons } from '@/components/icons/live-turns';
import { ScreenErrorBoundary } from '@/components/screen-error-boundary';
import { ThemedText } from '@/components/themed-text';
import { PAGE_MARGIN } from '@/constants/layout';
import { SectionTitle } from '@/constants/section-fonts';
import { BottomTabInset, Colors, Glass, MaxContentWidth, Spacing, themedStyles } from '@/constants/theme';
import { sectionOf } from '@/lib/sections';

/** Lets a part of the page (the form section jump bar) bring another part into view. */
type ScreenScroll = {
  scrollToView: (view: ViewInstance | null) => void;
  /** Scroll only as far as needed to show all of the view, or its top when it is taller than the page. */
  showView: (view: ViewInstance | null) => void;
  /** Hold the page still while a finger draws on it (signature pad, PDF pen). */
  holdScroll: (hold: boolean) => void;
};
const ScreenScrollContext = createContext<ScreenScroll>({ scrollToView: () => undefined, showView: () => undefined, holdScroll: () => undefined });
export function useScreenScroll() {
  return use(ScreenScrollContext);
}

/**
 * For a section that opens: call `reveal()` when it is tapped open and give `onLayout` to the section.
 * Once it has its new height, the page scrolls so what just opened can be seen above the pinned buttons.
 */
export function useReveal() {
  const { showView } = useScreenScroll();
  const wanted = useRef(false);
  return {
    reveal: () => {
      wanted.current = true;
    },
    onLayout: (event: LayoutChangeEvent) => {
      if (!wanted.current) return;
      wanted.current = false;
      showView(event.currentTarget as unknown as ViewInstance);
    },
  };
}

type ScreenProps = ViewProps & {
  title?: string;
  subtitle?: string;
  scroll?: boolean;
  tabBar?: boolean;
  children: ReactNode;
  headerRight?: ReactNode;
  /** Small green label above the title. */
  eyebrow?: string;
  /** See components/backdrop.tsx. Default: quiet. */
  backdrop?: BackdropTone;
  /** Show a back button. Defaults to true on screens without the tab bar. */
  back?: boolean;
  /** What the back button does instead of leaving the page (e.g. close a folder). */
  onBack?: () => void;
  /** Pinned under the scroll area (e.g. the Print button). */
  footer?: ReactNode;
};

export function Screen({
  title,
  subtitle,
  scroll = true,
  tabBar = true,
  children,
  headerRight,
  eyebrow,
  backdrop = 'quiet',
  back,
  onBack,
  footer,
  style,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  // This page's own route, not the one on show: a page under another keeps its lettering.
  const section = sectionOf(useRoute().name);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  /** Height of the pinned footer: it sits on top of the keyboard, so a field must clear it too. */
  const footerHeight = useRef(0);
  const [keyboard, setKeyboard] = useState(0);
  const [held, setHeld] = useState(false);

  // The window does not resize for the keyboard (edge-to-edge), so lift the screen by its height
  // and scroll the field being typed in back into view.
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      const height = event.endCoordinates.height;
      setKeyboard(height);
      const field = TextInput.State.currentlyFocusedInput?.();
      if (!field || !scrollRef.current) return;
      field.measureInWindow((_x, y, _w, h) => {
        const visibleBottom = Dimensions.get('window').height - height - footerHeight.current - 24;
        const overlap = y + h - visibleBottom;
        if (overlap > 0) scrollRef.current?.scrollTo({ y: scrollY.current + overlap, animated: true });
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  /** Scroll so the view's top sits just under the status bar. */
  function scrollToView(view: ViewInstance | null) {
    if (!view || !scrollRef.current) return;
    view.measureInWindow((_x, y) => {
      scrollRef.current?.scrollTo({ y: Math.max(0, scrollY.current + y - insets.top - Spacing.three), animated: true });
    });
  }

  function showView(view: ViewInstance | null) {
    if (!view || !scrollRef.current) return;
    view.measureInWindow((_x, y, _w, h) => {
      const bottom = Dimensions.get('window').height - keyboard - footerHeight.current - Spacing.three;
      const overlap = y + h - bottom;
      if (overlap <= 0) return;
      const by = Math.min(overlap, y - insets.top - Spacing.three);
      if (by > 0) scrollRef.current?.scrollTo({ y: scrollY.current + by, animated: true });
    });
  }

  // A pushed page slides in complete; a second entrance on top of the slide made opening look rough.
  const Body = tabBar ? FadeIn : View;
  const content = (
    <Body style={[styles.inner, scroll ? styles.innerScroll : styles.innerFill, style]}>
      {title ? (
        <View style={styles.header}>
          {(back ?? !tabBar) ? (
            <AnimatedPressable
              accessibilityLabel="Go back"
              onPress={() => (onBack ? onBack() : router.canGoBack() ? router.back() : router.replace('/'))}
              style={styles.back}>
              <AppIcon name="chevron-back" size={22} color={Colors.light.text} />
            </AnimatedPressable>
          ) : null}
          <View style={styles.headerText}>
            {/* As tall as the back button, so the title sits on the button's middle and the subtitle hangs below. */}
            <View style={styles.headerTitle}>
            {eyebrow ? (
              <ThemedText type="label" themeColor="primaryDark">
                {eyebrow}
              </ThemedText>
            ) : null}
            <ThemedText type="heading" accessibilityRole="header" numberOfLines={2} style={section && SectionTitle[section]}>
              {title}
            </ThemedText>
            </View>
            {subtitle ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
                {subtitle}
              </ThemedText>
            ) : null}
          </View>
          {headerRight ? <View style={styles.headerRight}>{headerRight}</View> : null}
        </View>
      ) : null}
      <ScreenErrorBoundary>
        <ScreenScrollContext value={{ scrollToView, showView, holdScroll: setHeld }}>{children}</ScreenScrollContext>
      </ScreenErrorBoundary>
    </Body>
  );

  // A page that does not scroll fills the room down to its pinned buttons.
  const paddingBottom = (tabBar ? BottomTabInset : 0) + (!scroll && footer ? Spacing.two : Spacing.four);

  const body = scroll ? (
    <ScrollView
      ref={scrollRef}
      scrollEnabled={!held}
      style={styles.scroll}
      contentContainerStyle={{ paddingBottom, flexGrow: 1 }}
      onScroll={(event) => {
        scrollY.current = event.nativeEvent.contentOffset.y;
        restIcons();
      }}
      scrollEventThrottle={32}
      keyboardShouldPersistTaps="handled">
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
        {content}
      </SafeAreaView>
    </ScrollView>
  ) : (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, styles.scroll, { paddingBottom }]}>
      {content}
    </SafeAreaView>
  );

  return (
    <View style={[styles.root, keyboard > 0 && { paddingBottom: keyboard }]}>
      <Backdrop tone={backdrop} />
      {body}
      {/* Content scrolls under the status bar otherwise: keep the clock and battery on solid ground. */}
      <View pointerEvents="none" style={[styles.statusStrip, { height: insets.top }]} />
      {footer ? (
        <SafeAreaView
          edges={['bottom', 'left', 'right']}
          style={styles.footer}
          onLayout={(event) => {
            footerHeight.current = event.nativeEvent.layout.height;
          }}>
          <View style={styles.footerInner}>{footer}</View>
        </SafeAreaView>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  statusStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.light.background,
  },
  safe: {
    flex: 1,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: PAGE_MARGIN,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
  innerScroll: {
    flexGrow: 1,
  },
  innerFill: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: Spacing.one,
  },
  back: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Glass.fillStrong,
    borderWidth: 1,
    borderColor: Glass.border,
    boxShadow: Glass.shadow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  headerTitle: {
    minHeight: 48,
    justifyContent: 'center',
    gap: 2,
  },
  headerRight: {
    minHeight: 48,
    justifyContent: 'center',
  },
  footer: {
    backgroundColor: Colors.light.surface,
    borderTopWidth: 1,
    borderTopColor: Glass.solidBorder,
    alignItems: 'center',
  },
  footerInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: PAGE_MARGIN,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 8,
  },
})
);
