/**
 * Login variant V3: BLUEPRINT.
 * The form lives inside an A4 outline (210 × 297 mm) drawn like a technical drawing: mm rulers, crop and
 * registration marks, grid, dimension lines and a title block, all of which draw themselves on. A crosshair
 * "print head" follows the pointer (and roams on its own on touch). Errors flag the field with a red
 * "tolerance exceeded" dimension, loading is a plotter pen tracing the page edge, and success "locks" the
 * drawing: the crop marks snap in, the page flashes green and the title block flips DRAFT to APPROVED.
 * Light theme is paper with blue ink; dark theme is a classic blueprint.
 *
 * Phone port notes: everything is SVG paths (stroke-dash draw-on = react-native-svg strokeDashoffset driven by a
 * Reanimated shared value), plus translate/opacity. The rulers, marks and dimension lines are generated from
 * the page rect, so the same geometry function can be reused on the phone.
 */
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useAnimationControls, useMotionValue, useTransform, type Variants } from 'motion/react';

import './v3.css';
import type { LoginScreen, LoginVariantProps } from './shared';
import {
  ArrowLeft,
  EyeIcon,
  GoogleG,
  OtpBoxes,
  PhoneIcon,
  SeznikMark,
  WarnIcon,
  screenCopy,
  successCopy,
  useContainerSize,
  useLoginForm,
  usePageVisible,
  usePointerField,
  type LoginForm,
} from './v23-kit';

/* ------------------------------------------------------------------ geometry */

type Geo = {
  W: number;
  H: number;
  narrow: boolean;
  /** No room for callout leaders: the page scrolls instead. */
  compact: boolean;
  px0: number;
  py0: number;
  pw: number;
  ph: number;
  /** Pixels per millimetre. */
  k: number;
  padX: number;
};

function geometry(W: number, H: number): Geo {
  const narrow = W < 760;
  if (narrow) {
    const px0 = 28;
    const py0 = 52;
    const pw = W - px0 - 12;
    const ph = H - py0 - 28;
    return { W, H, narrow, compact: true, px0, py0, pw, ph, k: pw / 210, padX: 18 };
  }
  const M = H < 800 ? 40 : 58;
  let ph = Math.min(H - 2 * M - 26, 790);
  let pw = (ph * 210) / 297;
  pw = Math.min(pw, W * 0.5);
  ph = (pw * 297) / 210;
  const px0 = (W - pw) / 2;
  const py0 = (H - ph) / 2 - 4;
  return { W, H, narrow, compact: ph < 600 || W < 1000, px0, py0, pw, ph, k: pw / 210, padX: Math.max(22, Math.min(40, pw * 0.07)) };
}

const SCREEN_NO: Record<LoginScreen, string> = { signin: 'LG-01', signup: 'LG-02', code: 'LG-03', forgot: 'LG-04', phone: 'LG-05' };
const SCREEN_NAME: Record<LoginScreen, string> = { signin: 'SIGN-IN', signup: 'SIGN-UP', code: 'ONE-TIME CODE', forgot: 'PASSWORD RESET', phone: 'PHONE SIGN-IN' };
const SCREEN_SHEET: Record<LoginScreen, number> = { signin: 1, signup: 2, code: 3, forgot: 4, phone: 5 };

function rulerTop(g: Geo) {
  const y = g.py0 - (g.narrow ? 7 : 12);
  let d = `M${g.px0} ${y}H${g.px0 + g.pw}`;
  for (let mm = 0; mm <= 210; mm += 5) {
    const len = mm % 50 === 0 ? 10 : mm % 10 === 0 ? 6.5 : 3.5;
    d += `M${(g.px0 + mm * g.k).toFixed(1)} ${y}v${-len}`;
  }
  return d;
}
function rulerLeft(g: Geo) {
  const x = g.px0 - (g.narrow ? 7 : 12);
  let d = `M${x} ${g.py0}V${g.py0 + g.ph}`;
  for (let mm = 0; mm <= 297; mm += 5) {
    const len = mm % 50 === 0 ? 10 : mm % 10 === 0 ? 6.5 : 3.5;
    d += `M${x} ${(g.py0 + mm * g.k).toFixed(1)}h${-len}`;
  }
  return d;
}
function perimeter(t: number, x0: number, y0: number, w: number, h: number): [number, number] {
  let d = t * 2 * (w + h);
  if (d < w) return [x0 + d, y0];
  d -= w;
  if (d < h) return [x0 + w, y0 + d];
  d -= h;
  if (d < w) return [x0 + w - d, y0 + h];
  d -= w;
  return [x0, y0 + h - d];
}

/* ------------------------------------------------------------------ small SVG helpers */

function Draw({ d, delay = 0, dur = 0.8, className, reduced }: { d: string; delay?: number; dur?: number; className?: string; reduced: boolean }) {
  return (
    <motion.path
      d={d}
      className={className}
      initial={{ pathLength: reduced ? 1 : 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: reduced ? 0 : dur, delay: reduced ? 0 : delay, ease: [0.4, 0, 0.2, 1] }}
    />
  );
}

function dimH(x0: number, x1: number, y: number, gap: number) {
  const mid = (x0 + x1) / 2;
  const a = 6;
  return (
    `M${x0} ${y}H${mid - gap}M${mid + gap} ${y}H${x1}` +
    `M${x0 + a} ${y - 3}L${x0} ${y}L${x0 + a} ${y + 3}M${x1 - a} ${y - 3}L${x1} ${y}L${x1 - a} ${y + 3}` +
    `M${x0} ${y - 9}V${y + 5}M${x1} ${y - 9}V${y + 5}`
  );
}
function dimV(y0: number, y1: number, x: number, gap: number) {
  const mid = (y0 + y1) / 2;
  const a = 6;
  return (
    `M${x} ${y0}V${mid - gap}M${x} ${mid + gap}V${y1}` +
    `M${x - 3} ${y0 + a}L${x} ${y0}L${x + 3} ${y0 + a}M${x - 3} ${y1 - a}L${x} ${y1}L${x + 3} ${y1 - a}` +
    `M${x - 9} ${y0}H${x + 5}M${x - 9} ${y1}H${x + 5}`
  );
}

const CORNERS = [
  { sx: -1, sy: -1 },
  { sx: 1, sy: -1 },
  { sx: -1, sy: 1 },
  { sx: 1, sy: 1 },
] as const;

/* ------------------------------------------------------------------ the drawing layer */

function Drawing({ g, reduced, locked, loading, errFlash, px, py, crossX, crossY }: {
  g: Geo;
  reduced: boolean;
  locked: boolean;
  loading: boolean;
  errFlash: boolean;
  px: import('motion/react').MotionValue<number>;
  py: import('motion/react').MotionValue<number>;
  crossX: import('motion/react').MotionValue<number>;
  crossY: import('motion/react').MotionValue<number>;
}) {
  const uid = useId().replace(/:/g, '');
  const { W, H, px0, py0, pw, ph, k, narrow } = g;
  const gridX = useTransform(px, [-1, 1], [reduced ? 0 : 7, reduced ? 0 : -7]);
  const gridY = useTransform(py, [-1, 1], [reduced ? 0 : 7, reduced ? 0 : -7]);

  // Plotter pen: loops round the page edge while loading.
  const t = useMotionValue(0);
  useEffect(() => {
    if (!loading || reduced) {
      t.set(0);
      return;
    }
    const ctl = animate(t, [0, 1], { duration: 1.1, ease: 'linear', repeat: Infinity });
    return () => ctl.stop();
  }, [loading, reduced, t]);
  const penX = useTransform(t, (v) => perimeter(v, px0, py0, pw, ph)[0]);
  const penY = useTransform(t, (v) => perimeter(v, px0, py0, pw, ph)[1]);

  const gap = 7;
  const len = 16;
  const wide = !narrow;
  const dimY = py0 + ph + (wide ? 26 : 13);
  const topRuler = useMemo(() => rulerTop(g), [g]);
  const leftRuler = useMemo(() => rulerLeft(g), [g]);
  const rulerY = py0 - (narrow ? 7 : 12);
  const rulerX = px0 - (narrow ? 7 : 12);

  const labelsTop = [0, 50, 100, 150, 200];
  const labelsLeft = [50, 100, 150, 200, 250];

  return (
    <svg className="v3-svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <defs>
        <pattern id={`${uid}-minor`} width={16} height={16} patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" className="v3-grid-minor" />
        </pattern>
        <pattern id={`${uid}-major`} width={80} height={80} patternUnits="userSpaceOnUse">
          <path d="M80 0H0V80" className="v3-grid-major" />
        </pattern>
        <pattern id={`${uid}-mm`} width={10 * k} height={10 * k} patternUnits="userSpaceOnUse" x={px0} y={py0}>
          <path d={`M${10 * k} 0H0V${10 * k}`} className="v3-grid-mm" />
        </pattern>
        <clipPath id={`${uid}-page`}>
          <rect x={px0} y={py0} width={pw} height={ph} />
        </clipPath>
      </defs>

      {/* sheet-of-paper grid, with a little depth from the pointer */}
      <motion.g style={{ x: gridX, y: gridY }}>
        <rect x={-40} y={-40} width={W + 80} height={H + 80} fill={`url(#${uid}-minor)`} />
        <rect x={-40} y={-40} width={W + 80} height={H + 80} fill={`url(#${uid}-major)`} />
      </motion.g>

      {/* the page */}
      <motion.rect x={px0} y={py0} width={pw} height={ph} className="v3-page-fill" initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 0.6, delay: reduced ? 0 : 0.5 }} />
      <motion.rect x={px0} y={py0} width={pw} height={ph} fill={`url(#${uid}-mm)`} className="v3-page-mm" initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 0.8, delay: reduced ? 0 : 1.1 }} />
      <motion.rect x={px0} y={py0} width={pw} height={ph} className="v3-lock-fill" initial={false} animate={{ opacity: locked ? 0.2 : 0 }} transition={{ duration: reduced ? 0 : 0.45 }} />
      <g clipPath={`url(#${uid}-page)`}>
        <rect className="v3-scan" x={px0} y={py0} width={pw} height={34} />
      </g>
      <motion.rect
        x={px0}
        y={py0}
        width={pw}
        height={ph}
        className="v3-outline"
        data-state={errFlash ? 'err' : locked ? 'ok' : undefined}
        initial={{ pathLength: reduced ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: reduced ? 0 : 1.1, ease: [0.4, 0, 0.2, 1] }}
      />

      {/* rulers */}
      <Draw d={topRuler} className="v3-ruler" delay={0.35} dur={1.2} reduced={reduced} />
      <Draw d={leftRuler} className="v3-ruler" delay={0.5} dur={1.3} reduced={reduced} />
      {!narrow &&
        labelsTop.map((mm, i) => (
          <motion.text key={`t${mm}`} x={px0 + mm * k} y={rulerY - 17} className="v3-rule-text" textAnchor="middle" initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : 1.2 + i * 0.07 }}>
            {mm}
          </motion.text>
        ))}
      {!narrow &&
        labelsLeft.map((mm, i) => (
          <motion.text key={`l${mm}`} x={rulerX - 15} y={py0 + mm * k + 3} className="v3-rule-text" textAnchor="end" initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : 1.3 + i * 0.07 }}>
            {mm}
          </motion.text>
        ))}

      {/* crop marks: snap to the page on success */}
      {CORNERS.map(({ sx, sy }, i) => {
        const cx = sx < 0 ? px0 : px0 + pw;
        const cy = sy < 0 ? py0 : py0 + ph;
        return (
          <motion.g key={i} initial={false} animate={{ x: locked ? -sx * gap : 0, y: locked ? -sy * gap : 0 }} transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 14 }}>
            <Draw d={`M${cx + sx * (gap + len)} ${cy}H${cx + sx * gap}`} className="v3-crop" delay={0.8 + i * 0.06} dur={0.5} reduced={reduced} />
            <Draw d={`M${cx} ${cy + sy * (gap + len)}V${cy + sy * gap}`} className="v3-crop" delay={0.85 + i * 0.06} dur={0.5} reduced={reduced} />
          </motion.g>
        );
      })}

      {/* registration marks */}
      {wide &&
        [
          [px0 + pw / 2, py0 - 46],
          [px0 + pw / 2, py0 + ph + 52],
          [px0 + pw + 52, py0 + ph / 2],
        ].map(([x, y], i) => (
          <motion.g key={i} initial={{ opacity: reduced ? 1 : 0, scale: reduced ? 1 : 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: reduced ? 0 : 1.15 + i * 0.1, type: 'spring', stiffness: 220, damping: 14 }} style={{ x, y }}>
            <g className="v3-reg">
              <circle r={6} className="v3-reg-c" />
              <path d="M-11 0H11M0 -11V11" className="v3-reg-x" />
            </g>
          </motion.g>
        ))}

      {/* dimension lines */}
      <Draw d={dimH(px0, px0 + pw, dimY, 30)} className="v3-dim-line" delay={1.0} dur={0.9} reduced={reduced} />
      <motion.text x={px0 + pw / 2} y={dimY + 3.5} className="v3-dim-text" textAnchor="middle" initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : 1.6 }}>
        210 mm
      </motion.text>
      {wide && (
        <>
          <Draw d={dimV(py0, py0 + ph, px0 + pw + 26, 30)} className="v3-dim-line" delay={1.1} dur={1} reduced={reduced} />
          <motion.text x={0} y={0} className="v3-dim-text" textAnchor="middle" initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : 1.7 }} transform={`translate(${px0 + pw + 26 + 3.5} ${py0 + ph / 2}) rotate(90)`}>
            297 mm
          </motion.text>
        </>
      )}

      {/* ruler cursors follow the crosshair */}
      <motion.path d="M0 0l-4.5 -7h9z" className="v3-ruler-cursor" style={{ x: crossX, y: rulerY + 1 }} />
      <motion.path d="M0 0l-7 -4.5v9z" className="v3-ruler-cursor" style={{ x: rulerX + 1, y: crossY }} />

      {/* plotter pen while loading */}
      <motion.rect x={px0} y={py0} width={pw} height={ph} className="v3-pen-trail" style={{ pathLength: t, opacity: loading ? 1 : 0 }} />
      <motion.g style={{ x: penX, y: penY, opacity: loading ? 1 : 0 }}>
        <circle r={9} className="v3-pen-halo" />
        <circle r={3.4} className="v3-pen" />
      </motion.g>
    </svg>
  );
}

/* ------------------------------------------------------------------ form pieces */

const riseV: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 240, damping: 24 } },
};
const flatV: Variants = { hidden: { opacity: 1, y: 0 }, show: { opacity: 1, y: 0 } };

function Rise({ children, className, reduced }: { children: ReactNode; className?: string; reduced: boolean }) {
  return (
    <motion.div className={className} variants={reduced ? flatV : riseV}>
      {children}
    </motion.div>
  );
}

function ErrNote({ id, error }: { id: string; error?: string }) {
  return (
    <div className="v3-err-live" aria-live="polite">
      <AnimatePresence initial={false}>
        {error ? (
          <motion.p key={error} id={id} className="v3-err" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            <WarnIcon />
            <span>
              <b>TOLERANCE EXCEEDED</b> · {error}
            </span>
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function FieldBox({ id, tag, label, error, mm, right, children }: { id: string; tag: string; label: string; error?: string; mm: string; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="v3-field" data-invalid={error ? 'true' : undefined}>
      <span className="v3-lead" aria-hidden="true">
        <i>{tag}</i>
      </span>
      <label className="v3-label" htmlFor={id}>
        <em>{tag}</em> {label}
      </label>
      <div className="v3-box">
        {children}
        {right}
      </div>
      <div className="v3-dim" aria-hidden="true">
        <span className="v3-dim-bar" />
        <span className="v3-dim-val">{error ? 'OUT OF TOLERANCE' : `W ${mm} mm`}</span>
      </div>
      <ErrNote id={`${id}-err`} error={error} />
    </div>
  );
}

function PrimaryButton({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <button type="submit" className="v3-btn" data-loading={loading ? 'true' : undefined} disabled={loading} aria-busy={loading}>
      <span className="v3-btn-label">{loading ? 'PLOTTING…' : children}</span>
      <span className="v3-btn-bar" aria-hidden="true" />
    </button>
  );
}

function fmtLeft(s: number) {
  return `0:${String(s).padStart(2, '0')}`;
}

function Form({ screen, f, reduced, mm }: { screen: LoginScreen; f: LoginForm; reduced: boolean; mm: string }) {
  const loading = f.status === 'loading';
  const copy = screenCopy(screen, f.phoneStep, f.values);
  const eid = f.fieldId('email');
  const pid = f.fieldId('password');

  const email = (tag: string) => (
    <FieldBox id={eid} tag={tag} label="Email" error={f.errors.email} mm={mm}>
      <input
        id={eid}
        className="v3-input"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="name@example.com"
        value={f.values.email}
        onChange={(e) => f.setValue('email', e.target.value)}
        aria-invalid={f.errors.email ? true : undefined}
        aria-describedby={f.errors.email ? `${eid}-err` : undefined}
      />
    </FieldBox>
  );
  const password = (tag: string, isNew: boolean) => (
    <FieldBox
      id={pid}
      tag={tag}
      label="Password"
      error={f.errors.password}
      mm={mm}
      right={
        <button type="button" className="v3-eye" onClick={f.togglePw} aria-pressed={f.showPw} aria-label={f.showPw ? 'Hide password' : 'Show password'}>
          <EyeIcon off={f.showPw} />
        </button>
      }
    >
      <input
        id={pid}
        className="v3-input"
        type={f.showPw ? 'text' : 'password'}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        placeholder={isNew ? 'At least 8 characters' : 'Your password'}
        value={f.values.password}
        onChange={(e) => f.setValue('password', e.target.value)}
        aria-invalid={f.errors.password ? true : undefined}
        aria-describedby={f.errors.password ? `${pid}-err` : undefined}
      />
    </FieldBox>
  );
  const code = (tag: string) => (
    <div className="v3-field v3-field-code" data-invalid={f.errors.code ? 'true' : undefined}>
      <span className="v3-lead" aria-hidden="true">
        <i>{tag}</i>
      </span>
      <span className="v3-label">
        <em>{tag}</em> 6-digit code
      </span>
      <OtpBoxes prefix="v3" id={f.fieldId('code')} value={f.values.code} onChange={(v) => f.setValue('code', v)} invalid={!!f.errors.code} disabled={loading} describedBy={f.errors.code ? `${f.fieldId('code')}-err` : undefined} autoFocus />
      <ErrNote id={`${f.fieldId('code')}-err`} error={f.errors.code} />
      <p className="v3-resend">
        {f.resendLeft > 0 ? (
          <>
            Resend code in <b>{fmtLeft(f.resendLeft)}</b>
          </>
        ) : (
          <>
            Didn&apos;t get it?{' '}
            <button type="button" className="v3-link" onClick={f.resend}>
              Resend code
            </button>
          </>
        )}
      </p>
    </div>
  );

  let fields: ReactNode;
  let cta = 'Continue';
  let foot: ReactNode = null;

  if (screen === 'signin') {
    cta = 'Sign in';
    fields = (
      <>
        <Rise reduced={reduced}>{email('A1')}</Rise>
        <Rise reduced={reduced}>{password('A2', false)}</Rise>
        <Rise reduced={reduced} className="v3-row-end">
          <button type="button" className="v3-link" onClick={() => f.go('forgot')}>
            Forgot password?
          </button>
        </Rise>
      </>
    );
    foot = (
      <>
        <Rise reduced={reduced} className="v3-or">
          <span>or</span>
        </Rise>
        <Rise reduced={reduced}>
          <button type="button" className="v3-btn-ghost" onClick={() => undefined}>
            <GoogleG /> Continue with Google
          </button>
        </Rise>
        <Rise reduced={reduced}>
          <button type="button" className="v3-btn-ghost" onClick={() => f.go('phone')}>
            <PhoneIcon /> Use my phone number
          </button>
        </Rise>
        <Rise reduced={reduced} className="v3-foot">
          New to Seznik?{' '}
          <button type="button" className="v3-link" onClick={() => f.go('signup')}>
            Create account
          </button>
        </Rise>
      </>
    );
  } else if (screen === 'signup') {
    cta = 'Create account';
    const name = f.fieldId('name');
    fields = (
      <>
        <Rise reduced={reduced}>
          <FieldBox id={name} tag="A1" label="Name (optional)" mm={mm}>
            <input id={name} className="v3-input" type="text" autoComplete="name" placeholder="Your name" value={f.values.name} onChange={(e) => f.setValue('name', e.target.value)} />
          </FieldBox>
        </Rise>
        <Rise reduced={reduced}>{email('A2')}</Rise>
        <Rise reduced={reduced}>
          {password('A3', true)}
          <div className="v3-strength" aria-hidden={!f.values.password}>
            <div className="v3-bars">
              {[0, 1, 2, 3].map((b) => (
                <i key={b} data-on={f.strength.score > b ? 'true' : undefined} data-level={f.strength.score} />
              ))}
            </div>
            <span>{f.strength.label}</span>
          </div>
        </Rise>
        <Rise reduced={reduced} className="v3-terms">
          By continuing you agree to the{' '}
          <a href="#terms" onClick={(e) => e.preventDefault()}>
            Terms
          </a>{' '}
          and{' '}
          <a href="#privacy" onClick={(e) => e.preventDefault()}>
            Privacy Policy
          </a>
          .
        </Rise>
      </>
    );
    foot = (
      <Rise reduced={reduced} className="v3-foot">
        Already have an account?{' '}
        <button type="button" className="v3-link" onClick={() => f.go('signin')}>
          Sign in
        </button>
      </Rise>
    );
  } else if (screen === 'forgot') {
    cta = 'Send code';
    fields = <Rise reduced={reduced}>{email('A1')}</Rise>;
    foot = (
      <Rise reduced={reduced} className="v3-foot">
        Remembered it?{' '}
        <button type="button" className="v3-link" onClick={() => f.go('signin')}>
          Back to sign in
        </button>
      </Rise>
    );
  } else if (screen === 'code') {
    cta = 'Verify code';
    fields = <Rise reduced={reduced}>{code('A1')}</Rise>;
    foot = (
      <Rise reduced={reduced} className="v3-foot">
        Wrong email?{' '}
        <button type="button" className="v3-link" onClick={() => f.go('signup')}>
          Change it
        </button>
      </Rise>
    );
  } else {
    const ph = f.fieldId('phone');
    if (f.phoneStep === 'number') {
      cta = 'Send code';
      fields = (
        <Rise reduced={reduced}>
          <FieldBox id={ph} tag="A1" label="Mobile number" error={f.errors.phone} mm={mm}>
            <span className="v3-prefix">
              <i>IN</i> +91
            </span>
            <input
              id={ph}
              className="v3-input"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="98765 43210"
              maxLength={10}
              value={f.values.phone}
              onChange={(e) => f.setValue('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
              aria-invalid={f.errors.phone ? true : undefined}
              aria-describedby={f.errors.phone ? `${ph}-err` : undefined}
            />
          </FieldBox>
        </Rise>
      );
    } else {
      cta = 'Verify code';
      fields = <Rise reduced={reduced}>{code('A1')}</Rise>;
    }
    foot = (
      <Rise reduced={reduced} className="v3-foot">
        {f.phoneStep === 'code' ? (
          <>
            <button type="button" className="v3-link" onClick={() => f.setPhoneStep('number')}>
              Change number
            </button>{' '}
            ·{' '}
          </>
        ) : null}
        <button type="button" className="v3-link" onClick={() => f.go('signin')}>
          Use email instead
        </button>
      </Rise>
    );
  }

  return (
    <>
      <Rise reduced={reduced} className="v3-head">
        {screen !== 'signin' ? (
          <button type="button" className="v3-back" onClick={() => f.go('signin')} aria-label="Back to sign in">
            <ArrowLeft />
          </button>
        ) : null}
        <h1 className="v3-title">{copy.title}</h1>
        <p className="v3-sub">{copy.sub}</p>
      </Rise>
      <form
        className="v3-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void f.submit();
        }}
      >
        {fields}
        <Rise reduced={reduced} className="v3-cta">
          <PrimaryButton loading={loading}>{cta}</PrimaryButton>
        </Rise>
      </form>
      <div className="v3-foot-stack">{foot}</div>
    </>
  );
}

/* ------------------------------------------------------------------ the variant */

export default function V3Blueprint({ dark, reducedMotion, screen, onScreenChange, onSubmit }: LoginVariantProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const size = useContainerSize(rootRef);
  const visible = usePageVisible();
  const { x: px, y: py } = usePointerField(rootRef, reducedMotion);
  const form = useLoginForm({ screen, onScreenChange, onSubmit, reducedMotion });
  const shake = useAnimationControls();
  const [errFlash, setErrFlash] = useState(false);
  const [first, setFirst] = useState(true);

  const g = useMemo(() => (size.w ? geometry(size.w, size.h) : null), [size.w, size.h]);
  const W = size.w || 1;
  const H = size.h || 1;

  // Crosshair in pixels, springy like a print head catching up.
  const crossX = useTransform(px, [-1, 1], [0, W]);
  const crossY = useTransform(py, [-1, 1], [0, H]);
  const readout = useTransform([crossX, crossY], ([cx, cy]: number[]) => {
    if (!g) return '';
    const mx = (cx - g.px0) / g.k;
    const my = (cy - g.py0) / g.k;
    const inside = mx >= 0 && mx <= 210 && my >= 0 && my <= 297;
    return inside ? `X ${mx.toFixed(1).padStart(5, '0')}  Y ${my.toFixed(1).padStart(5, '0')} mm` : 'X ---.-  Y ---.- mm';
  });

  useEffect(() => {
    const t = setTimeout(() => setFirst(false), 2200);
    return () => clearTimeout(t);
  }, []);

  // Failed submit: shake the form and flash the outline red.
  useEffect(() => {
    if (form.errorSeq === 0 || reducedMotion) return;
    setErrFlash(true);
    void shake.start({ x: [0, -9, 8, -5, 3, 0], transition: { duration: 0.45 } });
    const t = setTimeout(() => setErrFlash(false), 900);
    return () => clearTimeout(t);
  }, [form.errorSeq, reducedMotion, shake]);

  const loading = form.status === 'loading';
  const locked = form.status === 'success' && form.outcome === 'celebrate';
  const done = form.status === 'success';
  const ok = successCopy(screen, form.phoneStep, form.values);

  const mm = g ? ((g.pw - 2 * g.padX) / g.k).toFixed(1) : '0';
  const showNotes = !!g && !g.narrow && g.px0 > 300;
  const showBlock = !!g && !g.narrow && g.W - (g.px0 + g.pw) > 260;

  const status = locked || (done && form.outcome === 'advance') ? 'APPROVED' : loading ? 'PLOTTING' : 'DRAFT';

  return (
    <div
      ref={rootRef}
      className="v3-root"
      data-dark={dark ? 'true' : 'false'}
      data-narrow={g?.narrow ? 'true' : 'false'}
      data-compact={g?.compact ? 'true' : 'false'}
      data-paused={visible && !reducedMotion ? undefined : 'true'}
      data-reduced={reducedMotion ? 'true' : undefined}
      data-status={status}
      style={g ? ({ '--v3-ph': `${g.ph}px` } as React.CSSProperties) : undefined}
    >
      {g ? (
        <>
          <Drawing g={g} reduced={reducedMotion} locked={locked} loading={loading} errFlash={errFlash} px={px} py={py} crossX={crossX} crossY={crossY} />

          {/* crosshair */}
          <motion.span className="v3-xh v3-xh-v" style={{ x: crossX }} aria-hidden="true" />
          <motion.span className="v3-xh v3-xh-h" style={{ y: crossY }} aria-hidden="true" />
          <motion.span className="v3-reticle" style={{ x: crossX, y: crossY }} aria-hidden="true" />
          <div className="v3-readout" style={{ left: g.px0, top: g.py0 + g.ph + (g.narrow ? 14 : 38) }} aria-hidden="true">
            <motion.span>{readout}</motion.span>
          </div>

          {g.narrow ? (
            <div className="v3-strip" aria-hidden="true">
              <b>{SCREEN_NO[screen]}</b> · {SCREEN_NAME[screen]}
              <span className="v3-status" data-status={status}>
                {status}
              </span>
            </div>
          ) : null}

          {showNotes ? (
            <motion.aside className="v3-notes" style={{ left: g.px0 - 330, top: g.py0 }} initial={{ opacity: reducedMotion ? 1 : 0, x: reducedMotion ? 0 : -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reducedMotion ? 0 : 1.3, duration: 0.5 }} aria-hidden="true">
              <h2>GENERAL NOTES</h2>
              <ol>
                <li>All dimensions in millimetres.</li>
                <li>Page size A4, 210 × 297 mm, portrait.</li>
                <li>Print at 100% scale. Do not scale drawing.</li>
                <li>Callouts A1 to A3 mark the fields on this sheet.</li>
              </ol>
            </motion.aside>
          ) : null}

          {showBlock ? (
            <motion.aside className="v3-block" style={{ left: g.px0 + g.pw + 76, top: g.py0 + g.ph - 196 }} initial={{ opacity: reducedMotion ? 1 : 0, x: reducedMotion ? 0 : 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reducedMotion ? 0 : 1.4, duration: 0.5 }} aria-hidden="true">
              <div className="v3-block-title">
                <SeznikMark size={20} />
                <b>SEZNIK A4</b>
              </div>
              <dl>
                <div>
                  <dt>DRAWING</dt>
                  <dd>LOGIN</dd>
                </div>
                <div>
                  <dt>DWG NO</dt>
                  <dd key={screen}>
                    {SCREEN_NO[screen]} {SCREEN_NAME[screen]}
                  </dd>
                </div>
                <div>
                  <dt>SCALE</dt>
                  <dd>1 : 1</dd>
                </div>
                <div>
                  <dt>SHEET</dt>
                  <dd key={`s${screen}`}>{SCREEN_SHEET[screen]} / 5</dd>
                </div>
                <div>
                  <dt>REV</dt>
                  <dd>A</dd>
                </div>
                <div className="v3-block-status">
                  <dt>STATUS</dt>
                  <dd>
                    <span className="v3-status" data-status={status}>
                      {status}
                    </span>
                  </dd>
                </div>
              </dl>
            </motion.aside>
          ) : null}

          {/* the form, inside the A4 outline */}
          <div className="v3-page" style={{ left: g.px0, top: g.py0, width: g.pw, height: g.ph, ['--padx' as string]: `${g.padX}px` }}>
            <div className="v3-clip" aria-hidden="true">
              <motion.span key={screen} className="v3-sweep" initial={{ x: -4, opacity: first ? 0 : 0.9 }} animate={{ x: g.pw, opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.8, ease: 'easeInOut' }} />
            </div>
            <motion.div className="v3-shake" animate={shake}>
              <div className="v3-scroll" data-done={done ? 'true' : undefined} aria-hidden={done || undefined}>
                <Rise reduced={reducedMotion} className="v3-brand">
                  <span>
                    <SeznikMark size={22} />
                    <b>SEZNIK A4</b>
                  </span>
                  <span className="v3-sheet-no">
                    {SCREEN_NO[screen]} · {SCREEN_SHEET[screen]}/5
                  </span>
                </Rise>
                <AnimatePresence mode="wait" initial>
                  <motion.div
                    key={screen}
                    className="v3-screen"
                    initial="hidden"
                    animate="show"
                    exit={{ opacity: 0, x: reducedMotion ? 0 : -18, transition: { duration: reducedMotion ? 0 : 0.18 } }}
                    variants={{ hidden: {}, show: { transition: { staggerChildren: reducedMotion ? 0 : 0.05, delayChildren: reducedMotion ? 0 : first ? 1.05 : 0.1 } } }}
                  >
                    <Form screen={screen} f={form} reduced={reducedMotion} mm={mm} />
                  </motion.div>
                </AnimatePresence>
              </div>

              <AnimatePresence>
                {done ? (
                  <motion.div key="done" className="v3-done" role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }} transition={{ duration: reducedMotion ? 0 : 0.25 }}>
                    <svg viewBox="0 0 120 120" className="v3-done-svg" aria-hidden="true">
                      <motion.path d="M14 34V14H34M86 14H106V34M106 86V106H86M34 106H14V86" className="v3-done-corners" initial={{ pathLength: reducedMotion ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reducedMotion ? 0 : 0.45 }} />
                      <motion.circle cx="60" cy="60" r="32" className="v3-done-ring" initial={{ pathLength: reducedMotion ? 1 : 0, rotate: -90 }} animate={{ pathLength: 1 }} transition={{ duration: reducedMotion ? 0 : 0.6, delay: reducedMotion ? 0 : 0.15, ease: 'easeOut' }} style={{ transformOrigin: '60px 60px' }} />
                      <motion.path d="M44 61l12 12 22-26" className="v3-done-check" initial={{ pathLength: reducedMotion ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reducedMotion ? 0 : 0.4, delay: reducedMotion ? 0 : 0.5 }} />
                    </svg>
                    <motion.span className="v3-done-tag" initial={{ opacity: 0, scale: 1.4, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: -4 }} transition={{ delay: reducedMotion ? 0 : 0.75, type: 'spring', stiffness: 380, damping: 16 }}>
                      {form.outcome === 'celebrate' ? 'APPROVED' : 'SENT'}
                    </motion.span>
                    <h2>{ok.title}</h2>
                    <p>{ok.sub}</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </motion.div>
          </div>
        </>
      ) : null}
    </div>
  );
}
