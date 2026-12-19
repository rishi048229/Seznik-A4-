import { router } from 'expo-router';
import { useState } from 'react';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { SceneButton, SceneField, SceneNote, StrengthMeter } from '@/components/auth-scene/scene-fields';
import { ErrorText, useAction } from '@/components/auth-ui';
import { toast } from '@/lib/dialog';
import { passwordProblem } from '@/lib/sync/core/identity';
import { syncController } from '@/lib/sync/manager';

export default function ChangePasswordScreen() {
  const { busy, error, run } = useAction();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const controller = syncController();
  const problem = next ? passwordProblem(next) : null;
  const mismatch = again.length > 0 && again !== next ? 'The passwords do not match.' : undefined;

  return (
    <AuthShell title="Change password" subtitle="Your other devices are signed out when you change it." busy={busy} error={error}>
      <SceneField label="Current password" value={current} onChangeText={setCurrent} secure autoCapitalize="none" autoComplete="current-password" textContentType="password" hint="Leave empty if you sign in with Google or an SMS code and have no password yet." />
      <SceneField label="New password" value={next} onChangeText={setNext} secure autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" error={problem ?? undefined} />
      <StrengthMeter password={next} />
      <SceneField label="Repeat new password" value={again} onChangeText={setAgain} secure autoCapitalize="none" error={mismatch} />
      <ErrorText message={error} />
      <SceneButton
        label="Change password"
        busy={busy}
        disabled={!next || !!problem || again !== next}
        onPress={() =>
          void run(async () => {
            await controller.changePassword(current || undefined, next);
            toast({ message: 'Password changed', tone: 'success' });
            router.back();
          })
        }
      />
      <SceneNote>Forgotten it? Sign out and use “Forgot password” on the sign-in screen.</SceneNote>
    </AuthShell>
  );
}
