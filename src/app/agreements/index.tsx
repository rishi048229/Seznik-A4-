import { StyleSheet } from 'react-native';

import { SectionTemplates } from '@/components/section-templates';
import { TEMPLATE_PREVIEW_IMAGES } from '@/components/template-preview-images';
import { ThemedText } from '@/components/themed-text';
import { ToolPicker } from '@/components/tool-picker';
import { AGREEMENT_DOCS, AGREEMENT_GROUPS } from '@/lib/printables/agreements';
import { previewKey } from '@/lib/printables/template-previews';

const ITEMS = AGREEMENT_DOCS.map((doc) => ({
  href: `/agreements/${doc.id}`,
  title: doc.title,
  hint: doc.hint,
  icon: doc.icon,
  group: doc.group as string,
  // The document's real first page, filled with its example.
  image: TEMPLATE_PREVIEW_IMAGES[previewKey('agreement-doc', doc.id)],
}));

export default function AgreementsScreen() {
  return (
    <ToolPicker
      title="Agreements & letters"
      eyebrow="Documents"
      tabs={[
        ...AGREEMENT_GROUPS.map((g) => ({ id: g.id as string, title: g.title })),
        { id: 'templates', title: 'More templates', render: () => <SectionTemplates categories={['Legal']} title="More legal templates" caption="Undertakings, indemnity bonds, legal notices and more, ready to edit in Canvas" /> },
      ]}
      items={ITEMS}
      picks={['/agreements/general-affidavit', '/agreements/rent-agreement', '/agreements/money-receipt', '/agreements/leave-application']}
      searchHint={`Search ${ITEMS.length} formats: NOC, RTI…`}
      footer={
        <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
          Common formats for everyday use, not legal advice. For property sale, court or high-value matters, ask a lawyer or notary.
        </ThemedText>
      }
    />
  );
}

const styles = StyleSheet.create({ note: { textAlign: 'center', marginTop: 8 } });
