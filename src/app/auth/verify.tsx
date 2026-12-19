import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { CodeBoxes, FootText, SceneButton, SceneField, SceneFoot, SceneLink, SceneNote } from '@/components/auth-scene/scene-fields';
import { ErrorText, goNext, nextKind, useAction, useFinish } from '@/components/auth-ui';
import { syncController } from '@/lib/sync/manager';

/** The 6-digit code from the confirmation email. The password is only asked for again if the app was closed in between. */
export default function VerifyScreen() {
  const { busy, error, run } = useAction();
  const { done, finish } = useFinish();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const controller = syncController();
  const needsPassword = controller.verifyNeedsPassword();
  const email = controller.pendingEmail();

  useFocusEffect(useCallback(() => () => void controller.cancelAuth(), [controller]));

  return (
    <AuthShell title="Check your email" subtitle={email ? `Type the 6-digit code we sent to ${email}.` : 'Type the 6-digit code we sent you.'} busy={busy} error={error} done={done}>
      <CodeBoxes value={code} onChange={setCode} disabled={busy} />
      {needsPassword ? (
        <SceneField label="Your password" value={password} onChangeText={setPassword} secure autoCapitalize="none" autoComplete="current-password" textContentType="password" hint="The one you chose when you created the account." />
      ) : null}
      <ErrorText message={error} />
      {sent ? <SceneNote>A new code was sent to {sent}.</SceneNote> : null}
      <SceneButton
        label="Confirm"
        busy={busy}
        disabled={code.length < 6 || (needsPassword && !password)}
        onPress={() =>
          void run(async () => {
            const next = await controller.confirmCode(code, password || undefined);
            await finish(nextKind(next), () => goNext(next));
          })
        }
      />
      <SceneFoot>
        <FootText>Didn’t get it?</FootText>
        <SceneLink
          label="Send the code again"
          disabled={busy}
          onPress={() =>
            void run(async () => {
              const out = await controller.resendCode();
              setSent(out.destination ?? 'your email');
            })
          }
        />
      </SceneFoot>
    </AuthShell>
  );
}
