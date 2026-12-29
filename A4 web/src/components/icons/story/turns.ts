/**
 * Keeps the feature icons alive: one after another, the icons in view play their story. About four move at any
 * moment, so a page full of icons stays smooth.
 */
const EVERY_MS = 450;
const inView: { svg: SVGSVGElement; play: () => void }[] = [];
let timer: number | undefined;
let at = -1;

function tick() {
  if (!inView.length) {
    window.clearInterval(timer);
    timer = undefined;
    return;
  }
  if (document.hidden) return;
  at = (at + 1) % inView.length;
  inView[at].play();
}

/** Joins the round while the icon is on the screen; call the result to leave. */
export function takeTurns(svg: SVGSVGElement, play: () => void) {
  const me = { svg, play };
  const leave = () => {
    const i = inView.indexOf(me);
    if (i >= 0) inView.splice(i, 1);
  };
  const seen = new IntersectionObserver((entries) => {
    leave();
    if (!entries[entries.length - 1].isIntersecting) return;
    inView.push(me);
    timer ??= window.setInterval(tick, EVERY_MS);
  });
  seen.observe(svg);
  return () => {
    seen.disconnect();
    leave();
  };
}
