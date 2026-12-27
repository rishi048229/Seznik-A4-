import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';
import { SectionTones, type SectionTone } from '@/components/section-grid';
import { SectionTemplates } from '@/components/section-templates';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import type { TemplateCategory } from '@/lib/canvas/templates';
import { type SectionDef, type ToolDef, type ToolGroup, searchTools } from '@/lib/tools/registry';
import { loadRecentTools } from '@/lib/tools/store';

type Props = {
  group: ToolGroup;
  title: string;
  eyebrow: string;
  subtitle: string;
  tone: SectionTone;
  sections: SectionDef[];
  tools: ToolDef[];
  /** Canvas categories whose ready-made templates show as a row above the tools. */
  templates?: readonly TemplateCategory[];
};

function open(tool: ToolDef) {
  router.push((tool.href ?? `/${tool.group}/${tool.id}`) as Href);
}

/** A hub: search, section chips, recently used, and every tool as a tile under its section. */
export function ToolHub({ group, title, eyebrow, subtitle, tone, sections, tools, templates }: Props) {
  const [query, setQuery] = useState('');
  const [section, setSection] = useState<string>('all');
  const [recent, setRecent] = useState<string[]>([]);
  const colors = SectionTones[tone];

  useFocusEffect(
    useCallback(() => {
      void loadRecentTools(group).then(setRecent);
    }, [group])
  );

  const found = useMemo(() => searchTools(tools, query), [tools, query]);
  const recentTools = useMemo(() => recent.map((id) => tools.find((t) => t.id === id)).filter((t): t is ToolDef => Boolean(t && !t.href)), [recent, tools]);
  const searching = query.trim().length > 0;
  const shownSections = sections.filter((s) => (section === 'all' || s.id === section) && found.some((t) => t.section === s.id));

  return (
    <Screen title={title} eyebrow={eyebrow} subtitle={subtitle} tabBar={false} backdrop="quiet">
      <View style={styles.search}>
        <AppIcon name="search" size={20} color={Colors.light.textSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={`Search ${tools.filter((t) => !t.href).length} tools`}
          placeholderTextColor={Colors.light.muted}
          accessibilityLabel="Search tools"
          autoCorrect={false}
          returnKeyType="search"
          style={styles.searchInput}
        />
        {searching ? (
          <AnimatedPressable accessibilityLabel="Clear search" onPress={() => setQuery('')} hitSlop={6} style={styles.clear}>
            <AppIcon name="close" size={18} color={Colors.light.textSecondary} />
          </AnimatedPressable>
        ) : null}
      </View>

      {!searching ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityRole="tablist">
          <Chip label="All" selected={section === 'all'} onPress={() => setSection('all')} />
          {sections.map((s) => (
            <Chip key={s.id} label={s.title} icon={s.icon} selected={section === s.id} onPress={() => setSection(s.id)} />
          ))}
        </ScrollView>
      ) : null}

      {!searching && section === 'all' && recentTools.length > 0 ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.block}>
          <ThemedText type="smallBold">Recently used</ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {recentTools.slice(0, 6).map((tool) => (
              <AnimatedPressable key={tool.id} onPress={() => open(tool)} accessibilityLabel={`Open ${tool.title}`} style={styles.recent}>
                <AppIcon name={tool.icon} size={18} color={colors.ink} />
                <ThemedText type="smallBold" numberOfLines={1} style={styles.recentLabel}>
                  {tool.title}
                </ThemedText>
              </AnimatedPressable>
            ))}
          </ScrollView>
        </Animated.View>
      ) : null}

      {!searching && section === 'all' && templates ? <SectionTemplates categories={templates} /> : null}

      {searching ? (
        found.length === 0 ? (
          <EmptyState icon="search" title="Nothing found" message="Try another word, like “maths”, “timetable” or “maze”." />
        ) : (
          <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.grid}>
            {found.map((tool) => (
              <Tile key={tool.id} tool={tool} tone={tone} />
            ))}
          </Animated.View>
        )
      ) : (
        shownSections.map((s) => (
          <Animated.View key={s.id} entering={FadeIn.duration(Motion.enterMs)} style={styles.block}>
            <View style={styles.sectionHead}>
              <View style={[styles.sectionIcon, { backgroundColor: colors.wash }]}>
                <AppIcon name={s.icon} size={20} color={colors.ink} />
              </View>
              <View style={styles.flex}>
                <ThemedText type="subheading">{s.title}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {s.hint}
                </ThemedText>
              </View>
            </View>
            <View style={styles.grid}>
              {found
                .filter((t) => t.section === s.id)
                .map((tool) => (
                  <Tile key={tool.id} tool={tool} tone={tone} />
                ))}
            </View>
          </Animated.View>
        ))
      )}
    </Screen>
  );
}

function Tile({ tool, tone }: { tool: ToolDef; tone: SectionTone }) {
  const colors = SectionTones[tone];
  return (
    <AnimatedPressable onPress={() => open(tool)} accessibilityLabel={`${tool.title}. ${tool.hint}`} style={styles.tile}>
      <View style={[styles.tileIcon, { backgroundColor: colors.wash }]}>
        <AppIcon name={tool.icon} size={24} color={colors.ink} />
      </View>
      <ThemedText type="smallBold" numberOfLines={2}>
        {tool.title}
      </ThemedText>
      <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
        {tool.hint}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  search: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
  },
  searchInput: {
    flex: 1,
    minHeight: 48,
    color: Colors.light.text,
    fontSize: 16,
  },
  clear: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: {
    gap: Spacing.two,
    paddingRight: Spacing.four,
  },
  block: {
    gap: Spacing.two,
  },
  recent: {
    minHeight: 44,
    maxWidth: 200,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
  },
  recentLabel: {
    flexShrink: 1,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: Spacing.two,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    // Two of these and the 10 dp gap must fit in the 272 dp a 320 dp phone leaves.
    width: '48%',
    minHeight: 132,
    padding: 14,
    gap: 6,
    borderRadius: 20,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    boxShadow: Glass.shadow,
  },
  tileIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
})
);
