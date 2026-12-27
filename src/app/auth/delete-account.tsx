import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { CodeBoxes, GhostButton, SceneButton, SceneField, SceneNote } from '@/components/auth-scene/scene-fields';
import { ErrorText, useAction } from '@/components/auth-ui';
import { toast } from '@/lib/dialog';
import { syncController } from '@/lib/sync/manager';

/** The last step of deleting an account: the password, or a code sent to the account's own email or phone. */
export default function DeleteAccountScreen() {
  const { busy, error, run } = useAction();
  const controller = syncController();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<{ channel: 'email' | 'sms'; to: string } | null>(null);
  const [hasPassword, setHasPassword] = useState(true);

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

  const remove = () =>
    void run(async () => {
      await controller.signOut({ deleteCloud: sent ? { code } : { password } });
      toast({ message: 'Your account was deleted', tone: 'success' });
      router.back();
    });

  return (
    <AuthShell
      title="Delete account"
      subtitle={sent ? `Type the code we sent to ${sent.to}.` : 'Your cloud data and account are erased for good. This phone keeps its copy.'}
      busy={busy}
      error={error}>
      {sent ? (
        <CodeBoxes value={code} onChange={setCode} disabled={busy} sms={sent.channel === 'sms'} />
      ) : hasPassword ? (
        <SceneField label="Your password" value={password} onChangeText={setPassword} secure autoCapitalize="none" autoComplete="current-password" textContentType="password" />
      ) : null}
      <ErrorText message={error} />
      {sent || hasPassword ? (
        <SceneButton label="Delete my account" busy={busy} disabled={sent ? code.length < 6 : !password} onPress={remove} />
      ) : (
        <SceneButton label="Send me a code" busy={busy} onPress={sendCode} />
      )}
      {sent ? (
        <GhostButton label="Send a new code" disabled={busy} onPress={sendCode} />
      ) : hasPassword ? (
        <GhostButton label="Use a code instead" disabled={busy} onPress={sendCode} />
      ) : null}
      <SceneNote>This cannot be undone. Changed your mind? Just go back.</SceneNote>
    </AuthShell>
  );
}
