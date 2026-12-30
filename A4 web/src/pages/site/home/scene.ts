/** Scroll scenes made with GSAP. Without it (still loading, or the reader prefers less motion) everything is simply in place. */
import { useEffect, useRef, type RefObject } from 'react';

type Kit = typeof import('./gsap-kit');
let ready: Kit | null = null;
let loading: Promise<Kit> | null = null;

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The kit if it is already here. */
export const kitNow = () => (ready && !calm() ? ready : null);

function loadKit() {
  loading ??= import('./gsap-kit').then((kit) => (ready = kit));
  return loading;
}

/** Builds a scene inside `ref` once; everything it made is undone when the section leaves. */
export function useScene(ref: RefObject<HTMLElement | null>, build: (kit: Kit, el: HTMLElement, wide: boolean) => void | (() => void)) {
  const make = useRef(build);
  useEffect(() => {
    if (calm()) return;
    let undo: (() => void) | undefined;
    let gone = false;
    void loadKit().then(
      (kit) => {
        const el = ref.current;
        if (gone || !el) return;
        const context = kit.gsap.context(() => make.current(kit, el, window.innerWidth > 900), el);
        undo = () => context.revert();
      },
      // Offline: the page stays as it is, without the movement.
      () => undefined,
    );
    return () => {
      gone = true;
      undo?.();
    };
  }, [ref]);
}

/** Letters of a headline open up when it scrolls in. One that is already on screen is left alone. */
export function useOpenLetters(ref: RefObject<HTMLElement | null>) {
  useScene(ref, ({ gsap, openLetters }, el) => {
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    el.style.visibility = 'hidden';
    // An observer costs nothing while scrolling, unlike one more scroll trigger for each headline.
    const context = gsap.context(() => undefined);
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        el.style.visibility = '';
        context.add(() => openLetters(el));
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      el.style.visibility = '';
      context.revert();
    };
  });
}
