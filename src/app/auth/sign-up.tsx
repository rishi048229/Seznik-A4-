import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { canPickAccount, pickPhoneNumber } from 'thermal-printer';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { AgreeNote, FootText, SceneButton, SceneField, SceneFoot, SceneLink, StrengthMeter } from '@/components/auth-scene/scene-fields';
import { ErrorText, goNext, nextKind, useAction, useFinish } from '@/components/auth-ui';
import { indianMobile, passwordProblem } from '@/lib/sync/core/identity';
import { syncController, useCapabilities } from '@/lib/sync/manager';

export default function SignUpScreen() {
  const { busy, error, run } = useAction();
  const { done, finish } = useFinish();
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const controller = syncController();
  const { caps } = useCapabilities();
  // Without SMS on the server there is only the email to confirm.
  const askPhone = !caps || caps.phone;
  const phoneProblem = phone.replace(/\D/g, '').length >= 10 && !indianMobile(phone) ? 'Enter a 10-digit Indian mobile number.' : undefined;
  const choose = () =>
    void pickPhoneNumber().then((picked) => {
      if (picked) setPhone(picked);
    });

  const problem = password ? passwordProblem(password) : null;
  const mismatch = again.length > 0 && again !== password ? 'The passwords do not match.' : undefined;

  return (
    <AuthShell title="Create account" subtitle={askPhone ? 'We send a code to your email, then one to your mobile.' : 'We email you a code to confirm it is you.'} busy={busy} error={error} done={done} doneTitle="Code sent" doneSub="Check your email for a 6-digit code.">
      <SceneField label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      {askPhone ? (
        <>
          <SceneField label="Mobile number" value={phone} onChangeText={setPhone} placeholder="98765 43210" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" error={phoneProblem} />
          {canPickAccount ? (
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 }}>
              <SceneLink label="Use my number" onPress={choose} disabled={busy} />
            </View>
          ) : null}
        </>
      ) : null}
      <SceneField label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secure autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" hint={problem ?? 'Avoid common passwords.'} />
      <StrengthMeter password={password} />
      <SceneField label="Repeat password" value={again} onChangeText={setAgain} secure autoCapitalize="none" error={mismatch} />
      <ErrorText message={error} />
      <SceneButton
        label="Create account"
        busy={busy}
        disabled={!email.trim() || (askPhone && !indianMobile(phone)) || !password || !!problem || again !== password}
        onPress={() =>
          void run(async () => {
            const next = await controller.signUpEmail(email, password, askPhone ? phone : undefined);
            await finish(nextKind(next), () => goNext(next));
          })
        }
      />
      <SceneFoot>
        <FootText>Already have an account?</FootText>
        <SceneLink label="Sign in" onPress={() => router.replace('/auth' as Href)} />
      </SceneFoot>
      <AgreeNote />
    </AuthShell>
  );
}
