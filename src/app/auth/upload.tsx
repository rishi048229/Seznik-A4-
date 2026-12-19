import { type Href, router } from 'expo-router';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { GhostButton, SceneButton, SceneNote } from '@/components/auth-scene/scene-fields';
import { ErrorText, useAction } from '@/components/auth-ui';
import { syncController } from '@/lib/sync/manager';

/** Signed in for the first time on a phone that already has data: upload it? */
export default function UploadScreen() {
  const { busy, error, run } = useAction();
  const controller = syncController();

  return (
    <AuthShell title="Upload what is on this phone?" subtitle="Your bills, designs and settings can be saved to your account now." back={false} busy={busy} error={error}>
      <SceneNote>If you skip this, only new changes are uploaded. What is already on the phone stays here and is never deleted.</SceneNote>
      <ErrorText message={error} />
      <SceneButton
        label="Upload everything"
        busy={busy}
        onPress={() =>
          void run(async () => {
            await controller.uploadLocalAndSync();
            router.replace('/account' as Href);
          })
        }
      />
      <GhostButton label="Not now" disabled={busy} onPress={() => router.replace('/account' as Href)} />
    </AuthShell>
  );
}
