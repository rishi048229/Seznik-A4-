/**
 * Login variant V2: PAPER STACK.
 * A drifting depth scene of real A4 documents (bill, resume, certificate, labels, ID card, biodata…) with
 * pointer parallax. The front sheet is the form, with a curled corner and soft paper shadow. Changing
 * screen swaps the sheet (the old one slides under the pile, the next rises). Loading pulls the documents
 * into a tidy pile, an error shudders the stack, success lifts the sheet and fans the documents out in
 * an arc with a burst of paper bits.
 *
 * Phone port notes: every effect is a transform or an opacity (translate, rotate, scale, perspective tilt),
 * so each maps 1:1 to Reanimated shared values; the documents are plain SVG (react-native-svg); the
 * confetti is 44 small views; the sheet shadow blur is the only web-only nicety (use Skia's shadow there).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion, useAnimationControls, useTransform, type MotionValue, type Variants } from 'motion/react';

import './v2.css';
import type { LoginVariantProps } from './shared';
import { DOC_RATIO, V2Doc, type V2DocKind } from './v2-docs';
import {
  ArrowLeft,
  EyeIcon,
  GoogleG,
  OtpBoxes,
  PhoneIcon,
  SeznikMark,
  WarnIcon,
  rng,
  screenCopy,
  successCopy,
  useContainerSize,
  useLoginForm,
  usePageVisible,
  usePointerField,
  type LoginForm,
} from './v23-kit';

/* ------------------------------------------------------------------ the scene's documents */

type DocDef = {
  kind: V2DocKind;
  /** 0.45 (far) … 1 (near): drives size, opacity, parallax and stacking. */
  depth: number;
  rot: number;
  /** Wide layout: centre as a fraction of width / height from the middle. */
  wide: [number, number];
  /** Narrow layout: x as a fraction of width, y in px from the top. */
  narrow: [number, number];
  drift: [number, number, number];
  dur: number;
};

const DOCS: DocDef[] = [
  { kind: 'invoice', depth: 1, rot: -9, wide: [-0.3, -0.1], narrow: [-0.3, 54], drift: [6, -10, 1.6], dur: 7.5 },
  { kind: 'resume', depth: 1, rot: 8, wide: [0.3, 0.12], narrow: [0.3, 60], drift: [-7, 9, -1.4], dur: 8.2 },
  { kind: 'certificate', depth: 0.78, rot: 13, wide: [-0.41, 0.27], narrow: [-0.05, 38], drift: [5, 8, -1.2], dur: 9.1 },
  { kind: 'label', depth: 0.72, rot: -12, wide: [0.4, -0.27], narrow: [0.12, 44], drift: [-5, -9, 1.5], dur: 8.8 },
  { kind: 'idcard', depth: 0.9, rot: -6, wide: [0.2, 0.36], narrow: [-0.44, 90], drift: [7, 7, 1.2], dur: 7.9 },
  { kind: 'biodata', depth: 0.62, rot: 6, wide: [-0.16, -0.35], narrow: [0.43, 96], drift: [-4, 10, -1.1], dur: 10 },
  { kind: 'agreement', depth: 0.56, rot: 10, wide: [0.15, -0.39], narrow: [-0.18, 28], drift: [5, -7, 1], dur: 9.6 },
  { kind: 'worksheet', depth: 0.48, rot: -8, wide: [-0.46, -0.3], narrow: [0.27, 24], drift: [-4, 8, -1], dur: 10.6 },
  { kind: 'stencil', depth: 0.46, rot: 12, wide: [0.46, 0.3], narrow: [-0.38, 30], drift: [4, -8, 1.2], dur: 11.2 },
];

/** Which document sits where in the success arc, so neighbours differ in size and kind. */
const FAN_ORDER = [5, 2, 7, 0, 4, 1, 8, 3, 6];

type Sheet = { w: number; h: number; cx: number; cy: number };

type DocTargets = {
  i: number;
  d: number;
  z: number;
  w: number;
  h: number;
  ox: number;
  oy: number;
  rot: number;
  op: number;
  gx: number;
  gy: number;
  grot: number;
  gsc: number;
  fx: number;
  fy: number;
  frot: number;
  fsc: number;
  reduced: boolean;
  entered: boolean;
};

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function computeTargets(W: number, H: number, sheet: Sheet, reduced: boolean, entered: boolean): DocTargets[] {
  const narrow = W < 760;
  const baseW = narrow ? clamp(W * 0.3, 92, 140) : clamp(W * 0.15, 120, 220);
  const fanW = narrow ? clamp(W * 0.24, 80, 120) : clamp(W * 0.13, 110, 190);
  const n = DOCS.length;
  return DOCS.map((def, i) => {
    const isCard = def.kind === 'idcard';
    const w = baseW * (0.55 + 0.45 * def.depth) * (isCard ? 1.15 : 1);
    const h = w * DOC_RATIO[def.kind];
    const ox = def.wide[0] * W;
    const oy = narrow ? -H / 2 + def.narrow[1] + h * 0.18 : def.wide[1] * H;
    const nx = narrow ? def.narrow[0] * W : ox;
    // Pile behind the sheet.
    const gw = isCard ? sheet.w * 0.6 : sheet.w * 0.985;
    const jr = rng(i * 97 + 11);
    const grot = (jr() - 0.5) * 7;
    // Arc across the top.
    const slot = FAN_ORDER.indexOf(i);
    const a = (-76 + (152 * slot) / (n - 1)) * (Math.PI / 180);
    let fx: number;
    let fy: number;
    if (narrow) {
      fx = Math.sin(a) * W * 0.42;
      fy = -H / 2 + 74 - Math.cos(a) * 26 + 26;
    } else {
      const rx = Math.min(W * 0.36, 560);
      const ry = Math.min(H * 0.42, 390);
      fx = sheet.cx + Math.sin(a) * rx;
      fy = sheet.cy + sheet.h * 0.2 - Math.cos(a) * ry;
    }
    return {
      i,
      d: 0.5 + def.depth,
      z: Math.round(def.depth * 10),
      w,
      h,
      ox: nx,
      oy,
      rot: def.rot,
      op: narrow ? 0.55 + 0.4 * def.depth : 0.5 + 0.5 * def.depth,
      gx: sheet.cx + ((i % 3) - 1) * 3,
      gy: sheet.cy + (i - n / 2) * 3.4,
      grot,
      gsc: gw / w,
      fx,
      fy,
      frot: (a * 180) / Math.PI,
      fsc: fanW / w,
      reduced,
      entered,
    };
  });
}

const DOC_VARIANTS: Variants = {
  idle: (c: DocTargets) => ({
    x: c.ox,
    y: c.oy,
    rotate: c.rot,
    scale: 1,
    opacity: c.op,
    transition: c.reduced ? { duration: 0 } : { type: 'spring', stiffness: 70, damping: 15, delay: c.entered ? c.i * 0.02 : c.i * 0.08 + 0.1 },
  }),
  gather: (c: DocTargets) => ({
    x: c.gx,
    y: c.gy,
    rotate: c.grot,
    scale: c.gsc,
    opacity: 1,
    transition: { type: 'spring', stiffness: 150, damping: 20, delay: c.i * 0.04 },
  }),
  fan: (c: DocTargets) => ({
    x: c.fx,
    y: c.fy,
    rotate: c.frot,
    scale: c.fsc,
    opacity: 1,
    transition: { type: 'spring', stiffness: 120, damping: 11, delay: c.i * 0.05 },
  }),
  flutter: (c: DocTargets) => ({
    x: c.ox,
    y: [c.oy, c.oy - 34, c.oy],
    rotate: [c.rot, c.rot + 9, c.rot],
    scale: [1, 1.06, 1],
    opacity: c.op,
    transition: { duration: 1, ease: 'easeInOut' },
  }),
  shudder: (c: DocTargets) => ({
    x: [c.ox, c.ox + 10 * c.d, c.ox - 9 * c.d, c.ox + 5 * c.d, c.ox],
    y: c.oy,
    rotate: [c.rot, c.rot + 2.2 * c.d, c.rot - 2 * c.d, c.rot + 1, c.rot],
    scale: 1,
    opacity: c.op,
    transition: { duration: 0.55, delay: c.i * 0.015 },
  }),
};

function Doc({ def, c, phase, fluttering, fx, fy }: { def: DocDef; c: DocTargets; phase: string; fluttering: boolean; fx: MotionValue<number>; fy: MotionValue<number> }) {
  const k = 30 * def.depth * def.depth + 4;
  const px = useTransform(fx, [-1, 1], [k, -k]);
  const py = useTransform(fy, [-1, 1], [k * 0.7, -k * 0.7]);
  const style: CSSProperties & Record<string, string | number> = {
    '--dx': `${def.drift[0]}px`,
    '--dy': `${def.drift[1]}px`,
    '--dr': `${def.drift[2]}deg`,
    '--dur': `${def.dur}s`,
    '--delay': `${-def.dur * ((c.i * 0.37) % 1)}s`,
  };
  const entering = c.reduced
    ? { x: c.ox, y: c.oy, rotate: c.rot, scale: 1, opacity: c.op }
    : { x: c.ox, y: c.oy + 180, rotate: c.rot + (c.i % 2 ? 16 : -16), scale: 0.72, opacity: 0 };
  return (
    <motion.div
      className="v2-doc-pos"
      style={{ zIndex: c.z, width: c.w, marginLeft: -c.w / 2, marginTop: -c.h / 2 }}
      custom={c}
      variants={DOC_VARIANTS}
      initial={entering}
      animate={phase === 'idle' && fluttering ? 'flutter' : phase}
    >
      <motion.div className="v2-doc-par" style={{ x: px, y: py }}>
        <div className="v2-doc" style={style}>
          <V2Doc kind={def.kind} />
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ confetti of paper bits */

const BIT_COLORS = ['#00b451', '#5bde93', '#ffb7a4', '#d9f1e3', '#141b18', '#ffffff', '#00b451', '#ffe2d9'];

function Confetti({ sheet }: { sheet: Sheet }) {
  const bits = useMemo(() => {
    const r = rng(2026);
    return Array.from({ length: 64 }, (_, i) => {
      const ang = (-160 + r() * 140) * (Math.PI / 180);
      const speed = 200 + r() * 360;
      return {
        i,
        vx: Math.cos(ang) * speed,
        peak: -Math.sin(-ang) * speed * 0.9 - 40,
        drop: 120 + r() * 260,
        rot: (r() - 0.5) * 900,
        dur: 1.5 + r() * 0.9,
        delay: r() * 0.25,
        color: BIT_COLORS[i % BIT_COLORS.length],
        w: 8 + r() * 9,
        h: 5 + r() * 6,
        round: r() > 0.7,
      };
    });
  }, []);
  return (
    <div className="v2-confetti" aria-hidden="true" style={{ left: `calc(50% + ${sheet.cx}px)`, top: `calc(50% + ${sheet.cy - sheet.h * 0.22}px)` }}>
      {bits.map((b) => (
        <motion.span
          key={b.i}
          className="v2-bit"
          style={{ width: b.w, height: b.h, background: b.color, borderRadius: b.round ? 99 : 1.5 }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 0, scale: 0.4 }}
          animate={{
            x: [0, b.vx * 0.5, b.vx * 0.8, b.vx],
            y: [0, b.peak, b.peak + b.drop * 0.4, b.peak + b.drop],
            rotate: [0, b.rot * 0.5, b.rot],
            opacity: [0, 1, 1, 0],
            scale: [0.4, 1, 1, 1],
          }}
          transition={{ duration: b.dur, delay: b.delay, ease: 'easeOut', times: [0, 0.4, 0.7, 1] }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ the sheet's contents */

const riseV: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 220, damping: 22 } },
};
const staticV: Variants = { hidden: { opacity: 1, y: 0 }, show: { opacity: 1, y: 0 } };

function Rise({ children, className, reduced }: { children: ReactNode; className?: string; reduced: boolean }) {
  return (
    <motion.div className={className} variants={reduced ? staticV : riseV}>
      {children}
    </motion.div>
  );
}

function FieldBox({ id, label, error, right, children }: { id: string; label: string; error?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="v2-field" data-invalid={error ? 'true' : undefined}>
      <label className="v2-label" htmlFor={id}>
        {label}
      </label>
      <div className="v2-input-row">
        {children}
        {right}
        <span className="v2-line" aria-hidden="true" />
      </div>
      <div className="v2-err-live" aria-live="polite">
        <AnimatePresence initial={false}>
          {error ? (
            <motion.p
              key={error}
              id={`${id}-err`}
              className="v2-err"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <WarnIcon /> {error}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

function PrimaryButton({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <button type="submit" className="v2-btn" data-loading={loading ? 'true' : undefined} disabled={loading} aria-busy={loading}>
      <span className="v2-btn-label">{children}</span>
      <span className="v2-stacker" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}

function fmtLeft(s: number) {
  return `0:${String(s).padStart(2, '0')}`;
}

function SheetBody({ screen, f, reduced }: { screen: LoginVariantProps['screen']; f: LoginForm; reduced: boolean }) {
  const loading = f.status === 'loading';
  const copy = screenCopy(screen, f.phoneStep, f.values);
  const eid = f.fieldId('email');
  const pid = f.fieldId('password');
  const showBack = screen !== 'signin';

  const email = (
    <FieldBox id={eid} label="Email" error={f.errors.email}>
      <input
        id={eid}
        className="v2-input"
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

  const password = (isNew: boolean) => (
    <FieldBox
      id={pid}
      label="Password"
      error={f.errors.password}
      right={
        <button type="button" className="v2-eye" onClick={f.togglePw} aria-pressed={f.showPw} aria-label={f.showPw ? 'Hide password' : 'Show password'}>
          <EyeIcon off={f.showPw} />
        </button>
      }
    >
      <input
        id={pid}
        className="v2-input"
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

  const codeBlock = (
    <div className="v2-field v2-field-code" data-invalid={f.errors.code ? 'true' : undefined}>
      <span className="v2-label" id={`${f.uid}-codel`}>
        6-digit code
      </span>
      <OtpBoxes prefix="v2" id={f.fieldId('code')} value={f.values.code} onChange={(v) => f.setValue('code', v)} invalid={!!f.errors.code} disabled={loading} describedBy={f.errors.code ? `${f.fieldId('code')}-err` : undefined} autoFocus />
      <div className="v2-err-live" aria-live="polite">
        <AnimatePresence initial={false}>
          {f.errors.code ? (
            <motion.p key={f.errors.code} id={`${f.fieldId('code')}-err`} className="v2-err" initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <WarnIcon /> {f.errors.code}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
      <p className="v2-resend">
        {f.resendLeft > 0 ? (
          <>Resend code in <b>{fmtLeft(f.resendLeft)}</b></>
        ) : (
          <>
            Didn&apos;t get it?{' '}
            <button type="button" className="v2-link" onClick={f.resend}>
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
        <Rise reduced={reduced}>{email}</Rise>
        <Rise reduced={reduced}>{password(false)}</Rise>
        <Rise reduced={reduced} className="v2-row-end">
          <button type="button" className="v2-link" onClick={() => f.go('forgot')}>
            Forgot password?
          </button>
        </Rise>
      </>
    );
    foot = (
      <>
        <Rise reduced={reduced} className="v2-or">
          <span>or</span>
        </Rise>
        <Rise reduced={reduced}>
          <button type="button" className="v2-btn-ghost" onClick={() => undefined}>
            <GoogleG /> Continue with Google
          </button>
        </Rise>
        <Rise reduced={reduced}>
          <button type="button" className="v2-btn-ghost" onClick={() => f.go('phone')}>
            <PhoneIcon /> Use my phone number
          </button>
        </Rise>
        <Rise reduced={reduced} className="v2-foot">
          New to Seznik?{' '}
          <button type="button" className="v2-link" onClick={() => f.go('signup')}>
            Create account
          </button>
        </Rise>
      </>
    );
  } else if (screen === 'signup') {
    cta = 'Create account';
    const name = f.fieldId('name');
    const bars = [0, 1, 2, 3];
    fields = (
      <>
        <Rise reduced={reduced}>
          <FieldBox id={name} label="Name (optional)">
            <input id={name} className="v2-input" type="text" autoComplete="name" placeholder="Your name" value={f.values.name} onChange={(e) => f.setValue('name', e.target.value)} />
          </FieldBox>
        </Rise>
        <Rise reduced={reduced}>{email}</Rise>
        <Rise reduced={reduced}>
          {password(true)}
          <div className="v2-strength" aria-hidden={!f.values.password}>
            <div className="v2-bars">
              {bars.map((b) => (
                <i key={b} data-on={f.strength.score > b ? 'true' : undefined} data-level={f.strength.score} />
              ))}
            </div>
            <span>{f.strength.label}</span>
          </div>
        </Rise>
        <Rise reduced={reduced} className="v2-terms">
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
      <Rise reduced={reduced} className="v2-foot">
        Already have an account?{' '}
        <button type="button" className="v2-link" onClick={() => f.go('signin')}>
          Sign in
        </button>
      </Rise>
    );
  } else if (screen === 'forgot') {
    cta = 'Send code';
    fields = <Rise reduced={reduced}>{email}</Rise>;
    foot = (
      <Rise reduced={reduced} className="v2-foot">
        Remembered it?{' '}
        <button type="button" className="v2-link" onClick={() => f.go('signin')}>
          Back to sign in
        </button>
      </Rise>
    );
  } else if (screen === 'code') {
    cta = 'Verify code';
    fields = <Rise reduced={reduced}>{codeBlock}</Rise>;
    foot = (
      <Rise reduced={reduced} className="v2-foot">
        Wrong email?{' '}
        <button type="button" className="v2-link" onClick={() => f.go('signup')}>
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
          <FieldBox id={ph} label="Mobile number" error={f.errors.phone}>
            <span className="v2-prefix">
              <i>IN</i> +91
            </span>
            <input
              id={ph}
              className="v2-input"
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
      fields = <Rise reduced={reduced}>{codeBlock}</Rise>;
    }
    foot = (
      <Rise reduced={reduced} className="v2-foot">
        {f.phoneStep === 'code' ? (
          <>
            <button type="button" className="v2-link" onClick={() => f.setPhoneStep('number')}>
              Change number
            </button>{' '}
            ·{' '}
          </>
        ) : null}
        <button type="button" className="v2-link" onClick={() => f.go('signin')}>
          Use email instead
        </button>
      </Rise>
    );
  }

  return (
    <>
      <Rise reduced={reduced} className="v2-head">
        {showBack ? (
          <button type="button" className="v2-back" onClick={() => f.go('signin')} aria-label="Back to sign in">
            <ArrowLeft />
          </button>
        ) : null}
        <h1 className="v2-title">{copy.title}</h1>
        <p className="v2-sub">{copy.sub}</p>
      </Rise>
      <form
        className="v2-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void f.submit();
        }}
      >
        {fields}
        <Rise reduced={reduced} className="v2-cta">
          <PrimaryButton loading={loading}>{cta}</PrimaryButton>
        </Rise>
      </form>
      <div className="v2-foot-stack">{foot}</div>
    </>
  );
}

/* ------------------------------------------------------------------ the sheet (paper, header, curl) */

function Curl() {
  return (
    <svg className="v2-curl" viewBox="0 0 46 46" aria-hidden="true">
      <defs>
        <linearGradient id="v2curl" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--v2-curl-a)' }} />
          <stop offset="0.55" style={{ stopColor: 'var(--v2-curl-b)' }} />
          <stop offset="1" style={{ stopColor: 'var(--v2-curl-c)' }} />
        </linearGradient>
        <linearGradient id="v2curlsh" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      <path d="M46 0L0 46L0 0Z" fill="url(#v2curl)" />
      <path d="M46 0L0 46L-10 56L56 -10Z" fill="url(#v2curlsh)" opacity="0.5" />
    </svg>
  );
}

function SheetFace({ screen, f, reduced, first }: { screen: LoginVariantProps['screen']; f: LoginForm; reduced: boolean; first: boolean }) {
  const done = f.status === 'success';
  const ok = successCopy(screen, f.phoneStep, f.values);
  const container: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: reduced ? 0 : 0.05, delayChildren: reduced ? 0 : first ? 0.55 : 0.18 } },
  };
  return (
    <motion.div className="v2-face" variants={container} initial="hidden" animate="show">
      <Rise reduced={reduced} className="v2-brand">
        <span className="v2-brand-l">
          <SeznikMark size={26} />
          <b>Seznik A4</b>
        </span>
        <span className="v2-chip">A4 · 210 × 297 mm</span>
      </Rise>
      <div className="v2-body" data-done={done ? 'true' : undefined} aria-hidden={done || undefined}>
        <SheetBody screen={screen} f={f} reduced={reduced} />
      </div>
      <AnimatePresence>
        {done ? (
          <motion.div
            key="done"
            className="v2-done"
            role="status"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
            transition={{ duration: reduced ? 0 : 0.25 }}
          >
            <svg className="v2-done-svg" viewBox="0 0 96 96" aria-hidden="true">
              <motion.circle cx="48" cy="48" r="40" fill="none" stroke="#00b451" strokeWidth="5" strokeLinecap="round" initial={{ pathLength: reduced ? 1 : 0, rotate: -90 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 0.6, ease: 'easeOut' }} style={{ transformOrigin: '48px 48px' }} />
              <motion.path d="M28 49l14 14 27-30" fill="none" stroke="#00b451" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.35, ease: 'easeOut' }} />
            </svg>
            <motion.h2 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 0.55 }}>
              {ok.title}
            </motion.h2>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 0.65 }}>
              {ok.sub}
            </motion.p>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <Curl />
    </motion.div>
  );
}

/* ------------------------------------------------------------------ the whole variant */

const SCREEN_ORDER = ['signin', 'signup', 'code', 'forgot', 'phone'];

export default function V2PaperStack({ dark, reducedMotion, screen, onScreenChange, onSubmit }: LoginVariantProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const size = useContainerSize(rootRef);
  const visible = usePageVisible();
  const { x: px, y: py } = usePointerField(rootRef, reducedMotion);
  const form = useLoginForm({ screen, onScreenChange, onSubmit, reducedMotion });
  const shake = useAnimationControls();
  const [focused, setFocused] = useState(false);
  const [shudder, setShudder] = useState(false);
  const [flutter, setFlutter] = useState(-1);
  const [entered, setEntered] = useState(false);
  const [sheet, setSheet] = useState<Sheet>({ w: 420, h: 600, cx: 0, cy: 0 });
  const [burst, setBurst] = useState(0);
  const firstScreen = useRef(true);

  // Where the sheet sits, so the documents know where to pile up and fan out from.
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const root = rootRef.current;
    if (!wrap || !root || !size.w) return;
    const a = wrap.getBoundingClientRect();
    const b = root.getBoundingClientRect();
    setSheet({ w: a.width, h: a.height, cx: a.left + a.width / 2 - (b.left + b.width / 2), cy: a.top + a.height / 2 - (b.top + b.height / 2) });
  }, [size.w, size.h]);

  useEffect(() => {
    firstScreen.current = false;
    const t = setTimeout(() => setEntered(true), 2200);
    return () => clearTimeout(t);
  }, []);

  // A failed submit shudders the whole stack.
  useEffect(() => {
    if (form.errorSeq === 0 || reducedMotion) return;
    setShudder(true);
    void shake.start({ x: [0, -12, 11, -8, 5, -2, 0], rotate: [0, -0.8, 0.7, -0.4, 0.2, 0, 0], transition: { duration: 0.55 } });
    const t = setTimeout(() => setShudder(false), 700);
    return () => clearTimeout(t);
  }, [form.errorSeq, reducedMotion, shake]);

  // Now and then one document flutters up and settles back.
  useEffect(() => {
    if (reducedMotion || !visible) return;
    let off: ReturnType<typeof setTimeout> | undefined;
    const id = setInterval(() => {
      setFlutter(Math.floor(Math.random() * DOCS.length));
      off = setTimeout(() => setFlutter(-1), 1100);
    }, 5200);
    return () => {
      clearInterval(id);
      if (off) clearTimeout(off);
    };
  }, [reducedMotion, visible]);

  const celebrate = form.status === 'success' && form.outcome === 'celebrate';
  useEffect(() => {
    if (celebrate && !reducedMotion) setBurst((b) => b + 1);
  }, [celebrate, reducedMotion]);

  const phase = reducedMotion
    ? 'idle'
    : form.status === 'loading' || (form.status === 'success' && form.outcome === 'advance')
      ? 'gather'
      : celebrate
        ? 'fan'
        : shudder
          ? 'shudder'
          : 'idle';

  const targets = useMemo(() => (size.w ? computeTargets(size.w, size.h, sheet, reducedMotion, entered) : []), [size.w, size.h, sheet, reducedMotion, entered]);
  const narrow = size.w > 0 && size.w < 760;

  const rigAnim = celebrate
    ? { y: -26, scale: 1.025, rotate: -0.6 }
    : form.status === 'success'
      ? { y: -10, scale: 1.01, rotate: 0 }
      : form.status === 'loading'
        ? { y: 2, scale: 0.985, rotate: 0 }
        : focused
          ? { y: -6, scale: 1.004, rotate: 0 }
          : { y: 0, scale: 1, rotate: 0 };
  const lifted = celebrate || focused;
  const rotY = useTransform(px, [-1, 1], [reducedMotion ? 0 : -3.2, reducedMotion ? 0 : 3.2]);
  const rotX = useTransform(py, [-1, 1], [reducedMotion ? 0 : 2.6, reducedMotion ? 0 : -2.6]);
  const springy = reducedMotion ? { duration: 0 } : { type: 'spring' as const, stiffness: 160, damping: 17 };
  const dir = SCREEN_ORDER.indexOf(screen);

  return (
    <div
      ref={rootRef}
      className="v2-root"
      data-dark={dark ? 'true' : 'false'}
      data-narrow={narrow ? 'true' : 'false'}
      data-paused={visible && !reducedMotion ? undefined : 'true'}
      data-reduced={reducedMotion ? 'true' : undefined}
    >
      <div className="v2-bg" aria-hidden="true">
        <span className="v2-blob v2-blob-a" />
        <span className="v2-blob v2-blob-b" />
        <span className="v2-dots" />
      </div>

      <div className="v2-docs" aria-hidden="true">
        {targets.map((c, i) => (
          <Doc key={DOCS[i].kind} def={DOCS[i]} c={c} phase={phase} fluttering={flutter === i} fx={px} fy={py} />
        ))}
      </div>

      <div
        className="v2-stage"
        onFocusCapture={() => setFocused(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
        }}
      >
        <motion.div className="v2-shake" animate={shake}>
          <motion.div className="v2-tilt" style={{ rotateX: rotX, rotateY: rotY, transformPerspective: 1400 }}>
            <div className="v2-wrap" ref={wrapRef}>
              <motion.div
                className="v2-under"
                initial={{ rotate: -2.2, x: -6, y: 4 }}
                animate={{ rotate: reducedMotion ? -2.2 : [-2.2, -2.2 + (dir % 2 ? 3 : -3), -2.2], x: celebrate ? -16 : -6, y: 4 }}
                transition={{ duration: reducedMotion ? 0 : 0.7 }}
              />
              <motion.div
                className="v2-under"
                initial={{ rotate: 1.8, x: 7, y: 7 }}
                animate={{ rotate: reducedMotion ? 1.8 : [1.8, 1.8 + (dir % 2 ? -3 : 3), 1.8], x: celebrate ? 17 : 7, y: 7 }}
                transition={{ duration: reducedMotion ? 0 : 0.7, delay: reducedMotion ? 0 : 0.05 }}
              />
              <motion.div className="v2-rig" animate={rigAnim} transition={springy}>
                <motion.span className="v2-shadow" animate={{ opacity: lifted ? 0.62 : 0.4, scale: lifted ? 1.03 : 1, y: lifted ? 26 : 16 }} transition={springy} aria-hidden="true" />
                <AnimatePresence initial>
                  <motion.div
                    key={screen}
                    className="v2-slot"
                    initial={reducedMotion ? false : { y: firstScreen.current ? 130 : 70, scale: 0.94, rotate: dir % 2 ? 3 : -3, opacity: 0, zIndex: 3 }}
                    animate={{ y: 0, scale: 1, rotate: 0, opacity: 1, zIndex: 3, transition: reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 130, damping: 17, delay: firstScreen.current ? 0.3 : 0.12 } }}
                    exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { y: 46, x: -70, rotate: -5, scale: 0.95, opacity: 0, zIndex: 1, transition: { duration: 0.5, ease: [0.5, 0, 0.75, 0] } }}
                  >
                    <div className="v2-paper">
                      <SheetFace screen={screen} f={form} reduced={reducedMotion} first={firstScreen.current} />
                    </div>
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      <AnimatePresence>{burst > 0 && celebrate && !reducedMotion ? <Confetti key={burst} sheet={sheet} /> : null}</AnimatePresence>
    </div>
  );
}
