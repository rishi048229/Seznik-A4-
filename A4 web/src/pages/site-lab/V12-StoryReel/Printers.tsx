import { ArrowRight, Bluetooth, Check, Cloud, Laptop, Smartphone } from 'lucide-react';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { useRef, useState } from 'react';

import type { SitePage } from '../types';
import { clamp, ph } from './engine';
import { FadeNote, Head, Item, Reveal, Stagger, useNarrow } from './kit';
import { PrinterFeed } from './screens';

type Go = (p: SitePage) => void;

const BEATS = [
  { k: 'Pair once', v: 'Turn it on and pick it in the app, or in Chrome or Edge on a computer.' },
  { k: 'Press Print', v: 'From the Canvas, the PDF editor, a converter or any printable.' },
  { k: 'True A4 out', v: 'A full 216 mm page, printed with heat. No ink, no toner, nothing to refill.' },
];

/** A tall section whose scroll position feeds the paper out of the printer. */
function ScrollFeed() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const narrow = useNarrow(860);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [p, setP] = useState(reduce ? 0.85 : 0);
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (!reduce) setP(v);
  });
  const paper = 0.12 + 0.88 * ph(p, 0.3, 0.94);
  const beat = p < 0.3 ? 0 : p < 0.62 ? 1 : 2;
  return (
    <section ref={ref} className={`v12-feed ${reduce ? 'is-still' : ''}`}>
      <div className="v12-feed-sticky">
        <div className="v12-hero-glow" aria-hidden />
        <div className="v12-wrap v12-feed-grid">
          <div className="v12-feed-copy">
            <span className="v12-eyebrow">The printers</span>
            <h1 className="v12-h1">
              Small enough for the bag. <em>Wide enough for A4.</em>
            </h1>
            <ol className="v12-feed-beats">
              {BEATS.map((b, i) => (
                <li key={b.k} className={i === beat ? 'on' : i < beat ? 'done' : ''}>
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <b>{b.k}</b>
                    <small>{b.v}</small>
                  </div>
                </li>
              ))}
            </ol>
            {!narrow && !reduce ? <span className="v12-feed-hint">Scroll to print</span> : null}
          </div>
          <div className="v12-feed-art">
            <div className="v12-feed-printer" style={{ transform: `translateY(${(1 - clamp(p * 3)) * 24}px)` }}>
              <PrinterFeed model="a4-hd" p={paper} kind="certificate" busy={p < 0.96} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const PAPERS = [
  { name: 'A4 thermal paper', note: 'The everyday refill', points: ['Sharp black print, no ink', 'Smooth feed', 'Lasts 5+ years stored away from heat and sun'] },
  { name: 'Long-life A4 paper', note: 'For records you keep', points: ['Stays readable for 10+ years', 'Resists water, oil and fading', 'For agreements, certificates and records'], best: true },
  { name: 'A4 fan-fold paper', note: 'For big print runs', points: ['200 joined sheets', 'Tear along the perforation', 'Good for offices and camps'] },
  { name: 'Tattoo stencil paper', note: 'Thermal transfer sheets', points: ['4-layer transfer, A4 size', 'Works with the Tattoo studio', 'Clean lines on the skin'] },
  { name: 'A4 sticker sheets', note: 'Peel-off backing', points: ['Name stickers and price tags', 'Shipping labels', 'Cut to any size'] },
];

const SPECS = [
  ['Paper width', '216 mm, full A4'],
  ['Print resolution', '8 dots per mm, about 200 dpi'],
  ['Printing', 'Thermal: heat on thermal paper, no ink or toner'],
  ['Connection', 'Bluetooth'],
  ['Power', 'Rechargeable battery. About 2 hours to a full charge with the fast charge kit'],
  ['Works with', 'Seznik app on Android, and the website in Chrome or Edge'],
];

export function PrintersPage({ go }: { go: Go }) {
  return (
    <>
      <ScrollFeed />

      <section className="v12-sec v12-light">
        <div className="v12-wrap">
          <Head
            kicker="Two models"
            title={
              <>
                A4 Lite and A4 HD. <em>The same true A4.</em>
              </>
            }
            lead="Both print full-width A4 at 8 dots per mm over Bluetooth, and both work with the app and the website."
          />
          <Stagger className="v12-models" gap={0.1}>
            {[
              { model: 'a4-lite' as const, name: 'Seznik A4 Lite', fam: 'A80 family' },
              { model: 'a4-hd' as const, name: 'Seznik A4 HD', fam: 'TEJ / Y50 family' },
            ].map((m) => (
              <Item key={m.model} className="v12-model">
                <div className="v12-model-art">
                  <PrinterFeed model={m.model} p={0} kind="notes" style={{ width: m.model === 'a4-hd' ? '78%' : '90%' }} />
                </div>
                <div className="v12-model-meta">
                  <h3 className="v12-h3">{m.name}</h3>
                  <small>{m.fam}</small>
                  <ul className="v12-ticks">
                    <li>
                      <Check size={16} /> 216 mm A4 · ≈ 200 dpi
                    </li>
                    <li>
                      <Check size={16} /> Bluetooth · rechargeable battery
                    </li>
                    <li>
                      <Check size={16} /> No ink, ever
                    </li>
                  </ul>
                  <a className="v12-link" href="/store">
                    Buy in the store <ArrowRight size={15} />
                  </a>
                </div>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v12-sec v12-ivory-2">
        <div className="v12-wrap">
          <Head
            kicker="How it connects"
            title={
              <>
                Three ways to print. <em>Pick the nearest.</em>
              </>
            }
          />
          <Stagger className="v12-steps" gap={0.08}>
            {[
              { icon: Smartphone, k: 'Phone app', v: 'Pair over Bluetooth once. Then Print in any tool prints right away, even offline.' },
              { icon: Laptop, k: 'Chrome or Edge', v: 'On a computer, connect from the website and print straight from the Studio.' },
              { icon: Cloud, k: 'Send to phone', v: 'On any browser, tap Send to phone. The app picks it up and prints on its Seznik.' },
            ].map((s, i) => (
              <Item key={s.k} className="v12-step">
                <span className="v12-num">{String(i + 1).padStart(2, '0')}</span>
                <s.icon size={22} />
                <h3>{s.k}</h3>
                <p>{s.v}</p>
              </Item>
            ))}
          </Stagger>
          <Reveal className="v12-aside">
            <Bluetooth size={16} /> iPhone browsers cannot reach Bluetooth printers. Make the page on the website and send it to an Android phone with the app, or
            save a PDF.
          </Reveal>
        </div>
      </section>

      <section className="v12-sec v12-light">
        <div className="v12-wrap">
          <Head
            kicker="Paper"
            title={
              <>
                Choose the paper <em>for how long it must last.</em>
              </>
            }
          />
          <Stagger className="v12-papers" gap={0.06}>
            {PAPERS.map((p) => (
              <Item key={p.name} className={`v12-paper ${p.best ? 'is-best' : ''}`}>
                {p.best ? <span className="v12-paper-flag">For records</span> : null}
                <h3>{p.name}</h3>
                <small>{p.note}</small>
                <ul>
                  {p.points.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </Item>
            ))}
          </Stagger>
          <FadeNote />
        </div>
      </section>

      <section className="v12-sec v12-dark">
        <div className="v12-wrap v12-split is-top">
          <Head kicker="Specifications" title="The details." lead="Both models share these." />
          <Reveal className="v12-spec-table">
            {SPECS.map(([k, v]) => (
              <div key={k}>
                <span>{k}</span>
                <b>{v}</b>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="v12-cta">
        <div className="v12-hero-glow" aria-hidden />
        <div className="v12-wrap v12-cta-in">
          <Reveal>
            <h2>
              Put one in <em>your bag.</em>
            </h2>
            <p>Order a printer and paper from the Seznik store, then open the Studio to print your first page.</p>
            <div className="v12-ctas is-center">
              <a className="v12-btn v12-btn-gold" href="/store">
                Go to the store <ArrowRight size={16} />
              </a>
              <button type="button" className="v12-btn v12-btn-line" onClick={() => go('features')}>
                What it prints
              </button>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
