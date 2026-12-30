/** Lenis and GSAP on one clock, so pinned scenes and smooth scrolling never drift apart by a frame. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

import { LOW_POWER } from '../site/home/engine';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, ScrollTrigger, SplitText };
export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis: Lenis | null = null;

export function useSmoothPage() {
  useEffect(() => {
    if (calm()) return;
    // A small computer keeps the browser's own scrolling, which costs nothing.
    if (LOW_POWER) return;
    const smooth = new Lenis({ lerp: 0.11, wheelMultiplier: 1, anchors: false });
    lenis = smooth;
    const tick = (seconds: number) => smooth.raf(seconds * 1000);
    smooth.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      smooth.destroy();
      lenis = null;
    };
  }, []);
}

export function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.4 });
  else el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });
}

export function toTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true });
  else window.scrollTo(0, 0);
}

/** Builds a scroll scene in `ref` and undoes all of it on leaving. With reduced motion nothing is built: CSS shows the end state. */
export function useScroll(ref: RefObject<HTMLElement | null>, build: (el: HTMLElement, wide: boolean) => void | (() => void), again: unknown[] = []) {
  const make = useRef(build);
  useLayoutEffect(() => {
    make.current = build;
  });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || calm()) return;
    const media = gsap.matchMedia(el);
    media.add({ wide: '(min-width: 900px)', narrow: '(max-width: 899px)' }, (context) => make.current(el, Boolean(context.conditions?.wide)));
    return () => media.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, ...again]);
}

/** Headline lines rise out of a mask when they scroll in, like a page leaving the slot. */
export function useRise(ref: RefObject<HTMLElement | null>, delay = 0) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || calm()) return;
    let gone = false;
    let undo: (() => void) | undefined;
    gsap.set(el, { autoAlpha: 0 });
    // Lines can only be measured with the real font.
    void document.fonts.ready.then(() => {
      if (gone) return;
      const context = gsap.context(() => {
        gsap.set(el, { autoAlpha: 1 });
        SplitText.create(el, {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          onSplit: (split) => gsap.from(split.lines, { yPercent: 108, duration: 1.1, delay, stagger: 0.09, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }),
        });
      }, el);
      undo = () => context.revert();
    });
    return () => {
      gone = true;
      undo?.();
      gsap.set(el, { clearProps: 'all' });
    };
  }, [ref, delay]);
}
