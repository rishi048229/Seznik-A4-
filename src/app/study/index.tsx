import { ToolHub } from '@/components/tool-hub';
import { STUDY_SECTIONS, STUDY_TOOLS } from '@/lib/tools/registry';

export default function StudyScreen() {
  return (
    <ToolHub
      group="study"
      title="Study"
      eyebrow="School and exams"
      picks={['maths', 'question-paper', 'timetable', 'flashcards']}
      sections={STUDY_SECTIONS}
      templates={['Study']}
      tools={STUDY_TOOLS}
    />
  );
}
