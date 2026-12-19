/**
 * The sign-in scene ("Stamped Stack"): a drifting stack of real A4 documents (bill, resume, certificate,
 * labels, ID card, biodata…) with pointer parallax, and the front sheet is the form.
 *
 *   - a SEZNIK seal thumps onto the sheet's corner on load and on every screen change,
 *   - focus lifts the sheet and draws a pen underline under the field (auth-scene.css),
 *   - busy: the documents gather into a tidy pile behind the sheet and a signature is written across the button,
 *   - error: the stack shudders and a red REJECTED stamp lands,
 *   - done 'sent' (a code went out): a small SENT stamp,
 *   - done 'signed': a green SIGNED IN stamp, the sheet folds away into a paper plane that flies off while the
 *     documents fan out in an arc with a burst of paper bits.
 *
 * The page drives it with explicit props (busy / error / done); the scene never looks at the auth logic.
 * Everything is transforms and opacity, so it maps to Reanimated on the phone (src/components/auth-scene).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion, useTransform, type MotionValue, type Variants } from 'motion/react';

import { useScheme } from '~/lib/theme';
import { DOC_RATIO, SceneDoc, type SceneDocKind } from './docs';
import { ArrowLeft, Plane, Seal, SeznikMark, Stamp, rng, useContainerSize, usePageVisible, usePointerField } from './parts';
import './auth-scene.css';

export type SceneDone = 'signed' | 'sent' | null;

/* ------------------------------------------------------------------ the documents */

type DocDef = {
  kind: SceneDocKind;
  /** 0.45 (far) … 1 (near): size, opacity, parallax and stacking. */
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
  still: boolean;
  entered: boolean;
};

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function computeTargets(W: number, H: number, sheet: Sheet, narrow: boolean, still: boolean, entered: boolean): DocTargets[] {
  const baseW = narrow ? clamp(W * 0.3, 92, 140) : clamp(W * 0.15, 120, 220);
  const fanW = narrow ? clamp(W * 0.24, 80, 120) : clamp(W * 0.13, 110, 190);
  const n = DOCS.length;
  return DOCS.map((def, i) => {
    const isCard = def.kind === 'idcard';
    const w = baseW * (0.55 + 0.45 * def.depth) * (isCard ? 1.15 : 1);
    const h = w * DOC_RATIO[def.kind];
    const ox = narrow ? def.narrow[0] * W : def.wide[0] * W;
    const oy = narrow ? -H / 2 + def.narrow[1] + h * 0.18 : def.wide[1] * H;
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
      ox,
      oy,
      rot: def.rot,
      op: narrow ? 0.55 + 0.4 * def.depth : 0.5 + 0.5 * def.depth,
      gx: sheet.cx + ((i % 3) - 1) * 3,
      gy: narrow ? -H / 2 + 70 + (i - n / 2) * 2 : sheet.cy + (i - n / 2) * 3.4,
      grot,
      gsc: narrow ? 0.7 : gw / w,
      fx,
      fy,
      frot: (a * 180) / Math.PI,
      fsc: fanW / w,
      still,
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
    transition: c.still ? { duration: 0 } : { type: 'spring', stiffness: 70, damping: 15, delay: c.entered ? c.i * 0.02 : c.i * 0.08 + 0.1 },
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

function Doc({ def, c, phase, fluttering, warm, fx, fy }: { def: DocDef; c: DocTargets; phase: string; fluttering: boolean; warm: boolean; fx: MotionValue<number>; fy: MotionValue<number> }) {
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
  const entering =
    c.still || warm
      ? { x: c.ox, y: c.oy, rotate: c.rot, scale: 1, opacity: c.op }
      : { x: c.ox, y: c.oy + 180, rotate: c.rot + (c.i % 2 ? 16 : -16), scale: 0.72, opacity: 0 };
  return (
    <motion.div
      className="as-doc-pos"
      style={{ zIndex: c.z, width: c.w, marginLeft: -c.w / 2, marginTop: -c.h / 2 }}
      custom={c}
      variants={DOC_VARIANTS}
      initial={entering}
      animate={phase === 'idle' && fluttering ? 'flutter' : phase}
    >
      <motion.div className="as-doc-par" style={{ x: px, y: py }}>
        <div className="as-doc" style={style}>
          <SceneDoc kind={def.kind} />
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ paper-bit confetti */

const BIT_COLORS = ['#00b451', '#5bde93', '#ffb7a4', '#d9f1e3', '#141b18', '#ffffff', '#00b451', '#ffe2d9'];

function Confetti({ sheet }: { sheet: Sheet }) {
  const bits = useMemo(() => {
    const r = rng(2026);
    return Array.from({ length: 56 }, (_, i) => {
      const ang = (-160 + r() * 140) * (Math.PI / 180);
      const speed = 200 + r() * 360;
      return {
        i,
        vx: Math.cos(ang) * speed,
        peak: -Math.sin(-ang) * speed * 0.9 - 40,
        drop: 120 + r() * 260,
        rot: (r() - 0.5) * 900,
        dur: 1.5 + r() * 0.9,
        delay: 1.4 + r() * 0.25,
        color: BIT_COLORS[i % BIT_COLORS.length],
        w: 8 + r() * 9,
        h: 5 + r() * 6,
        round: r() > 0.7,
      };
    });
  }, []);
  return (
    <div className="as-confetti" aria-hidden="true" style={{ left: `calc(50% + ${sheet.cx}px)`, top: `calc(50% + ${sheet.cy - sheet.h * 0.22}px)` }}>
      {bits.map((b) => (
        <motion.span
          key={b.i}
          className="as-bit"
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

/* ------------------------------------------------------------------ the sheet's curled corner */

function Curl() {
  return (
    <svg className="as-curl" viewBox="0 0 46 46" aria-hidden="true">
      <defs>
        <linearGradient id="as-curl" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--as-curl-a)' }} />
          <stop offset="0.55" style={{ stopColor: 'var(--as-curl-b)' }} />
          <stop offset="1" style={{ stopColor: 'var(--as-curl-c)' }} />
        </linearGradient>
        <linearGradient id="as-curlsh" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      <path d="M46 0L0 46L0 0Z" fill="url(#as-curl)" />
      <path d="M46 0L0 46L-10 56L56 -10Z" fill="url(#as-curlsh)" opacity="0.5" />
    </svg>
  );
}

/* ------------------------------------------------------------------ the scene */

/** When the scene was last on screen: moving between sign-in steps should not replay the whole entrance. */
let lastSeenAt = 0;

/** How long the finishes take, so the page can wait before moving on. */
export const SCENE_TIMING = { signed: 2600, sent: 1100, reducedSigned: 700, reducedSent: 450 } as const;

type Props = {
  /** Changing it turns the page: the sheet slides under the pile and the next one rises, and the seal re-stamps. */
  screenKey: string;
  title: string;
  sub?: ReactNode;
  /** Where the back arrow goes; null hides it. */
  back?: string | null;
  busy?: boolean;
  /** Each new error (it was empty, now it has text) shudders the stack and stamps REJECTED. */
  error?: string | null;
  done?: SceneDone;
  doneTitle?: string;
  doneSub?: string;
  children: ReactNode;
};

export function AuthScene({ screenKey, title, sub, back = null, busy = false, error = null, done = null, doneTitle, doneSub, children }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dark = useScheme() === 'dark';
  const reduced = !!useReducedMotion();
  const visible = usePageVisible();
  const size = useContainerSize(rootRef);
  const narrow = size.w > 0 && size.w < 760;
  const { x: px, y: py } = usePointerField(rootRef, reduced);
  const shake = useAnimationControls();

  const [warm] = useState(() => Date.now() - lastSeenAt < 20_000);
  const [entered, setEntered] = useState(warm);
  const [focused, setFocused] = useState(false);
  const [flutter, setFlutter] = useState(-1);
  const [sheet, setSheet] = useState<Sheet>({ w: 420, h: 600, cx: 0, cy: 0 });
  const [planeOn, setPlaneOn] = useState(false);

  // A new error: shudder + REJECTED. Tracked while rendering (not in an effect) so every failed attempt counts.
  const [prevError, setPrevError] = useState(error);
  const [rejectSeq, setRejectSeq] = useState(0);
  const [rejectOn, setRejectOn] = useState(false);
  const [shudder, setShudder] = useState(false);
  if (error !== prevError) {
    setPrevError(error);
    if (error) {
      setRejectSeq((n) => n + 1);
      setRejectOn(true);
      setShudder(!reduced);
    }
  }

  useEffect(
    () => () => {
      lastSeenAt = Date.now();
    },
    [],
  );

  useEffect(() => {
    if (warm) return;
    const t = setTimeout(() => setEntered(true), 2200);
    return () => clearTimeout(t);
  }, [warm]);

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
    if (rejectSeq === 0) return;
    if (!reduced) void shake.start({ x: [0, -12, 11, -8, 5, -2, 0], rotate: [0, -0.8, 0.7, -0.4, 0.2, 0, 0], transition: { duration: 0.55 } });
    const a = setTimeout(() => setShudder(false), 700);
    const b = setTimeout(() => setRejectOn(false), 1700);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [rejectSeq, reduced, shake]);

  // Now and then one document flutters up and settles back.
  useEffect(() => {
    if (reduced || !visible) return;
    let off: ReturnType<typeof setTimeout> | undefined;
    const id = setInterval(() => {
      setFlutter(Math.floor(Math.random() * DOCS.length));
      off = setTimeout(() => setFlutter(-1), 1100);
    }, 5200);
    return () => {
      clearInterval(id);
      if (off) clearTimeout(off);
    };
  }, [reduced, visible]);

  const celebrate = done === 'signed' && !reduced;
  // The plane leaves a beat after the stamp lands, while the sheet folds (auth-scene.css).
  useEffect(() => {
    if (!celebrate) return;
    const on = setTimeout(() => setPlaneOn(true), 1500);
    const off = setTimeout(() => setPlaneOn(false), 3100);
    return () => {
      clearTimeout(on);
      clearTimeout(off);
      setTimeout(() => setPlaneOn(false), 0);
    };
  }, [celebrate]);

  const phase = reduced ? 'idle' : celebrate ? 'fan' : busy || done === 'sent' ? 'gather' : shudder ? 'shudder' : 'idle';
  const targets = useMemo(() => (size.w ? computeTargets(size.w, size.h, sheet, narrow, reduced, entered) : []), [size.w, size.h, sheet, narrow, reduced, entered]);

  const rigAnim = celebrate
    ? { y: -26, scale: 1.025, rotate: -0.6 }
    : done
      ? { y: -10, scale: 1.01, rotate: 0 }
      : busy
        ? { y: 2, scale: 0.985, rotate: 0 }
        : focused
          ? { y: -6, scale: 1.004, rotate: 0 }
          : { y: 0, scale: 1, rotate: 0 };
  const lifted = celebrate || focused;
  const rotY = useTransform(px, [-1, 1], [reduced || narrow ? 0 : -3.2, reduced || narrow ? 0 : 3.2]);
  const rotX = useTransform(py, [-1, 1], [reduced || narrow ? 0 : 2.6, reduced || narrow ? 0 : -2.6]);
  const springy = reduced ? { duration: 0 } : { type: 'spring' as const, stiffness: 160, damping: 17 };
  const doneKind = done === 'sent' ? 'sent' : 'signed';

  return (
    <div
      ref={rootRef}
      className="as-root"
      data-dark={dark ? 'true' : 'false'}
      data-narrow={narrow ? 'true' : 'false'}
      data-paused={visible && !reduced ? undefined : 'true'}
      data-reduced={reduced ? 'true' : undefined}
      data-fly={celebrate ? 'true' : undefined}
    >
      <div className="as-bg" aria-hidden="true">
        <span className="as-blob as-blob-a" />
        <span className="as-blob as-blob-b" />
        <span className="as-dots" />
      </div>

      <div className="as-docs" aria-hidden="true">
        {targets.map((c, i) => (
          <Doc key={DOCS[i].kind} def={DOCS[i]} c={c} phase={phase} fluttering={flutter === i} warm={warm} fx={px} fy={py} />
        ))}
      </div>

      <div
        className="as-stage"
        onFocusCapture={() => setFocused(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
        }}
      >
        <motion.div className="as-shake" animate={shake}>
          <motion.div className="as-tilt" style={{ rotateX: rotX, rotateY: rotY, transformPerspective: 1400 }}>
            <div className="as-wrap" ref={wrapRef}>
              <span className="as-under as-under-a" aria-hidden="true" />
              <span className="as-under as-under-b" aria-hidden="true" />
              <motion.div className="as-rig" animate={rigAnim} transition={springy}>
                <motion.span className="as-shadow" animate={{ opacity: lifted ? 0.62 : 0.4, scale: lifted ? 1.03 : 1, y: lifted ? 26 : 16 }} transition={springy} aria-hidden="true" />
                <AnimatePresence initial>
                  <motion.div
                    key={screenKey}
                    className="as-slot"
                    initial={reduced ? false : { y: warm || entered ? 70 : 130, scale: 0.94, rotate: screenKey.length % 2 ? 3 : -3, opacity: 0 }}
                    animate={{ y: 0, scale: 1, rotate: 0, opacity: 1, transition: reduced ? { duration: 0 } : { type: 'spring', stiffness: 130, damping: 17, delay: warm || entered ? 0.12 : 0.3 } }}
                    exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { y: 46, x: -70, rotate: -5, scale: 0.95, opacity: 0, transition: { duration: 0.45, ease: [0.5, 0, 0.75, 0] } }}
                  >
                    <div className="as-paper">
                      <div className="as-face">
                        <div className="as-brand">
                          <span className="as-brand-l">
                            <SeznikMark size={26} />
                            <b>Seznik A4</b>
                          </span>
                          <span className="as-chip">A4 · 210 × 297 mm</span>
                        </div>
                        <div className="as-body" data-done={done ? 'true' : undefined} aria-hidden={done ? true : undefined}>
                          <div className="as-head">
                            {back ? (
                              <Link to={back} className="as-back" aria-label="Back">
                                <ArrowLeft />
                              </Link>
                            ) : null}
                            <h1 className="as-title">{title}</h1>
                            {sub ? <p className="as-sub">{sub}</p> : null}
                          </div>
                          <div className="as-content">{children}</div>
                        </div>
                        <AnimatePresence>
                          {done ? (
                            <motion.div key="done" className="as-done" role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }} transition={{ duration: reduced ? 0 : 0.25, delay: reduced ? 0 : 0.5 }}>
                              <h2>{doneTitle ?? (doneKind === 'signed' ? 'You’re signed in' : 'Code sent')}</h2>
                              <p>{doneSub ?? (doneKind === 'signed' ? 'Opening your account…' : 'Check your messages.')}</p>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                        <Curl />
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </motion.div>

              <div className="as-overlay" aria-hidden="true">
                <Seal key={screenKey} reduced={reduced} delay={warm || entered ? 0.35 : 0.9} />
                <AnimatePresence>
                  {rejectOn && !done ? (
                    <motion.div key={`rej-${rejectSeq}`} className="as-stamp-layer" exit={{ opacity: 0, transition: { duration: 0.35 } }}>
                      <Stamp kind="rejected" reduced={reduced} />
                    </motion.div>
                  ) : null}
                </AnimatePresence>
                {done ? (
                  <div className={`as-stamp-layer as-ok as-ok-${doneKind}`}>
                    <Stamp kind={doneKind} reduced={reduced} />
                  </div>
                ) : null}
                {planeOn ? <Plane /> : null}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {celebrate ? <Confetti sheet={sheet} /> : null}
    </div>
  );
}
