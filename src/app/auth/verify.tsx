import { useState } from 'react';
import { listenForSmsCode } from 'thermal-printer';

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

  const confirm = (value: string) =>
    void run(async () => {
      // The mobile number's code goes out as soon as this one is right: listen for it before that.
      listenForSmsCode();
      const next = await controller.confirmCode(value, password || undefined);
      await finish(nextKind(next), () => goNext(next));
    });

  return (
    <AuthShell title="Check your email" subtitle={email ? `Type the 6-digit code we sent to ${email}.` : 'Type the 6-digit code we sent you.'} busy={busy} error={error} done={done}>
      <CodeBoxes
        value={code}
        onChange={(value) => {
          setCode(value);
          // The sixth digit checks it, unless the password still has to be typed.
          if (value.length === 6 && value !== code && !needsPassword) confirm(value);
        }}
        disabled={busy}
      />
      {needsPassword ? (
        <SceneField label="Your password" value={password} onChangeText={setPassword} secure autoCapitalize="none" autoComplete="current-password" textContentType="password" hint="The one you chose when you created the account." />
      ) : null}
      <ErrorText message={error} />
      {sent ? <SceneNote>A new code was sent to {sent}.</SceneNote> : null}
      <SceneButton
        label="Confirm"
        busy={busy}
        disabled={code.length < 6 || (needsPassword && !password)}
        onPress={() => confirm(code)}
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
