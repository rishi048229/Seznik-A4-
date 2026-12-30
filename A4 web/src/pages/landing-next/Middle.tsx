/** 4. Pages by desk (sideways), 6. The two printers. */
import { useRef } from 'react';
import { Link } from 'react-router';

import { PRINTER_PHOTO_INFO } from '~/components/PrinterPhoto';

import { PERSONAS } from '../site/home/content';
import { Sheet } from '../site/home/docs';
import { fillFor } from '../site/home/screens';
import '../site/home/home.css';
import '../site/home/screens.css';
import { gsap, useRise, useScroll } from './motion';

export function Desks() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useRise(title);
  useScroll(root, (el, wide) => {
    if (!wide) return;
    const row = track.current!;
    const slide = gsap.to(row, { x: () => -(row.scrollWidth - window.innerWidth), ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
    // Each page swings from one side to the other as it crosses the screen.
    gsap.utils.toArray<HTMLElement>('.ln-desk-page', row).forEach((page) => {
      gsap.fromTo(page, { rotationY: -26, rotationZ: 2.5 }, { rotationY: 26, rotationZ: -2.5, ease: 'none', scrollTrigger: { trigger: page, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } });
    });
  });
  return (
    <section ref={root} id="desks" className="ln-desks" data-section>
      <div className="ln-desks-pin">
        <div ref={track} className="ln-track">
          <div className="ln-desks-intro">
            <h2 ref={title}>One printer. Every kind of desk.</h2>
            <p>Each of these starts from a ready-made template or a file you already have.</p>
          </div>
          {PERSONAS.map((p) => (
            <article key={p.id} className="ln-desk">
              <div className="hm ln-desk-page" aria-hidden>
                <Sheet kind={p.flow.doc} fill={p.flow.mode === 'template' ? fillFor(p.flow.doc, p.flow.fields) : {}} />
              </div>
              <h3>{p.label}</h3>
              <p>{p.uses[0]}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const MODELS = [
  { model: 'a4-lite', line: 'For notices, drafts, bills and worksheets on the move.', dpi: '203 dpi' },
  { model: 'a4-hd', line: 'Finer text, and smoother greys in photos.', dpi: '300 dpi' },
] as const;

export function Printers() {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useRise(title);
  useScroll(root, (el) => {
    gsap.utils.toArray<HTMLElement>('.ln-model', el).forEach((card, i) => {
      gsap.from(card.querySelector('img'), { xPercent: i ? 38 : -38, rotation: i ? 5 : -5, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'center 55%', scrub: 0.5 } });
      gsap.from(card.querySelectorAll('.ln-model-copy > *'), { y: 30, autoAlpha: 0, stagger: 0.07, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: card, start: 'top 60%', once: true } });
    });
  });
  return (
    <section ref={root} id="printers" className="ln-printers ln-wrap" data-section>
      <h2 ref={title}>Two printers, both full A4.</h2>
      {MODELS.map(({ model, line, dpi }) => {
        const info = PRINTER_PHOTO_INFO[model];
        return (
          <article key={model} className={`ln-model is-${model}`}>
            <img src={info.src} alt={info.name} width={2000} height={Math.round(2000 / info.aspect)} loading="lazy" />
            <div className="ln-model-copy">
              <h3>{info.name}</h3>
              <p>{line}</p>
              <dl>
                <div>
                  <dt>Sharpness</dt>
                  <dd>{dpi}</dd>
                </div>
                <div>
                  <dt>Paper width</dt>
                  <dd>216 mm</dd>
                </div>
                <div>
                  <dt>Power</dt>
                  <dd>Battery</dd>
                </div>
              </dl>
            </div>
          </article>
        );
      })}
      <p className="ln-fade-note">Thermal prints can fade with time, heat and sunlight. Make a photocopy of anything you must keep.</p>
      <div className="ln-actions">
        <Link to="/store" className="ln-btn">
          Shop printers and paper
        </Link>
        <Link to="/printers" className="ln-btn is-quiet">
          Compare printers
        </Link>
      </div>
    </section>
  );
}
