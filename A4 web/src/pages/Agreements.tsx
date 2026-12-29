import { AGREEMENT_DOCS, AGREEMENT_GROUPS } from '@/lib/printables/agreements';
import { previewDoc } from '@/lib/printables/template-previews';
import { Thumb } from '~/components/DesignPicker';
import { SectionTemplates } from '~/components/SectionTemplates';
import { ToolPicker } from '~/components/ToolPicker';
import { toolIcon } from '~/pages/tools/icons';

const ITEMS = AGREEMENT_DOCS.map((doc) => ({
  href: `/agreements/${doc.id}`,
  title: doc.title,
  hint: doc.hint,
  icon: toolIcon(doc.icon),
  group: doc.group as string,
  art: <Thumb doc={previewDoc('agreement-doc', doc.id)} width={34} />,
}));

export function Agreements() {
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
      footer={<p className="caption pick-foot">Common formats for everyday use, not legal advice. For property sale, court or high-value matters, ask a lawyer or notary.</p>}
    />
  );
}
