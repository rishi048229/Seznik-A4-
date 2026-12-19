/**
 * Form brain shared by V1 (Sheet Feed) and V4 (Thermal Dots): mock validation, loading/success flow,
 * the 6-box one-time-code field, the resend countdown. No network, no visuals. Each variant draws its own UI.
 */
import { useCallback, useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';

import type { LoginScreen } from './shared';

export type FieldName = 'name' | 'email' | 'password' | 'phone' | 'code';
export type FormStatus = 'idle' | 'loading' | 'success';

export type ScreenCopy = { title: string; sub: string; cta: string; loading: string };

export function copyFor(screen: LoginScreen, phoneStep: 0 | 1, email: string): ScreenCopy {
  switch (screen) {
    case 'signin':
      return { title: 'Sign in', sub: 'Pick up where you left off. Your bills, designs and settings follow you.', cta: 'Sign in', loading: 'Signing in' };
    case 'signup':
      return { title: 'Create your account', sub: 'Keep your documents and designs in sync between your phone and the web.', cta: 'Create account', loading: 'Creating' };
    case 'code':
      return { title: 'Enter the code', sub: `We sent a 6-digit code to ${email.trim() || 'your email'}.`, cta: 'Verify and continue', loading: 'Checking' };
    case 'forgot':
      return { title: 'Reset your password', sub: 'Enter your email and we will send a code to set a new password.', cta: 'Send code', loading: 'Sending' };
    case 'phone':
      return phoneStep === 0
        ? { title: 'Use your phone number', sub: 'We will text you a 6-digit code. No password needed.', cta: 'Send code', loading: 'Sending' }
        : { title: 'Enter the code', sub: 'Type the 6-digit code we texted you.', cta: 'Verify and continue', loading: 'Checking' };
  }
}

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** 0 to 4. Length first, then variety. */
export function passwordStrength(pw: string): number {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, Math.max(pw.length >= 8 ? s : Math.min(s, 1), pw.length ? 1 : 0));
}
export const STRENGTH_LABEL = ['', 'Weak', 'Fair', 'Good', 'Strong'];

type Err = { screen: LoginScreen; step: number; field: FieldName | 'form'; msg: string; nonce: number };

export function useLoginForm(opts: {
  screen: LoginScreen;
  onScreenChange?: (s: LoginScreen) => void;
  onSubmit?: () => Promise<void>;
  /** How long the success moment lasts before the form settles. */
  successMs?: number;
}) {
  const { screen, onScreenChange, onSubmit, successMs = 2600 } = opts;
  const [values, setValues] = useState<Record<FieldName, string>>({ name: '', email: '', password: '', phone: '', code: '' });
  const [showPw, setShowPw] = useState(false);
  const [phoneStepState, setPhoneStep] = useState<{ screen: LoginScreen; step: 0 | 1 }>({ screen: 'phone', step: 0 });
  const [err, setErr] = useState<Err | null>(null);
  const [statusState, setStatus] = useState<{ screen: LoginScreen; status: FormStatus }>({ screen, status: 'idle' });
  const [errNonce, setErrNonce] = useState(0);
  const [successNonce, setSuccessNonce] = useState(0);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const phoneStep: 0 | 1 = screen === 'phone' && phoneStepState.screen === 'phone' ? phoneStepState.step : 0;
  const status: FormStatus = statusState.screen === screen ? statusState.status : 'idle';
  const error = err && err.screen === screen && err.step === phoneStep ? err : null;
  const copy = copyFor(screen, phoneStep, values.email);
  const showsCode = screen === 'code' || (screen === 'phone' && phoneStep === 1);

  const set = useCallback((f: FieldName, v: string) => {
    setValues((o) => ({ ...o, [f]: f === 'code' ? v.replace(/\D/g, '').slice(0, 6) : f === 'phone' ? v.replace(/[^\d ]/g, '').slice(0, 11) : v }));
    setErr((e) => (e && e.field === f ? null : e));
  }, []);

  const validate = (): { field: FieldName | 'form'; msg: string } | null => {
    const v = values;
    if (screen === 'signin') {
      if (!EMAIL_RE.test(v.email.trim())) return { field: 'email', msg: 'Enter a valid email, like name@shop.in' };
      if (!v.password) return { field: 'password', msg: 'Enter your password.' };
    } else if (screen === 'signup') {
      if (!EMAIL_RE.test(v.email.trim())) return { field: 'email', msg: 'Enter a valid email, like name@shop.in' };
      if (v.password.length < 8) return { field: 'password', msg: 'Use at least 8 characters.' };
    } else if (screen === 'forgot') {
      if (!EMAIL_RE.test(v.email.trim())) return { field: 'email', msg: 'Enter the email you signed up with.' };
    } else if (screen === 'phone' && phoneStep === 0) {
      if (!/^[6-9]\d{9}$/.test(v.phone.replace(/\s/g, ''))) return { field: 'phone', msg: 'Enter a 10-digit mobile number.' };
    } else if (showsCode) {
      if (v.code.length < 6) return { field: 'code', msg: 'Enter all 6 digits.' };
      if (v.code === '000000') return { field: 'code', msg: 'That code did not match. Check it and try again.' };
    }
    return null;
  };

  const fail = (field: FieldName | 'form', msg: string) => {
    setErr({ screen, step: phoneStep, field, msg, nonce: Date.now() });
    setErrNonce((n) => n + 1);
  };

  const submit = async () => {
    if (status === 'loading') return;
    const bad = validate();
    if (bad) {
      fail(bad.field, bad.msg);
      return;
    }
    setErr(null);
    setStatus({ screen, status: 'loading' });
    try {
      await (onSubmit ? onSubmit() : sleep(1200));
    } catch {
      if (!mounted.current) return;
      setStatus({ screen, status: 'idle' });
      fail('form', 'Could not reach the server. Try again.');
      return;
    }
    if (!mounted.current) return;
    if (screen === 'phone' && phoneStep === 0) {
      // Step one of the phone flow is just "code sent": no big success moment.
      setStatus({ screen, status: 'idle' });
      setPhoneStep({ screen: 'phone', step: 1 });
      return;
    }
    setStatus({ screen, status: 'success' });
    setSuccessNonce((n) => n + 1);
    await sleep(successMs);
    if (!mounted.current) return;
    setStatus({ screen, status: 'idle' });
    setValues((o) => ({ ...o, password: '', code: '' }));
    if (screen === 'signup' || screen === 'forgot') onScreenChange?.('code');
    else if (screen === 'phone') setPhoneStep({ screen: 'phone', step: 0 });
  };

  return {
    values, set, showPw, setShowPw, phoneStep, status, error, copy, showsCode, submit, errNonce, successNonce,
    strength: passwordStrength(values.password),
    go: (s: LoginScreen) => onScreenChange?.(s),
  };
}

/** Resend countdown that restarts whenever `active` flips on or `epoch` changes. */
export function useCountdown(active: boolean, seconds = 30) {
  const [left, setLeft] = useState(seconds);
  const [epoch, setEpoch] = useState(0);
  useEffect(() => {
    if (!active) return;
    let n = seconds;
    setLeft(n);
    const id = window.setInterval(() => {
      n -= 1;
      setLeft(Math.max(0, n));
      if (n <= 0) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
  }, [active, seconds, epoch]);
  return { left, restart: () => setEpoch((e) => e + 1) };
}

/** Props for each of the six code boxes: auto-advance, backspace-back, arrow keys and paste. */
export function useOtp(value: string, setValue: (v: string) => void, length = 6) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const focusAt = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();
  const bind = (i: number) => ({
    ref: (el: HTMLInputElement | null) => {
      refs.current[i] = el;
    },
    value: value[i] ?? '',
    inputMode: 'numeric' as const,
    autoComplete: i === 0 ? 'one-time-code' : 'off',
    maxLength: 1,
    'aria-label': `Digit ${i + 1} of ${length}`,
    onChange: (e: { target: { value: string } }) => {
      const d = e.target.value.replace(/\D/g, '').slice(-1);
      if (!d) return;
      const chars = value.padEnd(length, ' ').split('');
      chars[i] = d;
      setValue(chars.join('').replace(/ /g, ''));
      if (i < length - 1) focusAt(i + 1);
    },
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Backspace') {
        e.preventDefault();
        if (value[i]) setValue(value.slice(0, i) + value.slice(i + 1));
        else if (i > 0) {
          setValue(value.slice(0, i - 1) + value.slice(i));
          focusAt(i - 1);
        }
      } else if (e.key === 'ArrowLeft') focusAt(i - 1);
      else if (e.key === 'ArrowRight') focusAt(i + 1);
    },
    onPaste: (e: ClipboardEvent<HTMLInputElement>) => {
      const d = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
      if (!d) return;
      e.preventDefault();
      setValue(d);
      focusAt(d.length >= length ? length - 1 : d.length);
    },
    onFocus: (e: { target: HTMLInputElement }) => e.target.select(),
  });
  return { bind, focusAt };
}

/** True while the browser tab is visible; variants pause their loops when false. */
export function usePageVisible() {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  useEffect(() => {
    const on = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return visible;
}

export function GoogleG({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.5 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.4 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.9-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z" />
      <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.4-5.7c-2 1.4-4.7 2.2-7.8 2.2-6.3 0-11.7-4-13.6-9.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export function EyeIcon({ off, size = 18 }: { off?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off ? <path d="M4 4l16 16" /> : null}
    </svg>
  );
}
