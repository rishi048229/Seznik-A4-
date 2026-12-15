import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { ErrorText, goNext, useAction } from '@/components/auth-ui';
import { Field } from '@/components/bill-fields';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { syncController } from '@/lib/sync/manager';

export default function VerifyScreen() {
  const { busy, error, run } = useAction();
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const controller = syncController();

  useFocusEffect(useCallback(() => () => void controller.cancelAuth(), [controller]));

  return (
    <Screen title="Check your email" subtitle="Type the 6-digit code we sent you." tabBar={false}>
      <Field label="Code" value={code} onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 8))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" />
      <ErrorText message={error} />
      <PrimaryButton label={busy ? 'Checking…' : 'Confirm'} disabled={busy || code.length < 4} onPress={() => void run(async () => goNext(await controller.confirmCode(code)))} />
      <PrimaryButton
        label="Send the code again"
        variant="ghost"
        disabled={busy}
        onPress={() =>
          void run(async () => {
            const out = await controller.resendCode();
            setSent(out.destination ?? 'your email');
          })
        }
      />
      {sent ? (
        <ThemedText type="caption" themeColor="textSecondary">
          A new code was sent to {sent}.
        </ThemedText>
      ) : null}
    </Screen>
  );
}
