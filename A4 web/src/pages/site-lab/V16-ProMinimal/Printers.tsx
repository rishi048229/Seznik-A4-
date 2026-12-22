/** V16 printers: one printer on black with a model switch, how heat prints, a spec table, paper, connect. */
import { AlertTriangle, Laptop as LaptopIcon, Smartphone } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type CSSProperties } from 'react';

import { PRINTER_MODELS } from '../a4kit/content';
import { EASE } from '../a4kit/core';
import { PRINTER_IMG, type PrinterModel } from '../a4kit/devices';
import { Doc } from '../a4kit/docs';
import { Cta, Head, More, Reveal, type Go } from './parts';

const ROWS: [string, string, string][] = [
  ['Model family', 'A80', 'TEJ / Y50'],
  ['Colour', 'Dark grey', 'White'],
  ['Paper', '216 mm thermal, full A4', '216 mm thermal, full A4'],
  ['Sharpness', '8 dots/mm, about 200 dpi', '8 dots/mm, about 200 dpi'],
  ['Ink', 'None. Heat prints.', 'None. Heat prints.'],
  ['Connection', 'Bluetooth', 'Bluetooth'],
  ['Works with', 'Seznik app, Chrome and Edge', 'Seznik app, Chrome and Edge'],
];

export function PrintersPage({ go }: { go: Go }) {
  return (
    <>
      <Hero />
      <section className="v16-sec">
        <div className="v16-wrap">
          <Head eyebrow="How it prints" title={<>Heat, not ink.</>} lead="A row of tiny heaters, eight to every millimetre, darkens thermal paper as it passes. Nothing to refill but paper." />
          <div className="v16-heat">
            <Reveal className="v16-heat-card">
              <i>01</i>
              <b>Send a page.</b>
              <p>From the app over Bluetooth, or from the Studio in Chrome or Edge.</p>
            </Reveal>
            <Reveal className="v16-heat-card" delay={0.06}>
              <i>02</i>
              <b>The head warms, dot by dot.</b>
              <p>8 dots per millimetre across the full 216 mm width.</p>
              <div className="v16-dots" aria-hidden>
                {Array.from({ length: 36 }, (_, i) => (
                  <i key={i} style={{ '--d': `${(i % 12) * 0.09 + Math.floor(i / 12) * 0.2}s` } as CSSProperties} />
                ))}
              </div>
            </Reveal>
            <Reveal className="v16-heat-card" delay={0.12}>
              <i>03</i>
              <b>A full A4 page.</b>
              <p>Worksheets, notices, agreements and stencils, at true size.</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="v16-sec v16-gray">
        <div className="v16-wrap">
          <Head eyebrow="Compare" title="Two printers. One app." center />
          <Reveal>
            <table className="v16-table">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="v16-sr">Spec</span>
                  </th>
                  {PRINTER_MODELS.map((m) => (
                    <th key={m.id} scope="col">
                      <img className="v16-table-img" src={PRINTER_IMG[m.id].src} alt="" loading="lazy" />
                      {m.name}
                      <small>{m.line}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([k, a, b]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td>{a}</td>
                    <td>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
          <div className="v16-ctas">
            <More href="/store?cat=printers">Buy a printer</More>
          </div>
        </div>
      </section>

      <section className="v16-sec v16-gray" style={{ paddingTop: 0 }}>
        <div className="v16-wrap">
          <Head eyebrow="Paper" title={<>Choose paper for<br />how long it must last.</>} center />
          <div className="v16-papers">
            <Reveal className="v16-pcol">
              <small>Everyday A4 thermal</small>
              <b>For today.</b>
              <p>Notes, worksheets, drafts, labels and daily copies. Like all thermal paper, it can fade over time, faster in heat and sunlight.</p>
              <div className="v16-pcol-sheet is-faded">
                <Doc kind="notice" />
              </div>
            </Reveal>
            <Reveal className="v16-pcol is-long" delay={0.08}>
              <small>Seznik long-life paper</small>
              <b>For records.</b>
              <p>Office records, legal papers and certificates: anything that must be kept. Store pages away from heat and sun.</p>
              <div className="v16-pcol-sheet">
                <Doc kind="certificate" />
              </div>
            </Reveal>
          </div>
          <Reveal className="v16-warn">
            <AlertTriangle size={24} aria-hidden />
            <div>
              <b>Printing for a government office, a court or a police record?</b>
              <p>Everyday thermal paper is not permanent. Use Seznik long-life paper for anything that must last.</p>
            </div>
          </Reveal>
          <div className="v16-other">
            <span>Fan-fold stacks</span>
            <span>Sticker sheets</span>
            <span>Tattoo stencil paper</span>
          </div>
          <div className="v16-ctas">
            <More href="/store?cat=paper">Shop A4 paper</More>
          </div>
        </div>
      </section>

      <section className="v16-sec">
        <div className="v16-wrap">
          <Head eyebrow="Connect" title="Pair once. Print forever." center />
          <div className="v16-connect">
            <Reveal className="v16-connect-card">
              <Smartphone size={30} aria-hidden />
              <b>From your phone.</b>
              <p>Open the Seznik app and connect over Bluetooth. It recognises your printer.</p>
              <More href="/download">Get the app</More>
            </Reveal>
            <Reveal className="v16-connect-card" delay={0.08}>
              <LaptopIcon size={30} aria-hidden />
              <b>From a computer.</b>
              <p>Use the Studio in Chrome or Edge and print straight to your A4 over Bluetooth.</p>
              <More href="/printer">Connect a printer</More>
            </Reveal>
          </div>
        </div>
      </section>
      <Cta go={go} />
    </>
  );
}

function Hero() {
  const [m, setM] = useState<PrinterModel>('lite');
  const reduce = useReducedMotion();
  const model = PRINTER_MODELS.find((x) => x.id === m)!;
  return (
    <section className="v16-prhero">
      <div className="v16-wrap">
        <motion.span className="v16-eyebrow" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}>
          Seznik printers
        </motion.span>
        <motion.h1 className="v16-h1" style={{ marginTop: 12 }} initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease: EASE }}>
          {model.name}
        </motion.h1>
        <p className="v16-lead">{model.line}</p>
        <div className="v16-switch" role="tablist" aria-label="Model">
          {PRINTER_MODELS.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={m === x.id} className={m === x.id ? 'is-on' : ''} onClick={() => setM(x.id)}>
              {x.name}
            </button>
          ))}
        </div>
        <div className="v16-prstage">
          <AnimatePresence mode="wait">
            <motion.img
              key={m}
              src={PRINTER_IMG[m].src}
              alt={PRINTER_IMG[m].alt}
              initial={reduce ? false : { opacity: 0, y: 30, rotate: -2, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.98 }}
              transition={{ duration: 0.7, ease: EASE }}
            />
          </AnimatePresence>
        </div>
        <div className="v16-prmeta">
          <span>
            <b>{model.family}</b>model
          </span>
          <span>
            <b>216 mm</b>full A4
          </span>
          <span>
            <b>No ink</b>heat prints
          </span>
          <span>
            <b>Bluetooth</b>app or browser
          </span>
        </div>
      </div>
    </section>
  );
}
