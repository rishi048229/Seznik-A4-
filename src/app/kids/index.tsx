import { ToolHub } from '@/components/tool-hub';
import { KIDS_SECTIONS, KIDS_TOOLS } from '@/lib/tools/registry';

export default function KidsScreen() {
  return (
    <ToolHub
      group="kids"
      title="Kids corner"
      eyebrow="For little ones"
      subtitle="Tracing, mazes, puzzles, party kits and charts for home and school."
      tone="rose"
      sections={KIDS_SECTIONS}
      templates={['Kids']}
      tools={KIDS_TOOLS}
    />
  );
}
