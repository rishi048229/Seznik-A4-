import { ArrowRight, Bluetooth, Check, Cloud, Laptop, Smartphone } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useRef } from 'react';

import type { SitePage } from '../types';
import { PERSONAS } from './content';
import { ph, useLoop, useOnScreen } from './engine';
import { EASE, FadeNote, Head, Item, Reveal, Stagger } from './kit';
import { PrinterFeed } from './screens';

type Go = (p: SitePage) => void;

function HeroPrinters() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const t = useLoop(7, on, 0.9);
  return (
    <div ref={ref} className="v11-pp-hero-art">
      <div className="v11-pp-hd">
        <PrinterFeed model="a4-hd" p={ph(t, 0.1, 0.8)} kind="certificate" busy={t > 0.1 && t < 0.8} />
      </div>
      <div className="v11-pp-lite">
        <PrinterFeed model="a4-lite" p={0} kind="worksheet" />
      </div>
    </div>
  );
}

const LETTER_A = ['00011000', '00100100', '01000010', '01000010', '01111110', '01000010', '01000010', '00000000'];

function DotGrid() {
  const reduce = useReducedMotion();
  return (
    <div className="v11-dots" aria-hidden>
      {Array.from({ length: 64 }, (_, i) => (
        <motion.i
          key={i}
          initial={reduce ? false : { scale: 0, opacity: 0 }}
          whileInView={{ scale: 1, opacity: [0, 1, 1] }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ delay: (Math.floor(i / 8) * 0.08 + (i % 8) * 0.02) * 0.8, duration: 0.4 }}
          className={LETTER_A[Math.floor(i / 8)][i % 8] === '1' ? 'on' : ''}
        />
      ))}
    </div>
  );
}

const PAPERS = [
  { name: 'A4 thermal paper', note: 'The everyday refill', points: ['Sharp black print, no ink', 'Smooth feed, no jams', 'Lasts 5+ years stored away from heat and sun'] },
  { name: 'Long-life A4 paper', note: 'For records you keep', points: ['Stays readable for 10+ years', 'Resists water, oil and fading', 'Best for agreements, certificates and bills'], best: true },
  { name: 'A4 fan-fold paper', note: 'For big print runs', points: ['200 joined sheets', 'Tear along the perforation', 'Good for offices and camps'] },
  { name: 'Tattoo stencil paper', note: 'Thermal transfer sheets', points: ['4-layer transfer, A4 size', 'Works with the Tattoo studio', 'Crisp lines on the skin'] },
  { name: 'A4 sticker sheets', note: 'Peel-off backing', points: ['Name stickers and price tags', 'Shipping labels', 'Cut to any size'] },
];

export function PrintersPage({ go }: { go: Go }) {
  const reduce = useReducedMotion();
  return (
    <>
      <section className="v11-page-hero v11-pp-hero">
        <div className="v11-hero-bg" aria-hidden />
        <div className="v11-wrap v11-split">
          <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
            <span className="v11-kicker">Printers</span>
            <h1 className="v11-h1">
              Small printer. True A4. <em>No ink.</em>
            </h1>
            <p className="v11-hero-lead">Seznik printers print with heat, not ink. The page comes out sharp and black, and there is never a cartridge to buy.</p>
            <div className="v11-ctas">
              <a className="v11-btn v11-btn-primary" href="/store">
                See prices <ArrowRight size={16} />
              </a>
              <button type="button" className="v11-btn v11-btn-ghost" onClick={() => go('features')}>
                What it prints
              </button>
            </div>
          </motion.div>
          <HeroPrinters />
        </div>
      </section>

      <section className="v11-sec">
        <div className="v11-wrap">
          <Head kicker="Two models" title={<>A4 Lite and <em>A4 HD.</em></>} lead="Both print full-width A4 pages from the app and from Chrome or Edge on a computer. The app tells them apart by their Bluetooth name." />
          <Stagger className="v11-models" gap={0.1}>
            {[
              { model: 'a4-lite' as const, name: 'Seznik A4 Lite', fam: 'A80 family', dark: true },
              { model: 'a4-hd' as const, name: 'Seznik A4 HD', fam: 'TEJ / Y50 family', dark: false },
            ].map((m) => (
              <Item key={m.model} className={`v11-model ${m.dark ? 'is-dark' : ''}`}>
                <div className="v11-model-art">
                  <PrinterFeed model={m.model} p={0} kind="notes" />
                </div>
                <span className="v11-chip">{m.fam}</span>
                <h3>{m.name}</h3>
                <ul>
                  {['216 mm thermal paper, full A4 pages', '8 dots per mm (about 200 dpi)', 'Bluetooth: phone app and Chrome or Edge', 'Rechargeable battery, prints anywhere'].map((x) => (
                    <li key={x}>
                      <Check size={15} /> {x}
                    </li>
                  ))}
                </ul>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v11-sec v11-sec-alt">
        <div className="v11-wrap v11-split">
          <div>
            <Head kicker="How it prints" title={<>Heat, <em>not ink.</em></>} lead="The page is turned into fine black dots, 8 in every millimetre. The print head warms each dot onto the paper and the sheet slides out. Nothing to refill, nothing to spill." />
            <Stagger className="v11-checks" gap={0.06}>
              {['No ink, toner or ribbon', 'Quiet, so it suits courtrooms, offices and hostels', 'Black prints, sharp text and line art'].map((x) => (
                <Item key={x} className="v11-check">
                  <Check size={16} /> {x}
                </Item>
              ))}
            </Stagger>
          </div>
          <Reveal className="v11-dots-wrap" delay={0.1}>
            <DotGrid />
            <small>One square millimetre, zoomed in: 8 × 8 dots</small>
          </Reveal>
        </div>
      </section>

      <section className="v11-sec">
        <div className="v11-wrap">
          <Head kicker="Connect" title={<>Three ways <em>to print.</em></>} />
          <Stagger className="v11-steps" gap={0.1}>
            {[
              { icon: Smartphone, title: 'From the phone app', body: 'Switch on the printer, tap Connect in the app and pick it. Print from any tool.' },
              { icon: Laptop, title: 'From a computer', body: 'In Chrome or Edge, pair it once, then tap Connect on the website’s Printer page.' },
              { icon: Cloud, title: 'From anywhere', body: 'On the website, tap Send to phone. Your phone with the app prints it. Part of Plus.' },
            ].map((s, i) => (
              <Item key={s.title} className="v11-step">
                <span className="v11-step-n">{i + 1}</span>
                <s.icon size={22} />
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </Item>
            ))}
          </Stagger>
          <Reveal className="v11-bt">
            <Bluetooth size={16} /> Works with Android phones. iPhone browsers cannot reach Bluetooth printers, so send to an Android phone or save a PDF.
          </Reveal>
        </div>
      </section>

      <section className="v11-sec v11-sec-alt">
        <div className="v11-wrap">
          <Head kicker="Paper" title={<>The right paper <em>for the job.</em></>} lead="Thermal paper is what makes printing without ink possible. Pick long-life paper for anything that must last." />
          <Stagger className="v11-papers" gap={0.06}>
            {PAPERS.map((p) => (
              <Item key={p.name} className={`v11-paper ${p.best ? 'is-best' : ''}`}>
                {p.best ? <span className="v11-paper-tag">For records</span> : null}
                <b>{p.name}</b>
                <small>{p.note}</small>
                <ul>
                  {p.points.map((x) => (
                    <li key={x}>
                      <Check size={14} /> {x}
                    </li>
                  ))}
                </ul>
              </Item>
            ))}
          </Stagger>
          <FadeNote />
        </div>
      </section>

      <section className="v11-sec">
        <div className="v11-wrap">
          <Head kicker="In the field" title={<>Where it <em>earns its place.</em></>} />
          <Stagger className="v11-field" gap={0.05}>
            {PERSONAS.map((p) => (
              <Item key={p.id} className="v11-field-i" style={{ ['--acc' as string]: p.accent, ['--tint' as string]: p.tint }}>
                <span className="v11-person-icon">
                  <p.icon size={18} />
                </span>
                <b>{p.label}</b>
                <small>{p.prints.join(' · ')}</small>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v11-cta">
        <div className="v11-wrap v11-cta-in">
          <Reveal>
            <h2>
              Carry the printer. <em>Leave the ink.</em>
            </h2>
            <p>See prices in the store, or start designing in the Studio today.</p>
            <div className="v11-ctas">
              <a className="v11-btn v11-btn-primary" href="/store">
                Go to the store <ArrowRight size={16} />
              </a>
              <a className="v11-btn v11-btn-ghost" href="/studio">
                Open the Studio
              </a>
            </div>
          </Reveal>
          <Reveal className="v11-cta-art" delay={0.1}>
            <PrinterFeed model="a4-hd" p={0.4} kind="certificate" />
          </Reveal>
        </div>
      </section>
    </>
  );
}
