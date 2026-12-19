/**
 * Form state for V6 "Desk Stack". Same behaviour as the V2/V3 form (validation, resend countdown, the
 * demo rule that code 000000 never matches) with three differences the hybrid needs:
 *  - a rejected submit (the lab's mock failure) is caught and shown as a banner instead of throwing;
 *  - the success moment lasts exactly as long as the scene's own choreography (`onSuccess` resolves);
 *  - `submit(true)` skips field validation, so the lab's Success / Error buttons work on an empty form.
 * Pure UI: never touches the network.
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react';

import type { LoginScreen } from './shared';
import {
  RESEND_SECONDS,
  passwordStrength,
  wait,
  type Field,
  type FormValues,
  type Outcome,
  type PhoneStep,
  type Status,
} from './v23-kit';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(screen: LoginScreen, step: PhoneStep, v: FormValues): { field: Field; message: string } | null {
  const email = v.email.trim();
  switch (screen) {
    case 'signin':
      if (!EMAIL_RE.test(email)) return { field: 'email', message: 'Enter a valid email, like name@example.com.' };
      if (!v.password) return { field: 'password', message: 'Enter your password.' };
      return null;
    case 'signup':
      if (!EMAIL_RE.test(email)) return { field: 'email', message: 'Enter a valid email, like name@example.com.' };
      if (v.password.length < 8) return { field: 'password', message: 'Use at least 8 characters.' };
      return null;
    case 'forgot':
      if (!EMAIL_RE.test(email)) return { field: 'email', message: 'Enter the email you signed up with.' };
      return null;
    case 'code':
      if (v.code.length < 6) return { field: 'code', message: 'Enter all 6 digits of the code.' };
      return null;
    case 'phone':
      if (step === 'number') {
        if (!/^[6-9]\d{9}$/.test(v.phone)) return { field: 'phone', message: 'Enter a 10-digit mobile number.' };
        return null;
      }
      if (v.code.length < 6) return { field: 'code', message: 'Enter all 6 digits of the code.' };
      return null;
  }
}

type FormArgs = {
  screen: LoginScreen;
  onScreenChange?: (screen: LoginScreen) => void;
  onSubmit?: () => Promise<void>;
  /** Plays the scene's success moment; the form stays in `success` until it resolves. */
  onSuccess: (outcome: Outcome) => Promise<void>;
};

export function useDeskForm({ screen, onScreenChange, onSubmit, onSuccess }: FormArgs) {
  const uid = useId().replace(/:/g, '');
  const [values, setValues] = useState<FormValues>({ name: '', email: '', password: '', phone: '', code: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [errorSeq, setErrorSeq] = useState(0);
  const [showPw, setShowPw] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [outcome, setOutcome] = useState<Outcome>('celebrate');
  const [phoneStep, setPhoneStep] = useState<PhoneStep>('number');
  const [prevScreen, setPrevScreen] = useState(screen);
  const [resendKey, setResendKey] = useState(0);
  const [endsAt, setEndsAt] = useState(0);
  const [now, setNow] = useState(0);
  const alive = useRef(true);
  const busy = useRef(false);
  const successRef = useRef(onSuccess);
  useEffect(() => {
    successRef.current = onSuccess;
  });

  // Leaving or entering a screen: clear errors and the code (an email or phone stays).
  if (prevScreen !== screen) {
    setPrevScreen(screen);
    setErrors({});
    setBanner(null);
    setPhoneStep('number');
    setValues((v) => ({ ...v, code: '' }));
  }

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const needsCountdown = screen === 'code' || (screen === 'phone' && phoneStep === 'code');
  useEffect(() => {
    if (!needsCountdown) return;
    setEndsAt(Date.now() + RESEND_SECONDS * 1000);
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => {
      clearInterval(id);
      setEndsAt(0);
    };
  }, [needsCountdown, resendKey]);
  const resendLeft = needsCountdown ? (endsAt === 0 ? RESEND_SECONDS : Math.max(0, Math.ceil((endsAt - now) / 1000))) : 0;

  const fieldId = useCallback((f: Field) => `${uid}-${f}`, [uid]);

  // After a failed submit, move focus to the field that needs fixing.
  useEffect(() => {
    if (errorSeq === 0) return;
    const field = (Object.keys(errors) as Field[]).find((k) => errors[k]);
    if (!field) return;
    document.getElementById(`${uid}-${field}`)?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorSeq]);

  const setValue = useCallback((field: Field, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e));
    setBanner(null);
  }, []);

  const fail = useCallback((field: Field | null, message: string) => {
    if (field) {
      setErrors({ [field]: message });
      setBanner(null);
    } else {
      setErrors({});
      setBanner(message);
    }
    setErrorSeq((s) => s + 1);
  }, []);

  const submit = useCallback(
    async (force = false) => {
      if (busy.current) return;
      if (!force) {
        const problem = validate(screen, phoneStep, values);
        if (problem) {
          fail(problem.field, problem.message);
          return;
        }
      }
      const atCode = screen === 'code' || (screen === 'phone' && phoneStep === 'code');
      const celebrates = screen === 'signin' || atCode;
      busy.current = true;
      setErrors({});
      setBanner(null);
      setOutcome(celebrates ? 'celebrate' : 'advance');
      setStatus('loading');
      try {
        await (onSubmit ? onSubmit() : wait(1200));
      } catch {
        if (!alive.current) return;
        busy.current = false;
        setStatus('idle');
        fail(null, atCode ? "That code didn't match. Check it and try again." : "Those details didn't work. Check them and try again.");
        return;
      }
      if (!alive.current) return;
      // Demo of a wrong code: 000000 never matches.
      if (atCode && values.code === '000000') {
        busy.current = false;
        setStatus('idle');
        fail('code', "That code didn't match. Check it and try again.");
        return;
      }
      setStatus('success');
      await successRef.current(celebrates ? 'celebrate' : 'advance');
      if (!alive.current) return;
      busy.current = false;
      setStatus('idle');
      if (screen === 'signup' || screen === 'forgot') onScreenChange?.('code');
      else if (screen === 'phone' && phoneStep === 'number') setPhoneStep('code');
    },
    [screen, phoneStep, values, fail, onSubmit, onScreenChange]
  );

  const resend = useCallback(() => setResendKey((k) => k + 1), []);
  const go = useCallback((next: LoginScreen) => onScreenChange?.(next), [onScreenChange]);

  return {
    values,
    setValue,
    errors,
    banner,
    errorSeq,
    showPw,
    togglePw: () => setShowPw((s) => !s),
    status,
    outcome,
    phoneStep,
    setPhoneStep,
    resendLeft,
    resend,
    submit,
    go,
    fieldId,
    uid,
    strength: passwordStrength(values.password),
  };
}

export type DeskForm = ReturnType<typeof useDeskForm>;
