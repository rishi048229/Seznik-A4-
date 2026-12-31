import { type Href, router, useFocusEffect, useRoute } from 'expo-router';
import { Image, type ImageSource } from 'expo-image';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { bleed } from '@/constants/layout';
import { Motion } from '@/constants/motion';
import { KidsName } from '@/constants/section-fonts';
import { BrandFonts, Colors, Spacing, themedStyles } from '@/constants/theme';
import { sectionOf } from '@/lib/sections';
import { loadUsedTools, noteOpened, suggest, usedTools } from '@/lib/tools/suggest';

export type PickItem = {
  href: string;
  title: string;
  hint?: string;
  icon: AppIconName;
  group: string;
  tag?: string;
  /** A small picture of the page itself, shown instead of the icon. */
  image?: ImageSource | number;
  keywords?: string;
};
export type PickTab = { id: string; title: string; /** Something other than tools, e.g. ready-made templates. Drawn only when chosen. */ render?: () => ReactNode };

/** Up to this many tools are rows with a line of explanation; more become two short columns, so they still fit. */
const ROWS_UP_TO = 6;

export function openTool(href: string) {
  noteOpened(href);
  router.push(href as Href);
}

export function matchTools(items: PickItem[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const score = (t: PickItem) => (t.title.toLowerCase().startsWith(words[0]) ? 0 : t.title.toLowerCase().includes(words[0]) ? 1 : 2);
  return items.filter((t) => words.every((w) => `${t.title} ${t.hint ?? ''} ${t.keywords ?? ''}`.toLowerCase().includes(w))).sort((a, b) => score(a) - score(b));
}

/** The tools a person used last, then our picks. Read again each time the page comes back. */
export function useSuggested<T extends { href: string }>(items: T[], picks: string[], count = 4): T[] {
  const [used, setUsed] = useState(usedTools);
  useFocusEffect(
    useCallback(() => {
      let here = true;
      void loadUsedTools().then((list) => here && setUsed(list));
      return () => {
        here = false;
      };
    }, []),
  );
  return suggest(items, picks, used, count);
}

type Props = {
  title: string;
  eyebrow?: string;
  tabs: PickTab[];
  items: PickItem[];
  /** Links shown as suggestions until the person has used enough tools of their own. */
  picks: string[];
  searchHint: string;
  /** Under the list: a short note. */
  footer?: ReactNode;
};

/**
 * One layout for every section page: search, four suggestions, then one group at a time picked from the tabs.
 * Everything a person can choose is on the first screen, and a page draws only what it shows.
 */
export function ToolPicker({ title, eyebrow, tabs, items, picks, searchHint, footer }: Props) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState(tabs[0].id);
  const suggested = useSuggested(items, picks);
  const now = tabs.find((t) => t.id === tab) ?? tabs[0];
  const searching = query.trim().length > 0;
  const found = searching ? matchTools(items, query) : [];

  return (
    <Screen title={title} eyebrow={eyebrow} tabBar={false}>
      <PickSearch value={query} onChange={setQuery} placeholder={searchHint} />
      {searching ? (
        found.length ? (
          <PickList items={found} rows />
        ) : (
          <EmptyState icon="search" title="Nothing found" message="Try a shorter or simpler word." />
        )
      ) : (
        <>
          <Suggested items={suggested} />
          <PickTabs tabs={tabs} value={now.id} onChange={setTab} />
          <Animated.View key={now.id} entering={FadeIn.duration(Motion.enterMs)}>
            {now.render ? now.render() : <PickList items={items.filter((t) => t.group === now.id)} />}
          </Animated.View>
        </>
      )}
      {footer}
    </Screen>
  );
}

export function PickSearch({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <View style={styles.search}>
      <AppIcon name="search" size={19} color={Colors.light.textSecondary} />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={Colors.light.muted} accessibilityLabel={placeholder} autoCorrect={false} returnKeyType="search" style={styles.input} />
      {value ? (
        <AnimatedPressable accessibilityLabel="Clear search" onPress={() => onChange('')} hitSlop={6} style={styles.clear}>
          <AppIcon name="close-circle" size={18} color={Colors.light.muted} />
        </AnimatedPressable>
      ) : null}
    </View>
  );
}

/** Kids pages write their tools' names in the kids lettering. */
function useNameStyle() {
  return sectionOf(useRoute().name) === 'kids' && KidsName;
}

export function Suggested({ items, onOpen = openTool }: { items: PickItem[]; onOpen?: (href: string) => void }) {
  const name = useNameStyle();
  if (!items.length) return null;
  return (
    <View style={styles.suggest}>
      <ThemedText type="caption" themeColor="textSecondary" accessibilityRole="header">
        Suggested for you
      </ThemedText>
      <View style={styles.four}>
        {items.map((t) => (
          <AnimatedPressable key={t.href} accessibilityLabel={t.title} onPress={() => onOpen(t.href)} style={styles.pick}>
            <StoryIcon name={t.icon} size={44} />
            <Text maxFontSizeMultiplier={1.2} numberOfLines={3} style={[styles.pickText, name, name && styles.pickKids]}>
              {t.title}
            </Text>
          </AnimatedPressable>
        ))}
      </View>
    </View>
  );
}

/** One line of choices; the chosen one slides into view. */
export function PickTabs({ tabs, value, onChange }: { tabs: { id: string; title: string }[]; value: string; onChange: (id: string) => void }) {
  const row = useRef<ScrollViewInstance>(null);
  const places = useRef<Record<string, number>>({});
  return (
    <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={bleed.row} contentContainerStyle={[styles.tabs, bleed.content]} accessibilityRole="tablist">
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <View
            key={t.id}
            onLayout={(e) => {
              places.current[t.id] = e.nativeEvent.layout.x;
            }}>
            <AnimatedPressable
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t.title}
              hitSlop={{ top: 4, bottom: 4 }}
              onPress={() => {
                row.current?.scrollTo({ x: Math.max(0, (places.current[t.id] ?? 0) - 60), animated: true });
                onChange(t.id);
              }}
              style={[styles.tab, on && styles.tabOn]}>
              <Text maxFontSizeMultiplier={1.2} style={[styles.tabText, on && styles.tabTextOn]}>
                {t.title}
              </Text>
            </AnimatedPressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

export function PickList({ items, rows, onOpen = openTool }: { items: PickItem[]; rows?: boolean; onOpen?: (href: string) => void }) {
  const name = useNameStyle();
  if (rows || items.length <= ROWS_UP_TO)
    return (
      <View style={styles.card}>
        {items.map((t, i) => (
          <AnimatedPressable key={t.href} accessibilityLabel={t.hint ? `${t.title}. ${t.hint}` : t.title} onPress={() => onOpen(t.href)} style={[styles.row, i > 0 && styles.line]}>
            <Mark item={t} />
            <View style={styles.flex}>
              <View style={styles.titleRow}>
                <ThemedText type="smallBold" numberOfLines={1} style={[styles.title, name]}>
                  {t.title}
                </ThemedText>
                {t.tag ? <Text style={styles.tag}>{t.tag}</Text> : null}
              </View>
              {t.hint ? (
                <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
                  {t.hint}
                </ThemedText>
              ) : null}
            </View>
            <AppIcon name="chevron-forward" size={15} color={Colors.light.muted} />
          </AnimatedPressable>
        ))}
      </View>
    );
  return (
    <View style={styles.grid}>
      {items.map((t) => (
        <AnimatedPressable key={t.href} accessibilityLabel={t.hint ? `${t.title}. ${t.hint}` : t.title} onPress={() => onOpen(t.href)} style={styles.cell}>
          <Mark item={t} />
          <Text maxFontSizeMultiplier={1.2} numberOfLines={2} style={[styles.cellText, name]}>
            {t.title}
          </Text>
        </AnimatedPressable>
      ))}
    </View>
  );
}

function Mark({ item }: { item: PickItem }) {
  if (item.image) return <Image source={item.image} style={styles.page} contentFit="cover" contentPosition="top" accessibilityIgnoresInvertColors />;
  return <StoryIcon name={item.icon} size={38} />;
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    search: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 6, borderRadius: 16, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.borderStrong },
    input: { flex: 1, height: 46, paddingVertical: 0, fontFamily: BrandFonts.medium, fontSize: 15.5, color: Colors.light.text },
    clear: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    suggest: { gap: 8 },
    four: { flexDirection: 'row', justifyContent: 'space-between' },
    pick: { width: '24%', alignItems: 'center', gap: 6, paddingVertical: 4 },
    pickText: { fontFamily: BrandFonts.semibold, fontSize: 12, lineHeight: 15, textAlign: 'center', color: Colors.light.text },
    pickKids: { fontSize: 13, lineHeight: 16 },
    tabs: { gap: 8 },
    tab: { minHeight: 40, paddingHorizontal: 15, borderRadius: 20, justifyContent: 'center', backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border },
    tabOn: { backgroundColor: Colors.light.primarySolid, borderColor: Colors.light.primarySolid },
    tabText: { fontFamily: BrandFonts.semibold, fontSize: 13.5, color: Colors.light.text },
    tabTextOn: { color: Colors.light.onPrimary },
    card: { borderRadius: 18, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border, overflow: 'hidden' },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { flexShrink: 1 },
    row: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8 },
    line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
    tag: { fontFamily: BrandFonts.semibold, fontSize: 11, lineHeight: 14, overflow: 'hidden', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: Colors.light.primarySolid, color: Colors.light.onPrimary },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing.two },
    cell: { width: '48.8%', minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border },
    cellText: { flex: 1, fontFamily: BrandFonts.semibold, fontSize: 13, lineHeight: 17, color: Colors.light.text },
    page: { width: 32, height: 44, borderRadius: 3, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: '#FFFFFF' },
  }),
);
