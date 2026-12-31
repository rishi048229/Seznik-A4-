import { type Href, router } from 'expo-router';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { GhostButton, SceneButton, SceneNote } from '@/components/auth-scene/scene-fields';
import { ErrorText, useAction } from '@/components/auth-ui';
import { toast } from '@/lib/dialog';
import { isPaid } from '@/lib/plan';
import { syncController } from '@/lib/sync/manager';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/' as Href));

/**
 * What is on this phone was made with a different account (a shared or shop phone): it only goes into this account
 * when the person says it is theirs. Work from before the first account needs no question (components/auth-ui.tsx).
 */
export default function UploadScreen() {
  const { busy, error, run } = useAction();

  return (
    <AuthShell title="Another account’s work" subtitle="Bills, designs and settings on this phone were made with a different account." back={false} busy={busy} error={error}>
      <SceneNote>Add them to your account only if they are yours. If you keep them out they stay on this phone, and only what you make from now on is saved to your account.</SceneNote>
      <ErrorText message={error} />
      <SceneButton label="Keep them out" disabled={busy} onPress={leave} />
      <GhostButton
        label="They are mine, add them"
        disabled={busy}
        onPress={() =>
          void run(async () => {
            await syncController().uploadLocalAndSync();
            if (!isPaid(syncController().getSnapshot().user?.plan)) toast({ message: 'Added. It is uploaded to your account when you have Professional.', tone: 'success' });
            leave();
          })
        }
      />
    </AuthShell>
  );
}
