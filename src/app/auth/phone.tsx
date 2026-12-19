import { useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { CodeBoxes, SceneButton, SceneField, SceneNote } from '@/components/auth-scene/scene-fields';
import { ErrorText, goNext, nextKind, useAction, useFinish } from '@/components/auth-ui';
import { syncController } from '@/lib/sync/manager';

/** Phone number sign-in: number first, then the SMS code. */
export default function PhoneScreen() {
  const { step } = useLocalSearchParams<{ step?: string }>();
  const { busy, error, run } = useAction();
  const { done, finish } = useFinish();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [asked, setAsked] = useState(step === 'code');
  const controller = syncController();

  useFocusEffect(useCallback(() => () => void controller.cancelAuth(), [controller]));

  return (
    <AuthShell
      title="Sign in with phone"
      subtitle={asked ? 'Type the code we sent by SMS.' : 'We send you a one-time code by SMS.'}
      screenKey={asked ? 'phone-code' : 'phone-number'}
      busy={busy}
      error={error}
      done={done}
      doneSub={done === 'sent' ? 'Check your SMS.' : undefined}>
      {asked ? (
        <>
          <CodeBoxes label="SMS code" value={code} onChange={setCode} disabled={busy} sms />
          <ErrorText message={error} />
          <SceneButton
            label="Sign in"
            busy={busy}
            disabled={code.length < 4}
            onPress={() =>
              void run(async () => {
                const next = await controller.verifyPhoneCode(code);
                await finish(nextKind(next), () => goNext(next));
              })
            }
          />
        </>
      ) : (
        <>
          <SceneField label="Mobile number" value={phone} onChangeText={setPhone} placeholder="98765 43210" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" hint="Indian numbers work without +91." />
          <ErrorText message={error} />
          <SceneButton
            label="Send code"
            busy={busy}
            disabled={phone.replace(/\D/g, '').length < 10}
            onPress={() =>
              void run(async () => {
                const out = await controller.startPhone(phone);
                if (out.next === 'done') await finish('signed', () => goNext(out));
                else if (out.next === 'confirm') await finish('sent', () => goNext(out));
                else await finish('sent', () => setAsked(true));
              })
            }
          />
          <SceneNote>Message and data rates may apply.</SceneNote>
        </>
      )}
    </AuthShell>
  );
}
