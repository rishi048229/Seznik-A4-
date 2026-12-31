import { requireOptionalNativeModule } from 'expo-modules-core';

type Native = {
  pickPhoneNumber(): Promise<string | null>;
  pickEmail(): Promise<string | null>;
  waitForSms(): Promise<string | null>;
  stopSms(): Promise<void>;
};

/** Android only. On other phones the keyboard offers the number and the code by itself. */
const native = requireOptionalNativeModule<Native>('A4SignIn');

export const canPickAccount = native !== null;

/** Google's list of the mobile numbers on this phone. Null when closed or not available. */
export async function pickPhoneNumber(): Promise<string | null> {
  return native ? native.pickPhoneNumber().catch(() => null) : null;
}

/** Google's list of the email accounts on this phone. Null when closed or not available. */
export async function pickEmail(): Promise<string | null> {
  return native ? native.pickEmail().catch(() => null) : null;
}

let waiting: Promise<string | null> = Promise.resolve(null);

/** Starts waiting for the SMS with the code. Call it just before asking for one: earlier messages are never seen. */
export function listenForSmsCode() {
  if (!native) return;
  waiting = native.waitForSms().then(
    (message) => message?.match(/(?<!\d)\d{6}(?!\d)/)?.[0] ?? null,
    () => null,
  );
}

/** The six digits of that SMS once the person allows it. Null when it was not allowed or did not come. */
export function smsCode(): Promise<string | null> {
  return waiting;
}

export function stopListeningForSms() {
  void native?.stopSms().catch(() => undefined);
}
