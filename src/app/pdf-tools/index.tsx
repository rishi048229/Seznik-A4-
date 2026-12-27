import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { ChipRow } from '@/components/bill-fields';
import { ListRow } from '@/components/list-row';
import { TOOL_ICONS } from '@/components/pdf-tools/icons';
import { SignInCard, UsageStrip, useToolsUsage } from '@/components/pdf-tools/usage';
import { WebsiteButton } from '@/components/pdf-tools/website-link';
import { controlStyles } from '@/components/print-controls';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { CONVERT_TOOLS, searchTools, TOOL_GROUPS, type ConvertGroup, type ConvertTool } from '@/lib/convert/tools';
import { useSync } from '@/lib/sync/manager';

const APP_TOOLS = CONVERT_TOOLS.filter((t) => t.app);
const WEB_ONLY = CONVERT_TOOLS.filter((t) => t.web && !t.app);

type Filter = 'all' | 'new' | ConvertGroup;
const FILTERS: Filter[] = ['all', 'new', ...TOOL_GROUPS.map((g) => g.id).filter((g) => APP_TOOLS.some((t) => t.group === g))];
const filterLabel = (f: Filter) => (f === 'all' ? 'All' : f === 'new' ? 'New' : (TOOL_GROUPS.find((g) => g.id === f)?.title ?? f));

const toolHref = (t: ConvertTool) => (t.id === 'edit' ? '/pdf-tools/edit' : t.id === 'scan' ? '/scan' : t.id === 'sign' ? '/pdf-tools/edit?tool=sign' : `/pdf-tools/${t.id}`) as Href;

/** PDF & Convert on the phone: every tool that runs here, grouped like the website's /pdf, with search. */
export default function PdfToolsHub() {
  const sync = useSync();
  const tools = useToolsUsage();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const found = query.trim() ? searchTools(APP_TOOLS, query) : null;
  const groups = TOOL_GROUPS.filter((g) => filter === 'all' || filter === 'new' || filter === g.id)
    .map((g) => ({ ...g, items: APP_TOOLS.filter((t) => t.group === g.id && (filter !== 'new' || t.tag === 'New')) }))
    .filter((g) => g.items.length);

  const row = (t: ConvertTool) => <ListRow key={t.id} title={t.title} subtitle={t.caption} icon={TOOL_ICONS[t.id]} value={t.tag} onPress={() => router.push(toolHref(t))} />;

  return (
    <Screen title="PDF & Convert" eyebrow="Tools" subtitle={`${APP_TOOLS.length} tools to edit, convert, fix and print PDFs. Everything runs on this phone.`} tabBar={false}>
      {tools.access === 'guest' ? <SignInCard configured={sync.configured} /> : null}
      {tools.usage ? (
        <View style={styles.usage}>
          <UsageStrip usage={tools.usage} kind="convert" />
          <UsageStrip usage={tools.usage} kind="pdf_save" />
        </View>
      ) : null}
      <TextInput value={query} onChangeText={setQuery} placeholder="Search: unlock, word, 2 per page…" placeholderTextColor={Colors.light.muted} style={controlStyles.input} autoCorrect={false} accessibilityLabel="Search PDF tools" />
      {found ? (
        <View style={styles.group}>
          <ThemedText type="subheading">{found.length ? `${found.length} ${found.length === 1 ? 'tool' : 'tools'} found` : 'No tool matches'}</ThemedText>
          {found.map(row)}
        </View>
      ) : (
        <>
          <ChipRow<Filter> options={FILTERS} value={filter} onChange={setFilter} format={filterLabel} />
          {groups.map((g) => (
            <View key={g.id} style={styles.group}>
              <View>
                <ThemedText type="subheading">{g.title}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {g.caption}
                </ThemedText>
              </View>
              {g.items.map(row)}
            </View>
          ))}
        </>
      )}
      <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
        On the website for now: {WEB_ONLY.map((t) => t.title).join(', ')}.
      </ThemedText>
      <WebsiteButton label="Open the website’s PDF tools" />
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    usage: { gap: Spacing.two },
    group: { gap: Spacing.two, marginTop: Spacing.two },
    note: { marginTop: Spacing.three, textAlign: 'center' },
  }),
);
