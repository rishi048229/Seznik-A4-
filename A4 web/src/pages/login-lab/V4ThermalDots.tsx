/**
 * V4 "Thermal Dots": a dot-matrix field prints the Seznik wordmark and an A4 sheet; the form is a printed,
 * perforated panel on top. Dots react to the pointer, ripple from the focused field, scatter red on error,
 * scan while loading, and on success burst into a check and then the app logo.
 * The canvas engine lives in v4-engine.ts. Dark first, with a black-on-paper light theme.
 *
 * Phone port: Skia canvas for the dot field (same engine maths), the panel is plain Views.
 */
import { motion, useAnimate } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import type { LoginScreen, LoginVariantProps } from './shared';
import { createEngine, type V4Engine } from './v4-engine';
import { plotText } from './v4-font';
import { EyeIcon, GoogleG, STRENGTH_LABEL, useCountdown, useLoginForm, useOtp, usePageVisible, type FieldName } from './v14-form';
import './v4.css';

const NAME: Record<LoginScreen, string> = { signin: 'SIGN IN', signup: 'SIGN UP', code: 'VERIFY', forgot: 'RESET', phone: 'PHONE' };

export default function V4ThermalDots({ dark, reducedMotion: reduced, screen, onScreenChange, onSubmit }: LoginVariantProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const engRef = useRef<V4Engine | null>(null);
  const visible = usePageVisible();
  const f = useLoginForm({ screen, onScreenChange, onSubmit, successMs: 3700 });
  const { status, error } = f;
  const countdown = useCountdown(f.showsCode, 30);
  const [typed, setTyped] = useState<{ text: string; field: string } | null>(null);
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const firstPrint = useRef(true);
  useEffect(() => {
    const id = window.setTimeout(() => (firstPrint.current = false), 2200);
    return () => window.clearTimeout(id);
  }, []);

  // Engine lifecycle.
  useEffect(() => {
    const eng = createEngine(canvasRef.current!, { dark, reduced });
    engRef.current = eng;
    return () => {
      eng.destroy();
      engRef.current = null;
    };
    // The engine is created once per mount; theme changes go through setDark below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);
  useEffect(() => engRef.current?.setDark(dark), [dark]);
  useEffect(() => engRef.current?.setPaused(!visible), [visible]);

  // Tell the engine where the panel is (it centres the A4 sheet behind it).
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const root = rootRef.current;
    if (!panel || !root) return;
    const measure = () => {
      const a = panel.getBoundingClientRect();
      const b = root.getBoundingClientRect();
      engRef.current?.setLayout({ panel: { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height } });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(panel);
    ro.observe(root);
    return () => ro.disconnect();
  }, [reduced]);

  // Status to engine.
  useEffect(() => engRef.current?.setLoading(status === 'loading'), [status]);
  useEffect(() => {
    const eng = engRef.current;
    const panel = panelRef.current;
    const root = rootRef.current;
    if (!eng || !panel || !root) return;
    if (status === 'success') {
      const a = panel.getBoundingClientRect();
      const b = root.getBoundingClientRect();
      eng.success(a.left - b.left + a.width / 2, a.top - b.top + a.height / 2, a.width);
    } else eng.successEnd();
  }, [status]);
  useEffect(() => {
    if (!f.errNonce) return;
    engRef.current?.error();
    if (!reduced && scope.current) void animate(scope.current, { x: [0, -9, 8, -6, 4, -2, 0] }, { duration: 0.5, ease: 'easeOut' });
    const el = rootRef.current?.querySelector<HTMLElement>(`[data-field="${error?.field ?? ''}"]`) ?? rootRef.current?.querySelector<HTMLElement>('.v4-cell');
    if (error?.field !== 'form') el?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.errNonce]);
  // A new screen "prints" a ripple from the panel centre.
  useEffect(() => {
    const panel = panelRef.current;
    const root = rootRef.current;
    if (!panel || !root) return;
    const a = panel.getBoundingClientRect();
    const b = root.getBoundingClientRect();
    const id = window.setTimeout(() => engRef.current?.ripple(a.left - b.left + a.width / 2, a.top - b.top + 120, 1), 80);
    return () => window.clearTimeout(id);
  }, [screen, f.phoneStep]);

  const rel = (el: Element) => {
    const a = el.getBoundingClientRect();
    const b = rootRef.current!.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  };

  // Never set React state synchronously from focus/input handlers on controlled inputs: React can restore the
  // stale value in the same event. Defer to the next task.
  const showTyped = (t: HTMLInputElement) => {
    const text = t.type === 'password' ? '*'.repeat(t.value.length) : t.value;
    window.setTimeout(() => setTyped({ text, field: t.id }), 0);
  };
  const onTyped = (t: HTMLInputElement) => {
    const r = rel(t);
    engRef.current?.ripple(r.x + Math.min(r.w - 4, 14 + t.value.length * 9.6), r.y + r.h / 2, 0.45);
    showTyped(t);
  };

  const tapeText = status === 'loading' ? 'PRINTING...' : status === 'success' ? 'PRINTED OK' : error ? 'JAM: CHECK ENTRY' : typed?.text ? `> ${typed.text}` : 'READY';
  const tapeTone = status === 'loading' ? 'busy' : status === 'success' ? 'ok' : error ? 'err' : 'idle';

  return (
    <div
      ref={rootRef}
      className="v4"
      data-dark={dark}
      data-reduced={reduced}
      data-paused={!visible}
      data-status={status}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const b = e.currentTarget.getBoundingClientRect();
        engRef.current?.setPointer(e.clientX - b.left, e.clientY - b.top);
      }}
      onPointerLeave={() => engRef.current?.setPointer(null)}>
      <canvas ref={canvasRef} className="v4-canvas" aria-hidden />
      <div className="v4-layout">
        <motion.div
          ref={panelRef}
          className="v4-panel"
          data-error={!!error}
          animate={{ opacity: status === 'success' ? 0 : 1, scale: status === 'success' ? 0.97 : 1 }}
          transition={status === 'success' ? { delay: reduced ? 0 : 0.12, duration: reduced ? 0 : 0.3 } : { duration: reduced ? 0 : 0.45, ease: 'easeOut' }}
          onFocusCapture={(e) => {
            const t = e.target;
            if (!(t instanceof HTMLInputElement)) return;
            const r = rel(t);
            engRef.current?.ripple(r.x + Math.min(r.w, 48), r.y + r.h / 2, 1);
            showTyped(t);
          }}>
          <span className="v4-holes l" aria-hidden />
          <span className="v4-holes r" aria-hidden />
          <div ref={scope} className="v4-shake">
            <motion.div
              key={`${screen}-${f.phoneStep}`}
              className="v4-reveal"
              initial={reduced ? false : { clipPath: 'inset(0 0 100% 0)' }}
              animate={{ clipPath: 'inset(0 0 0% 0)' }}
              transition={{ delay: firstPrint.current ? 0.55 : 0.05, duration: firstPrint.current ? 1.25 : 0.7, ease: 'linear' }}>
              {reduced ? null : <span className="v4-scan" aria-hidden style={firstPrint.current ? undefined : { animationDelay: '0.05s', animationDuration: '0.7s' }} />}
              <Body f={f} onTyped={onTyped} screen={screen} countdown={countdown} onScreenChange={onScreenChange} tape={{ text: tapeText, tone: tapeTone }} dark={dark} reduced={reduced} />
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

type Form = ReturnType<typeof useLoginForm>;

function Body({ f, onTyped, screen, countdown, onScreenChange, tape, dark, reduced }: { f: Form; onTyped: (t: HTMLInputElement) => void; screen: LoginScreen; countdown: { left: number; restart: () => void }; onScreenChange?: (s: LoginScreen) => void; tape: { text: string; tone: string }; dark: boolean; reduced: boolean }) {
  const { values, set, error, status, copy } = f;
  const busy = status === 'loading';
  const otp = useOtp(values.code, (v) => set('code', v));
  const idp = (n: string) => `v4-${n}`;
  const errFor = (name: FieldName) => (error?.field === name ? error.msg : '');
  const link = (to: LoginScreen) => (e: { preventDefault: () => void }) => {
    e.preventDefault();
    onScreenChange?.(to);
  };
  let idx = 0;

  const field = (name: FieldName, label: string, input: ReactNode, opt?: { note?: ReactNode; end?: ReactNode }) => {
    idx += 1;
    return (
      <div className="v4-field" data-invalid={!!errFor(name)}>
        <label htmlFor={idp(name)} className="v4-label">
          <span>{String(idx).padStart(2, '0')}</span> {label}
        </label>
        <div className="v4-box">
          {input}
          {opt?.end}
        </div>
        {opt?.note}
      </div>
    );
  };

  const emailField = () => field(
    'email',
    'Email',
    <input id={idp('email')} data-field="email" className="v4-input" type="email" inputMode="email" autoComplete="email" placeholder="you@shop.in" value={values.email} onChange={(e) => { set('email', e.target.value); onTyped(e.target); }} aria-invalid={!!errFor('email')} aria-describedby="v4-err" />
  );
  const eye = (
    <button type="button" className="v4-eye" onClick={() => f.setShowPw(!f.showPw)} aria-label={f.showPw ? 'Hide password' : 'Show password'} aria-pressed={f.showPw}>
      <EyeIcon off={f.showPw} />
    </button>
  );
  const msg = error ? (
    <p className="v4-error" role="alert" id="v4-err">
      <b aria-hidden>!</b> {error.msg}
    </p>
  ) : (
    <p className="v4-error v4-sr" role="alert" id="v4-err" />
  );
  const cta = (
    <button type="submit" className="v4-btn" disabled={busy} data-busy={busy}>
      <span>{busy ? `${copy.loading}...` : copy.cta}</span>
      {busy ? null : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" aria-hidden>
          <path d="M4 12h15M13 6l6 6-6 6" />
        </svg>
      )}
      {busy ? <i className="v4-bar" aria-hidden /> : null}
    </button>
  );
  const otpBlock = (
    <>
      <div className="v4-otp" role="group" aria-label="6-digit code" data-invalid={error?.field === 'code'}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <input key={i} data-field={i === 0 ? 'code' : undefined} className="v4-cell" data-filled={!!values.code[i]} {...otp.bind(i)} aria-invalid={error?.field === 'code'} aria-describedby="v4-err" />
        ))}
      </div>
      <p className="v4-resend">
        {countdown.left > 0 ? (
          <>
            RESEND IN <b>0:{String(countdown.left).padStart(2, '0')}</b>
          </>
        ) : (
          <button type="button" className="v4-link" onClick={countdown.restart}>
            Resend code
          </button>
        )}
      </p>
    </>
  );

  return (
    <form
      className="v4-form"
      noValidate
      aria-busy={busy}
      onSubmit={(e) => {
        e.preventDefault();
        void f.submit();
      }}>
      <header className="v4-head">
        <svg width="24" height="24" viewBox="0 0 336 336" aria-hidden>
          <path fill="#00B451" d="M68.34 0.08C30.58 0.08 -0.04 30.70 -0.04 68.47L-0.04 267.53C-0.04 305.30 30.58 335.91 68.34 335.91L267.41 335.91C305.17 335.91 335.79 305.30 335.79 267.53L335.79 68.47C335.79 30.70 305.17 0.08 267.41 0.08 Z" />
          <path fill="#fff" d="M242.99 197.23C235.52 189.13 226.95 181.86 218.92 174.32C208.48 164.52 198.04 154.72 187.61 144.92C177.94 135.84 168.26 126.76 158.59 117.68C154.54 113.88 150.49 110.08 146.44 106.27L253.99 106.27L253.99 54.08L253.72 54.08L145.96 54.08L127.02 54.08C111.93 54.08 98.03 61.61 89.85 74.23C81.62 86.93 80.37 102.68 86.50 116.37C88.79 121.47 92.45 125.92 96.67 130.36L202.50 229.73L79.49 229.73L79.49 230.31L79.49 281.93L205.24 281.93C222.16 281.93 237.91 273.60 247.37 259.66C256.92 245.59 258.90 227.88 252.68 212.28C250.44 206.65 247.09 201.66 242.99 197.23" />
        </svg>
        <b>seznik</b>
        <span>A4 / {NAME[screen]}</span>
      </header>
      <DotTape text={tape.text} tone={tape.tone} dark={dark} reduced={reduced} />
      <h1 className="v4-title">{copy.title}</h1>
      <p className="v4-sub">{copy.sub}</p>

      {screen === 'signin' ? (
        <>
          {emailField()}
          {field('password', 'Password', <input id={idp('password')} data-field="password" className="v4-input" type={f.showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" value={values.password} onChange={(e) => { set('password', e.target.value); onTyped(e.target); }} aria-invalid={!!errFor('password')} aria-describedby="v4-err" />, { end: eye })}
          <div className="v4-row-end">
            <a href="#forgot" className="v4-link" onClick={link('forgot')}>
              Forgot password?
            </a>
          </div>
          {msg}
          {cta}
          <div className="v4-or">
            <span>OR</span>
          </div>
          <button type="button" className="v4-btn ghost">
            <GoogleG /> Continue with Google
          </button>
          <button type="button" className="v4-btn plain" onClick={() => onScreenChange?.('phone')}>
            Use my phone number
          </button>
          <p className="v4-foot">
            New to Seznik A4?{' '}
            <a href="#signup" className="v4-link" onClick={link('signup')}>
              Create account
            </a>
          </p>
        </>
      ) : null}

      {screen === 'signup' ? (
        <>
          {field('name', 'Name (optional)', <input id={idp('name')} data-field="name" className="v4-input" type="text" autoComplete="name" placeholder="Your name or shop" value={values.name} onChange={(e) => { set('name', e.target.value); onTyped(e.target); }} />)}
          {emailField()}
          {field('password', 'Password', <input id={idp('password')} data-field="password" className="v4-input" type={f.showPw ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 8 characters" value={values.password} onChange={(e) => { set('password', e.target.value); onTyped(e.target); }} aria-invalid={!!errFor('password')} aria-describedby="v4-err" />, {
            end: eye,
            note: (
              <div className="v4-meter" data-s={f.strength} aria-live="polite">
                <span aria-hidden>
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <em>{values.password ? `${STRENGTH_LABEL[f.strength]} password` : 'Strength shows here'}</em>
              </div>
            ),
          })}
          {msg}
          <p className="v4-terms">
            By creating an account you agree to the{' '}
            <a href="#terms" className="v4-link" onClick={(e) => e.preventDefault()}>
              Terms
            </a>{' '}
            and{' '}
            <a href="#privacy" className="v4-link" onClick={(e) => e.preventDefault()}>
              Privacy Policy
            </a>
            .
          </p>
          {cta}
          <p className="v4-foot">
            Already have an account?{' '}
            <a href="#signin" className="v4-link" onClick={link('signin')}>
              Sign in
            </a>
          </p>
        </>
      ) : null}

      {screen === 'forgot' ? (
        <>
          {emailField()}
          {msg}
          {cta}
          <p className="v4-foot">
            <a href="#signin" className="v4-link" onClick={link('signin')}>
              Back to sign in
            </a>
          </p>
        </>
      ) : null}

      {screen === 'code' ? (
        <>
          {otpBlock}
          {msg}
          {cta}
          <p className="v4-foot">
            <a href="#signin" className="v4-link" onClick={link('signin')}>
              Use a different email
            </a>
          </p>
        </>
      ) : null}

      {screen === 'phone' ? (
        <>
          {f.phoneStep === 0
            ? field(
                'phone',
                'Mobile number',
                <>
                  <span className="v4-prefix" aria-hidden>
                    +91
                  </span>
                  <input id={idp('phone')} data-field="phone" className="v4-input" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="98765 43210" value={values.phone} onChange={(e) => { set('phone', e.target.value); onTyped(e.target); }} aria-invalid={!!errFor('phone')} aria-describedby="v4-err" aria-label="Mobile number, country code +91" />
                </>
              )
            : otpBlock}
          {msg}
          {cta}
          <p className="v4-foot">
            <a href="#signin" className="v4-link" onClick={link('signin')}>
              Use email instead
            </a>
          </p>
        </>
      ) : null}
    </form>
  );
}

/** A tiny dot-matrix readout under the header: prints whatever is being typed, or the printer status. */
function DotTape({ text, tone, dark, reduced }: { text: string; tone: string; dark: boolean; reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [blink, setBlink] = useState(true);
  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setBlink((b) => !b), 520);
    return () => window.clearInterval(id);
  }, [reduced]);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const COLS = 100;
    const ROWS = 9;
    const raw = text.toUpperCase();
    const shown = (raw.length > 15 ? '..' + raw.slice(-13) : raw) + (blink && tone === 'idle' ? '_' : ' ');
    const lit = new Uint8Array(COLS * ROWS);
    plotText(shown, (x, y) => {
      if (x + 2 < COLS) lit[(y + 1) * COLS + x + 2] = 1;
    });
    const w = cv.clientWidth || 300;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pitch = w / COLS;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(pitch * ROWS * dpr);
    cv.style.height = `${pitch * ROWS}px`;
    const c = cv.getContext('2d')!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const on = tone === 'err' ? (dark ? '#ff6a4a' : '#d6321e') : tone === 'busy' ? (dark ? '#ffb27a' : '#e5601f') : dark ? '#00e066' : '#0e1813';
    const off = dark ? 'rgba(0,224,102,0.12)' : 'rgba(14,24,19,0.10)';
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const isOn = lit[y * COLS + x] === 1;
        c.fillStyle = isOn ? on : off;
        c.beginPath();
        c.arc((x + 0.5) * pitch, (y + 0.5) * pitch, pitch * (isOn ? 0.44 : 0.2), 0, Math.PI * 2);
        c.fill();
      }
  }, [text, tone, dark, blink]);
  return <canvas ref={ref} className="v4-tape" role="img" aria-label={`Printer readout: ${text}`} style={{ '--tone': tone } as CSSProperties} />;
}
