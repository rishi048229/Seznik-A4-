import { useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ErrorText, goNext, useAction } from '@/components/auth-ui';
import { Field } from '@/components/bill-fields';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { syncController } from '@/lib/sync/manager';

/** Phone number sign-in: number first, then the SMS code. */
export default function PhoneScreen() {
  const { step } = useLocalSearchParams<{ step?: string }>();
  const { busy, error, run } = useAction();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [asked, setAsked] = useState(step === 'code');
  const controller = syncController();

  useFocusEffect(useCallback(() => () => void controller.cancelAuth(), [controller]));

  return (
    <Screen title="Sign in with phone" subtitle={asked ? 'Type the code we sent by SMS.' : 'We send you a one-time code by SMS.'} tabBar={false}>
      {asked ? (
        <>
          <Field label="SMS code" value={code} onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 8))} keyboardType="number-pad" autoComplete="sms-otp" textContentType="oneTimeCode" />
          <ErrorText message={error} />
          <PrimaryButton label={busy ? 'Checking…' : 'Sign in'} disabled={busy || code.length < 4} onPress={() => void run(async () => goNext(await controller.verifyPhoneCode(code)))} />
        </>
      ) : (
        <>
          <Field label="Mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" hint="Indian numbers work without +91." />
          <ErrorText message={error} />
          <PrimaryButton
            label={busy ? 'Sending…' : 'Send code'}
            disabled={busy || phone.replace(/\D/g, '').length < 10}
            onPress={() =>
              void run(async () => {
                const out = await controller.startPhone(phone);
                if (out.next === 'done') goNext(out);
                else if (out.next === 'confirm') goNext(out);
                else setAsked(true);
              })
            }
          />
          <ThemedText type="caption" themeColor="textSecondary">
            Message and data rates may apply.
          </ThemedText>
        </>
      )}
    </Screen>
  );
}
