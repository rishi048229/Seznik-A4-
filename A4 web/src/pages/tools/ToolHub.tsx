import type { TemplateCategory } from '@/lib/canvas/templates';
import { KIDS_SECTIONS, KIDS_TOOLS, STUDY_SECTIONS, STUDY_TOOLS, type SectionDef, type ToolDef } from '@/lib/tools/registry';
import { SectionTemplates } from '~/components/SectionTemplates';
import { ToolPicker } from '~/components/ToolPicker';
import { toolIcon } from '~/pages/tools/icons';

const hrefOf = (tool: ToolDef) => tool.href ?? `/${tool.group}/${tool.id}`;
const itemsOf = (tools: ToolDef[]) => tools.map((t) => ({ href: hrefOf(t), title: t.title, hint: t.hint, icon: toolIcon(t.icon), group: t.section, keywords: t.keywords }));
const tabsOf = (sections: SectionDef[], templates: readonly TemplateCategory[]) => [
  ...sections.map((s) => ({ id: s.id, title: s.title })),
  { id: 'templates', title: 'Templates', render: () => <SectionTemplates categories={templates} /> },
];

const KIDS = itemsOf(KIDS_TOOLS);
const STUDY = itemsOf(STUDY_TOOLS);

export function KidsHub() {
  return <ToolPicker title="Kids corner" eyebrow="For little ones" tabs={tabsOf(KIDS_SECTIONS, ['Kids'])} items={KIDS} picks={['/kids/abc-tracing', '/kids/maze', '/kids/word-search', '/kids/chores']} searchHint={`Search ${KIDS.length} tools`} />;
}

export function StudyHub() {
  return <ToolPicker title="Study" eyebrow="School and exams" tabs={tabsOf(STUDY_SECTIONS, ['Study'])} items={STUDY} picks={['/study/maths', '/study/question-paper', '/study/timetable', '/study/flashcards']} searchHint={`Search ${STUDY.length} tools`} />;
}
