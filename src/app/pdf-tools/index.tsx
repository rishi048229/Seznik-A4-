import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ListRow } from '@/components/list-row';
import { TOOL_ICONS } from '@/components/pdf-tools/icons';
import { SignInCard, UsageStrip, useToolsUsage } from '@/components/pdf-tools/usage';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing, themedStyles } from '@/constants/theme';
import { CONVERT_TOOLS, TOOL_GROUPS } from '@/lib/convert/tools';
import { useSync } from '@/lib/sync/manager';


/** PDF & Convert on the phone: every tool that runs here, grouped like the website's /pdf. */
export default function PdfToolsHub() {
  const sync = useSync();
  const tools = useToolsUsage();
  const groups = TOOL_GROUPS.map((g) => ({ ...g, items: CONVERT_TOOLS.filter((t) => t.app && t.group === g.id) })).filter((g) => g.items.length);

  return (
    <Screen title="PDF & Convert" eyebrow="Tools" subtitle="Edit and sign PDFs, turn Word, photos, notes and sheets into A4 PDFs. Everything runs on this phone." tabBar={false}>
      {tools.access === 'signin' ? <SignInCard configured={sync.configured} /> : null}
      {tools.usage ? (
        <View style={styles.usage}>
          <UsageStrip usage={tools.usage} kind="convert" />
          <UsageStrip usage={tools.usage} kind="pdf_save" />
        </View>
      ) : null}
      {groups.map((g) => (
        <View key={g.id} style={styles.group}>
          <View>
            <ThemedText type="subheading">{g.title}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {g.caption}
            </ThemedText>
          </View>
          {g.items.map((t) => (
            <ListRow key={t.id} title={t.title} subtitle={t.caption} icon={TOOL_ICONS[t.id]} value={t.tag} onPress={() => router.push((t.id === 'edit' ? '/pdf-tools/edit' : `/pdf-tools/${t.id}`) as Href)} />
          ))}
        </View>
      ))}
      <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
        Compress and PDF to images are on the website (seznik.in/pdf) for now.
      </ThemedText>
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
