import { ToolHub } from '@/components/tool-hub';
import { STUDY_SECTIONS, STUDY_TOOLS } from '@/lib/tools/registry';

export default function StudyScreen() {
  return (
    <ToolHub
      group="study"
      title="Study"
      eyebrow="School and exams"
      subtitle="Worksheets, exam papers, notes, planners and reference sheets, true to size on A4."
      tone="sky"
      sections={STUDY_SECTIONS}
      templates={['Study']}
      tools={STUDY_TOOLS}
    />
  );
}
