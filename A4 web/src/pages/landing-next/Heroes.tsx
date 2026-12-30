/** Hero designs 2 to 8 for review. Hero 1 is in Hero.tsx; HeroSwitch shows the one that is picked in the review bar. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import { PRINTER_PHOTO_INFO } from '~/components/PrinterPhoto';
import { useScheme } from '~/lib/theme';

import { Sheet, type DocKind } from '../site/home/docs';
import { useNarrow } from '../site/home/engine';
import type { Pose } from '../site/home/devices3d';
import { Hero } from './Hero';
import { calm, gsap, ScrollTrigger, SplitText, useScroll } from './motion';
import { drawPaper, loadImage } from './papers';
import { useDevices } from '../site/home/useDevices';
import './heroes.css';

const LITE = PRINTER_PHOTO_INFO['a4-lite'];
const HD = PRINTER_PHOTO_INFO['a4-hd'];

function Buttons() {
  return (
    <div className="ln-actions">
      <Link to="/studio" className="ln-btn">
        Open the Studio, free
      </Link>
      <Link to="/download" className="ln-btn is-quiet">
        Get the app
      </Link>
    </div>
  );
}

/** Headline lines rise, then the rest follows. Returns the undo. */
function enter(el: HTMLElement, delay = 0) {
  const split = SplitText.create(el.querySelector('h1')!, { type: 'lines', mask: 'lines' });
  gsap
    .timeline({ delay, defaults: { ease: 'power4.out' } })
    .from(split.lines, { yPercent: 110, duration: 1.2, stagger: 0.1 }, 0)
    .from(el.querySelectorAll('[data-in]'), { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.09 }, 0.4);
  return () => split.revert();
}

/* ================================================================ 2. Laptop opens */

const SHUT: Pose = { az: -52, el: 26, dist: 8.6, tx: 0.1, ty: 0.6, tz: 0.7, lx: 0, ly: 0, lz: 0, lr: 0, lid: 3, px: 4.4, py: 0.9, pz: 2.2, prx: -8, pry: -70, prz: 8 };
const OPEN: Partial<Pose> = { az: -25, el: 13, dist: 7.3, tx: 0.2, ty: 0.86, lid: 109, px: 1.42, py: 0.8, pz: 2.1, prx: -6, pry: -18, prz: 2 };
const NEAR: Partial<Pose> = { az: 20, el: 9, dist: 7.3, tx: 0.12, ty: 0.95, lid: 105, px: 1.7, py: 0.86, pz: 1.7, prx: -4, pry: 24, prz: -2 };

export function HeroLaptop() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scheme = useScheme();
  const { devices, failed } = useDevices(canvas, SHUT, { laptop: ['web-canvas', 'web-pdf', 'web-agree'].map((s) => `/screens/${s}-${scheme}.webp`), phone: ['canvas', 'pdf', 'preview'].map((s) => `/screens/${s}-${scheme}.webp`) });
  useScroll(root, (el) => enter(el, 0.1));
  useEffect(() => {
    // With reduced motion there is no scroll scene: show the open laptop at once.
    if (devices && calm()) Object.assign(devices.pose, OPEN);
  }, [devices]);
  useScroll(
    root,
    (el) => {
      if (!devices) return;
      const intro = gsap.timeline().to(devices.pose, { az: OPEN.az, el: OPEN.el, dist: OPEN.dist, tx: OPEN.tx, ty: OPEN.ty, lid: OPEN.lid, duration: 2.1, ease: 'power3.inOut' }, 0.1).to(devices.pose, { px: OPEN.px, py: OPEN.py, pz: OPEN.pz, prx: OPEN.prx, pry: OPEN.pry, prz: OPEN.prz, duration: 1.7, ease: 'power3.out' }, 1.1);
      gsap
        .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5, onUpdate: (s) => { if (s.progress > 0.01 && intro.isActive()) intro.progress(1); } } })
        .fromTo(devices.pose, { ...OPEN }, { ...NEAR, duration: 1, immediateRender: false }, 0)
        .fromTo(devices.shown, { laptop: 0, phone: 0 }, { laptop: 1, phone: 1, duration: 0.3, immediateRender: false }, 0.12)
        .to(devices.shown, { laptop: 2, phone: 2, duration: 0.3 }, 0.6);
    },
    [devices],
  );
  return (
    <section ref={root} className={`lh lh-laptop ${failed ? 'is-flat' : ''}`}>
      <div className="lh-pin ln-wrap">
        <div className="lh-copy">
          <h1>Open it. Make it. Print it.</h1>
          <p data-in>One Studio for certificates, bills, PDFs and worksheets, on your computer and your phone.</p>
          <div data-in>
            <Buttons />
          </div>
        </div>
        {failed ? <img className="lh-flat" src={`/screens/web-canvas-${scheme}.webp`} alt="Seznik Studio" width={1280} height={800} /> : null}
        <canvas ref={canvas} role="img" aria-label="Seznik Studio on a laptop, with the Seznik A4 app on a phone beside it" />
      </div>
    </section>
  );
}

/* ================================================================ 3. Phone in the middle */

const TOUR = ['home', 'canvas', 'pdf', 'agreements', 'preview'];
const LOOKS: Partial<Pose>[] = [
  { prx: -7, pry: 30, prz: -4 },
  { prx: -16, pry: -28, prz: 6 },
  { prx: 4, pry: 20, prz: 5 },
  { prx: -9, pry: -36, prz: -3 },
  { prx: -3, pry: 10, prz: 0 },
];

export function HeroPhone() {
  const narrow = useNarrow(899);
  return <PhoneScene key={narrow ? 'tall' : 'wide'} narrow={narrow} />;
}

function PhoneScene({ narrow }: { narrow: boolean }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scheme = useScheme();
  const start: Pose = { az: 0, el: 2, dist: narrow ? 2 : 4.3, tx: 0, ty: 0, tz: 0, lx: 0, ly: 0, lz: 0, lr: 0, lid: 0, px: 0, py: -2.4, pz: 0, prx: -30, pry: 200, prz: -14 };
  const { devices, failed } = useDevices(canvas, start, { phone: [...TOUR, TOUR[0]].map((s) => `/screens/${s}-${scheme}.webp`) });
  useScroll(root, (el) => {
    // The two halves of the headline sit in their own columns, so they slide in from behind the phone instead of by line.
    const [left, right] = gsap.utils.toArray<HTMLElement>('h1 span', el);
    gsap
      .timeline({ delay: 0.25, defaults: { ease: 'power4.out', duration: 1.3 } })
      .from(left, { x: 160, autoAlpha: 0 }, 0)
      .from(right, { x: -160, autoAlpha: 0 }, 0)
      .from(el.querySelectorAll('[data-in]'), { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.09 }, 0.5);
  });
  useEffect(() => {
    if (devices && calm()) Object.assign(devices.pose, { py: 0, ...LOOKS[0] });
  }, [devices]);
  useScroll(
    root,
    (el, wide) => {
      if (!devices) return;
      // It rises with half a turn, then keeps showing a new screen from a new side.
      const loop = gsap.timeline({ repeat: -1, paused: true });
      TOUR.forEach((_, i) => {
        loop.to(devices.pose, { ...LOOKS[(i + 1) % LOOKS.length], duration: 1.5, ease: 'power3.inOut' }, i * 3 + 1.6).to(devices.shown, { phone: i + 1, duration: 0.75, ease: 'power2.inOut' }, i * 3 + 1.95);
      });
      gsap.to(devices.pose, { py: 0, ...LOOKS[0], duration: 2, ease: 'power3.out', onComplete: () => void loop.play() });
      const out = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.4 } });
      if (wide) out.fromTo('.lh-phone h1 span:first-child, .lh-phone-left', { xPercent: 0, opacity: 1 }, { xPercent: -34, opacity: 0, duration: 0.7, immediateRender: false }, 0.1).fromTo('.lh-phone h1 span:last-child, .lh-phone-right', { xPercent: 0, opacity: 1 }, { xPercent: 34, opacity: 0, duration: 0.7, immediateRender: false }, 0.1);
      out.fromTo(devices.pose, { dist: start.dist, el: 2 }, { dist: start.dist * 0.62, el: -8, duration: 1, immediateRender: false }, 0);
    },
    [devices],
  );
  return (
    <section ref={root} className={`lh lh-phone ${failed ? 'is-flat' : ''}`}>
      <div className="lh-pin ln-wrap">
        <h1>
          <span>Your phone</span> <span>prints A4.</span>
        </h1>
        <p className="lh-phone-left" data-in>
          Pick a page in the app, check it, and send it to a Seznik that fits in your bag.
        </p>
        <div className="lh-phone-right" data-in>
          <Buttons />
        </div>
        {failed ? <img className="lh-flat" src={`/screens/home-${scheme}.webp`} alt="The Seznik A4 app" width={576} height={1248} /> : null}
        <canvas ref={canvas} role="img" aria-label="The Seznik A4 app on a phone, turning to show its screens" />
      </div>
    </section>
  );
}

/* ================================================================ 4. Printed headline */

export function HeroPrinted() {
  const root = useRef<HTMLElement>(null);
  useScroll(root, (el) => {
    const [second, first] = gsap.utils.toArray<HTMLElement>('.lh-sheet', el);
    gsap.set([first, second], { y: 0, yPercent: -101 });
    gsap.from('.lh-printed-printer > img', { yPercent: -70, autoAlpha: 0, duration: 1.1, ease: 'power4.out' });
    // The motor pulls the page in short goes, slower where there is more to print.
    const feed = gsap.timeline({ delay: 0.7, onStart: () => el.classList.add('is-printing'), onComplete: () => el.classList.remove('is-printing') });
    feed.to(first, { yPercent: -72, duration: 0.7, ease: 'power1.inOut' }).to(first, { yPercent: -40, duration: 0.85, ease: 'power1.inOut' }, '+=0.06').to(first, { yPercent: 0, duration: 1.05, ease: 'power2.inOut' }, '+=0.06');
    gsap
      .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.4, onUpdate: (s) => { if (s.progress > 0.01 && feed.isActive()) feed.progress(1); } } })
      .to(first, { y: () => window.innerHeight * 1.15, rotation: 7, duration: 0.5, ease: 'power1.in' }, 0.06)
      .fromTo(second, { yPercent: -101 }, { yPercent: 0, duration: 0.5 }, 0.34)
      .to({}, { duration: 0.12 });
  });
  return (
    <section ref={root} className="lh lh-printed">
      <div className="lh-pin">
        <div className="lh-printed-printer" style={{ aspectRatio: String(LITE.aspect) }}>
          <img src={LITE.src} alt="Seznik A4 Lite printing this headline" width={2000} height={459} draggable={false} />
          <span className="ln-led" aria-hidden />
          <div className="lh-slot" style={{ top: `${LITE.slot.y * 100}%`, left: `${LITE.slot.x0 * 100}%`, width: `${(LITE.slot.x1 - LITE.slot.x0) * 100}%` }}>
            <div className="lh-sheet is-second" aria-hidden>
              <b>And so was this ABC chart.</b>
              <div className="ln-flow-page">
                <img src="/screens/preview-light.webp" alt="" />
              </div>
            </div>
            <div className="lh-sheet">
              <h1>This headline was printed without ink.</h1>
              <p>Certificates, bills, PDFs and worksheets print the same way, on full A4, from your phone or computer.</p>
              <Buttons />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ 5. Heat dots */

/** The printer photo with a shop poster coming out, laid out for a stage of this size. */
async function dotPicture(w: number, h: number) {
  const [photo, page] = await Promise.all([loadImage(LITE.src), drawPaper('poster')]);
  const out = document.createElement('canvas');
  const k = Math.min(1, 1400 / w);
  out.width = Math.round(w * k);
  out.height = Math.round(h * k);
  const c = out.getContext('2d')!;
  c.scale(k, k);
  const wide = Math.min(w * 0.94, 940);
  const tall = wide / LITE.aspect;
  const x = (w - wide) / 2;
  const y = h * (w < 900 ? 0.52 : 0.47);
  return { out, c, photo, page, box: { x, y, wide, tall } };
}

export function HeroDots() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scheme = useScheme();
  const [failed, setFailed] = useState(false);
  const run = useRef({ printed: calm() ? 1.2 : 0, close: 0 });
  useScroll(root, (el) => {
    const undo = enter(el, 0.1);
    gsap.fromTo(run.current, { printed: 0.4 }, { printed: 1.2, duration: 2.6, delay: 0.5, ease: 'none' });
    gsap
      .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.4 } })
      .to(el.querySelector('.lh-copy'), { yPercent: -60, autoAlpha: 0, duration: 0.35 }, 0)
      .to(run.current, { close: 1, duration: 1, ease: 'power1.in' }, 0);
    return undo;
  });
  useEffect(() => {
    const el = canvas.current!;
    let gone = false;
    let undo: (() => void) | undefined;
    void import('./heat3d')
      .then(({ createHeatField }) => {
        if (gone) return;
        const field = createHeatField(el);
        const night = scheme === 'dark';
        let turn = 0;
        const fit = () => {
          const w = el.clientWidth;
          const h = el.clientHeight;
          if (!w || !h) return;
          field.resize(w, h);
          const mine = ++turn;
          void dotPicture(w, h).then(({ out, c, photo, page, box }) => {
            if (gone || mine !== turn) return;
            // Bare paper has no dots, whichever way round the page is printed.
            c.fillStyle = night ? '#000' : '#fff';
            c.fillRect(0, 0, w, h);
            const pw = box.wide * (LITE.slot.x1 - LITE.slot.x0);
            c.filter = night ? 'brightness(1.25) contrast(1.25)' : 'none';
            c.drawImage(photo, box.x, box.y, box.wide, box.tall);
            c.filter = 'none';
            const left = box.x + box.wide * LITE.slot.x0;
            let down = box.y + box.tall * LITE.slot.y;
            const start = down;
            // The price comes out first: it reads at dot size, and its white paper stands clear of the printer.
            [[715, 1165], [0, 470], [530, 715], [1165, 1414]].forEach(([from, to]) => {
              const tall = ((to - from) / 1000) * pw;
              c.drawImage(page, 0, from, 1000, to - from, left, down, pw, tall);
              down += tall;
            });
            c.strokeStyle = '#111';
            c.lineWidth = 6;
            c.strokeRect(left + 3, start, pw - 6, down - start);
            field.picture(out, night, night ? '#ffffff' : '#0d0f0e');
          });
        };
        fit();
        const size = new ResizeObserver(fit);
        size.observe(el);
        let seen = true;
        const eye = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
        eye.observe(el);
        // Until a mouse comes by, a slow warm spot wanders over the print on its own.
        let last = -9;
        const spot = { x: 0.5, y: 0.7 };
        const point = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          spot.x = (e.clientX - r.left) / r.width;
          spot.y = (e.clientY - r.top) / r.height;
          last = gsap.ticker.time;
        };
        if (!calm()) window.addEventListener('pointermove', point, { passive: true });
        const tick = (time: number, delta: number) => {
          if (!seen || document.hidden) return;
          Object.assign(field.state, run.current);
          if (!calm() && run.current.close < 0.02) {
            const own = time - last > 2.5;
            if (own) field.warm(0.5 + Math.sin(time * 0.7) * 0.3, 0.72 + Math.sin(time * 1.13) * 0.16, 90);
            else field.warm(spot.x, spot.y, 100);
          }
          field.render(Math.min(delta / 1000, 0.05));
        };
        gsap.ticker.add(tick);
        undo = () => {
          gsap.ticker.remove(tick);
          window.removeEventListener('pointermove', point);
          size.disconnect();
          eye.disconnect();
          field.dispose();
        };
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      undo?.();
    };
  }, [scheme]);
  return (
    <section ref={root} className="lh lh-dots">
      <div className="lh-pin">
        <canvas key={scheme} ref={canvas} role="img" aria-label="A Seznik A4 Lite printing a shop poster, drawn in thermal dots" />
        {failed ? <img className="lh-flat" src={LITE.src} alt="Seznik A4 Lite" width={2000} height={459} /> : null}
        <div className="lh-copy">
          <h1>Printed with heat.</h1>
          <p data-in>No ink, no toner, no ribbon. A row of tiny heaters turns the paper black, dot by dot.</p>
          <div data-in>
            <Buttons />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ 6. Phone sends, printer prints */

const HAND: Pose = { az: 0, el: 3, dist: 3.5, tx: 0, ty: 0, tz: 0, lx: 0, ly: 0, lz: 0, lr: 0, lid: 0, px: 0, py: -2.2, pz: 0, prx: -20, pry: -60, prz: 14 };
const SHOW: Partial<Pose> = { py: 0, prx: -9, pry: 27, prz: -6 };

export function HeroSend() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scheme = useScheme();
  const { devices, failed } = useDevices(canvas, HAND, { phone: ['home', 'kids', 'preview'].map((s) => `/screens/${s}-${scheme}.webp`) });
  useScroll(root, (el) => {
    gsap.from('.lh-send-printer', { y: -90, autoAlpha: 0, duration: 1.2, ease: 'power4.out' });
    return enter(el, 0.1);
  });
  useEffect(() => {
    if (devices && calm()) {
      Object.assign(devices.pose, SHOW);
      devices.shown.phone = 2;
    }
  }, [devices]);
  useScroll(
    root,
    (el) => {
      if (!devices) return;
      const page = el.querySelector('.ln-flow-page');
      gsap.set(page, { y: 0, yPercent: -101 });
      gsap.to(devices.pose, { ...SHOW, duration: 1.8, ease: 'power3.out' });
      // In the app: home, the worksheet, print. The phone dips as the job leaves it, and the page follows.
      gsap
        .timeline({ delay: 1.4, repeat: -1, repeatDelay: 1.2 })
        .set(devices.shown, { phone: 0 })
        .to(devices.shown, { phone: 1, duration: 0.6, ease: 'power2.inOut' }, 0.5)
        .to(devices.shown, { phone: 2, duration: 0.6, ease: 'power2.inOut' }, 1.9)
        .to(devices.pose, { prx: -17, pz: -0.16, duration: 0.22, ease: 'power2.out', yoyo: true, repeat: 1 }, 3.1)
        .call(() => el.classList.add('is-printing'), [], 3.3)
        .to(page, { yPercent: 0, duration: 2.6, ease: 'power1.inOut' }, 3.5)
        .call(() => el.classList.remove('is-printing'), [], 6.1)
        .to(page, { yPercent: 135, duration: 0.8, ease: 'power2.in' }, 8.6)
        .to(devices.shown, { phone: 0, duration: 0.01 }, 9.4);
      gsap
        .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.4 } })
        .fromTo(devices.pose, { az: 0, dist: HAND.dist }, { az: -34, dist: HAND.dist * 0.88, immediateRender: false, duration: 1 }, 0)
        .to('.lh-send-printer', { y: -40, duration: 1 }, 0);
    },
    [devices],
  );
  return (
    <section ref={root} className={`lh lh-send ${failed ? 'is-flat' : ''}`}>
      <div className="lh-pin">
        <div className="lh-copy">
          <h1>
            Tap print.
            <br />
            Take the page.
          </h1>
          <p data-in>Pick a page in the app and send it to the Seznik beside you. Full A4, no ink, no cable.</p>
          <div data-in>
            <Buttons />
          </div>
        </div>
        <div className="lh-send-stage">
          <div className="lh-send-printer" style={{ aspectRatio: String(HD.aspect) }}>
            <img src={HD.src} alt="Seznik A4 HD printing an ABC chart" width={2000} height={655} draggable={false} />
            <div className="lh-slot" style={{ top: `${HD.slot.y * 100}%`, left: `${HD.slot.x0 * 100}%`, width: `${(HD.slot.x1 - HD.slot.x0) * 100}%` }}>
              <div className="ln-flow-page">
                <img src="/screens/preview-light.webp" alt="" />
              </div>
            </div>
          </div>
          {failed ? <img className="lh-flat" src={`/screens/preview-${scheme}.webp`} alt="The Seznik A4 app" width={576} height={1248} /> : null}
          <canvas ref={canvas} role="img" aria-label="The Seznik A4 app on a phone, sending the page" />
        </div>
      </div>
    </section>
  );
}

/* ================================================================ 7. Both printers */

const PAIR = [
  { info: LITE, model: 'lite', doc: 'notice', dpi: '203 dpi', line: 'Light enough for a bag' },
  { info: HD, model: 'hd', doc: 'certificate', dpi: '300 dpi', line: 'Finer text and photos' },
] as const;

export function HeroPair() {
  const root = useRef<HTMLElement>(null);
  useScroll(root, (el, wide) => {
    const undo = enter(el, 0.1);
    const pages = gsap.utils.toArray<HTMLElement>('.lh-pair-page', el);
    gsap.from('.lh-pair-one', { y: 120, autoAlpha: 0, duration: 1.2, stagger: 0.12, ease: 'power4.out' });
    // Half the page comes out by itself, the rest with the scroll.
    const feed = gsap.timeline({ delay: 0.9, onStart: () => el.classList.add('is-printing'), onComplete: () => el.classList.remove('is-printing') });
    pages.forEach((page, i) => feed.fromTo(page, { y: 0, yPercent: -101 }, { yPercent: wide ? -48 : -66, duration: 2 + i * 0.4, ease: 'power1.inOut' }, i * 0.25));
    const out = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.4, onUpdate: (s) => { if (s.progress > 0.01 && feed.isActive()) feed.progress(1); } } });
    out.to('.lh-copy', { yPercent: -80, autoAlpha: 0, duration: 0.45 }, 0).to('.lh-pair-row', { y: () => -window.innerHeight * (wide ? 0.36 : 0.3), duration: 0.6 }, 0);
    pages.forEach((page, i) => out.fromTo(page, { yPercent: wide ? -48 : -66 }, { yPercent: 0, duration: 0.6 + i * 0.15, immediateRender: false }, 0.05));
    return undo;
  });
  return (
    <section ref={root} className="lh lh-pair">
      <div className="lh-pin">
        <div className="lh-copy">
          <h1>Two small printers. Full A4 pages.</h1>
          <div data-in>
            <Buttons />
          </div>
        </div>
        <div className="lh-pair-row">
          {PAIR.map(({ info, model, doc, dpi, line }) => (
            <div key={model} className="lh-pair-one">
              <div className={`lh-pair-printer is-${model}`} style={{ aspectRatio: String(info.aspect) }}>
                <img src={info.src} alt={info.name} width={2000} height={Math.round(2000 / info.aspect)} draggable={false} />
                <div className="lh-slot hm" style={{ top: `${info.slot.y * 100}%`, left: `${info.slot.x0 * 100}%`, width: `${(info.slot.x1 - info.slot.x0) * 100}%` }}>
                  <div className="lh-pair-page" aria-hidden>
                    <Sheet kind={doc} />
                  </div>
                </div>
              </div>
              <p>
                <b>{info.name}</b>
                <span>
                  {dpi}. {line}.
                </span>
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================================================ 8. Never stops */

const STRIP: DocKind[] = ['certificate', 'bill', 'worksheet', 'notice', 'resume', 'offer'];

export function HeroNonstop() {
  const root = useRef<HTMLElement>(null);
  useScroll(root, (el) => {
    const undo = enter(el, 0.1);
    gsap.from('.lh-non-printer > img', { x: 140, autoAlpha: 0, duration: 1.3, ease: 'power4.out' });
    gsap.from('.lh-non-printer .lh-slot', { height: 0, duration: 1.8, delay: 0.7, ease: 'power2.inOut' });
    // The strip is the same six pages twice, so half its height is one full turn.
    const run = gsap.fromTo('.lh-strip', { y: 0, yPercent: -50 }, { yPercent: 0, duration: 34, ease: 'none', repeat: -1 });
    const speed = { v: 1 };
    const settle = gsap.quickTo(speed, 'v', { duration: 0.6, ease: 'power2.out', onUpdate: () => void run.timeScale(speed.v) });
    const eye = ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onUpdate: (s) => settle(1 + Math.min(7, Math.abs(s.getVelocity()) / 300)), onToggle: (s) => void run.paused(!s.isActive) });
    const calmDown = () => settle(1);
    ScrollTrigger.addEventListener('scrollEnd', calmDown);
    return () => {
      eye.kill();
      ScrollTrigger.removeEventListener('scrollEnd', calmDown);
      undo();
    };
  });
  return (
    <section ref={root} className="lh lh-non is-printing">
      <div className="lh-pin">
        <div className="lh-copy">
          <h1>It never runs out of ink.</h1>
          <p data-in>There is none inside. Certificates, bills, worksheets and notices come out as long as there is paper.</p>
          <div data-in>
            <Buttons />
          </div>
        </div>
        <div className="lh-non-printer" style={{ aspectRatio: String(LITE.aspect) }}>
          <img src={LITE.src} alt="Seznik A4 Lite printing one page after another" width={2000} height={459} draggable={false} />
          <span className="ln-led" aria-hidden />
          <div className="lh-slot hm" style={{ top: `${LITE.slot.y * 100}%`, left: `${LITE.slot.x0 * 100}%`, width: `${(LITE.slot.x1 - LITE.slot.x0) * 100}%` }}>
            <div className="lh-strip" aria-hidden>
              {[...STRIP, ...STRIP].map((kind, i) => (
                <div key={i} className="lh-strip-page">
                  <Sheet kind={kind} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ Switch */

const HEROES: (() => ReactNode)[] = [Hero, HeroLaptop, HeroPhone, HeroPrinted, HeroDots, HeroSend, HeroPair, HeroNonstop];

export function HeroSwitch({ pick }: { pick: number }) {
  const Now = HEROES[pick] ?? Hero;
  useEffect(() => {
    // Heroes differ in height: everything below is measured again.
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [pick]);
  return (
    <div id="hero" data-section>
      <Now key={pick} />
    </div>
  );
}
