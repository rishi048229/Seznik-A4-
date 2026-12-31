import { type Href, Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { canPickAccount, listenForSmsCode, smsCode, stopListeningForSms } from 'thermal-printer';

import { AuthShell } from '@/components/auth-scene/auth-shell';
import { CodeBoxes, FootText, SceneButton, SceneFoot, SceneLink, SceneNote } from '@/components/auth-scene/scene-fields';
import { ErrorText, goNext, nextKind, useAction, useFinish } from '@/components/auth-ui';
import { syncController } from '@/lib/sync/manager';

/** Seconds before another SMS can be asked for (the server refuses sooner than this). */
const RESEND_AFTER = 60;

/** The SMS code. It is read from the message when the person allows it, and checked at the sixth digit. */
export default function PhoneCodeScreen() {
  const { step } = useLocalSearchParams<{ step?: string }>();
  // Without a number there is nothing to check (an old link, or the page was opened again).
  if (step !== 'code') return <Redirect href={'/auth' as Href} />;
  return <PhoneCode />;
}

function PhoneCode() {
  const { busy, error, run } = useAction();
  const { done, finish } = useFinish();
  const [code, setCode] = useState('');
  /** Counts the messages asked for: each one is waited for again. */
  const [round, setRound] = useState(0);
  const [wait, setWait] = useState(RESEND_AFTER);
  const controller = syncController();

  useEffect(() => {
    const tick = setInterval(() => setWait((n) => Math.max(0, n - 1)), 1000);
    return () => {
      clearInterval(tick);
      stopListeningForSms();
    };
  }, []);

  const check = (value: string) =>
    void run(async () => {
      try {
        const next = await controller.verifyPhoneCode(value);
        await finish(nextKind(next), () => goNext(next));
      } catch (cause) {
        setCode('');
        throw cause;
      }
    });

  const arrived = useEffectEvent((value: string) => {
    setCode(value);
    check(value);
  });
  useEffect(() => {
    let live = true;
    void smsCode().then((value) => {
      if (live && value) arrived(value);
    });
    return () => {
      live = false;
    };
  }, [round]);

  return (
    <AuthShell
      title="Enter the code"
      subtitle={canPickAccount ? 'We sent it by SMS. Tap Allow when your phone asks, and it is filled in and checked for you.' : 'We sent it by SMS. It is checked as soon as you type the last digit.'}
      screenKey="phone-code"
      busy={busy}
      error={error}
      done={done}>
      <CodeBoxes
        label="SMS code"
        value={code}
        onChange={(value) => {
          setCode(value);
          if (value.length === 6 && value !== code) check(value);
        }}
        disabled={busy}
        sms
      />
      <ErrorText message={error} />
      {round > 0 ? <SceneNote>A new code was sent.</SceneNote> : null}
      <SceneButton label="Sign in" busy={busy} disabled={code.length < 6} onPress={() => check(code)} />
      <SceneFoot>
        {wait > 0 ? (
          <FootText>Send the code again in {wait} s</FootText>
        ) : (
          <SceneLink
            label="Send the code again"
            disabled={busy}
            onPress={() =>
              void run(async () => {
                listenForSmsCode();
                await controller.resendCode();
                setRound((n) => n + 1);
                setWait(RESEND_AFTER);
              })
            }
          />
        )}
      </SceneFoot>
      <SceneFoot>
        <SceneLink label="Change the number" disabled={busy} onPress={() => router.dismissTo('/auth' as Href)} />
      </SceneFoot>
    </AuthShell>
  );
}
