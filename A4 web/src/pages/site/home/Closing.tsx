/** Last part of the home page: the printers, plans, FAQ and the final call to action. */
import { ArrowRight, Battery, Bluetooth, Check, Ruler, ScanLine, Smartphone, NoInk } from '~/components/icons/glyph';
import { useRef } from 'react';
import { Link } from 'react-router';

import { Reveal, Stagger, StaggerItem } from '~/components/motion';
import { PRINTER_PHOTO_INFO, type PrinterPhotoModel } from '~/components/PrinterPhoto';

import { ph, useSceneClock } from './engine';
import { Faq, FadeNote, Head, Plans } from './kit';
import { playOnce, useOpenLetters, useScene } from './scene';
import { PrinterFeed } from './screens';
import type { DocKind } from './docs';

const SPECS = [
  { icon: Ruler, k: '216 mm', v: 'Full A4 width' },
  { icon: ScanLine, k: '203 or 300 dpi', v: 'A4 Lite or A4 HD' },
  { icon: NoInk, k: '0 ink', v: 'Nothing to refill, ever' },
  { icon: Battery, k: 'Battery', v: 'Prints where there is no plug' },
];

const MODELS: { model: PrinterPhotoModel; doc: DocKind; line: string }[] = [
  { model: 'a4-lite', doc: 'notice', line: 'Bag-sized A4 for notices, drafts, worksheets and bills.' },
  { model: 'a4-hd', doc: 'certificate', line: 'The HD model: finer 300 dpi text and photos.' },
];

function PrinterCard({ model, doc, line, delay }: { model: PrinterPhotoModel; doc: DocKind; line: string; delay: number }) {
  const { ref, t } = useSceneClock(7, 0.7);
  const info = PRINTER_PHOTO_INFO[model];
  const local = (t + delay) % 1;
  return (
    <div ref={ref} className={`pr-card ${model === 'a4-hd' ? 'is-light' : ''}`}>
      <div className="pr-art" aria-hidden>
        <PrinterFeed model={model} p={ph(local, 0.1, 0.75)} kind={doc} busy={local > 0.1 && local < 0.75} />
      </div>
      <span className="chip chip-green">{info.family}</span>
      <h3>{info.name}</h3>
      <p>{line}</p>
      <ul>
        {['Full A4 width, 216 mm paper', model === 'a4-hd' ? '300 dpi print head' : '203 dpi print head', 'Phone app or Chrome on a computer'].map((x) => (
          <li key={x}>
            <Check size={15} aria-hidden /> {x}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PrintersSection() {
  const ref = useRef<HTMLElement>(null);
  // The two printers slide in from both sides and meet.
  useScene(ref, ({ gsap }, el, wide) => {
    gsap.utils.toArray<HTMLElement>('.pr-card', el).forEach((card, i) => {
      gsap.from(card, { x: wide ? (i ? 160 : -160) : 0, y: wide ? 40 : 60, rotation: wide ? (i ? 5 : -5) : 0, ease: 'none', scrollTrigger: { trigger: card.parentElement, start: 'top bottom', end: 'top 45%', scrub: 0.5 } });
    });
  });
  return (
    <section ref={ref} className="band hm-sec hm-printers" id="printers">
      <div className="container">
        <Head
          align="center"
          eyebrow="The printers"
          title={
            <>
              Two A4 printers. <em>One app.</em>
            </>
          }
          lead="Seznik A4 Lite and A4 HD print full-width A4 pages with heat, not ink. Charge it, pair it once, and print wherever the work is."
        />
        <Stagger className="pr-specs" gap={0.06}>
          {SPECS.map(({ icon: Icon, k, v }) => (
            <StaggerItem key={k} className="pr-spec">
              <Icon size={18} aria-hidden />
              <b>{k}</b>
              <small>{v}</small>
            </StaggerItem>
          ))}
        </Stagger>
        <div className="pr-grid">
          {MODELS.map((m, i) => (
            <Reveal key={m.model} y={28} delay={i * 0.1}>
              <PrinterCard {...m} delay={i * 0.5} />
            </Reveal>
          ))}
        </div>
        <Reveal className="pr-connect" y={12}>
          <span>
            <Smartphone size={16} aria-hidden /> Phone app over Bluetooth
          </span>
          <span>
            <Bluetooth size={16} aria-hidden /> Chrome or Edge on a computer
          </span>
        </Reveal>
        <Reveal className="hm-center hm-center-row" y={12}>
          <Link to="/printers" className="btn btn-ghost btn-lg">
            Compare printers
          </Link>
          <Link to="/store" className="btn btn-primary btn-lg">
            Shop printers & paper
          </Link>
        </Reveal>
        <FadeNote />
      </div>
    </section>
  );
}

export function PlansSection() {
  return (
    <section className="band band-alt hm-sec hm-plans-sec" id="plans">
      <div className="container">
        <Head
          align="center"
          eyebrow="Plans"
          title={
            <>
              Free to start. <em>Plus for every day.</em>
            </>
          }
          lead="Printing is always free. Editors and converters are free with a few uses a day. Plus removes the daily limits and adds premium templates, and your phone and the website in sync."
        />
        <Plans />
      </div>
    </section>
  );
}

export function FaqSection() {
  return (
    <section className="band hm-sec" id="faq">
      <div className="container hm-faq-grid">
        <Head eyebrow="Questions" title={<>Good to know.</>} lead="Still unsure? Write to support from the app or the website." />
        <Faq />
      </div>
    </section>
  );
}

export function FinalCta() {
  const ref = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useOpenLetters(title);
  // The card grows to full once, as it arrives.
  useScene(ref, ({ gsap }, el) => {
    return playOnce(el, gsap.from(el.querySelector('.hm-cta'), { paused: true, scale: 0.92, y: 40, duration: 0.9, ease: 'power3.out', clearProps: 'transform' }));
  });
  return (
    <section ref={ref} id="start" className="band-tight hm-sec">
      <div className="container">
        <Reveal>
          <div className="hm-cta">
            <div>
              <h2 ref={title}>
                Your desk, <em>with a printer in the bag.</em>
              </h2>
              <p>Open the Studio in your browser, or get the app on your phone. Both are free to start, with one account.</p>
              <div className="hm-ctas">
                <Link to="/studio" className="btn btn-light btn-lg">
                  Open the Studio, free <ArrowRight size={18} className="arrow" />
                </Link>
                <Link to="/download" className="btn btn-outline-light btn-lg">
                  <Smartphone size={18} /> Get the app
                </Link>
              </div>
            </div>
            <div className="hm-cta-art" aria-hidden>
              <PrinterFeed model="a4-lite" p={0.46} kind="affidavit" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
