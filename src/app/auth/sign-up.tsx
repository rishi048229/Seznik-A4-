import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { FootText, SceneButton, SceneField, SceneFoot, SceneLink, StrengthMeter } from '@/components/auth-scene/scene-fields';
import { ErrorText, goNext, nextKind, useAction, useFinish } from '@/components/auth-ui';
import { passwordProblem } from '@/lib/sync/core/identity';
import { syncController } from '@/lib/sync/manager';

export default function SignUpScreen() {
  const { busy, error, run } = useAction();
  const { done, finish } = useFinish();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const controller = syncController();

  useFocusEffect(useCallback(() => () => void controller.cancelAuth(), [controller]));

  const problem = password ? passwordProblem(password) : null;
  const mismatch = again.length > 0 && again !== password ? 'The passwords do not match.' : undefined;

  return (
    <AuthShell title="Create account" subtitle="We email you a code to confirm it is you." busy={busy} error={error} done={done} doneTitle="Code sent" doneSub="Check your email for a 6-digit code.">
      <SceneField label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <SceneField label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secure autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" hint={problem ?? 'Avoid common passwords.'} />
      <StrengthMeter password={password} />
      <SceneField label="Repeat password" value={again} onChangeText={setAgain} secure autoCapitalize="none" error={mismatch} />
      <ErrorText message={error} />
      <SceneButton
        label="Create account"
        busy={busy}
        disabled={!email.trim() || !password || !!problem || again !== password}
        onPress={() =>
          void run(async () => {
            const next = await controller.signUpEmail(email, password);
            await finish(nextKind(next), () => goNext(next));
          })
        }
      />
      <SceneFoot>
        <FootText>Already have an account?</FootText>
        <SceneLink label="Sign in" onPress={() => router.back()} />
      </SceneFoot>
    </AuthShell>
  );
}
