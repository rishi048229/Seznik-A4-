/** 1. The product photo with a live 3D page feeding out of its slot. Scrolling pulls the page free. */
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { PRINTER_PHOTO_INFO } from '~/components/PrinterPhoto';

import { LOW_POWER } from '../site/home/engine';
import { calm, gsap, ScrollTrigger, SplitText, useScroll } from './motion';
import type { PaperScene } from './paper3d';
import { drawPaper, PAPERS, type PaperId } from './papers';

const INFO = PRINTER_PHOTO_INFO['a4-lite'];

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const flat = useRef<HTMLCanvasElement>(null);
  const scene = useRef<PaperScene | null>(null);
  const progress = useRef(0);
  const [paper, setPaper] = useState<PaperId>('certificate');
  const [live, setLive] = useState(false);
  const [still, setStill] = useState(() => calm() || LOW_POWER);

  // The scene, drawn only while the hero is on screen.
  useEffect(() => {
    if (still) return;
    let gone = false;
    let undo: (() => void) | undefined;
    void import('./paper3d')
      .then(({ createPaperScene }) => {
        const el = canvas.current;
        const box = stage.current;
        if (gone || !el || !box) return;
        const paperScene = createPaperScene(el);
        scene.current = paperScene;
        const measure = () => {
          const slot = box.clientWidth * (INFO.slot.x1 - INFO.slot.x0);
          paperScene.resize(el.clientWidth, el.clientHeight, slot);
        };
        measure();
        const size = new ResizeObserver(measure);
        size.observe(box);
        let seen = true;
        const eye = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting));
        eye.observe(el);
        const tick = (time: number, delta: number) => {
          if (!seen || document.hidden) return;
          paperScene.scroll(progress.current);
          paperScene.render(time, Math.min(delta / 1000, 0.05));
          box.classList.toggle('is-printing', paperScene.busy());
        };
        gsap.ticker.add(tick);
        const point = (e: PointerEvent) => paperScene.pointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        window.addEventListener('pointermove', point, { passive: true });
        setLive(true);
        undo = () => {
          gsap.ticker.remove(tick);
          window.removeEventListener('pointermove', point);
          size.disconnect();
          eye.disconnect();
          paperScene.dispose();
          scene.current = null;
          setLive(false);
        };
      })
      // No WebGL here: show the same page flat.
      .catch(() => !gone && setStill(true));
    return () => {
      gone = true;
      undo?.();
    };
  }, [still]);

  useEffect(() => {
    if (!live && !still) return;
    let gone = false;
    const wait = window.setTimeout(
      () =>
        void drawPaper(paper).then((page) => {
          if (gone) return;
          if (still) flat.current?.getContext('2d')?.drawImage(page, 0, 0);
          else scene.current?.print(page);
        }),
      60,
    );
    return () => {
      gone = true;
      window.clearTimeout(wait);
    };
  }, [paper, live, still]);

  useScroll(root, (el, wide) => {
    const split = SplitText.create('.ln-hero h1', { type: 'lines', mask: 'lines' });
    gsap
      .timeline({ defaults: { ease: 'power4.out' } })
      .from('.ln-printer-img', { yPercent: 60, autoAlpha: 0, duration: 1.3 }, 0)
      .from(split.lines, { yPercent: 110, duration: 1.2, stagger: 0.1 }, 0.1)
      .from('.ln-hero-sub > *', { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, 0.5);
    gsap
      .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: true } })
      .to('.ln-hero-copy', { yPercent: -70, autoAlpha: 0, duration: 0.4 }, 0)
      .to(stage.current, { y: () => -window.innerHeight * (wide ? 0.3 : 0.34), scale: wide ? 1.06 : 1, duration: 0.6 }, 0)
      .to('.ln-printer-img', { autoAlpha: 0, duration: 0.2 }, 0.8);
    ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: (self) => (progress.current = self.progress) });
    return () => split.revert();
  });

  return (
    <section ref={root} className={`ln-hero ${still ? 'is-still' : ''}`}>
      <div className="ln-hero-pin">
        <div className="ln-hero-copy">
          <h1>
            A4 pages, <span className="ln-nb">without the ink.</span>
          </h1>
          <div className="ln-hero-sub">
            <p>Fill a certificate, sign a PDF or design a poster. Then print it on a Seznik that fits in your bag.</p>
            <div className="ln-actions">
              <Link to="/studio" className="ln-btn">
                Open the Studio, free
              </Link>
              <Link to="/download" className="ln-btn is-quiet">
                Get the app
              </Link>
            </div>
          </div>
        </div>

        <div ref={stage} className="ln-printer" style={{ aspectRatio: String(INFO.aspect) }}>
          <img className="ln-printer-img" src={INFO.src} alt="Seznik A4 Lite printer with a page coming out" width={2000} height={459} draggable={false} />
          <span className="ln-led" aria-hidden />
          {still ? (
            <canvas ref={flat} className="ln-flat" width={1000} height={1414} style={{ top: `${INFO.slot.y * 100}%` }} aria-hidden />
          ) : (
            <canvas ref={canvas} className="ln-paper" style={{ top: `${INFO.slot.y * 100}%` }} aria-hidden />
          )}
        </div>

        <div className="ln-picker" role="group" aria-label="Choose a page to print">
          {PAPERS.map((p) => (
            <button key={p.id} type="button" aria-pressed={p.id === paper} onClick={() => setPaper(p.id)}>
              {p.id === paper ? <motion.span layoutId="ln-pick" className="ln-pick" transition={{ type: 'spring', stiffness: 420, damping: 36 }} /> : null}
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
