import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ErrorText, useAction } from '@/components/auth-ui';
import { Field } from '@/components/bill-fields';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { passwordProblem } from '@/lib/sync/core/cognito';
import { syncController } from '@/lib/sync/manager';

export default function ForgotScreen() {
  const { busy, error, run } = useAction();
  const [who, setWho] = useState('');
  const [asked, setAsked] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const controller = syncController();

  useFocusEffect(useCallback(() => () => void controller.cancelAuth(), [controller]));

  if (done) {
    return (
      <Screen title="Password changed" tabBar={false}>
        <ThemedText type="small" themeColor="textSecondary">
          Your password is changed. Sign in with the new one.
        </ThemedText>
        <PrimaryButton label="Back to sign in" onPress={() => router.replace('/auth' as never)} />
      </Screen>
    );
  }

  const problem = password ? passwordProblem(password) : null;

  return (
    <Screen title="Forgot password" subtitle={asked ? 'Type the code we sent and a new password.' : 'We send a code to your email or phone.'} tabBar={false}>
      {asked ? (
        <>
          <Field label="Code" value={code} onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 8))} keyboardType="number-pad" />
          <Field label="New password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" error={problem ?? undefined} />
          <ErrorText message={error} />
          <PrimaryButton
            label={busy ? 'Saving…' : 'Change password'}
            disabled={busy || code.length < 4 || !password || !!problem}
            onPress={() =>
              void run(async () => {
                await controller.confirmReset(code, password);
                setDone(true);
              })
            }
          />
        </>
      ) : (
        <>
          <Field label="Email or mobile number" value={who} onChangeText={setWho} autoCapitalize="none" keyboardType="email-address" />
          <ErrorText message={error} />
          <PrimaryButton
            label={busy ? 'Sending…' : 'Send code'}
            disabled={busy || !who.trim()}
            onPress={() =>
              void run(async () => {
                await controller.forgotPassword(who);
                setAsked(true);
              })
            }
          />
        </>
      )}
    </Screen>
  );
}
