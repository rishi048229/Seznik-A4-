import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ErrorText, goNext, useAction } from '@/components/auth-ui';
import { Field } from '@/components/bill-fields';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { passwordProblem } from '@/lib/sync/core/cognito';
import { syncController } from '@/lib/sync/manager';

export default function SignUpScreen() {
  const { busy, error, run } = useAction();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const controller = syncController();

  useFocusEffect(useCallback(() => () => void controller.cancelAuth(), [controller]));

  const problem = password ? passwordProblem(password) : null;
  const mismatch = again.length > 0 && again !== password ? 'The passwords do not match.' : undefined;

  return (
    <Screen title="Create account" subtitle="We email you a code to confirm it is you." tabBar={false}>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" error={problem ?? undefined} hint="At least 8 characters, with letters and numbers." />
      <Field label="Repeat password" value={again} onChangeText={setAgain} secureTextEntry autoCapitalize="none" error={mismatch} />
      <ErrorText message={error} />
      <PrimaryButton
        label={busy ? 'Creating…' : 'Create account'}
        disabled={busy || !email.trim() || !password || !!problem || again !== password}
        onPress={() => void run(async () => goNext(await controller.signUpEmail(email, password)))}
      />
      <ThemedText type="caption" themeColor="textSecondary">
        Already have an account? <ThemedText type="caption" themeColor="primaryDark" onPress={() => router.back()}>Sign in</ThemedText>
      </ThemedText>
    </Screen>
  );
}
