import { type Href, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { canPickAccount, listenForSmsCode, pickPhoneNumber, stopListeningForSms } from 'thermal-printer';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { AgreeNote, GhostButton, OrDivider, SceneButton, SceneField, SceneLink, SceneNote } from '@/components/auth-scene/scene-fields';
import { ErrorText, goNext, NO_SERVER, nextKind, useAction, useFinish } from '@/components/auth-ui';
import { signInWithGoogle, syncController, useCapabilities, useSync } from '@/lib/sync/manager';
import PasswordScreen from './password';

/** Sign in: the mobile number first (a new number gets an account). Google and the password are the other ways in. */
export default function SignInScreen() {
  const sync = useSync();
  const { busy, error, run } = useAction();
  const { done, finish } = useFinish();
  const [phone, setPhone] = useState('');
  const controller = syncController();
  // Asks the server which sign-in methods it has set up, so a button never leads to "not available".
  const { caps, google } = useCapabilities();
  const { configured } = sync;
  const bySms = caps?.phone === true;

  // The numbers on this phone are offered once, after the page has arrived. One tap fills the field.
  useEffect(() => {
    if (!configured || !bySms) return;
    const timer = setTimeout(() => void pickPhoneNumber().then((picked) => picked && setPhone((typed) => typed || picked)), 900);
    return () => clearTimeout(timer);
  }, [configured, bySms]);

  if (!configured) {
    return (
      <AuthShell title="Sign in">
        <SceneNote>{NO_SERVER}</SceneNote>
      </AuthShell>
    );
  }
  // This server cannot send SMS codes: the password page is the way in.
  if (caps && !caps.phone) return <PasswordScreen />;

  return (
    <AuthShell
      title="Sign in"
      subtitle="Enter your mobile number. We text you a code. New here? Your free account is made for you."
      busy={busy}
      error={error}
      done={done}
      doneSub={done === 'sent' ? 'Check your SMS.' : undefined}>
      <SceneField label="Mobile number" value={phone} onChangeText={setPhone} placeholder="98765 43210" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
      {canPickAccount ? (
        <SceneNote>
          <SceneLink
            label="Choose a number from this phone"
            disabled={busy}
            onPress={() =>
              void pickPhoneNumber().then((picked) => {
                if (picked) setPhone(picked);
              })
            }
          />
        </SceneNote>
      ) : null}
      <ErrorText message={error} />
      <SceneButton
        label="Send code"
        busy={busy}
        disabled={phone.replace(/\D/g, '').length < 10}
        onPress={() =>
          void run(async () => {
            // Before the code goes out: a message that is already there is never read.
            listenForSmsCode();
            try {
              const next = await controller.startPhone(phone);
              await finish(nextKind(next), () => goNext(next));
            } catch (cause) {
              stopListeningForSms();
              throw cause;
            }
          })
        }
      />
      <OrDivider />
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
      <GhostButton label="Use email and password" icon="mail" disabled={busy} onPress={() => router.push('/auth/password' as Href)} />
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
      <AgreeNote />
    </AuthShell>
  );
}
