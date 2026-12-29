import { StyleSheet, View } from 'react-native';

import { TOOL_ICONS } from '@/components/pdf-tools/icons';
import { useToolsUsage } from '@/components/pdf-tools/usage';
import { WebsiteButton } from '@/components/pdf-tools/website-link';
import { ThemedText } from '@/components/themed-text';
import { ToolPicker } from '@/components/tool-picker';
import { CONVERT_TOOLS, TOOL_GROUPS, type ConvertTool } from '@/lib/convert/tools';
import { usageLine } from '@/lib/convert/usage';

const APP_TOOLS = CONVERT_TOOLS.filter((t) => t.app);
const WEB_ONLY = CONVERT_TOOLS.filter((t) => t.web && !t.app);

const toolHref = (t: ConvertTool) => (t.id === 'edit' ? '/pdf-tools/edit' : t.id === 'scan' ? '/scan' : t.id === 'sign' ? '/pdf-tools/edit?tool=sign' : `/pdf-tools/${t.id}`);
const ITEMS = APP_TOOLS.map((t) => ({ href: toolHref(t), title: t.title, hint: t.caption, icon: TOOL_ICONS[t.id], group: t.group, tag: t.tag, keywords: t.keywords }));
const TABS = TOOL_GROUPS.filter((g) => ITEMS.some((t) => t.group === g.id)).map((g) => ({ id: g.id, title: g.title }));

/** PDF & Convert on the phone: every tool that runs here, one group at a time. */
export default function PdfToolsHub() {
  const { usage } = useToolsUsage();
  return (
    <ToolPicker
      title="PDF & Convert"
      tabs={TABS}
      items={ITEMS}
      picks={['/pdf-tools/edit', '/pdf-tools/images', '/pdf-tools/merge', '/pdf-tools/word']}
      searchHint={`Search ${ITEMS.length} tools: word, unlock…`}
      footer={
        <View style={styles.foot}>
          {usage ? (
            <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
              {usageLine(usage, 'convert')}
              {'\n'}
              {usageLine(usage, 'pdf_save')}
            </ThemedText>
          ) : null}
          <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
            On the website: {WEB_ONLY.map((t) => t.title).join(', ')}.
          </ThemedText>
          <WebsiteButton label="Open the website’s PDF tools" />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({ foot: { gap: 10, marginTop: 8 }, note: { textAlign: 'center' } });
