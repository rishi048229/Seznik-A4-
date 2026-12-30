/** GSAP with the parts the site uses. Loaded on its own, after the page is on screen (see scene.ts). */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

// Sections arrive one by one, so the page must be measured again. That is slow work: only for a real change of
// height (sections that play by themselves move it by a line or two all the time), and never during a scroll.
const REAL_CHANGE = 60;
let height = 0;
let timer = 0;
let moved = 0;
window.addEventListener('scroll', () => (moved = performance.now()), { passive: true });
function measure() {
  if (performance.now() - moved < 250) {
    timer = window.setTimeout(measure, 260);
    return;
  }
  height = document.body.getBoundingClientRect().height;
  ScrollTrigger.refresh();
}
new ResizeObserver(([box]) => {
  if (Math.abs(box.contentRect.height - height) < REAL_CHANGE) return;
  window.clearTimeout(timer);
  timer = window.setTimeout(measure, 180);
}).observe(document.body);

/** Seconds one letter takes, and the most the last letter waits. */
const LETTER = 0.8;
const SPREAD = 0.7;

/**
 * Letters start stacked on the one before them and slide out into place. GSAP splits the text; the movement itself is
 * a CSS animation (motion.css, .is-opening) because tweening forty letters makes the browser lay out the page for each
 * one. The text is put back whole at the end, so selecting, copying and screen readers work as always.
 */
export function openLetters(el: HTMLElement) {
  // Everything is read before the first change.
  const onGreen = el.closest('.hm-cta') !== null;
  const css = getComputedStyle(el);
  const from = css.getPropertyValue('--green-ink').trim();
  const to = css.getPropertyValue('--green').trim();
  const split = SplitText.create(el, { type: 'words,chars' });
  const letters = split.chars as HTMLElement[];
  const gap = Math.min(0.022, SPREAD / letters.length);
  letters.forEach((letter, i) => (letter.style.animationDelay = `${(i * gap).toFixed(3)}s`));
  // Green words are painted with a gradient on the whole word, which single letters cannot show: colour them one by one.
  el.querySelectorAll('em').forEach((em) => {
    const inside = letters.filter((letter) => em.contains(letter));
    inside.forEach((letter, i) => {
      letter.style.color = onGreen ? '#fff' : gsap.utils.interpolate(from, to, Math.min(1, i / inside.length / 0.7));
      letter.style.setProperty('-webkit-text-fill-color', 'currentColor');
    });
  });
  el.classList.add('is-opening');
  const whole = () => {
    el.classList.remove('is-opening');
    split.revert();
  };
  gsap.delayedCall(LETTER + gap * letters.length + 0.05, whole);
}

export { gsap, ScrollTrigger, SplitText };
