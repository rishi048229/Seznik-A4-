/**
 * The hero's devices, live. One paper run drives everything: when a new page starts in the printer, the phone and the
 * laptop show that page and count it out. The screens are drawn as real interface (no screenshots), so they stay sharp.
 */
import { memo, useEffect, useRef, useState, type RefObject } from 'react';

import { A4Sheet, ArrowLeft, BlackMark, Check, ChevronLeft, Contrast, Copy, Image, Layers, MousePointer2, PaperRoll, Printer, QrCode, Ruler, Shapes, Tag, Type } from '~/components/icons/glyph';

import { useFitScale } from './engine';
import { HERO_PAGES, pageSrc, type HeroDesk, type HeroPage } from './hero-pages';
import type { PaperRun } from './paper-run';
import { PRINTERS } from './screens';
import './hero-stage.css';

/** Seconds one page takes at the normal pace. */
const PAGE_SECONDS = 5.2;
const PRINTER = PRINTERS['a4-lite'];
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const PAPERS = [
  { icon: PaperRoll, label: 'Roll' },
  { icon: A4Sheet, label: 'Sheets' },
  { icon: BlackMark, label: 'Black mark' },
  { icon: Tag, label: 'Labels' },
];
const TABS = [
  { icon: PaperRoll, label: 'Paper' },
  { icon: Contrast, label: 'Darkness' },
  { icon: Type, label: 'Content' },
  { icon: Copy, label: 'Copies' },
];
const TOOLS = [
  { icon: Type, label: 'Text' },
  { icon: Shapes, label: 'Shapes' },
  { icon: Image, label: 'Photos' },
  { icon: QrCode, label: 'Codes' },
  { icon: Layers, label: 'Layers' },
];

/** The app's print screen on an Android phone. */
const Phone = memo(function Phone({ page, printing }: { page: HeroPage; printing: boolean }) {
  const [clock] = useState(() => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
  return (
    <div className="hp">
      <div className="hp-back" aria-hidden>
        <i />
        <i />
        <b />
      </div>
      <div className="hp-front">
        <span className="hp-cam" />
        <div className="hp-screen">
          <div className="hp-status">
            <span>{clock}</span>
            <svg viewBox="0 0 46 14" width="46" height="14">
              <path d="M0 13 13 0v13z M27 3.6a10 10 0 0 0-10.4 0L21.8 13z" />
              <rect x="34" y="1" width="9" height="12.5" rx="2" />
              <rect x="36.7" y="0" width="3.6" height="2" />
            </svg>
          </div>
          <div className="hp-head">
            <span className="hp-round">
              <ChevronLeft size={20} />
            </span>
            <span>
              <small>Print preview</small>
              <b key={page.id} className="hs-swap">
                {page.name}
              </b>
            </span>
          </div>
          <div className="hp-page">
            <img key={page.id} className="hs-page-in" src={pageSrc(page.id)} alt="" />
            <span className="hp-scan" data-scan />
          </div>
          <div className="hp-panel">
            <div className="hp-papers">
              {PAPERS.map((p, i) => (
                <span key={p.label} className={i ? '' : 'on'}>
                  <p.icon size={24} />
                  {p.label}
                </span>
              ))}
            </div>
            <div className="hp-tabs">
              {TABS.map((p, i) => (
                <span key={p.label} className={i ? '' : 'on'}>
                  <p.icon size={21} />
                  {p.label}
                </span>
              ))}
            </div>
            <div className={`hp-print ${printing ? 'is-on' : ''}`} key={page.id}>
              <i data-fill />
              <span>
                <Printer size={20} /> {printing ? 'Printing' : 'Sending'} <em data-pct />
              </span>
            </div>
          </div>
          <span className="hp-bar" />
        </div>
      </div>
    </div>
  );
});

/** The Studio's Canvas on a laptop: a pointer picks the next template, then goes to Print. */
const LaptopScreen = memo(function LaptopScreen({ page, pages, printing }: { page: HeroPage; pages: HeroPage[]; printing: boolean }) {
  return (
    <div className="hl-ui">
      <div className="hl-top">
        <span className="hl-back">
          <ArrowLeft size={15} />
        </span>
        <b key={page.id} className="hs-swap">
          {page.name}
        </b>
        <span className="hl-size">
          <Ruler size={13} /> A4 portrait
        </span>
        <span key={`p-${page.id}`} className="hl-print">
          <Printer size={15} /> Print
        </span>
      </div>
      <div className="hl-main">
        <div className="hl-tools">
          {TOOLS.map((t, i) => (
            <span key={t.label} className={i ? '' : 'on'}>
              <t.icon size={17} />
              {t.label}
            </span>
          ))}
        </div>
        <div className="hl-side">
          <small>Templates</small>
          {pages.map((p) => (
            <span key={p.id} className={p.id === page.id ? 'on' : ''}>
              <img src={pageSrc(p.id)} alt="" />
              <em>{p.name}</em>
            </span>
          ))}
        </div>
        <div className="hl-canvas">
          <div className="hl-page">
            <img key={page.id} className="hs-page-in" src={pageSrc(page.id)} alt="" />
          </div>
          <span key={`t-${page.id}`} className="hl-toast">
            {printing ? <Check size={13} /> : <Printer size={13} />} {printing ? 'Sent to A4 Lite' : 'Sending…'}
          </span>
        </div>
      </div>
      <MousePointer2 key={`c-${page.id}`} className="hl-pointer" size={20} />
    </div>
  );
});

export function HeroStage({ desk, narrow, pace }: { desk: HeroDesk; narrow: boolean; pace: RefObject<number> }) {
  const pages = HERO_PAGES[desk];
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const w = narrow ? 400 : 760;
  const h = narrow ? 806 : 780;
  const scale = useFitScale(box, w);
  const measured = scale > 0;
  const [flat, setFlat] = useState(calm);
  // Once the reveal is over the devices leave 3D: a browser keeps the soft picture it made of a turning screen.
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    if (!measured) return;
    const id = window.setTimeout(() => setLanded(true), 2000);
    return () => window.clearTimeout(id);
  }, [measured]);
  const [now, setNow] = useState({ desk, at: 0, printing: true });
  // Another desk: its first page goes on the screens at once, and the paper hurries to it.
  if (now.desk !== desk) setNow({ desk, at: 0, printing: flat });
  const page = pages[now.at % pages.length];

  const queue = useRef({ pages, at: 0, hurry: false, fresh: true });
  const run = useRef<PaperRun | null>(null);
  useEffect(() => {
    const q = queue.current;
    if (q.pages !== pages) queue.current = { pages, at: 0, hurry: true, fresh: true };
    pages.forEach((p) => run.current?.ready(pageSrc(p.id)));
  }, [pages]);

  const sizes = useRef({ scale, narrow });
  const fit = () => {
    const el = canvas.current;
    const { scale: s, narrow: n } = sizes.current;
    if (!el || !s) return;
    const printer = n ? 344 : 500;
    run.current?.resize(el.width ? parseFloat(getComputedStyle(el).getPropertyValue('--w')) : 1, parseFloat(getComputedStyle(el).getPropertyValue('--h')), printer * (PRINTER.slot.x1 - PRINTER.slot.x0), s * Math.min(window.devicePixelRatio, 2));
  };
  useEffect(() => {
    sizes.current = { scale, narrow };
    fit();
  }, [scale, narrow]);

  useEffect(() => {
    const el = canvas.current;
    const root = box.current;
    if (!el || !root || calm()) return;
    let gone = false;
    let undo: (() => void) | undefined;
    void import('./paper-run')
      .then(({ createPaperRun }) => {
        if (gone) return;
        let shown = -1;
        const made = createPaperRun(
          el,
          PAGE_SECONDS,
          () => {
            const q = queue.current;
            if (!q.fresh) q.at += 1;
            q.fresh = q.hurry = false;
            const at = q.at % q.pages.length;
            setNow((s) => (HERO_PAGES[s.desk] === q.pages ? { ...s, at, printing: true } : s));
            return pageSrc(q.pages[at].id);
          },
          (p) => {
            // While another desk's first page waits for the paper before it, nothing is counted yet.
            const out = queue.current.hurry ? 0 : p;
            const whole = Math.round(out * 100);
            if (whole === shown) return;
            shown = whole;
            root.querySelectorAll<HTMLElement>('[data-fill]').forEach((n) => (n.style.transform = `scaleX(${out})`));
            root.querySelectorAll<HTMLElement>('[data-pct]').forEach((n) => (n.textContent = whole ? `${whole}%` : ''));
            root.querySelectorAll<HTMLElement>('[data-scan]').forEach((n) => (n.style.transform = `translateY(${-out * 100}%)`));
          },
        );
        run.current = made;
        queue.current.pages.forEach((p) => made.ready(pageSrc(p.id)));
        fit();
        let seen = false;
        const eye = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
        eye.observe(root);
        const point = (e: PointerEvent) => {
          const x = (e.clientX / window.innerWidth) * 2 - 1;
          made.pointer(x);
          root.style.setProperty('--mx', x.toFixed(3));
          root.style.setProperty('--my', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
        };
        if (window.matchMedia('(pointer: fine)').matches) window.addEventListener('pointermove', point, { passive: true });
        // The printer lands first, then the paper starts.
        const begin = performance.now() + 1100;
        let last = 0;
        let frame = 0;
        const tick = (t: number) => {
          frame = requestAnimationFrame(tick);
          const dt = Math.min((t - last) / 1000, 0.05);
          last = t;
          if (!seen || document.hidden || t < begin) return;
          made.pace((queue.current.hurry ? 4 : 1) + pace.current);
          made.render(dt);
        };
        frame = requestAnimationFrame(tick);
        undo = () => {
          cancelAnimationFrame(frame);
          eye.disconnect();
          window.removeEventListener('pointermove', point);
          made.dispose();
          run.current = null;
        };
      })
      .catch(() => !gone && setFlat(true));
    return () => {
      gone = true;
      undo?.();
    };
  }, [pace, measured]);

  return (
    <div ref={box} className={`hs ${narrow ? 'is-narrow' : ''} ${landed ? 'is-landed' : ''}`} style={{ aspectRatio: `${w} / ${h}` }} role="img" aria-label={`The Seznik A4 app on a phone${narrow ? '' : ' and the Studio on a laptop'}, printing a ${page.name.toLowerCase()} on the Seznik A4 Lite`}>
      {scale ? (
        <div className="hs-in" style={{ width: w, height: h, zoom: scale }} aria-hidden>
          {narrow ? null : (
            <div className="hs-laptop" data-depth="laptop">
              <div className="hs-lean">
                <div className="hl-lid">
                  <div className="hl-glass">
                    <LaptopScreen page={page} pages={pages} printing={now.printing} />
                  </div>
                </div>
                <div className="lap-base hl-base" />
              </div>
            </div>
          )}
          <div className="hs-printer" data-depth="printer">
            <div className="hs-printer-in" style={{ aspectRatio: String(PRINTER.aspect) }}>
              <span className="s-pf-shadow" />
              <img src={PRINTER.src} alt="" width={2000} height={459} draggable={false} />
              <span className="s-pf-led" style={{ left: `${PRINTER.led.x * 100}%`, top: `${PRINTER.led.y * 100}%` }} />
              {flat ? <img className="hs-flat" src={pageSrc(page.id)} alt="" style={{ top: `${PRINTER.slot.y * 100}%`, left: `${PRINTER.slot.x0 * 100}%`, width: `${(PRINTER.slot.x1 - PRINTER.slot.x0) * 100}%` }} /> : null}
            </div>
            {flat ? null : <canvas ref={canvas} className="hs-paper" />}
          </div>
          <div className="hs-phone" data-depth="phone">
            <div className="hs-lean">
              <Phone page={page} printing={now.printing} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
