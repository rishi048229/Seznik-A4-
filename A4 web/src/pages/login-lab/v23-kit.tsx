/**
 * Shared plumbing for login variants V2 (Paper Stack) and V3 (Blueprint): the mock form state machine,
 * the one-time-code boxes, pointer parallax, and a few small icons. Pure UI, never touches the network.
 * The two variants only differ in how they look and move; the behaviour is identical on purpose so the
 * gallery compares design, not logic.
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { useAnimationFrame, useMotionValue, useSpring } from 'motion/react';

import type { LoginScreen } from './shared';

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Tiny seeded random numbers, so scenes look the same on every render. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function useContainerSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () =>
      setSize((s) => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        return s.w === w && s.h === h ? s : { w, h };
      });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** False while the tab is hidden, so ambient loops can pause. */
export function usePageVisible() {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden');
  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return visible;
}

/**
 * Pointer position over `ref` as spring-smoothed -1..1 values. With a mouse it follows the pointer;
 * on touch (or before the mouse moves) it sways gently on its own so the scene never looks dead.
 */
export function usePointerField(ref: RefObject<HTMLElement | null>, reduced: boolean) {
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const x = useSpring(tx, { stiffness: 70, damping: 18, mass: 0.8 });
  const y = useSpring(ty, { stiffness: 70, damping: 18, mass: 0.8 });
  const usedMouse = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      usedMouse.current = true;
      const r = el.getBoundingClientRect();
      tx.set(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)));
      ty.set(Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)));
    };
    el.addEventListener('pointermove', onMove);
    return () => el.removeEventListener('pointermove', onMove);
  }, [ref, reduced, tx, ty]);

  useAnimationFrame((t) => {
    if (reduced || usedMouse.current) return;
    tx.set(Math.sin(t / 3300) * 0.6);
    ty.set(Math.cos(t / 4300) * 0.45);
  });

  return { x, y };
}

/* ------------------------------------------------------------------ form state */

export type Field = 'name' | 'email' | 'password' | 'phone' | 'code';
export type Status = 'idle' | 'loading' | 'success';
export type Outcome = 'celebrate' | 'advance';
export type PhoneStep = 'number' | 'code';
export type FormValues = Record<Field, string>;

export const RESEND_SECONDS = 30;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function passwordStrength(pw: string) {
  if (!pw) return { score: 0, label: '' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1;
  if (pw.length < 8) score = Math.min(score, 1);
  return { score, label: ['Too short', 'Weak', 'Okay', 'Good', 'Strong'][score] };
}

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

export function screenCopy(screen: LoginScreen, step: PhoneStep, v: FormValues) {
  switch (screen) {
    case 'signin':
      return { title: 'Sign in', sub: 'Pick up where you left off.' };
    case 'signup':
      return { title: 'Create your account', sub: 'Keep your documents and designs on your phone and the web.' };
    case 'code':
      return { title: 'Enter your code', sub: `We sent a 6-digit code to ${v.email.trim() || 'your email'}.` };
    case 'forgot':
      return { title: 'Reset your password', sub: "Enter your email and we'll send you a 6-digit code." };
    case 'phone':
      return step === 'number'
        ? { title: 'Use your phone number', sub: "We'll text you a 6-digit code." }
        : { title: 'Enter the code', sub: `Sent to +91 ${v.phone || 'your number'}.` };
  }
}

export function successCopy(screen: LoginScreen, step: PhoneStep, v: FormValues) {
  switch (screen) {
    case 'signin':
      return { title: "You're signed in", sub: 'Welcome back to Seznik A4.' };
    case 'signup':
      return { title: 'Account created', sub: 'Now confirm your email with the code we sent.' };
    case 'forgot':
      return { title: 'Code sent', sub: 'Check your email for the 6-digit code.' };
    case 'code':
      return { title: 'Code verified', sub: 'Your account is ready.' };
    case 'phone':
      return step === 'number'
        ? { title: 'Code sent', sub: `We texted a code to +91 ${v.phone}.` }
        : { title: 'Number verified', sub: "You're signed in." };
  }
}

type FormArgs = {
  screen: LoginScreen;
  onScreenChange?: (screen: LoginScreen) => void;
  onSubmit?: () => Promise<void>;
  reducedMotion: boolean;
};

export function useLoginForm({ screen, onScreenChange, onSubmit, reducedMotion }: FormArgs) {
  const uid = useId().replace(/:/g, '');
  const [values, setValues] = useState<FormValues>({ name: '', email: '', password: '', phone: '', code: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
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

  // Leaving or entering a screen: clear errors and the code (an email or phone stays).
  if (prevScreen !== screen) {
    setPrevScreen(screen);
    setErrors({});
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
    const field = (Object.keys(errors) as Field[])[0];
    if (!field) return;
    const el = document.getElementById(`${uid}-${field}`);
    el?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorSeq]);

  const setValue = useCallback((field: Field, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e));
  }, []);

  const fail = useCallback((field: Field, message: string) => {
    setErrors({ [field]: message });
    setErrorSeq((s) => s + 1);
  }, []);

  const submit = useCallback(async () => {
    if (busy.current) return;
    const problem = validate(screen, phoneStep, values);
    if (problem) {
      fail(problem.field, problem.message);
      return;
    }
    const celebrates = screen === 'signin' || screen === 'code' || (screen === 'phone' && phoneStep === 'code');
    busy.current = true;
    setErrors({});
    setOutcome(celebrates ? 'celebrate' : 'advance');
    setStatus('loading');
    await (onSubmit ? onSubmit() : wait(1200));
    if (!alive.current) return;
    // Demo of a wrong code: 000000 never matches.
    if ((screen === 'code' || (screen === 'phone' && phoneStep === 'code')) && values.code === '000000') {
      busy.current = false;
      setStatus('idle');
      fail('code', "That code didn't match. Check it and try again.");
      return;
    }
    setStatus('success');
    await wait(celebrates ? (reducedMotion ? 1000 : 2900) : reducedMotion ? 350 : 800);
    if (!alive.current) return;
    busy.current = false;
    setStatus('idle');
    if (screen === 'signup' || screen === 'forgot') onScreenChange?.('code');
    else if (screen === 'phone' && phoneStep === 'number') setPhoneStep('code');
  }, [screen, phoneStep, values, fail, onSubmit, onScreenChange, reducedMotion]);

  const resend = useCallback(() => setResendKey((k) => k + 1), []);
  const go = useCallback((next: LoginScreen) => onScreenChange?.(next), [onScreenChange]);

  return {
    values,
    setValue,
    errors,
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

export type LoginForm = ReturnType<typeof useLoginForm>;

/* ------------------------------------------------------------------ one-time code boxes */

type OtpProps = {
  /** CSS class prefix, e.g. "v2" gives .v2-otp and .v2-otp-box. */
  prefix: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  describedBy?: string;
  autoFocus?: boolean;
};

export function OtpBoxes({ prefix, id, value, onChange, invalid, disabled, describedBy, autoFocus }: OtpProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const focusAt = (i: number) => refs.current[Math.max(0, Math.min(5, i))]?.focus();

  useEffect(() => {
    if (autoFocus) focusAt(Math.min(value.length, 5));
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onType = (i: number, raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return;
    const arr = value.split('');
    let at = Math.min(i, arr.length);
    for (const d of digits) {
      if (at > 5) break;
      arr[at] = d;
      at += 1;
    }
    onChange(arr.join('').slice(0, 6));
    focusAt(at);
  };

  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const arr = value.split('');
      if (arr[i] !== undefined) {
        arr.splice(i, 1);
        onChange(arr.join(''));
      } else if (i > 0) {
        arr.splice(i - 1, 1);
        onChange(arr.join(''));
        focusAt(i - 1);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusAt(i + 1);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!digits) return;
    e.preventDefault();
    onChange(digits);
    focusAt(digits.length);
  };

  return (
    <div className={`${prefix}-otp`} role="group" aria-label="6-digit code">
      {Array.from({ length: 6 }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          id={i === 0 ? id : undefined}
          className={`${prefix}-otp-box`}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          value={value[i] ?? ''}
          data-filled={value[i] ? 'true' : 'false'}
          aria-label={`Digit ${i + 1} of 6`}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          onChange={(e) => onType(i, e.target.value)}
          onKeyDown={(e) => onKey(i, e)}
          onPaste={onPaste}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ icons */

type IconProps = { size?: number; className?: string };

export function SeznikMark({ size = 28, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 336 336" className={className} aria-hidden="true">
      <path
        fill="#00B451"
        d="M68.34 0.08C30.58 0.08 -0.04 30.70 -0.04 68.47L-0.04 267.53C-0.04 305.30 30.58 335.91 68.34 335.91L267.41 335.91C305.17 335.91 335.79 305.30 335.79 267.53L335.79 68.47C335.79 30.70 305.17 0.08 267.41 0.08 Z"
      />
      <path
        fill="#FFFFFF"
        d="M242.99 197.23C235.52 189.13 226.95 181.86 218.92 174.32C208.48 164.52 198.04 154.72 187.61 144.92C177.94 135.84 168.26 126.76 158.59 117.68C154.54 113.88 150.49 110.08 146.44 106.27L253.99 106.27L253.99 54.08L253.72 54.08L145.96 54.08L127.02 54.08C111.93 54.08 98.03 61.61 89.85 74.23C81.62 86.93 80.37 102.68 86.50 116.37C88.79 121.47 92.45 125.92 96.67 130.36L202.50 229.73L79.49 229.73L79.49 230.31L79.49 281.93L205.24 281.93C222.16 281.93 237.91 273.60 247.37 259.66C256.92 245.59 258.90 227.88 252.68 212.28C250.44 206.65 247.09 201.66 242.99 197.23"
      />
    </svg>
  );
}

export function GoogleG({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3.1-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export function EyeIcon({ off, size = 18 }: { off?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {off ? <path d="M4 4l16 16" /> : null}
    </svg>
  );
}

export function PhoneIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </svg>
  );
}

export function ArrowLeft({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function WarnIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l10 18H2L12 3z" />
      <path d="M12 10v5M12 18.2v.1" />
    </svg>
  );
}
