/**
 * Login variant 5, "Stamp & Fold": a calm desk with one A4 sheet as the form. A pen underlines the
 * field you are on, a pencil scribbles while it checks, a rubber stamp lands on the result, and a
 * signed-in sheet folds into a paper plane and flies off. Mock only: no network.
 */
import { AnimatePresence, animate, motion, useMotionValue } from 'motion/react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import './v5.css';
import type { LoginScreen, LoginVariantProps } from './shared';
import {
  AmbientPlane,
  Desk,
  FoldScene,
  LightPool,
  Scribble,
  Stamp,
  sleep,
  useLightTarget,
  usePageVisible,
  type StampKind,
} from './v5-parts';

type Phase = 'idle' | 'loading' | 'stamp' | 'folding';
type FoldGeometry = {
  rect: { left: number; top: number; width: number; height: number };
  stage: { width: number; height: number };
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ------------------------------------------------------------------- bits */

function BrandMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 336 336" aria-hidden="true">
      <path
        fill="#00B451"
        d="M68.34 0.08C30.58 0.08 -0.04 30.70 -0.04 68.47L-0.04 267.53C-0.04 305.30 30.58 335.91 68.34 335.91L267.41 335.91C305.17 335.91 335.79 305.30 335.79 267.53L335.79 68.47C335.79 30.70 305.17 0.08 267.41 0.08 Z"
      />
      <path
        fill="#FFFFFF"
        d="M242.99 197.23C235.52 189.13 226.95 181.86 218.92 174.32L146.44 106.27L253.99 106.27L253.99 54.08L127.02 54.08C111.93 54.08 98.03 61.61 89.85 74.23C81.62 86.93 80.37 102.68 86.50 116.37C88.79 121.47 92.45 125.92 96.67 130.36L202.50 229.73L79.49 229.73L79.49 281.93L205.24 281.93C222.16 281.93 237.91 273.60 247.37 259.66C256.92 245.59 258.90 227.88 252.68 212.28C250.44 206.65 247.09 201.66 242.99 197.23"
      />
    </svg>
  );
}

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.5 5.8c4.4-4.1 7-10.1 7-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

type FieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  reduced: boolean;
  trailing?: ReactNode;
  aside?: ReactNode;
  inputProps: InputHTMLAttributes<HTMLInputElement>;
};

/** A line on the form. Focus: a hand-drawn pen underline draws in and a small nib travels along it. */
function Field({ id, label, error, hint, reduced, trailing, aside, inputProps }: FieldProps) {
  const [focus, setFocus] = useState(false);
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className="v5-field" data-focus={focus} data-error={!!error}>
      <div className="v5-label-row">
        <label htmlFor={id}>{label}</label>
        {aside}
      </div>
      <div className="v5-line">
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          {...inputProps}
          onFocus={(e) => {
            setFocus(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocus(false);
            inputProps.onBlur?.(e);
          }}
        />
        {trailing}
        <svg className="v5-underline" viewBox="0 0 240 8" preserveAspectRatio="none" aria-hidden="true">
          <motion.path
            d="M0 4.4 C 28 1.6, 58 6.6, 98 4 S 172 2.2, 240 4.4"
            fill="none"
            stroke="var(--v5-green)"
            strokeWidth="2.6"
            strokeLinecap="round"
              initial={false}
            animate={{ pathLength: focus ? 1 : 0, opacity: focus ? 1 : 0 }}
            transition={{ duration: reduced ? 0 : 0.55, ease: 'easeOut' }}
          />
        </svg>
        {focus && !reduced && (
          <motion.span
            className="v5-nib"
            aria-hidden="true"
            initial={{ left: '0%', opacity: 0, rotate: -35 }}
            animate={{ left: '100%', opacity: [0, 1, 1, 0.9], rotate: [-35, -35, -18, -35] }}
            transition={{ left: { duration: 0.55, ease: 'easeOut' }, opacity: { duration: 0.6 }, rotate: { duration: 0.9, delay: 0.5 } }}
          >
            <svg width="14" height="16" viewBox="0 0 14 16" fill="none">
              <path d="M7 15 L1.5 6 L7 0.8 L12.5 6 Z" fill="#26302a" />
              <circle cx="7" cy="6.6" r="1.2" fill="#fffdf8" />
            </svg>
          </motion.span>
        )}
      </div>
      {error ? (
        <p id={`${id}-err`} className="v5-err" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="v5-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

function strengthOf(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) score++;
  return score;
}

function Strength({ password }: { password: string }) {
  const score = password ? strengthOf(password) : 0;
  const words = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];
  return (
    <div className="v5-strength" data-score={score} aria-live="polite">
      <div className="v5-strength-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <i key={n} data-on={score >= n} />
        ))}
      </div>
      <span>{password ? `Password strength: ${words[score]}` : 'Use 8 or more characters'}</span>
    </div>
  );
}

type OtpProps = {
  value: string;
  onChange: (next: string) => void;
  error?: string;
  idBase: string;
};

/** Six single-digit boxes: auto-advance, backspace goes back, paste fills all of them. */
function OtpBoxes({ value, onChange, error, idBase }: OtpProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');
  const focusAt = (i: number) => refs.current[Math.max(0, Math.min(5, i))]?.focus();
  const set = (i: number, d: string) => {
    const arr = [...digits];
    arr[i] = d;
    onChange(arr.join('').slice(0, 6));
  };
  const onInput = (i: number, raw: string) => {
    const ds = raw.replace(/\D/g, '');
    if (!ds) {
      set(i, '');
      return;
    }
    if (ds.length === 1) {
      set(i, ds);
      focusAt(i + 1);
      return;
    }
    const arr = [...digits];
    ds.split('').forEach((d, k) => {
      if (i + k < 6) arr[i + k] = d;
    });
    onChange(arr.join('').slice(0, 6));
    focusAt(Math.min(5, i + ds.length));
  };
  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[i]) {
      e.preventDefault();
      set(Math.max(0, i - 1), '');
      focusAt(i - 1);
    } else if (e.key === 'ArrowLeft') focusAt(i - 1);
    else if (e.key === 'ArrowRight') focusAt(i + 1);
  };
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const ds = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!ds) return;
    e.preventDefault();
    onChange(ds);
    focusAt(Math.min(5, ds.length));
  };
  return (
    <div className="v5-otp-wrap">
      <div className="v5-otp" role="group" aria-label="6-digit code" aria-describedby={error ? `${idBase}-err` : undefined}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={d}
            data-filled={!!d}
            data-error={!!error}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${i + 1} of 6`}
            aria-invalid={!!error}
            onChange={(e) => onInput(i, e.target.value)}
            onKeyDown={(e) => onKey(i, e)}
            onPaste={onPaste}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>
      {error && (
        <p id={`${idBase}-err`} className="v5-err" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Resend({ active }: { active: boolean }) {
  const [left, setLeft] = useState(30);
  useEffect(() => {
    if (!active || left <= 0) return;
    const id = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [active, left]);
  return left > 0 ? (
    <p className="v5-resend" aria-live="off">
      Resend code in 0:{String(left).padStart(2, '0')}
    </p>
  ) : (
    <p className="v5-resend">
      <button type="button" className="v5-link" onClick={() => setLeft(30)}>
        Resend code
      </button>
    </p>
  );
}

/* --------------------------------------------------------------- component */

const COPY: Record<LoginScreen, { title: string; sub: string; cta: string; form: string }> = {
  signin: { title: 'Sign in', sub: 'Pick up your documents, designs and settings on any device.', cta: 'Sign in', form: 'SIGN-IN' },
  signup: { title: 'Create account', sub: 'Free to start. Your phone-only mode keeps working either way.', cta: 'Create account', form: 'NEW ACCOUNT' },
  code: { title: 'Enter the code', sub: '', cta: 'Verify', form: 'VERIFY' },
  forgot: { title: 'Reset your password', sub: 'We will email you a 6-digit code to set a new one.', cta: 'Send code', form: 'RESET' },
  phone: { title: 'Use your phone number', sub: 'We will text you a 6-digit code.', cta: 'Send code', form: 'PHONE' },
};

export default function V5StampFold({ dark, reducedMotion: reduced, screen: screenProp, onScreenChange, onSubmit }: LoginVariantProps) {
  const uid = useId().replace(/:/g, '');
  const visible = usePageVisible();
  const active = visible && !reduced;

  // Which screen is shown. The parent drives it; our own links also move it so the variant works standalone.
  const [screen, setScreen] = useState<LoginScreen>(screenProp);
  const [seenProp, setSeenProp] = useState<LoginScreen>(screenProp);
  const [phoneStep, setPhoneStep] = useState<'number' | 'code'>('number');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [terms, setTerms] = useState(false);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [stamp, setStamp] = useState<StampKind | null>(null);
  const [view, setView] = useState<'form' | 'done'>('form');
  const [sheetHidden, setSheetHidden] = useState(false);
  const [fold, setFold] = useState<FoldGeometry | null>(null);

  if (seenProp !== screenProp) {
    setSeenProp(screenProp);
    setScreen(screenProp);
    setErrors({});
    setBanner(null);
    setStamp(null);
    setPhoneStep('number');
    setCode('');
    setView('form');
    setSheetHidden(false);
  }

  const rootRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  const busy = useRef(false);
  const submitRef = useRef<(mode: 'normal' | 'force') => Promise<void>>(async () => {});

  const wx = useMotionValue(0);
  const wy = useMotionValue(0);
  const wr = useMotionValue(0);
  const foldT = useMotionValue(0);
  const fly = useMotionValue(0);
  const light = useLightTarget(active, reduced);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const goTo = (next: LoginScreen) => {
    setScreen(next);
    setErrors({});
    setBanner(null);
    setPhoneStep('number');
    setCode('');
    onScreenChange?.(next);
  };

  const showing: LoginScreen = screen === 'phone' && phoneStep === 'code' ? 'code' : screen;
  const copy = COPY[showing];
  const isCodeStep = showing === 'code';
  const isFinalStep = isCodeStep; // verifying the code is what signs you in; signin submits directly too
  const finalOnThisScreen = isFinalStep || screen === 'signin';

  const validate = () => {
    const next: Record<string, string> = {};
    if (showing === 'signin' || showing === 'signup' || showing === 'forgot') {
      if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address, like name@example.com.';
    }
    if (showing === 'signin' && !password) next.password = 'Enter your password.';
    if (showing === 'signup') {
      if (password.length < 8) next.password = 'Use at least 8 characters.';
      if (!terms) next.terms = 'Please accept the terms to continue.';
    }
    if (showing === 'phone' && !/^[6-9]\d{9}$/.test(phone)) next.phone = 'Enter a 10-digit mobile number.';
    if (showing === 'code' && code.length < 6) next.code = 'Enter all 6 digits of the code.';
    return next;
  };

  const wobble = async () => {
    if (reduced) return;
    await Promise.all([
      animate(wx, [0, -11, 9, -6, 3, 0], { duration: 0.5 }),
      animate(wr, [0, -1.1, 0.9, -0.5, 0.25, 0], { duration: 0.5 }),
    ]);
  };

  const thump = () => {
    if (reduced) return;
    void animate(wy, [0, 5, -1.5, 0], { duration: 0.34, delay: 0.16 });
  };

  const submit = async (mode: 'normal' | 'force') => {
    if (busy.current || view !== 'form') return;
    busy.current = true;
    setBanner(null);
    if (mode === 'normal') {
      const found = validate();
      if (Object.keys(found).length) {
        setErrors(found);
        await wobble();
        busy.current = false;
        return;
      }
    }
    setErrors({});
    setPhase('loading');
    try {
      if (onSubmit) await onSubmit();
      else await sleep(1200);
    } catch {
      if (!alive.current) return;
      setPhase('idle');
      setStamp('rejected');
      setBanner(
        showing === 'code'
          ? 'That code did not match. Check it and try again.'
          : 'Those details did not work. Check them and try again.'
      );
      thump();
      await wobble();
      await sleep(reduced ? 1600 : 1500);
      if (!alive.current) return;
      setStamp(null);
      busy.current = false;
      return;
    }
    if (!alive.current) return;

    if (finalOnThisScreen) {
      await playSuccess();
    } else {
      setStamp('sent');
      setPhase('stamp');
      thump();
      await sleep(reduced ? 450 : 950);
      if (!alive.current) return;
      setStamp(null);
      setPhase('idle');
      if (showing === 'phone') {
        setPhoneStep('code');
        setCode('');
      } else goTo('code');
    }
    busy.current = false;
  };

  const playSuccess = async () => {
    setStamp('signed');
    setPhase('stamp');
    thump();
    if (reduced) {
      await sleep(550);
      if (!alive.current) return;
      setStamp(null);
      setPhase('idle');
      setView('done');
      return;
    }
    await sleep(1250);
    if (!alive.current) return;
    const root = rootRef.current;
    const sheet = sheetRef.current;
    if (!root || !sheet) {
      setStamp(null);
      setPhase('idle');
      setView('done');
      return;
    }
    const r = sheet.getBoundingClientRect();
    const b = root.getBoundingClientRect();
    setFold({
      rect: { left: r.left - b.left, top: r.top - b.top, width: r.width, height: r.height },
      stage: { width: b.width, height: b.height },
    });
    foldT.set(0);
    fly.set(0);
    setSheetHidden(true);
    setPhase('folding');
    await animate(foldT, 1, { duration: 2.4, ease: 'linear' });
    if (!alive.current) return;
    await animate(fly, 1, { duration: 1.5, ease: [0.5, 0, 0.9, 0.7] });
    if (!alive.current) return;
    setFold(null);
    setStamp(null);
    setSheetHidden(false);
    setPhase('idle');
    setView('done');
  };

  useEffect(() => {
    submitRef.current = submit;
  });

  // The lab can poke any variant that listens: simulate a submit that skips field validation.
  useEffect(() => {
    const onTrigger = (e: Event) => {
      const id = (e as CustomEvent<{ id?: string }>).detail?.id;
      if (id && id !== 'v5') return;
      e.preventDefault();
      void submitRef.current('force');
    };
    window.addEventListener('login-lab:trigger', onTrigger);
    return () => window.removeEventListener('login-lab:trigger', onTrigger);
  }, []);

  const onFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit('normal');
  };

  const backToStart = () => {
    busy.current = false;
    setView('form');
    setSheetHidden(false);
    setPassword('');
    setCode('');
    goTo('signin');
  };

  const status =
    phase === 'loading' ? 'Checking your details' : stamp === 'signed' ? 'Signed in' : stamp === 'sent' ? 'Code sent' : banner ?? '';

  const sheetKey = view === 'done' ? 'done' : `${screen}-${phoneStep}`;
  const loading = phase === 'loading';
  const locked = phase !== 'idle';
  const fieldLocked = locked ? { disabled: true } : {};

  const maskedEmail = EMAIL_RE.test(email.trim())
    ? email.trim().replace(/^(.{1,2})[^@]*(@.*)$/, '$1•••$2')
    : 'your email address';
  const maskedPhone = phone.length === 10 ? `+91 ${phone.slice(0, 2)}••• ••${phone.slice(8)}` : 'your phone';

  return (
    <div
      ref={rootRef}
      className="v5-root"
      data-dark={dark}
      data-reduced={reduced}
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        light.follow(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2);
      }}
    >
      <div className="v5-grain" aria-hidden="true" />
      <Desk active={active} />
      <LightPool target={light} />
      <AmbientPlane active={active && phase === 'idle'} />

      <div className="v5-stage">
        <AnimatePresence mode="wait" initial={!reduced}>
          <motion.div
            key={sheetKey}
            className="v5-sheet-wrap"
            initial={reduced ? false : { y: -90, rotate: -3.5, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, rotate: 0, opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { y: 38, rotate: 2.5, opacity: 0, transition: { duration: 0.22, ease: 'easeIn' } }}
            transition={{ type: 'spring', stiffness: 130, damping: 15, mass: 0.9 }}
          >
            <span className="v5-under v5-under-a" aria-hidden="true" />
            <span className="v5-under v5-under-b" aria-hidden="true" />
            <motion.div
              ref={sheetRef}
              className="v5-sheet"
              style={{ x: wx, y: wy, rotate: wr, opacity: sheetHidden ? 0 : 1 }}
              aria-hidden={sheetHidden || undefined}
              data-hidden={sheetHidden}
            >
              <svg className="v5-sheet-clip" width="22" height="58" viewBox="0 0 26 64" fill="none" aria-hidden="true">
                <path d="M8 46 V12 a6 6 0 0 1 12 0 V50 a9 9 0 0 1 -18 0 V16" stroke="var(--v5-clip)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <header className="v5-head">
                <BrandMark />
                <div>
                  <b>Seznik A4</b>
                  <span>{view === 'done' ? 'DEMO · COMPLETE' : `FORM · ${copy.form}`}</span>
                </div>
              </header>

              {view === 'done' ? (
                <DoneBody reduced={reduced} onBack={backToStart} />
              ) : (
                <form className="v5-form" onSubmit={onFormSubmit} noValidate aria-label={copy.title}>
                  <h1>{copy.title}</h1>
                  <p className="v5-sub">
                    {showing === 'code'
                      ? screen === 'phone'
                        ? `We sent a 6-digit code to ${maskedPhone}.`
                        : `We sent a 6-digit code to ${maskedEmail}.`
                      : copy.sub}
                  </p>

                  {banner && (
                    <p className="v5-banner" role="alert">
                      {banner}
                    </p>
                  )}

                  {showing === 'signin' && (
                    <>
                      <button type="button" className="v5-google" onClick={() => void submit('force')} disabled={locked}>
                        <GoogleG />
                        <span>Continue with Google</span>
                      </button>
                      <div className="v5-or" aria-hidden="true">
                        <span>or with email</span>
                      </div>
                    </>
                  )}

                  {showing === 'signup' && (
                    <Field
                      id={`${uid}-name`}
                      label="Your name (optional)"
                      reduced={reduced}
                      inputProps={{
                        type: 'text',
                        value: name,
                        autoComplete: 'name',
                        placeholder: 'Asha Verma',
                        onChange: (e) => setName(e.target.value),
                        ...fieldLocked,
                      }}
                    />
                  )}

                  {(showing === 'signin' || showing === 'signup' || showing === 'forgot') && (
                    <Field
                      id={`${uid}-email`}
                      label="Email address"
                      error={errors.email}
                      reduced={reduced}
                      inputProps={{
                        type: 'email',
                        value: email,
                        autoComplete: 'email',
                        inputMode: 'email',
                        placeholder: 'name@example.com',
                        onChange: (e) => setEmail(e.target.value),
                        ...fieldLocked,
                      }}
                    />
                  )}

                  {(showing === 'signin' || showing === 'signup') && (
                    <>
                      <Field
                        id={`${uid}-pw`}
                        label="Password"
                        error={errors.password}
                        reduced={reduced}
                        aside={
                          showing === 'signin' ? (
                            <button type="button" className="v5-link v5-link-small" onClick={() => goTo('forgot')}>
                              Forgot password?
                            </button>
                          ) : undefined
                        }
                        trailing={
                          <button
                            type="button"
                            className="v5-eye"
                            aria-pressed={showPw}
                            aria-label={showPw ? 'Hide password' : 'Show password'}
                            onClick={() => setShowPw((v) => !v)}
                          >
                            <EyeIcon off={showPw} />
                          </button>
                        }
                        inputProps={{
                          type: showPw ? 'text' : 'password',
                          value: password,
                          autoComplete: showing === 'signin' ? 'current-password' : 'new-password',
                          placeholder: showing === 'signin' ? 'Your password' : 'At least 8 characters',
                          onChange: (e) => setPassword(e.target.value),
                          ...fieldLocked,
                        }}
                      />
                      {showing === 'signup' && <Strength password={password} />}
                    </>
                  )}

                  {showing === 'signup' && (
                    <div className="v5-terms" data-error={!!errors.terms}>
                      <label>
                        <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} disabled={locked} aria-describedby={errors.terms ? `${uid}-terms-err` : undefined} />
                        <span className="v5-box" aria-hidden="true">
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <motion.path d="M2.5 7.4 L5.6 10.4 L11.6 3.6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" initial={false} animate={{ pathLength: terms ? 1 : 0 }} transition={{ duration: reduced ? 0 : 0.25 }} />
                          </svg>
                        </span>
                        <span>
                          I agree to the <u>Terms</u> and the <u>Privacy Policy</u>.
                        </span>
                      </label>
                      {errors.terms && (
                        <p id={`${uid}-terms-err`} className="v5-err" role="alert">
                          {errors.terms}
                        </p>
                      )}
                    </div>
                  )}

                  {showing === 'phone' && (
                    <Field
                      id={`${uid}-phone`}
                      label="Mobile number"
                      error={errors.phone}
                      hint="Standard message rates may apply."
                      reduced={reduced}
                      trailing={undefined}
                      inputProps={{
                        type: 'tel',
                        value: phone,
                        autoComplete: 'tel-national',
                        inputMode: 'numeric',
                        maxLength: 10,
                        placeholder: '98765 43210',
                        className: 'v5-phone-input',
                        onChange: (e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)),
                        ...fieldLocked,
                      }}
                      aside={<span className="v5-cc">+91 · India</span>}
                    />
                  )}

                  {showing === 'code' && (
                    <>
                      <OtpBoxes value={code} onChange={setCode} error={errors.code} idBase={`${uid}-otp`} />
                      <Resend active={visible} />
                    </>
                  )}

                  <button type="submit" className="v5-primary" disabled={locked} aria-busy={loading}>
                    {loading ? 'Checking…' : copy.cta}
                  </button>
                  <Scribble running={loading} reduced={reduced} />

                  <nav className="v5-links" aria-label="Other ways to sign in">
                    {showing === 'signin' && (
                      <>
                        <button type="button" className="v5-link" onClick={() => goTo('phone')}>
                          Use my phone number
                        </button>
                        <button type="button" className="v5-link" onClick={() => goTo('signup')}>
                          New here? Create account
                        </button>
                      </>
                    )}
                    {showing === 'signup' && (
                      <button type="button" className="v5-link" onClick={() => goTo('signin')}>
                        Already have an account? Sign in
                      </button>
                    )}
                    {showing === 'forgot' && (
                      <button type="button" className="v5-link" onClick={() => goTo('signin')}>
                        Back to sign in
                      </button>
                    )}
                    {showing === 'phone' && (
                      <button type="button" className="v5-link" onClick={() => goTo('signin')}>
                        Use email instead
                      </button>
                    )}
                    {showing === 'code' && (
                      <button
                        type="button"
                        className="v5-link"
                        onClick={() => (screen === 'phone' ? setPhoneStep('number') : goTo(screen === 'code' ? 'signin' : 'signup'))}
                      >
                        {screen === 'phone' ? 'Change number' : 'Use a different email'}
                      </button>
                    )}
                  </nav>
                  <p className="v5-foot">Design lab mock-up. Nothing is sent anywhere.</p>
                </form>
              )}

              {stamp && <Stamp kind={stamp} reduced={reduced} />}
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {fold && <FoldScene rect={fold.rect} stage={fold.stage} t={foldT} fly={fly} />}
      <div className="v5-sr" role="status" aria-live="polite">
        {status}
      </div>
    </div>
  );
}

function DoneBody({ reduced, onBack }: { reduced: boolean; onBack: () => void }) {
  return (
    <div className="v5-done">
      <div className="v5-done-ring" aria-hidden="true">
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
          <motion.circle cx="32" cy="32" r="29" stroke="var(--v5-green)" strokeWidth="3.5" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: 'easeOut' }} />
          <motion.path d="M19 33 L28 42 L45 23" stroke="var(--v5-green)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.5, ease: 'easeOut' }} />
        </svg>
      </div>
      <h1>You are in</h1>
      <p className="v5-sub">That was the demo. In the app this takes you to Home, with your documents and designs where you left them.</p>
      <button type="button" className="v5-primary" onClick={onBack}>
        Play it again
      </button>
    </div>
  );
}
