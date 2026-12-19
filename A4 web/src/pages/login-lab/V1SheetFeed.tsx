/**
 * V1 "Sheet Feed": a Seznik printer sits at the bottom of the screen and prints the sign-in sheet out
 * of its slot. Fields ink in line by line, focus draws a pen underline, errors jam the paper, loading
 * pulls the sheet back while the head scans, and success stamps the page, sends it away and feeds the next.
 *
 * Phone port: sheet feed = Reanimated translateY + a clip View at the slot; ink-in = a paper-coloured
 * cover View with translateX; scan + stamp = SVG/Skia. Nothing here depends on CSS filters or blend modes.
 */
import { AnimatePresence, motion, useAnimate, useMotionValue, useSpring, useTransform, type MotionValue } from 'motion/react';
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { DocArt } from '~/components/scenes/DocArt';

import type { LoginScreen, LoginVariantProps } from './shared';
import { EyeIcon, GoogleG, STRENGTH_LABEL, useCountdown, useLoginForm, useOtp, usePageVisible, type FieldName } from './v14-form';
import './v1.css';

const FEED_MS = 1.7;
const INK_BASE = 0.75;
const LABEL: Record<LoginScreen, string> = { signin: 'SIGN IN', signup: 'SIGN UP', code: 'VERIFY', forgot: 'RESET', phone: 'PHONE' };

/** Zig-zag tear edge across the top of the sheet. */
const TEAR = (() => {
  let d = 'M0 8 L0 4';
  for (let i = 0; i < 44; i++) d += ` L${i * 10 + 5} 0 L${i * 10 + 10} 4`;
  return `${d} L440 8 Z`;
})();

type Vars = CSSProperties & Record<`--${string}`, string | number>;

export default function V1SheetFeed({ dark, reducedMotion: reduced, screen, onScreenChange, onSubmit }: LoginVariantProps) {
  const uid = useId().replace(/:/g, '');
  const rootRef = useRef<HTMLDivElement>(null);
  const visible = usePageVisible();
  const f = useLoginForm({ screen, onScreenChange, onSubmit, successMs: 2700 });
  const { status, error } = f;
  const countdown = useCountdown(f.showsCode, 30);

  // Success choreography: stamp lands, the page leaves upward, a fresh sheet peeks and feeds back in.
  const [leaving, setLeaving] = useState(false);
  const [peek, setPeek] = useState(false);
  useEffect(() => {
    if (status !== 'success') {
      setLeaving(false);
      return;
    }
    if (reduced) return;
    const t = window.setTimeout(() => setLeaving(true), 1300);
    return () => window.clearTimeout(t);
  }, [status, reduced]);
  useEffect(() => {
    if (leaving) {
      setPeek(true);
      return;
    }
    const t = window.setTimeout(() => setPeek(false), 700);
    return () => window.clearTimeout(t);
  }, [leaving]);

  // Pointer parallax for the side documents (mouse only).
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 60, damping: 18 });
  const smy = useSpring(my, { stiffness: 60, damping: 18 });

  // Jam shake whenever a new error appears.
  const [shakeRef, animateShake] = useAnimate<HTMLDivElement>();
  useEffect(() => {
    if (!f.errNonce) return;
    if (!reduced && shakeRef.current) {
      void animateShake(shakeRef.current, { x: [0, -11, 9, -7, 5, -2, 0], rotate: [0, -0.9, 0.7, -0.5, 0.3, 0, 0] }, { duration: 0.55, ease: 'easeOut' });
    }
    const first = rootRef.current?.querySelector<HTMLElement>(`[data-field="${error?.field ?? ''}"]`) ?? rootRef.current?.querySelector<HTMLElement>('.v1-otp input');
    if (error?.field !== 'form') first?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.errNonce]);

  const sheetKey = `${screen}-${f.phoneStep}`;
  const led = error ? '#ff5a3c' : status === 'loading' ? '#ffb04a' : '#00e066';

  return (
    <div
      ref={rootRef}
      className="v1"
      data-dark={dark}
      data-reduced={reduced}
      data-paused={!visible}
      data-status={status}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}>
      <Backdrop mx={smx} my={smy} reduced={reduced} />

      <div className="v1-inner">
        <div className="v1-feed">
          <AnimatePresence mode="wait" custom={leaving ? 'success' : 'swap'} initial>
            {!leaving ? (
              <motion.section
                key={sheetKey}
                className="v1-sheet"
                data-error={!!error}
                aria-label={f.copy.title}
                custom={leaving ? 'success' : 'swap'}
                initial={reduced ? false : { y: '100%', x: 0 }}
                animate={
                  reduced
                    ? { y: 0 }
                    : {
                        y: ['100%', '84%', '80%', '52%', '47%', '21%', '16%', '3%', '0%'],
                        x: [0, 1.6, -1.2, 1.4, -1.6, 1.2, -1, 0.5, 0],
                        transition: { duration: FEED_MS, times: [0, 0.14, 0.2, 0.4, 0.46, 0.66, 0.72, 0.9, 1], ease: ['easeOut', 'linear', 'easeOut', 'linear', 'easeOut', 'linear', 'easeOut', 'easeOut'] },
                      }
                }
                exit={reduced ? undefined : { y: '-125%', rotate: 1.4, transition: { duration: leaving ? 0.75 : 0.5, ease: [0.55, 0, 0.8, 0.2] } }}>
                <motion.div className="v1-sheet-in" animate={reduced ? undefined : { y: status === 'loading' ? 22 : 0 }} transition={{ type: 'spring', stiffness: 220, damping: 22 }}>
                  <div ref={shakeRef} className="v1-shake">
                    <SheetBody f={f} uid={uid} screen={screen} reduced={reduced} countdown={countdown} onScreenChange={onScreenChange} />
                  </div>
                </motion.div>
              </motion.section>
            ) : null}
          </AnimatePresence>
          {peek ? (
            <motion.div className="v1-peek" aria-hidden initial={{ y: 30 }} animate={{ y: 0 }} transition={{ delay: 0.85, duration: 0.5, ease: [0.3, 0, 0.2, 1] }} />
          ) : null}
        </div>
        <Printer uid={uid} led={led} reduced={reduced} status={status} />
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- sheet contents */

type Form = ReturnType<typeof useLoginForm>;

function SheetBody({ f, uid, screen, reduced, countdown, onScreenChange }: { f: Form; uid: string; screen: LoginScreen; reduced: boolean; countdown: { left: number; restart: () => void }; onScreenChange?: (s: LoginScreen) => void }) {
  const { values, set, error, status, copy } = f;
  const busy = status === 'loading';
  const otp = useOtp(values.code, (v) => set('code', v));
  let n = 0;
  const next = () => n++;
  const errFor = (name: FieldName) => (error?.field === name ? error.msg : '');
  const mmss = `0:${String(countdown.left).padStart(2, '0')}`;
  const link = (to: LoginScreen) => (e: { preventDefault: () => void }) => {
    e.preventDefault();
    onScreenChange?.(to);
  };

  const field = (name: FieldName, label: string, input: ReactNode, opt?: { note?: ReactNode; end?: ReactNode }) => (
    <Ink i={next()} reduced={reduced}>
      <div className="v1-field" data-invalid={!!errFor(name)}>
        <label htmlFor={`${uid}-${name}`} className="v1-label">
          {label}
        </label>
        <div className="v1-line">
          {input}
          {opt?.end}
          <span className="v1-pen" aria-hidden />
        </div>
        {opt?.note}
      </div>
    </Ink>
  );

  const msg = error ? (
    <p className="v1-error" role="alert" id={`${uid}-err`}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
        <path d="M12 7v6M12 17h.01" />
        <circle cx="12" cy="12" r="10" />
      </svg>
      {error.msg}
    </p>
  ) : (
    <p className="v1-error v1-sr" role="alert" />
  );

  const cta = (
    <Ink i={next()} reduced={reduced}>
      <button type="submit" className="v1-btn" disabled={busy} data-busy={busy}>
        <span className="v1-btn-label">{busy ? copy.loading : copy.cta}</span>
        {busy ? (
          <span className="v1-btn-dots" aria-hidden>
            <i />
            <i />
            <i />
          </span>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        )}
      </button>
    </Ink>
  );

  const emailField = field(
    'email',
    'Email',
    <input id={`${uid}-email`} data-field="email" className="v1-input" type="email" inputMode="email" autoComplete="email" placeholder="you@shop.in" value={values.email} onChange={(e) => set('email', e.target.value)} aria-invalid={!!errFor('email')} aria-describedby={`${uid}-err`} />
  );

  const otpBlock = (
    <>
      <Ink i={next()} reduced={reduced}>
        <div className="v1-otp" role="group" aria-label="6-digit code" data-invalid={error?.field === 'code'}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <input key={i} data-field={i === 0 ? 'code' : undefined} className="v1-cell" data-filled={!!values.code[i]} {...otp.bind(i)} aria-invalid={error?.field === 'code'} aria-describedby={`${uid}-err`} />
          ))}
        </div>
      </Ink>
      <Ink i={next()} reduced={reduced}>
        <p className="v1-resend">
          {countdown.left > 0 ? (
            <>
              Resend code in <b>{mmss}</b>
            </>
          ) : (
            <button type="button" className="v1-link" onClick={countdown.restart}>
              Resend code
            </button>
          )}
        </p>
      </Ink>
    </>
  );

  return (
    <form
      className="v1-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void f.submit();
      }}>
      <SheetChrome screen={screen} />
      <span className="v1-scan once" aria-hidden />
      {busy ? <span className="v1-scan loop" aria-hidden /> : null}
      <div className="v1-content" data-dim={status === 'success'} aria-busy={busy}>
        <Ink i={next()} reduced={reduced}>
          <p className="v1-kicker">{LABEL[screen]}</p>
          <h1 className="v1-title">{copy.title}</h1>
          <p className="v1-sub">{copy.sub}</p>
        </Ink>

        {screen === 'signin' ? (
          <>
            {emailField}
            {field(
              'password',
              'Password',
              <input id={`${uid}-password`} data-field="password" className="v1-input" type={f.showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" value={values.password} onChange={(e) => set('password', e.target.value)} aria-invalid={!!errFor('password')} aria-describedby={`${uid}-err`} />,
              {
                end: (
                  <button type="button" className="v1-eye" onClick={() => f.setShowPw(!f.showPw)} aria-label={f.showPw ? 'Hide password' : 'Show password'} aria-pressed={f.showPw}>
                    <EyeIcon off={f.showPw} />
                  </button>
                ),
              }
            )}
            <Ink i={next()} reduced={reduced}>
              <div className="v1-row-end">
                <a href="#forgot" className="v1-link" onClick={link('forgot')}>
                  Forgot password?
                </a>
              </div>
            </Ink>
            {msg}
            {cta}
            <Ink i={next()} reduced={reduced}>
              <div className="v1-or">
                <span>or</span>
              </div>
              <button type="button" className="v1-btn ghost" onClick={() => undefined}>
                <GoogleG /> Continue with Google
              </button>
              <button type="button" className="v1-btn plain" onClick={() => onScreenChange?.('phone')}>
                Use my phone number
              </button>
            </Ink>
            <Ink i={next()} reduced={reduced}>
              <p className="v1-foot">
                New to Seznik A4?{' '}
                <a href="#signup" className="v1-link" onClick={link('signup')}>
                  Create account
                </a>
              </p>
            </Ink>
          </>
        ) : null}

        {screen === 'signup' ? (
          <>
            {field('name', 'Name (optional)', <input id={`${uid}-name`} data-field="name" className="v1-input" type="text" autoComplete="name" placeholder="Your name or shop" value={values.name} onChange={(e) => set('name', e.target.value)} />)}
            {emailField}
            {field(
              'password',
              'Password',
              <input id={`${uid}-password`} data-field="password" className="v1-input" type={f.showPw ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 8 characters" value={values.password} onChange={(e) => set('password', e.target.value)} aria-invalid={!!errFor('password')} aria-describedby={`${uid}-err`} />,
              {
                end: (
                  <button type="button" className="v1-eye" onClick={() => f.setShowPw(!f.showPw)} aria-label={f.showPw ? 'Hide password' : 'Show password'} aria-pressed={f.showPw}>
                    <EyeIcon off={f.showPw} />
                  </button>
                ),
                note: (
                  <div className="v1-meter" data-s={f.strength} aria-live="polite">
                    <span aria-hidden>
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                    <em>{values.password ? `${STRENGTH_LABEL[f.strength]} password` : 'Strength shows here'}</em>
                  </div>
                ),
              }
            )}
            {msg}
            <Ink i={next()} reduced={reduced}>
              <p className="v1-terms">
                By creating an account you agree to the{' '}
                <a href="#terms" className="v1-link" onClick={(e) => e.preventDefault()}>
                  Terms
                </a>{' '}
                and{' '}
                <a href="#privacy" className="v1-link" onClick={(e) => e.preventDefault()}>
                  Privacy Policy
                </a>
                .
              </p>
            </Ink>
            {cta}
            <Ink i={next()} reduced={reduced}>
              <p className="v1-foot">
                Already have an account?{' '}
                <a href="#signin" className="v1-link" onClick={link('signin')}>
                  Sign in
                </a>
              </p>
            </Ink>
          </>
        ) : null}

        {screen === 'forgot' ? (
          <>
            {emailField}
            {msg}
            {cta}
            <Ink i={next()} reduced={reduced}>
              <p className="v1-foot">
                <a href="#signin" className="v1-link" onClick={link('signin')}>
                  Back to sign in
                </a>
              </p>
            </Ink>
          </>
        ) : null}

        {screen === 'code' ? (
          <>
            {otpBlock}
            {msg}
            {cta}
            <Ink i={next()} reduced={reduced}>
              <p className="v1-foot">
                <a href="#signin" className="v1-link" onClick={link('signin')}>
                  Use a different email
                </a>
              </p>
            </Ink>
          </>
        ) : null}

        {screen === 'phone' ? (
          <>
            {f.phoneStep === 0
              ? field(
                  'phone',
                  'Mobile number',
                  <>
                    <span className="v1-prefix" aria-hidden>
                      +91
                    </span>
                    <input id={`${uid}-phone`} data-field="phone" className="v1-input" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="98765 43210" value={values.phone} onChange={(e) => set('phone', e.target.value)} aria-invalid={!!errFor('phone')} aria-describedby={`${uid}-err`} aria-label="Mobile number, country code +91" />
                  </>
                )
              : otpBlock}
            {msg}
            {cta}
            <Ink i={next()} reduced={reduced}>
              <p className="v1-foot">
                <a href="#signin" className="v1-link" onClick={link('signin')}>
                  Use email instead
                </a>
              </p>
            </Ink>
          </>
        ) : null}
      </div>

      {error ? <Crease /> : null}
      {status === 'success' ? <Stamp reduced={reduced} label={screen === 'signin' ? 'SIGNED IN' : screen === 'signup' ? 'ACCOUNT MADE' : screen === 'forgot' ? 'CODE SENT' : 'VERIFIED'} /> : null}
    </form>
  );
}

/** One printed row: a paper-coloured cover slides away left to right with a hot leading edge. */
function Ink({ i, children, reduced }: { i: number; children: ReactNode; reduced: boolean }) {
  const delay = INK_BASE + i * 0.085;
  return (
    <div className="v1-ink" style={{ '--d': `${delay}s` } as Vars}>
      <div className="v1-ink-in">{children}</div>
      {reduced ? null : <motion.span className="v1-cover" aria-hidden initial={{ x: '0%' }} animate={{ x: '103%' }} transition={{ delay, duration: 0.5, ease: [0.55, 0, 0.2, 1] }} />}
    </div>
  );
}

function SheetChrome({ screen }: { screen: LoginScreen }) {
  return (
    <>
      <svg className="v1-tear" viewBox="0 0 440 8" preserveAspectRatio="none" aria-hidden>
        <path d={TEAR} />
      </svg>
      <span className="v1-holes l" aria-hidden />
      <span className="v1-holes r" aria-hidden />
      <span className="v1-crop tl" aria-hidden />
      <span className="v1-crop tr" aria-hidden />
      <header className="v1-head" aria-hidden>
        <svg width="26" height="26" viewBox="0 0 336 336">
          <path fill="#00B451" d="M68.34 0.08C30.58 0.08 -0.04 30.70 -0.04 68.47L-0.04 267.53C-0.04 305.30 30.58 335.91 68.34 335.91L267.41 335.91C305.17 335.91 335.79 305.30 335.79 267.53L335.79 68.47C335.79 30.70 305.17 0.08 267.41 0.08 Z" />
          <path fill="#fff" d="M242.99 197.23C235.52 189.13 226.95 181.86 218.92 174.32C208.48 164.52 198.04 154.72 187.61 144.92C177.94 135.84 168.26 126.76 158.59 117.68C154.54 113.88 150.49 110.08 146.44 106.27L253.99 106.27L253.99 54.08L253.72 54.08L145.96 54.08L127.02 54.08C111.93 54.08 98.03 61.61 89.85 74.23C81.62 86.93 80.37 102.68 86.50 116.37C88.79 121.47 92.45 125.92 96.67 130.36L202.50 229.73L79.49 229.73L79.49 230.31L79.49 281.93L205.24 281.93C222.16 281.93 237.91 273.60 247.37 259.66C256.92 245.59 258.90 227.88 252.68 212.28C250.44 206.65 247.09 201.66 242.99 197.23" />
        </svg>
        <b>seznik</b>
        <span>A4 · {LABEL[screen]}</span>
      </header>
    </>
  );
}

/** Folded red corner and crease across the page: the "paper jam" look. */
function Crease() {
  return (
    <motion.div className="v1-crease" aria-hidden initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 20 }}>
      <svg viewBox="0 0 64 64">
        <path d="M0 0 H64 V64 Z" fill="rgba(201,61,38,0.14)" />
        <path d="M6 4 L60 58" stroke="#c93d26" strokeWidth="1.6" strokeDasharray="3 3" fill="none" />
        <path d="M24 0 L64 40 L64 22 Z" fill="#e0e3e1" opacity="0.92" />
      </svg>
    </motion.div>
  );
}

/** The green ink stamp that lands on success. */
function Stamp({ reduced, label }: { reduced: boolean; label: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <div className="v1-stamp-wrap" aria-hidden>
      {reduced ? null : (
        <motion.span className="v1-shock" initial={{ scale: 0.4, opacity: 0.7 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ delay: 0.12, duration: 0.7, ease: 'easeOut' }} />
      )}
      <motion.div
        className="v1-stamp"
        initial={reduced ? false : { scale: 2.6, opacity: 0, rotate: -26 }}
        animate={{ scale: 1, opacity: 1, rotate: -9 }}
        transition={{ type: 'spring', stiffness: 520, damping: 17, mass: 0.8 }}>
        <svg viewBox="0 0 200 200">
          <defs>
            <path id={`ring-${id}`} d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" />
          </defs>
          <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" strokeWidth="5" />
          <circle cx="100" cy="100" r="62" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="2 5" />
          <text fontSize="15" fontWeight="800" letterSpacing="3.2" fill="currentColor">
            <textPath href={`#ring-${id}`} startOffset="0">
              {`${label} · SEZNIK A4 · ${label} · SEZNIK A4 · `}
            </textPath>
          </text>
          <motion.path d="M66 104 L91 129 L138 76" fill="none" stroke="currentColor" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.15, duration: 0.35, ease: 'easeOut' }} />
        </svg>
      </motion.div>
      {reduced
        ? null
        : [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
            const a = (k / 8) * Math.PI * 2 + 0.3;
            return <motion.i key={k} className="v1-splat" initial={{ x: 0, y: 0, scale: 0, opacity: 0.9 }} animate={{ x: Math.cos(a) * 112, y: Math.sin(a) * 112, scale: [0, 1, 0.4], opacity: [0.9, 0.9, 0] }} transition={{ delay: 0.1, duration: 0.6, ease: 'easeOut' }} />;
          })}
    </div>
  );
}

/* ----------------------------------------------------------------- scene */

function Printer({ uid, led, reduced, status }: { uid: string; led: string; reduced: boolean; status: string }) {
  return (
    <div className="v1-printer" data-hot={status === 'loading'}>
      <svg viewBox="0 0 640 150" aria-hidden>
        <defs>
          <linearGradient id={`b-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#434e48" />
            <stop offset="0.55" stopColor="#1c2420" />
            <stop offset="1" stopColor="#0d1210" />
          </linearGradient>
          <linearGradient id={`h-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ff8a5c" stopOpacity="0" />
            <stop offset="0.2" stopColor="#ffb07a" />
            <stop offset="0.5" stopColor="#fff1c7" />
            <stop offset="0.8" stopColor="#ffb07a" />
            <stop offset="1" stopColor="#ff8a5c" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx="320" cy="144" rx="290" ry="8" fill="#000" opacity="0.28" />
        <rect x="10" y="38" width="620" height="98" rx="30" fill={`url(#b-${uid})`} />
        <rect x="10" y="38" width="620" height="22" rx="11" fill="#566159" />
        <rect x="10" y="38" width="620" height="3" rx="1.5" fill="#fff" opacity="0.18" />
        <rect x="30" y="22" width="580" height="26" rx="13" fill="#2b3430" />
        <rect x="36" y="27" width="568" height="12" rx="6" fill="#050807" />
        <rect className="v1-heat" x="46" y="30" width="548" height="6" rx="3" fill={`url(#h-${uid})`} />
        <rect x="10" y="118" width="620" height="5" fill="#00b451" opacity="0.95" />
        <text x="62" y="96" fontSize="26" fontWeight="900" letterSpacing="-0.6" fill="#d9f1e3" fontFamily="Switzer, Inter, sans-serif">
          seznik
        </text>
        <text x="64" y="112" fontSize="9.5" fontWeight="700" letterSpacing="2.4" fill="#7e8d85" fontFamily="Switzer, Inter, sans-serif">
          A4 THERMAL PRINTER
        </text>
        <rect x="470" y="78" width="96" height="22" rx="11" fill="#2a332e" />
        <circle className="v1-led" cx="585" cy="89" r="6" fill={led} style={{ color: led }} />
        <circle cx="494" cy="89" r="4.5" fill="#3d4a43" />
        <circle cx="514" cy="89" r="4.5" fill="#3d4a43" />
        <circle cx="534" cy="89" r="4.5" fill="#00b451" opacity="0.9" />
      </svg>
      {reduced ? null : <Dust />}
    </div>
  );
}

const SPECKS = Array.from({ length: 14 }, (_, i) => ({ x: 8 + ((i * 53) % 84), d: (i * 0.37) % 4.2, s: 2 + (i % 3), life: 3.4 + (i % 4) * 0.7, drift: ((i * 29) % 40) - 20 }));
function Dust() {
  return (
    <div className="v1-dust" aria-hidden>
      {SPECKS.map((s, i) => (
        <i key={i} style={{ left: `${s.x}%`, width: s.s, height: s.s, animationDelay: `${s.d}s`, animationDuration: `${s.life}s`, '--dx': `${s.drift}px` } as Vars} />
      ))}
    </div>
  );
}

function Doc({ mx, my, depth, className, children }: { mx: MotionValue<number>; my: MotionValue<number>; depth: number; className: string; children: ReactNode }) {
  const x = useTransform(mx, (v) => v * depth);
  const y = useTransform(my, (v) => v * depth * 0.7);
  return (
    <motion.div className={`v1-doc ${className}`} style={{ x, y }} aria-hidden>
      <div className="v1-doc-in">{children}</div>
    </motion.div>
  );
}

function Backdrop({ mx, my, reduced }: { mx: MotionValue<number>; my: MotionValue<number>; reduced: boolean }) {
  void reduced;
  return (
    <div className="v1-bg" aria-hidden>
      <div className="v1-glow" />
      <svg className="v1-ruler" width="100%" height="100%" aria-hidden>
        <defs>
          <pattern id="v1-mm" width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M12 0H0V12" fill="none" stroke="currentColor" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#v1-mm)" />
      </svg>
      <Doc mx={mx} my={my} depth={-26} className="d1">
        <svg viewBox="0 0 300 424">
          <rect width="300" height="424" rx="8" fill="#fff" />
          <DocArt kind="invoice" />
        </svg>
        <span className="v1-doc-tag">Bill</span>
      </Doc>
      <Doc mx={mx} my={my} depth={20} className="d2">
        <svg viewBox="0 0 300 424">
          <rect width="300" height="424" rx="8" fill="#fff" />
          <DocArt kind="label" />
        </svg>
        <span className="v1-doc-tag">Label</span>
      </Doc>
      <Doc mx={mx} my={my} depth={-18} className="d3">
        <svg viewBox="0 0 320 200">
          <rect width="320" height="200" rx="14" fill="#fff" />
          <rect x="0" y="0" width="320" height="46" rx="14" fill="#00b451" />
          <rect x="0" y="30" width="320" height="16" fill="#00b451" />
          <text x="20" y="31" fill="#fff" fontSize="17" fontWeight="800" fontFamily="Switzer, Inter, sans-serif">
            ID CARD
          </text>
          <rect x="20" y="66" width="76" height="92" rx="8" fill="#d9f1e3" />
          <circle cx="58" cy="100" r="17" fill="#8fd1ac" />
          <path d="M26 158c0-20 14-30 32-30s32 10 32 30z" fill="#8fd1ac" />
          <rect x="116" y="70" width="150" height="12" rx="6" fill="#141b18" opacity="0.8" />
          <rect x="116" y="94" width="110" height="9" rx="4.5" fill="#141b18" opacity="0.25" />
          <rect x="116" y="112" width="130" height="9" rx="4.5" fill="#141b18" opacity="0.25" />
          <rect x="116" y="138" width="80" height="20" rx="4" fill="none" stroke="#141b18" strokeWidth="1.4" strokeDasharray="3 3" opacity="0.5" />
        </svg>
        <span className="v1-doc-tag">ID</span>
      </Doc>
      <Doc mx={mx} my={my} depth={24} className="d4">
        <svg viewBox="0 0 300 424">
          <rect width="300" height="424" rx="8" fill="#fff" />
          <DocArt kind="worksheet" />
        </svg>
        <span className="v1-doc-tag">Worksheet</span>
      </Doc>
    </div>
  );
}
