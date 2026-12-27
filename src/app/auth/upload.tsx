
import { useLocalSearchParams } from 'expo-router';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { GhostButton, SceneButton, SceneNote } from '@/components/auth-scene/scene-fields';
import { ErrorText, useAction } from '@/components/auth-ui';
import { leaveAuth } from '@/lib/nav-guard';
import { syncController } from '@/lib/sync/manager';

/** Signed in for the first time on a phone that already has data: upload it? */
export default function UploadScreen() {
  const { busy, error, run } = useAction();
  const controller = syncController();
  // What is on this phone came from someone else's account (a shared or shop phone): keeping it out comes first.
  const { other } = useLocalSearchParams<{ other?: string }>();

  const upload = () =>
    void run(async () => {
      await controller.uploadLocalAndSync();
      leaveAuth('/account');
    });

  if (other) {
    return (
      <AuthShell title="Another account’s data" subtitle="The bills, designs and settings on this phone were last used with a different account." back={false} busy={busy} error={error}>
        <SceneNote>Add them to this account only if they are yours. If you keep them out, they stay on this phone and only new changes are uploaded.</SceneNote>
        <ErrorText message={error} />
        <SceneButton label="Keep them out" disabled={busy} onPress={() => leaveAuth('/account')} />
        <GhostButton label="They are mine, upload them" disabled={busy} onPress={upload} />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Upload what is on this phone?" subtitle="Your bills, designs and settings can be saved to your account now." back={false} busy={busy} error={error}>
      <SceneNote>If you skip this, only new changes are uploaded. What is already on the phone stays here and is never deleted.</SceneNote>
      <ErrorText message={error} />
      <SceneButton
        label="Upload everything"
        busy={busy}
        onPress={upload}
      />
      <GhostButton label="Not now" disabled={busy} onPress={() => leaveAuth('/account')} />
    </AuthShell>
  );
}
