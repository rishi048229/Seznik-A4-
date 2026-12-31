/**
 * The end of a sign-in: the sheet shrinks to a blank page, folds into a paper plane and flies away.
 * One GSAP timeline moves everything (sheet, folds, flight, trail and paper bits), so nothing waits for a second clock.
 */
import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { useLayoutEffect, useRef } from 'react';

gsap.registerPlugin(MotionPathPlugin);

/** The three faces of the page at each fold. Every face keeps its number of corners, so it can turn into the next. */
const FOLDS = {
  page: ['35,0 60,0 85,0 85,70 35,70', '35,0 35,0 35,0', '85,0 85,0 85,0'],
  roof: ['35,25 60,0 85,25 85,70 35,70', '35,25 60,0 60,25', '85,25 60,0 60,25'],
  dart: ['46,58 60,0 74,58 74,70 46,70', '46,58 60,0 60,62', '74,58 60,0 60,62'],
  plane: ['2,36 118,3 84,71 58,49 30,42.5', '64,58 118,3 58,49', '84,71 62,70 58,49'],
};
const COLOURS = ['#00b451', '#5bde93', '#ffb7a4', '#d9f1e3', '#ffffff', '#00b451'];
const BITS = Array.from({ length: 26 }, (_, i) => i);

export function Flight({ sheet }: { sheet: { w: number; h: number; cx: number; cy: number } }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const root = el?.closest('.as-root');
    if (!el || !root) return;
    const context = gsap.context(() => {
      const q = gsap.utils.selector(el);
      const faces = q('.as-fold-face');
      const paper = root.querySelector('.as-slot:last-child .as-paper');
      const stamp = root.querySelector('.as-ok-signed');
      const right = root.clientWidth / 2 - sheet.cx + 160;
      const up = Math.max(260, root.clientHeight / 2 + 80);
      // It leaves along its own nose, dips, then sweeps up and out through the top right corner.
      const path = `M0 0 C ${right * 0.16} ${-up * 0.1} ${right * 0.3} ${up * 0.16} ${right * 0.48} ${up * 0.04} S ${right * 0.78} ${-up * 0.7} ${right} ${-up}`;
      /** The plane is drawn with its nose up; this turns it into the direction it flies. */
      const nose = 28;
      const launch = (Math.atan2(-up * 0.1, right * 0.16) * 180) / Math.PI + nose;
      gsap.set(q('.as-flight-trail path'), { attr: { d: path }, strokeDashoffset: 1 });
      gsap.set(q('.as-flight-plane'), { xPercent: -50, yPercent: -50, scale: 3.4, autoAlpha: 0 });

      const fold = (shape: keyof typeof FOLDS, seconds: number, at: string | number) => faces.forEach((face, i) => line.to(face, { attr: { points: FOLDS[shape][i] }, duration: seconds, ease: 'power2.inOut' }, at));
      const line = gsap.timeline();
      // The stamp has landed (0.75 s). The sheet turns into the blank page.
      line
        .to([paper, stamp], { scale: 0.42, autoAlpha: 0, duration: 0.42, ease: 'power2.in', force3D: true }, 0.78)
        .to(root.querySelector('.as-shadow'), { autoAlpha: 0, duration: 0.3 }, 0.78)
        .to(q('.as-flight-plane'), { autoAlpha: 1, duration: 0.2, ease: 'none' }, 1)
        .to(q('.as-flight-plane'), { scale: 1.5, duration: 0.6, ease: 'power2.out' }, 1);
      fold('roof', 0.24, 1.08);
      fold('dart', 0.24, 1.3);
      // The dart points up; the plane points right. It turns while it takes its shape.
      fold('plane', 0.3, 1.52);
      line
        .to(q('.as-flight-plane'), { scale: 1, duration: 0.5, ease: 'power1.inOut' }, 1.56)
        .to(q('.as-flight-body'), { motionPath: { path, autoRotate: nose }, duration: 1.15, ease: 'power1.in' }, 1.66)
        .to(q('.as-flight-body'), { rotation: launch, duration: 0.3, ease: 'power1.inOut' }, 1.36)
        .to(q('.as-flight-trail'), { autoAlpha: 1, duration: 0.2 }, 1.66)
        .to(q('.as-flight-trail'), { autoAlpha: 0, duration: 0.35 }, 2.42);

      q('.as-bit').forEach((bit, i) => {
        const side = gsap.utils.random(-1, 1);
        const start = 1.5 + (i % 7) * 0.02;
        const high = gsap.utils.random(90, 260);
        line
          .fromTo(bit, { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.12 }, start)
          .to(bit, { x: side * 330, rotation: side * 540, duration: 1.15, ease: 'power1.out' }, start)
          .to(bit, { y: -high, duration: 0.42, ease: 'power2.out' }, start)
          .to(bit, { y: 170, autoAlpha: 0, duration: 0.73, ease: 'power1.in' }, start + 0.42);
      });
    }, el);
    return () => context.revert();
    // One flight per sign-in: a resize half-way must not start it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={ref} className="as-flight" aria-hidden="true" style={{ left: `calc(50% + ${sheet.cx}px)`, top: `calc(50% + ${sheet.cy}px)` }}>
      {BITS.map((i) => (
        <span key={i} className="as-bit" style={{ width: 8 + (i % 4) * 2, height: 5 + (i % 3) * 2, background: COLOURS[i % COLOURS.length], borderRadius: i % 4 === 0 ? 99 : 1.5 }} />
      ))}
      <svg className="as-flight-trail" width="1" height="1">
        <path fill="none" stroke="var(--as-trail)" strokeWidth="2.4" strokeDasharray="2 10" strokeLinecap="round" />
      </svg>
      <div className="as-flight-body">
        <div className="as-flight-plane">
          <svg width="112" height="70" viewBox="0 0 120 74" fill="none" stroke="var(--as-green-ink)" strokeWidth="2.2" strokeLinejoin="round">
            <polygon className="as-fold-face" points={FOLDS.page[0]} fill="#fff" />
            <polygon className="as-fold-face" points={FOLDS.page[1]} fill="#cfe0d4" />
            <polygon className="as-fold-face" points={FOLDS.page[2]} fill="#a9c8b4" />
          </svg>
        </div>
      </div>
    </div>
  );
}
