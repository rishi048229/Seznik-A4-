/**
 * Search from Home: tools, PDF & convert tools, templates and recent pages in one place.
 * With nothing typed it is "All tools": suggestions, then every tool, one group at a time.
 */
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { A4Sheet, artForCategory, artForKind } from '@/components/home/a4-sheet';
import { TOOL_ICONS } from '@/components/pdf-tools/icons';
import { ThemedText } from '@/components/themed-text';
import { PickList, PickTabs, Suggested, useSuggested } from '@/components/tool-picker';
import { StoryIcon } from '@/components/story-icon';
import { PAGE_MARGIN } from '@/constants/layout';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';
import { filterTemplates } from '@/lib/canvas/templates';
import { CONVERT_TOOLS, searchTools, type ConvertTool } from '@/lib/convert/tools';
import { openRecent } from '@/lib/open-recent';
import { loadRecents, type RecentItem } from '@/lib/storage/recents';
import { CATALOG, searchCatalog, TOOL_GROUP_ORDER } from '@/lib/tool-catalog';
import { noteOpened } from '@/lib/tools/suggest';
import { usePlus } from '@/lib/use-plus';

/** With nothing typed: every tool, one group at a time. */
const ITEMS = CATALOG.map((t) => ({ href: t.href, title: t.label, icon: t.icon, group: t.group as string }));
const TABS = TOOL_GROUP_ORDER.map((g) => ({ id: g as string, title: g }));
const PICKS = ['/canvas', '/pdf-tools/edit', '/scan', '/agreements'];

const APP_TOOLS = CONVERT_TOOLS.filter((t) => t.app);
const convertHref = (t: ConvertTool) => (t.id === 'edit' ? '/pdf-tools/edit' : t.id === 'scan' ? '/scan' : t.id === 'sign' ? '/pdf-tools/edit?tool=sign' : `/pdf-tools/${t.id}`);

function Row({ icon, title, subtitle, onPress }: { icon: AppIconName; title: string; subtitle?: string; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityLabel={title} onPress={onPress} style={styles.row}>
      <View style={styles.rowIcon}>
        <StoryIcon name={icon} size={34} />
      </View>
      <View style={styles.rowText}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      <AppIcon name="chevron-forward" size={16} color={Colors.light.muted} />
    </AnimatedPressable>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <ThemedText type="label" themeColor="textSecondary" style={styles.groupTitle}>
        {title}
      </ThemedText>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

export default function SearchScreen() {
  const plus = usePlus();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<string>(TABS[0].id);
  const suggested = useSuggested(ITEMS, PICKS);
  const [recents, setRecents] = useState<RecentItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      void loadRecents().then(setRecents);
    }, [])
  );

  const q = query.trim();
  const tools = useMemo(() => (q ? searchCatalog(q) : []), [q]);
  const convert = useMemo(() => (q ? searchTools(APP_TOOLS, q).slice(0, 8) : []), [q]);
  const templates = useMemo(() => (q ? filterTemplates({ query: q }).slice(0, 12) : []), [q]);
  const pages = useMemo(() => (q ? recents.filter((r) => r.title.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : []), [q, recents]);
  const nothing = q && !tools.length && !convert.length && !templates.length && !pages.length;

  // A tab is already open under this screen: go back to it instead of stacking a second set of tabs.
  const go = (href: string) => {
    noteOpened(href);
    if (href === '/tattoos') router.dismissTo(href as Href);
    else router.push(href as Href);
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <View style={styles.top}>
        <AnimatedPressable accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.back}>
          <AppIcon name="chevron-back" size={22} color={Colors.light.text} />
        </AnimatedPressable>
        <View style={styles.field}>
          <AppIcon name="search" size={19} color={Colors.light.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search tools and files"
            placeholderTextColor={Colors.light.muted}
            returnKeyType="search"
            style={styles.input}
            accessibilityLabel="Search"
          />
          {query ? (
            <AnimatedPressable accessibilityLabel="Clear search" onPress={() => setQuery('')} hitSlop={6} style={styles.clear}>
              <AppIcon name="close-circle" size={18} color={Colors.light.muted} />
            </AnimatedPressable>
          ) : null}
        </View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.body}>
        {!q ? (
          <>
            <Suggested items={suggested} onOpen={go} />
            <PickTabs tabs={TABS} value={tab} onChange={setTab} />
            <PickList items={ITEMS.filter((t) => t.group === tab)} onOpen={go} />
          </>
        ) : null}

        {nothing ? (
          <View style={styles.empty}>
            <AppIcon name="search" size={30} color={Colors.light.muted} />
            <ThemedText type="smallBold">Nothing found for “{q}”</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
              Try a shorter word, like “affidavit”, “worksheet” or “word”.
            </ThemedText>
          </View>
        ) : null}

        {tools.length ? (
          <Group title="Tools">
            {tools.slice(0, 20).map((t) => (
              <Row key={t.key} icon={t.icon} title={t.label} subtitle={t.group} onPress={() => go(t.href)} />
            ))}
          </Group>
        ) : null}

        {convert.length ? (
          <Group title="PDF & convert">
            {convert.map((t) => (
              <Row key={t.id} icon={TOOL_ICONS[t.id]} title={t.title} subtitle={t.caption} onPress={() => go(convertHref(t))} />
            ))}
          </Group>
        ) : null}

        {templates.length ? (
          <View style={styles.group}>
            <ThemedText type="label" themeColor="textSecondary" style={styles.groupTitle}>
              Templates
            </ThemedText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tplBleed} contentContainerStyle={styles.tplRow}>
              {templates.map((tpl) => (
                <AnimatedPressable key={tpl.id} accessibilityLabel={`Template: ${tpl.label}${tpl.premium && !plus ? ', Professional' : ''}`} onPress={() => go(`/canvas?preview=${tpl.id}`)} style={styles.tpl}>
                  <View style={styles.tplArt}>
                    <A4Sheet art={artForCategory(tpl.category)} width={74} />
                    {tpl.premium && !plus ? (
                      <View style={styles.plus}>
                        <ThemedText style={styles.plusText}>Pro</ThemedText>
                      </View>
                    ) : null}
                  </View>
                  <ThemedText type="caption" numberOfLines={2} style={styles.tplLabel}>
                    {tpl.label}
                  </ThemedText>
                </AnimatedPressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {pages.length ? (
          <Group title="Your pages">
            {pages.map((item) => (
              <AnimatedPressable
                key={item.id}
                accessibilityLabel={item.title}
                onPress={() => void openRecent(item)}
                style={styles.row}>
                <A4Sheet art={artForKind(item.kind)} width={30} />
                <View style={styles.rowText}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {item.title}
                  </ThemedText>
                </View>
                <AppIcon name="print" size={18} color={Colors.light.textSecondary} />
              </AnimatedPressable>
            ))}
          </Group>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: Colors.light.background,
    },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: PAGE_MARGIN,
      paddingTop: 8,
      paddingBottom: 10,
    },
    back: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    field: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      height: 48,
      paddingLeft: 14,
      paddingRight: 6,
      borderRadius: 16,
      backgroundColor: Colors.light.surface,
      borderWidth: 1.5,
      borderColor: Colors.light.primary,
    },
    input: {
      flex: 1,
      fontFamily: BrandFonts.medium,
      fontSize: 16,
      color: Colors.light.text,
      paddingVertical: 0,
    },
    clear: {
      width: 36,
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
    },
    body: {
      paddingHorizontal: PAGE_MARGIN,
      paddingBottom: 48,
      gap: 18,
    },
    group: {
      gap: 8,
    },
    groupTitle: {
      paddingHorizontal: 0,
    },
    card: {
      borderRadius: 18,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 56,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: Colors.light.border,
    },
    rowIcon: {
      width: 34,
      height: 34,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowText: {
      flex: 1,
    },
    empty: {
      alignItems: 'center',
      gap: 6,
      paddingVertical: 40,
    },
    emptyText: {
      textAlign: 'center',
    },
    tplBleed: {
      flexGrow: 0,
      marginHorizontal: -PAGE_MARGIN,
    },
    tplRow: {
      gap: 12,
      paddingHorizontal: PAGE_MARGIN,
    },
    tpl: {
      width: 96,
      gap: 6,
    },
    tplArt: {
      height: 122,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    tplLabel: {
      color: Colors.light.text,
    },
    plus: {
      position: 'absolute',
      top: 6,
      right: 6,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: Colors.light.primarySolid,
    },
    plusText: {
      fontFamily: BrandFonts.bold,
      fontSize: 10.5,
      lineHeight: 14,
      color: Colors.light.onPrimary,
    },
  })
);
