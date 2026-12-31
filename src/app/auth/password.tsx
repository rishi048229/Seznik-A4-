import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { canPickAccount, pickEmail } from 'thermal-printer';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { AgreeNote, FootText, GhostButton, OrDivider, SceneButton, SceneField, SceneFoot, SceneLink, SceneNote } from '@/components/auth-scene/scene-fields';
import { ErrorText, goNext, NO_SERVER, nextKind, useAction, useFinish } from '@/components/auth-ui';
import { signInWithGoogle, syncController, useCapabilities, useSync } from '@/lib/sync/manager';

/** Email or mobile number and a password. "Choose an email" lists the phone's own addresses. */
export default function PasswordScreen() {
  const sync = useSync();
  const { busy, error, run } = useAction();
  const { done, finish } = useFinish();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const controller = syncController();
  // Asks the server which sign-in methods it has set up, so a button never leads to "not available".
  const { caps, google } = useCapabilities();
  // Only on a tap: on a phone without a Google account this window asks to add one, over the sign-in page.
  const choose = () =>
    void pickEmail().then((picked) => {
      if (picked) setEmail(picked);
    });

  if (!sync.configured) {
    return (
      <AuthShell title="Sign in">
        <SceneNote>{NO_SERVER}</SceneNote>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Use your password" subtitle="Internet is needed once. After that the app works offline." busy={busy} error={error} done={done}>
      <SceneField label="Email or mobile number" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <SceneField label="Password" value={password} onChangeText={setPassword} placeholder="Your password" secure autoCapitalize="none" autoComplete="current-password" textContentType="password" />
      <View style={{ flexDirection: 'row', justifyContent: canPickAccount ? 'space-between' : 'flex-end', marginTop: 10 }}>
        {canPickAccount ? <SceneLink label="Choose an email" onPress={choose} disabled={busy} /> : null}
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
      {caps?.phone ? <GhostButton label="Use a code by SMS instead" icon="call" disabled={busy} onPress={() => router.dismissTo('/auth' as Href)} /> : null}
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
      <AgreeNote />
    </AuthShell>
  );
}
