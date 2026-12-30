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
        let failed = false;
        const context = kit.gsap.context(() => {
          try {
            return make.current(kit, el, window.innerWidth > 900);
          } catch (error) {
            failed = true;
            console.warn('[scene]', error);
          }
        }, el);
        // A scene that cannot be built must never leave its section hidden.
        if (failed) context.revert();
        else undo = () => context.revert();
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

type Playable = { play(): unknown; pause(): unknown };

/** Plays a loop only while `el` is on screen. Returns how to stop watching. */
export function playInView(el: Element, line: Playable, share = 0.35) {
  const seen = new IntersectionObserver(([entry]) => void (entry.isIntersecting ? line.play() : line.pause()), { threshold: share });
  seen.observe(el);
  return () => seen.disconnect();
}

/**
 * Plays `line` once, when `el` comes in or is already above the screen (a page reloaded half-way down). Used in place of
 * ScrollTrigger's `once`: those triggers remove themselves while GSAP is still counting them, which breaks the scene.
 */
export function playOnce(el: Element, line: Playable) {
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
      seen.disconnect();
      line.play();
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  seen.observe(el);
  return () => seen.disconnect();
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
