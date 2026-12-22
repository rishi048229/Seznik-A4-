/** V15 printers: an editorial product page. Two printers on a plinth, a fact sheet, one benefit per desk, a paper guide. */
import { ArrowRight, Bluetooth, Laptop as LaptopIcon, ShieldAlert, Smartphone } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { PRINTER_FACTS, PRINTER_MODELS, PAPER_NOTE } from '../a4kit/content';
import { EASE, seg } from '../a4kit/core';
import { Printer } from '../a4kit/devices';
import { Doc } from '../a4kit/docs';
import { Looping } from '../a4kit/screens';
import { Figure, type FigureId } from './figures';
import { Cta, Item, Reveal, Rubric, Stagger, toneStyle, type Go } from './parts';

const DESK: { id: FigureId; who: string; why: string }[] = [
  { id: 'kids', who: 'At home with kids', why: 'No ink to spill or run out. Worksheets and stickers come out in a minute.' },
  { id: 'students', who: 'In a hostel room', why: 'Small enough for a shelf. Notes and forms print from the phone.' },
  { id: 'teachers', who: 'In the staff room', why: 'Worksheets and notices for the class without waiting for the office printer.' },
  { id: 'advocates', who: 'Outside the court', why: 'An A4 printer in the bag. Affidavits and agreements print where you stand.' },
  { id: 'government', who: 'On an office desk', why: 'Notices and copies on a desk that has no printer, over Bluetooth.' },
  { id: 'police', who: 'At the station and on duty', why: 'Copies of forms and notices from a printer that travels with you.' },
];

const PAPERS = [
  { name: 'Everyday A4 thermal', use: 'Notes, worksheets, drafts, labels and daily copies', last: 'Can fade over time', tone: 'day' },
  { name: 'Seznik long-life paper', use: 'Office records, legal papers, certificates', last: 'For records that must last', tone: 'long' },
  { name: 'Fan-fold stacks', use: 'Long runs without loading sheet by sheet', last: 'Everyday thermal', tone: 'day' },
  { name: 'Sticker sheets', use: 'Name labels, price labels, file labels', last: 'Everyday thermal', tone: 'day' },
  { name: 'Tattoo stencil paper', use: 'Mirrored stencils at true size', last: 'For transfer to skin', tone: 'ink' },
];

export function PrintersPage({ go }: { go: Go }) {
  return (
    <>
      <Hero />
      <FactSheet />
      <Models />
      <section className="v15-sec v15-sec-tint">
        <div className="v15-wrap">
          <Rubric no="III" label="At every desk" title={<>Why a portable A4 <em>changes the day.</em></>} center />
          <Stagger className="v15-desks">
            {DESK.map((d) => (
              <Item key={d.id} className="v15-desk" style={toneStyle(d.id)}>
                <span className="v15-desk-fig" aria-hidden>
                  <Figure id={d.id} />
                </span>
                <b>{d.who}</b>
                <p>{d.why}</p>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>
      <PaperGuide />
      <Connect />
      <Cta go={go} />
    </>
  );
}

function Hero() {
  const reduce = useReducedMotion();
  return (
    <section className="v15-phero v15-pr-hero">
      <div className="v15-wrap">
        <motion.span className="v15-hero-k" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
          The printers
        </motion.span>
        <motion.h1 className="v15-h1 is-page" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE }}>
          It fits in a bag. <em>It prints a full A4.</em>
        </motion.h1>
        <motion.p className="v15-hero-lead" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15, ease: EASE }}>
          Seznik printers use heat, not ink. Pair one with your phone, or with Chrome or Edge on a computer, and print full 216 mm pages at a desk, a court, a counter or a classroom.
        </motion.p>
        <div className="v15-plinth">
          <Looping ms={7000} still={0.85} className="v15-plinth-in">
            {(t) => (
              <>
                <figure className="v15-plinth-item">
                  <Printer model="lite" doc="affidavit" p={0.7 * seg(t, 0.05, 0.7)} busy={t > 0.05 && t < 0.7} />
                  <figcaption>
                    <b>A4 Lite</b>
                    <span>A80 · dark grey</span>
                  </figcaption>
                </figure>
                <figure className="v15-plinth-item">
                  <Printer model="hd" doc="worksheet" p={0.7 * seg((t + 0.4) % 1, 0.05, 0.7)} busy={(t + 0.4) % 1 > 0.05 && (t + 0.4) % 1 < 0.7} />
                  <figcaption>
                    <b>A4 HD</b>
                    <span>TEJ / Y50 · white</span>
                  </figcaption>
                </figure>
              </>
            )}
          </Looping>
        </div>
        <div className="v15-hero-btns is-center">
          <a href="/store?cat=printers" className="v15-btn v15-btn-ink v15-btn-lg">
            Shop printers <ArrowRight size={17} aria-hidden />
          </a>
          <a href="/printer" className="v15-btn v15-btn-line v15-btn-lg">
            Connect a printer
          </a>
        </div>
      </div>
    </section>
  );
}

function FactSheet() {
  return (
    <section className="v15-sec">
      <div className="v15-wrap v15-split">
        <div>
          <Rubric no="I" label="Fact sheet" title={<>Four numbers <em>worth knowing.</em></>} lead="Both models print the same full-width page and work with the same app and the same Studio on the website." />
        </div>
        <Reveal className="v15-factsheet">
          <div className="v15-factsheet-head">
            <span>SEZNIK A4</span>
            <span>Specification</span>
          </div>
          <dl>
            {PRINTER_FACTS.map((f) => (
              <div key={f.k}>
                <dt>{f.k}</dt>
                <dd>
                  <b>{f.v}</b>
                  <small>{f.d}</small>
                </dd>
              </div>
            ))}
          </dl>
          <div className="v15-factsheet-foot">Same for A4 Lite and A4 HD</div>
        </Reveal>
      </div>
    </section>
  );
}

function Models() {
  return (
    <section className="v15-sec v15-sec-paper">
      <div className="v15-wrap">
        <Rubric no="II" label="Two models" title={<>A4 Lite and A4 HD. <em>One app.</em></>} lead="The app recognises your printer when it connects. Choose by where it will live." center />
        <div className="v15-models">
          {PRINTER_MODELS.map((m, i) => (
            <Reveal key={m.id} delay={i * 0.08} className={`v15-model is-${m.id}`}>
              <div className="v15-model-art">
                <Printer model={m.id} doc={m.id === 'lite' ? 'notice' : 'certificate'} p={0} />
              </div>
              <span className="v15-model-fam">{m.family}</span>
              <h3>{m.name}</h3>
              <p>{m.line}</p>
              <ul>
                {m.points.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function PaperGuide() {
  return (
    <section className="v15-sec" id="paper">
      <div className="v15-wrap">
        <Rubric no="IV" label="A guide to paper" title={<>Thermal paper is honest work. <em>It is not forever.</em></>} lead={PAPER_NOTE.body} />
        <div className="v15-fade">
          <Reveal className="v15-fade-pair">
            <figure className="v15-fade-sheet">
              <Doc kind="certificate" />
              <figcaption>Printed today</figcaption>
            </figure>
            <figure className="v15-fade-sheet is-old">
              <Doc kind="certificate" />
              <figcaption>Everyday paper, later, kept in heat and sun</figcaption>
            </figure>
          </Reveal>
          <Reveal className="v15-govt" delay={0.08}>
            <ShieldAlert size={26} aria-hidden />
            <b>Printing for a government office, a court or a police record?</b>
            <p>Everyday thermal paper is not permanent and can fade. Print anything that must be kept on Seznik long-life paper, and store pages away from heat and sunlight.</p>
            <a href="/store?cat=paper" className="v15-link">
              Long-life paper <ArrowRight size={15} aria-hidden />
            </a>
          </Reveal>
        </div>
        <Stagger className="v15-papers">
          {PAPERS.map((p) => (
            <Item key={p.name} className={`v15-paper is-${p.tone}`}>
              <b>{p.name}</b>
              <span>{p.use}</span>
              <small>{p.last}</small>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function Connect() {
  return (
    <section className="v15-sec v15-sec-tint">
      <div className="v15-wrap">
        <Rubric no="V" label="Connect" title={<>Three steps, <em>then just print.</em></>} center />
        <Stagger className="v15-steps">
          {[
            { icon: Bluetooth, t: 'Turn it on', b: 'Load A4 thermal paper and switch the printer on.' },
            { icon: Smartphone, t: 'Pair from the app', b: 'Open Seznik on your phone and connect over Bluetooth.' },
            { icon: LaptopIcon, t: 'Or from a computer', b: 'Use Chrome or Edge with the Studio on the website.' },
          ].map((s, i) => (
            <Item key={s.t} className="v15-step">
              <span className="v15-step-no">{i + 1}</span>
              <s.icon size={22} aria-hidden />
              <b>{s.t}</b>
              <p>{s.b}</p>
            </Item>
          ))}
        </Stagger>
        <div className="v15-hero-btns is-center">
          <a href="/printer" className="v15-btn v15-btn-ink">
            Connect a printer <ArrowRight size={16} aria-hidden />
          </a>
          <a href="/download" className="v15-btn v15-btn-line">
            Get the app
          </a>
        </div>
      </div>
    </section>
  );
}
