/**
 * V12 timing engine. Every animated screen is a pure function of a progress value `t` (0..1), so the same
 * scene can loop on its own, be scrubbed in the story player, or sit still when the reader prefers less motion.
 */
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Linear progress of `t` between a and b, clamped to 0..1. */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
/** Eased progress of one phase. */
export const ph = (t: number, a: number, b: number) => easeOut(seg(t, a, b));
/** 1 while t is inside [a, b], fading in and out over `f`. */
export const win = (t: number, a: number, b: number, f = 0.03) => Math.min(seg(t, a - f, a), 1 - seg(t, b, b + f));
/** Characters of `text` typed by progress p. */
export const typed = (text: string, p: number) => text.slice(0, Math.round(text.length * clamp(p)));

/** True while the element is on screen (with a margin), so off-screen loops stop costing frames. */
export function useOnScreen(ref: RefObject<Element | null>, margin = '120px') {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setOn(entry.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return on;
}

/** A looping clock in 0..1 over `seconds`. Reduced motion holds a meaningful still frame instead. */
export function useLoop(seconds: number, active: boolean, still = 0.62) {
  const reduce = useReducedMotion();
  const [t, setT] = useState(reduce ? still : 0);
  const tRef = useRef(t);
  useEffect(() => {
    if (reduce) {
      setT(still);
      return;
    }
    if (!active) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      tRef.current = (tRef.current + dt / seconds) % 1;
      setT(tRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seconds, active, reduce, still]);
  return t;
}

/** Story player state: chapters of given durations (seconds), play/pause, seek and chapter jumps. */
export function usePlayer(durations: number[], active: boolean) {
  const reduce = useReducedMotion();
  const total = durations.reduce((a, b) => a + b, 0);
  const starts = durations.map((_, i) => durations.slice(0, i).reduce((a, b) => a + b, 0));
  const [time, setTime] = useState(() => (reduce ? durations[0] * 0.7 : 0));
  const [playing, setPlaying] = useState(!reduce);
  const timeRef = useRef(time);
  timeRef.current = time;

  useEffect(() => {
    if (!playing || !active) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setTime((prev) => (prev + dt) % total);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, active, total]);

  let index = 0;
  for (let i = 0; i < starts.length; i++) if (time >= starts[i]) index = i;
  const local = clamp((time - starts[index]) / durations[index]);

  const seek = useCallback((s: number) => setTime(clamp(s, 0, total - 0.001)), [total]);
  const goto = useCallback(
    (i: number) => {
      const s = durations.slice(0, i).reduce((a, b) => a + b, 0);
      setTime(s + (reduce ? durations[i] * 0.7 : 0.001));
    },
    [durations, reduce],
  );
  const toggle = useCallback(() => setPlaying((p) => !p), []);

  return { time, total, starts, index, local, playing, setPlaying, toggle, seek, goto, reduce: !!reduce };
}

/** Width-driven scale for screens authored at a fixed pixel size. */
export function useFitScale(ref: RefObject<HTMLElement | null>, designWidth: number) {
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / designWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, designWidth]);
  return scale;
}
