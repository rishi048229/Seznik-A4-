import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { CodeBoxes, GhostButton, SceneButton, SceneField, SceneNote, StrengthMeter } from '@/components/auth-scene/scene-fields';
import { ErrorText, useAction } from '@/components/auth-ui';
import { toast } from '@/lib/dialog';
import { passwordProblem } from '@/lib/sync/core/identity';
import { syncController } from '@/lib/sync/manager';

export default function ChangePasswordScreen() {
  const { busy, error, run } = useAction();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<{ channel: 'email' | 'sms'; to: string } | null>(null);
  const [hasPassword, setHasPassword] = useState(true);
  const controller = syncController();
  const problem = next ? passwordProblem(next) : null;
  const mismatch = again.length > 0 && again !== next ? 'The passwords do not match.' : undefined;

  useEffect(() => {
    let alive = true;
    controller.me().then(
      (me) => alive && setHasPassword(me.hasPassword !== false),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [controller]);

  const sendCode = () =>
    void run(async () => {
      setSent(await controller.sendConfirmCode());
      setCode('');
    });

  // Signed up with an SMS code or Google: a code to that number or email stands in for the current password.
  if (!hasPassword && !sent) {
    return (
      <AuthShell title="Set a password" subtitle="Your account has no password yet. We send you a code first, to be sure it is you." busy={busy} error={error}>
        <ErrorText message={error} />
        <SceneButton label="Send me a code" busy={busy} onPress={sendCode} />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={hasPassword ? 'Change password' : 'Set a password'}
      subtitle={sent && !hasPassword ? `Type the code we sent to ${sent.to}.` : 'Your other devices are signed out when you change it.'}
      busy={busy}
      error={error}>
      {hasPassword ? (
        <SceneField label="Current password" value={current} onChangeText={setCurrent} secure autoCapitalize="none" autoComplete="current-password" textContentType="password" />
      ) : (
        <CodeBoxes value={code} onChange={setCode} disabled={busy} sms={sent?.channel === 'sms'} />
      )}
      <SceneField label="New password" value={next} onChangeText={setNext} secure autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" error={problem ?? undefined} />
      <StrengthMeter password={next} />
      <SceneField label="Repeat new password" value={again} onChangeText={setAgain} secure autoCapitalize="none" error={mismatch} />
      <ErrorText message={error} />
      <SceneButton
        label={hasPassword ? 'Change password' : 'Set password'}
        busy={busy}
        disabled={!next || !!problem || again !== next || (hasPassword ? !current : code.length < 6)}
        onPress={() =>
          void run(async () => {
            await controller.changePassword(hasPassword ? current : undefined, next, hasPassword ? undefined : code);
            toast({ message: hasPassword ? 'Password changed' : 'Password set', tone: 'success' });
            router.back();
          })
        }
      />
      {hasPassword ? (
        <SceneNote>Forgotten it? Sign out and use “Forgot password” on the sign-in screen.</SceneNote>
      ) : (
        <GhostButton label="Send a new code" disabled={busy} onPress={sendCode} />
      )}
    </AuthShell>
  );
}
