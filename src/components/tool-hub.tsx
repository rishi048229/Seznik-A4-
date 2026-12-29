import { SectionTemplates } from '@/components/section-templates';
import { ToolPicker } from '@/components/tool-picker';
import type { TemplateCategory } from '@/lib/canvas/templates';
import type { SectionDef, ToolDef, ToolGroup } from '@/lib/tools/registry';

type Props = {
  group: ToolGroup;
  title: string;
  eyebrow: string;
  sections: SectionDef[];
  tools: ToolDef[];
  /** Tool ids to suggest first. */
  picks: string[];
  /** Canvas categories whose ready-made templates get a tab of their own. */
  templates?: readonly TemplateCategory[];
};

const hrefOf = (tool: ToolDef) => tool.href ?? `/${tool.group}/${tool.id}`;

/** The Kids and Study pages. */
export function ToolHub({ group, title, eyebrow, sections, tools, picks, templates }: Props) {
  const items = tools.map((t) => ({ href: hrefOf(t), title: t.title, hint: t.hint, icon: t.icon, group: t.section, keywords: t.keywords }));
  const tabs = [
    ...sections.map((s) => ({ id: s.id, title: s.title })),
    ...(templates ? [{ id: 'templates', title: 'Templates', render: () => <SectionTemplates categories={templates} /> }] : []),
  ];
  return <ToolPicker title={title} eyebrow={eyebrow} tabs={tabs} items={items} picks={picks.map((id) => `/${group}/${id}`)} searchHint={`Search ${items.length} tools`} />;
}
