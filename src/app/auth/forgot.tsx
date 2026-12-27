import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { CodeBoxes, FootText, SceneButton, SceneField, SceneFoot, SceneLink, SceneNote, StrengthMeter } from '@/components/auth-scene/scene-fields';
import { ErrorText, useAction, useFinish } from '@/components/auth-ui';
import { leaveAuth } from '@/lib/nav-guard';
import { passwordProblem } from '@/lib/sync/core/identity';
import { syncController } from '@/lib/sync/manager';

export default function ForgotScreen() {
  const { busy, error, run } = useAction();
  const { done: finishing, finish } = useFinish();
  const [who, setWho] = useState('');
  const [asked, setAsked] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const controller = syncController();

  useFocusEffect(useCallback(() => () => void controller.cancelAuth(), [controller]));

  if (done) {
    return (
      <AuthShell title="Password changed" screenKey="forgot-done" back={false}>
        <SceneNote>Your password is changed and your other devices were signed out. You are signed in here.</SceneNote>
        <SceneButton label="Done" onPress={() => leaveAuth('/account')} />
      </AuthShell>
    );
  }

  const problem = password ? passwordProblem(password) : null;

  return (
    <AuthShell
      title="Forgot password"
      subtitle={asked ? 'Type the code we sent and a new password.' : 'We email you a code to set a new one.'}
      screenKey={asked ? 'forgot-code' : 'forgot-email'}
      busy={busy}
      error={error}
      done={finishing}
      doneTitle={finishing === 'sent' ? 'Code sent' : 'Password changed'}
      doneSub={finishing === 'sent' ? 'Check your email.' : 'Signing you in…'}>
      {asked ? (
        <>
          <CodeBoxes value={code} onChange={setCode} disabled={busy} />
          <SceneField label="New password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secure autoCapitalize="none" error={problem ?? undefined} />
          <StrengthMeter password={password} />
          <ErrorText message={error} />
          <SceneButton
            label="Change password"
            busy={busy}
            disabled={code.length < 4 || !password || !!problem}
            onPress={() =>
              void run(async () => {
                await controller.confirmReset(code, password);
                await finish('signed', () => setDone(true));
              })
            }
          />
        </>
      ) : (
        <>
          <SceneField label="Email" value={who} onChangeText={setWho} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
          <ErrorText message={error} />
          <SceneButton
            label="Send code"
            busy={busy}
            disabled={!who.trim()}
            onPress={() =>
              void run(async () => {
                await controller.forgotPassword(who);
                await finish('sent', () => setAsked(true));
              })
            }
          />
          <SceneFoot>
            <FootText>Remembered it?</FootText>
            <SceneLink label="Back to sign in" onPress={() => router.back()} />
          </SceneFoot>
        </>
      )}
    </AuthShell>
  );
}
