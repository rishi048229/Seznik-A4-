import { useLocalSearchParams } from 'expo-router';

import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';
import { ToolScreen } from '@/components/tool-screen';
import { findTool } from '@/lib/tools/registry';

export default function KidsToolScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const tool = findTool('kids', id);
  if (!tool?.generate) {
    return (
      <Screen title="Kids corner" tabBar={false} backdrop="quiet">
        <EmptyState title="Tool not found" message="This sheet is not in the app any more. Go back and pick another." />
      </Screen>
    );
  }
  return <ToolScreen key={tool.id} tool={tool} eyebrow="Kids corner" />;
}
