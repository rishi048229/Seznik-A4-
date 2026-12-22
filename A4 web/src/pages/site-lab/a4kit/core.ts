/**
 * a4kit: shared building blocks for site-lab V14, V15 and V16 (animated app screens, A4 documents, the
 * printer, the story player). Nothing here is a variation itself; the gallery only loads V<n>/index.tsx.
 * Every screen is a pure function of a clock `t` (0..1), so the story player can pause, seek and loop it.
 */
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';

export const EASE = [0.16, 1, 0.3, 1] as const;
export const VIEW = { once: true, amount: 0.2 } as const;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Progress of t through [a, b], clamped to 0..1. */
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
/** The first part of a string, as if typed: p = 0..1. */
export const typed = (s: string, p: number) => s.slice(0, Math.round(s.length * clamp01(p)));
/** Smoothstep easing for values derived from t. */
export const ease = (p: number) => {
  const x = clamp01(p);
  return x * x * (3 - 2 * x);
};

export function useInView<T extends Element>(threshold = 0.15) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
}

/**
 * A looping clock for a standalone animated screen. It only ticks while the element is on screen.
 * With reduced motion it stays frozen on `still`, a frame that shows the finished state.
 */
export function useLoop<T extends Element>(ms: number, still = 0.8, fps = 24) {
  const reduce = useReducedMotion();
  const [ref, inView] = useInView<T>(0.05);
  const [t, setT] = useState(still);
  const tRef = useRef(t);
  useEffect(() => {
    if (reduce) {
      setT(still);
      return;
    }
    if (!inView) return;
    const start = performance.now() - tRef.current * ms;
    const id = window.setInterval(() => {
      const v = ((performance.now() - start) % ms) / ms;
      tRef.current = v;
      setT(v);
    }, 1000 / fps);
    return () => window.clearInterval(id);
  }, [inView, reduce, ms, still, fps]);
  return [ref, t] as const;
}

export interface StoryState {
  ref: React.RefObject<HTMLDivElement | null>;
  idx: number;
  t: number;
  playing: boolean;
  count: number;
  reduce: boolean;
  toggle: () => void;
  goTo: (i: number) => void;
  next: () => void;
  prev: () => void;
}

/**
 * Timeline for the story player: chapters of fixed length that play in order and loop.
 * Plays only while the player is on screen. Reduced motion: no autoplay, each chapter shows its finished frame.
 */
export function useStory(durations: readonly number[]): StoryState {
  const reduce = !!useReducedMotion();
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  const [idx, setIdx] = useState(0);
  const [t, setT] = useState(reduce ? 0.92 : 0);
  const [playing, setPlaying] = useState(!reduce);
  const st = useRef({ idx: 0, t: reduce ? 0.92 : 0 });

  useEffect(() => {
    if (!playing || !inView || reduce) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      let { idx: i, t: v } = st.current;
      v += dt / durations[i];
      if (v >= 1) {
        v = 0;
        i = (i + 1) % durations.length;
      }
      st.current = { idx: i, t: v };
      setIdx(i);
      setT(v);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, inView, reduce, durations]);

  const goTo = useCallback(
    (i: number) => {
      const n = (i + durations.length) % durations.length;
      const v = reduce ? 0.92 : 0;
      st.current = { idx: n, t: v };
      setIdx(n);
      setT(v);
      if (!reduce) setPlaying(true);
    },
    [durations.length, reduce]
  );

  return {
    ref,
    idx,
    t,
    playing,
    count: durations.length,
    reduce,
    toggle: () => {
      if (reduce) return goTo(st.current.idx + 1);
      setPlaying((p) => !p);
    },
    goTo,
    next: () => goTo(st.current.idx + 1),
    prev: () => goTo(st.current.idx - 1),
  };
}
