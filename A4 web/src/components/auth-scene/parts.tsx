/**
 * Small pieces of the sign-in scene: hooks (container size, tab visibility, pointer parallax), icons, the
 * rubber stamps (SIGNED IN / REJECTED / SENT), the SEZNIK seal and the paper plane.
 * Everything animates with transforms and opacity only; the speckled ink is an SVG filter (web only; the
 * phone uses plain strokes).
 */
import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { motion, useAnimationFrame, useMotionValue, useSpring } from 'motion/react';

/* ------------------------------------------------------------------ hooks */

/** Tiny seeded random numbers, so the scene looks the same on every render. */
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
 * Pointer position over `ref` as spring-smoothed -1..1 values. With a mouse it follows the pointer; on
 * touch (or before the mouse moves) it sways gently on its own so the scene never looks dead.
 */
export function usePointerField(ref: RefObject<HTMLElement | null>, still: boolean) {
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const x = useSpring(tx, { stiffness: 70, damping: 18, mass: 0.8 });
  const y = useSpring(ty, { stiffness: 70, damping: 18, mass: 0.8 });
  const usedMouse = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || still) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      usedMouse.current = true;
      const r = el.getBoundingClientRect();
      tx.set(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)));
      ty.set(Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)));
    };
    el.addEventListener('pointermove', onMove);
    return () => el.removeEventListener('pointermove', onMove);
  }, [ref, still, tx, ty]);

  useAnimationFrame((t) => {
    if (still || usedMouse.current) return;
    tx.set(Math.sin(t / 3300) * 0.6);
    ty.set(Math.cos(t / 4300) * 0.45);
  });

  return { x, y };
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

export function GoogleG({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 12-2.1 16-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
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

export function PhoneIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </svg>
  );
}

export function ArrowLeft({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function WarnIcon({ size = 14 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l10 18H2L12 3z" />
      <path d="M12 10v5M12 18.2v.1" />
    </svg>
  );
}

/** The paper plane, two tones, pointing right. */
export function PlaneIcon({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 120 74" fill="none" aria-hidden="true">
      <path d="M2 36 L118 3 L84 71 L58 49 Z" fill="#ffffff" stroke="var(--as-green-ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M58 49 L118 3 L64 58 Z" fill="#cfe0d4" stroke="var(--as-green-ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M58 49 L62 70 L84 71 Z" fill="#a9c8b4" stroke="var(--as-green-ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M2 36 L58 49" stroke="var(--as-green-ink)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ rubber stamps */

export type StampKind = 'signed' | 'rejected' | 'sent';

const STAMPS: Record<StampKind, { text: string; sub: string; color: string; rotate: number }> = {
  signed: { text: 'SIGNED IN', sub: 'SEZNIK A4', color: 'var(--as-stamp-green)', rotate: -9 },
  rejected: { text: 'REJECTED', sub: 'TRY AGAIN', color: 'var(--as-stamp-red)', rotate: 8 },
  sent: { text: 'SENT', sub: 'CODE ON ITS WAY', color: 'var(--as-stamp-green)', rotate: -6 },
};

/** A rubber stamp that thumps onto the sheet: drops, squashes, settles, and an ink ring spreads. */
export function Stamp({ kind, reduced }: { kind: StampKind; reduced: boolean }) {
  const spec = STAMPS[kind];
  const id = useId().replace(/:/g, '');
  const big = kind === 'signed';
  const w = big ? 250 : 200;
  const h = big ? 104 : 86;
  return (
    <div className={`as-stamp-slot as-stamp-${kind}`} aria-hidden="true">
      <motion.div
        className="as-stamp"
        style={{ color: spec.color, rotate: spec.rotate }}
        initial={reduced ? false : { scale: 2.6, y: -60, opacity: 0 }}
        animate={reduced ? { opacity: 1 } : { scale: [2.6, 0.9, 1.05, 1], y: [-60, 6, -2, 0], opacity: [0, 1, 1, 1] }}
        transition={{ duration: 0.55, times: [0, 0.55, 0.8, 1], ease: 'easeOut' }}
      >
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
          <defs>
            <filter id={`${id}-wear`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n" />
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 5.7" result="a" />
              <feComposite in="SourceGraphic" in2="a" operator="in" />
            </filter>
          </defs>
          <g filter={`url(#${id}-wear)`} stroke="currentColor" fill="currentColor">
            <rect x="3" y="3" width={w - 6} height={h - 6} rx="12" strokeWidth="4" fill="none" />
            <rect x="10" y="10" width={w - 20} height={h - 20} rx="8" strokeWidth="1.6" fill="none" />
            <text x={w / 2} y={h / 2 + (big ? 6 : 5)} textAnchor="middle" fontSize={big ? 33 : 28} fontWeight="800" letterSpacing="3" stroke="none" fontFamily="'Arial Black', 'Segoe UI', system-ui, sans-serif">
              {spec.text}
            </text>
            <text x={w / 2} y={h - 19} textAnchor="middle" fontSize="9.5" fontWeight="700" letterSpacing="3.4" stroke="none" fontFamily="system-ui, sans-serif">
              {spec.sub}
            </text>
          </g>
        </svg>
      </motion.div>
      {!reduced && (
        <motion.span
          className="as-ink-ring"
          style={{ borderColor: spec.color }}
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: [0.7, 1.9], opacity: [0.55, 0] }}
          transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
        />
      )}
    </div>
  );
}

/** The round SEZNIK seal that thumps onto the sheet's corner on load and on every screen change. */
export function Seal({ reduced, delay }: { reduced: boolean; delay: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <div className="as-seal-slot" aria-hidden="true">
      <motion.div
        className="as-seal"
        initial={reduced ? false : { scale: 2.5, y: -46, opacity: 0, rotate: -34 }}
        animate={reduced ? { opacity: 1 } : { scale: [2.5, 0.88, 1.06, 1], y: [-46, 5, -2, 0], opacity: [0, 1, 1, 1], rotate: [-34, -15, -13, -14] }}
        transition={{ duration: 0.6, delay, times: [0, 0.55, 0.8, 1], ease: 'easeOut' }}
      >
        <svg viewBox="0 0 96 96" width="100%" height="100%" fill="none">
          <defs>
            <path id={`${id}-arc`} d="M48 48 m-32 0 a32 32 0 1 1 64 0 a32 32 0 1 1 -64 0" />
            <filter id={`${id}-wear`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 5.4" result="a" />
              <feComposite in="SourceGraphic" in2="a" operator="in" />
            </filter>
          </defs>
          <g filter={`url(#${id}-wear)`} stroke="currentColor" fill="currentColor">
            <circle cx="48" cy="48" r="45" strokeWidth="3.4" fill="none" />
            <circle cx="48" cy="48" r="38.5" strokeWidth="1.2" fill="none" />
            <circle cx="48" cy="48" r="23" strokeWidth="1.2" fill="none" />
            <text fontSize="9.6" fontWeight="800" letterSpacing="1.9" stroke="none" fontFamily="system-ui, sans-serif">
              <textPath href={`#${id}-arc`} startOffset="0">
                SEZNIK A4 · VERIFIED ·
              </textPath>
            </text>
          </g>
        </svg>
        <span className="as-seal-mark">
          <SeznikMark size={26} />
        </span>
      </motion.div>
      {!reduced && (
        <motion.span
          className="as-seal-ring"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: [0.7, 1.7], opacity: [0.5, 0] }}
          transition={{ duration: 0.8, delay: delay + 0.3, ease: 'easeOut' }}
        />
      )}
    </div>
  );
}

/** The paper plane that leaves after a successful sign-in, with a dotted trail. */
export function Plane() {
  return (
    <div className="as-plane-slot" aria-hidden="true">
      <svg className="as-trail" viewBox="0 0 600 420" fill="none">
        <motion.path
          d="M0 400 C 120 360 260 300 340 210 S 520 40 600 0"
          stroke="var(--as-trail)"
          strokeWidth="2.4"
          strokeDasharray="2 9"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0.9 }}
          animate={{ pathLength: 1, opacity: [0.9, 0.9, 0] }}
          transition={{ duration: 1.5, ease: 'easeOut', times: [0, 0.7, 1] }}
        />
      </svg>
      <motion.div
        className="as-plane"
        initial={{ x: -10, y: 8, rotate: 6, scale: 0.35, opacity: 0 }}
        animate={{ x: [-10, 90, 240, 420, 640], y: [8, -40, -140, -270, -440], rotate: [6, -10, -24, -30, -34], scale: [0.35, 0.95, 1.08, 0.95, 0.6], opacity: [0, 1, 1, 1, 0] }}
        transition={{ duration: 1.5, ease: 'easeInOut', times: [0, 0.18, 0.45, 0.75, 1] }}
      >
        <PlaneIcon size={118} />
      </motion.div>
    </div>
  );
}
