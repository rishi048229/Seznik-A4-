/** 5. The Studio and the app on real devices. Scrolling walks the camera around them while the screens change. */
import { useRef } from 'react';
import { Link } from 'react-router';

import { useScheme } from '~/lib/theme';

import type { Pose } from '../site/home/devices3d';
import { gsap, useRise, useScroll } from './motion';
import { useDevices } from '../site/home/useDevices';

const SCREENS = [
  { web: 'web-canvas', app: 'canvas', title: 'Design it', text: 'Start from a template or a blank page. Add text, pictures, tables and codes.' },
  { web: 'web-pdf', app: 'pdf', title: 'Fix the PDF', text: 'Add text, sign, and reorder pages. Word, photos and Markdown become PDFs too.' },
  { web: 'web-agree', app: 'agreements', title: 'Fill the format', text: 'Rent agreements, affidavits, NOCs and letters, with the wording ready to edit.' },
  { web: 'web-kids', app: 'kids', title: 'Print the worksheet', text: 'Tracing, maths practice, mazes and colouring pages with your child’s name on top.' },
];

/** The lid opens as the section arrives, then one camera position for each screen. */
const CLOSED: Pose = { az: -38, el: 30, dist: 8.4, tx: 0, ty: 0.7, tz: 0.7, lx: 0, ly: 0, lz: 0, lr: 0, lid: 12, px: 3.4, py: 0.8, pz: 1.6, prx: -8, pry: -30, prz: 4 };
const VIEWS: Partial<Pose>[] = [
  // From the left, a little above: the whole laptop.
  { az: -30, el: 17, dist: 7.7, tx: 0, ty: 0.82, tz: 0.6, lid: 108 },
  // Close and nearly straight on.
  { az: 7, el: 7, dist: 6, tx: 0, ty: 1.06, tz: 0.2, lid: 104 },
  // From the right, low, with the phone standing in front.
  { az: 30, el: 11, dist: 7.6, tx: 0.45, ty: 0.86, tz: 0.7, lid: 110, px: 1.62, py: 0.78, pz: 1.75, prx: -7, pry: 14, prz: 3 },
  // The phone comes to the front, the laptop behind it.
  { az: -14, el: 9, dist: 7, tx: 0.35, ty: 0.92, tz: 0.8, lid: 106, px: 1.2, py: 0.86, pz: 2.35, prx: -5, pry: -26, prz: -2 },
];

export function Screens() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const scheme = useScheme();
  useRise(title);
  const { devices, failed } = useDevices(canvas, CLOSED, { laptop: SCREENS.map((s) => `/screens/${s.web}-${scheme}.webp`), phone: SCREENS.map((s) => `/screens/${s.app}-${scheme}.webp`) });

  useScroll(
    root,
    (el) => {
      const words = gsap.utils.toArray<HTMLElement>('.ln-screen-words li', el);
      gsap.set(words.slice(1), { autoAlpha: 0, y: 40 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
      words.slice(1).forEach((word, i) => {
        tl.to({}, { duration: 0.55 })
          .to(words[i], { autoAlpha: 0, y: -40, duration: 0.35, ease: 'power2.in' })
          .to(word, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, '<0.5');
        if (devices) tl.to(devices.pose, { ...VIEWS[i + 1], duration: 1.1, ease: 'power2.inOut' }, '<-0.6').to(devices.shown, { laptop: i + 1, phone: i + 1, duration: 0.8, ease: 'power2.inOut' }, '<0.15');
      });
      tl.to({}, { duration: 0.55 });
      if (devices) gsap.fromTo(devices.pose, { ...CLOSED }, { ...VIEWS[0], ease: 'power1.out', immediateRender: false, scrollTrigger: { trigger: el, start: 'top 90%', end: 'top top', scrub: 0.5 } });
    },
    [devices],
  );

  return (
    <section ref={root} id="studio" className={`ln-screens ${failed ? 'is-flat' : ''}`} data-section>
      <div className="ln-screens-pin ln-wrap">
        <div className="ln-screens-copy">
          <h2 ref={title}>Make the page here. No other software.</h2>
          <ol className="ln-screen-words">
            {SCREENS.map((s) => (
              <li key={s.web}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <img className="ln-shot-inline" src={`/screens/${s.web}-${scheme}.webp`} alt="" width={1280} height={800} loading="lazy" />
              </li>
            ))}
          </ol>
          <Link to="/features" className="ln-link">
            See every tool
          </Link>
        </div>
        <canvas ref={canvas} className="ln-devices" role="img" aria-label="Seznik Studio on a laptop and the Seznik A4 app on a phone" />
      </div>
    </section>
  );
}
