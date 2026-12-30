/**
 * Timing engine for the home page scenes (from the V11 lab). Every animated scene is a pure function of a
 * progress value `t` (0..1), so it can loop on its own while on screen, or hold a still frame when the
 * reader prefers less motion.
 */
import { useReducedMotion } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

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
export function useOnScreen(ref: RefObject<Element | null>, margin = '80px') {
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

/** A computer with little memory or few cores (4 GB laptops, cheap phones). */
export const LOW_POWER = typeof navigator !== 'undefined' && (((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
/** Each tick redraws a scene in React, so scenes run at 30 pictures a second, 20 on a small computer. */
const FRAME_MS = LOW_POWER ? 50 : 33;

if (LOW_POWER) document.documentElement.classList.add('lite');

let scrolledAt = 0;
if (typeof window !== 'undefined') window.addEventListener('scroll', () => (scrolledAt = performance.now()), { passive: true });
/** A frame longer than this while scrolling means the computer is busy: the small scenes wait until the scroll ends. */
const BUSY_MS = 22;

/** A looping clock in 0..1 over `seconds`, running only while `active`. Reduced motion holds a still frame. */
export function useLoop(seconds: number, active: boolean, still = 0.62) {
  const reduce = useReducedMotion();
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  useEffect(() => {
    if (reduce || !active) return;
    let raf = 0;
    let last = performance.now();
    let frame = last;
    let held = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const took = now - frame;
      frame = now;
      if (now - scrolledAt < 140 && (LOW_POWER || took > BUSY_MS)) held = now + 200;
      if (now < held) {
        last = now;
        return;
      }
      if (now - last < FRAME_MS - 4) return;
      // rAF's timestamp can be a little older than the performance.now() read above: never step backwards.
      const dt = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      tRef.current = (tRef.current + dt / seconds) % 1;
      setT(tRef.current);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seconds, active, reduce]);
  return reduce ? still : t;
}

/** A loop that runs while the referenced element is on screen. */
export function useSceneClock(seconds: number, still = 0.62) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const t = useLoop(seconds, on, still);
  return { ref, t, on };
}

/** Width-driven scale for screens authored at a fixed pixel size. */
export function useFitScale(ref: RefObject<HTMLElement | null>, designWidth: number) {
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // ResizeObserver reports the first size as soon as it starts observing.
    const ro = new ResizeObserver(() => setScale(el.clientWidth / designWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, designWidth]);
  return scale;
}

/** True when the viewport is at most `px` wide. */
export function useNarrow(px = 760) {
  const q = `(max-width: ${px}px)`;
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return narrow;
}
