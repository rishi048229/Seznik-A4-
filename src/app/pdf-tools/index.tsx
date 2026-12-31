import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { FadeIn } from '@/components/fade-in';
import { FileMark } from '@/components/file-mark';
import { TOOL_ICONS } from '@/components/pdf-tools/icons';
import { useToolsUsage } from '@/components/pdf-tools/usage';
import { WebsiteButton } from '@/components/pdf-tools/website-link';
import { Screen } from '@/components/screen';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { matchTools, openTool, PickList, PickSearch, Suggested, useSuggested, type PickItem } from '@/components/tool-picker';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';
import { CONVERT_SOURCES, CONVERT_TOOLS, TOOL_GROUPS, type ConvertTool } from '@/lib/convert/tools';
import { usageLines } from '@/lib/convert/usage';
import { useUiPrefs } from '@/lib/ui-prefs';

const APP_TOOLS = CONVERT_TOOLS.filter((t) => t.app);
const WEB_ONLY = CONVERT_TOOLS.filter((t) => t.web && !t.app);

const toolHref = (t: ConvertTool) => (t.id === 'edit' ? '/pdf-tools/edit' : t.id === 'scan' ? '/scan' : t.id === 'sign' ? '/pdf-tools/edit?tool=sign' : `/pdf-tools/${t.id}`);
const ITEMS = APP_TOOLS.map((t) => ({ id: t.id, href: toolHref(t), title: t.title, hint: t.caption, icon: TOOL_ICONS[t.id], group: t.group, tag: t.tag, keywords: t.keywords }));
const PICKS = ['/pdf-tools/edit', '/pdf-tools/images', '/pdf-tools/merge', '/pdf-tools/word'];
const GROUPS = TOOL_GROUPS.map((g) => ({ ...g, items: ITEMS.filter((t) => t.group === g.id) })).filter((g) => g.items.length);
const SOURCES = CONVERT_SOURCES.map((s) => ({ ...s, items: s.tools.flatMap((id) => ITEMS.find((t) => t.id === id) ?? []) })).filter((s) => s.items.length);
/** Tools shown on a section's card before "See all". */
const FIRST = 4;

/** PDF & Convert on the phone: say what you have, or pick from every tool, section by section. */
export default function PdfToolsHub() {
  const { usage } = useToolsUsage();
  const [query, setQuery] = useState('');
  const suggested = useSuggested(ITEMS, PICKS);
  const found = query.trim() ? matchTools(ITEMS, query) : null;
  return (
    <Screen title="PDF & Convert" tabBar={false}>
      <PickSearch value={query} onChange={setQuery} placeholder={`Search ${ITEMS.length} tools: word, unlock…`} />
      {found ? (
        found.length ? (
          <PickList items={found} rows />
        ) : (
          <EmptyState icon="search" title="Nothing found" message="Try a shorter or simpler word." />
        )
      ) : (
        <>
          <Chooser />
          <Suggested items={suggested} />
          {GROUPS.map((g) => (
            <Group key={g.id} title={g.title} caption={g.caption} items={g.items} />
          ))}
        </>
      )}
      <View style={styles.foot}>
        {usage ? (
          <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
            {usageLines(usage).join('\n')}
          </ThemedText>
        ) : null}
        <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
          On the website: {WEB_ONLY.map((t) => t.title).join(', ')}.
        </ThemedText>
        <WebsiteButton label="Open the website’s PDF tools" />
      </View>
    </Screen>
  );
}

/** "Turn my … into": a kind of file, then what it can become. */
function Chooser() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [id, setId] = useState(from ?? SOURCES[0].id);
  const source = SOURCES.find((s) => s.id === id) ?? SOURCES[0];
  return (
    <View style={styles.card}>
      <ThemedText accessibilityRole="header" style={styles.title}>
        Turn my…
      </ThemedText>
      <View style={styles.from}>
        {SOURCES.map((s) => {
          const on = s.id === source.id;
          return (
            <AnimatedPressable key={s.id} accessibilityLabel={s.label} accessibilityState={{ selected: on }} onPress={() => setId(s.id)} style={[styles.chip, on && styles.chipOn]}>
              <FileMark title={s.sample} size={32} />
              <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={styles.chipText}>
                {s.label}
              </Text>
            </AnimatedPressable>
          );
        })}
      </View>
      <ThemedText type="smallBold" themeColor="textSecondary">
        …into
      </ThemedText>
      <View key={source.id}>
        {source.items.map((t, i) => (
          <FadeIn key={t.href} delay={i * 35}>
            <AnimatedPressable accessibilityLabel={`${t.title}. ${t.hint}`} onPress={() => openTool(t.href)} style={[styles.row, i > 0 && styles.line]}>
              <StoryIcon name={t.icon} size={34} />
              <View style={styles.flex}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {t.title}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                  {t.hint}
                </ThemedText>
              </View>
              <AppIcon name="chevron-forward" size={15} color={Colors.light.muted} />
            </AnimatedPressable>
          </FadeIn>
        ))}
      </View>
    </View>
  );
}

function Group({ title, caption, items }: { title: string; caption: string; items: PickItem[] }) {
  const { reduceMotion } = useUiPrefs();
  const [open, setOpen] = useState(false);
  const shown = open ? items : items.slice(0, FIRST);
  return (
    <Animated.View layout={reduceMotion ? undefined : LinearTransition.duration(220)} style={styles.card}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            {title}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {caption}
          </ThemedText>
        </View>
        {items.length > FIRST ? (
          <AnimatedPressable accessibilityLabel={open ? `Show fewer: ${title}` : `See all ${items.length}: ${title}`} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} hitSlop={6} style={styles.all}>
            <Text maxFontSizeMultiplier={1.2} style={styles.allText}>
              {open ? 'Show fewer' : `See all ${items.length}`}
            </Text>
          </AnimatedPressable>
        ) : null}
      </View>
      <View style={styles.tools}>
        {shown.map((t) => (
          <AnimatedPressable key={t.href} accessibilityLabel={t.hint ? `${t.title}. ${t.hint}` : t.title} onPress={() => openTool(t.href)} style={styles.tool}>
            <StoryIcon name={t.icon} size={38} />
            <Text maxFontSizeMultiplier={1.15} numberOfLines={2} style={styles.toolText}>
              {t.title}
            </Text>
          </AnimatedPressable>
        ))}
      </View>
    </Animated.View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { gap: 12, padding: 16, borderRadius: 22, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border, overflow: 'hidden' },
    head: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    title: { fontFamily: BrandFonts.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.3, color: Colors.light.text },
    from: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
    chip: { width: '23.5%', alignItems: 'center', gap: 5, paddingVertical: 9, borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: Colors.light.backgroundElement },
    chipOn: { borderColor: Colors.light.primarySolid, backgroundColor: Colors.light.surface },
    chipText: { fontFamily: BrandFonts.semibold, fontSize: 12, lineHeight: 16, color: Colors.light.text },
    row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
    line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
    all: { minHeight: 32, justifyContent: 'center' },
    allText: { fontFamily: BrandFonts.semibold, fontSize: 13.5, color: Colors.light.primaryInk },
    tools: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
    tool: { width: '25%', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
    toolText: { fontFamily: BrandFonts.semibold, fontSize: 12, lineHeight: 15, textAlign: 'center', color: Colors.light.text },
    foot: { gap: 10, marginTop: 8 },
    note: { textAlign: 'center' },
  }),
);
