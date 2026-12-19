import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { FootText, GhostButton, OrDivider, SceneButton, SceneField, SceneFoot, SceneLink, SceneNote } from '@/components/auth-scene/scene-fields';
import { ErrorText, goNext, nextKind, useAction, useFinish } from '@/components/auth-ui';
import { signInWithGoogle, syncController, useCapabilities, useSync } from '@/lib/sync/manager';

export default function SignInScreen() {
  const sync = useSync();
  const { busy, error, run } = useAction();
  const { done, finish } = useFinish();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const controller = syncController();
  // Asks the server which sign-in methods it has set up, so a button never leads to "not available".
  const { caps, google } = useCapabilities();

  // Leaving without finishing must not leave the app half signed in.
  useFocusEffect(
    useCallback(
      () => () => {
        void controller.cancelAuth();
      },
      [controller],
    ),
  );

  if (!sync.configured) {
    return (
      <AuthShell title="Sign in">
        <SceneNote>Cloud sync is not set up yet. The app keeps working on this phone.</SceneNote>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Sign in" subtitle="Sync your bills, designs and settings." busy={busy} error={error} done={done}>
      <SceneField label="Email or mobile number" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <SceneField label="Password" value={password} onChangeText={setPassword} placeholder="Your password" secure autoCapitalize="none" autoComplete="current-password" textContentType="password" />
      <View style={{ alignItems: 'flex-end', marginTop: 10 }}>
        <SceneLink label="Forgot password?" onPress={() => router.push('/auth/forgot' as Href)} />
      </View>
      <ErrorText message={error} />
      <SceneButton
        label="Sign in"
        busy={busy}
        disabled={!email.trim() || !password}
        onPress={() =>
          void run(async () => {
            const next = await controller.signIn(email, password);
            await finish(nextKind(next), () => goNext(next));
          })
        }
      />
      {google || caps?.phone || sync.devUser ? <OrDivider /> : null}
      {google ? (
        <GhostButton
          label="Continue with Google"
          icon="logo-google"
          disabled={busy}
          onPress={() =>
            void run(async () => {
              const next = await signInWithGoogle();
              await finish(nextKind(next), () => goNext(next));
            })
          }
        />
      ) : null}
      {caps?.phone ? <GhostButton label="Use a code by SMS instead" icon="call" disabled={busy} onPress={() => router.push('/auth/phone' as Href)} /> : null}
      {sync.devUser ? (
        <GhostButton
          label={`Developer sign-in (${sync.devUser})`}
          disabled={busy}
          onPress={() =>
            void run(async () => {
              const next = await controller.signInDevelopment();
              await finish(nextKind(next), () => goNext(next));
            })
          }
        />
      ) : null}
      <SceneFoot>
        <FootText>New to Seznik?</FootText>
        <SceneLink label="Create account" onPress={() => router.push('/auth/sign-up' as Href)} />
      </SceneFoot>
    </AuthShell>
  );
}
