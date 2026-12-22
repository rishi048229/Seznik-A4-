import { ArrowRight, BatteryCharging, Bluetooth, Check, Cloud, Laptop, Smartphone, Sun, Thermometer, Droplets } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useRef } from 'react';

import type { SitePage } from '../types';
import { PAPERS } from './content';
import { ph, useLoop, useOnScreen } from './engine';
import { EASE, FadeNote, Head, Item, Reveal, Stagger } from './kit';
import { PrinterFeed } from './screens';
import { SpecStrip } from './Home';

type Go = (p: SitePage) => void;

/** A technical "spec sheet" drawing: both printers with dimension lines, the HD feeding a page. */
function Drawing() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const t = useLoop(9, on, 0.7);
  return (
    <div ref={ref} className="v13-drawing">
      <div className="v13-drawing-grid" aria-hidden />
      <div className="v13-draw-hd">
        <PrinterFeed model="a4-hd" p={ph(t, 0.08, 0.7)} kind="certificate" busy={t > 0.08 && t < 0.7} />
        <span className="v13-dimline" aria-hidden>
          <i />
          <b>216 mm paper path</b>
        </span>
        <span className="v13-label l1" aria-hidden>
          A4 HD
        </span>
      </div>
      <div className="v13-draw-lite">
        <PrinterFeed model="a4-lite" p={0} kind="notes" />
        <span className="v13-label l2" aria-hidden>
          A4 Lite
        </span>
      </div>
    </div>
  );
}

const SPECS = [
  ['Paper width', '216 mm, full A4'],
  ['Resolution', '8 dots per mm, about 200 dpi'],
  ['Printing', 'Thermal. Heat on thermal paper, no ink or toner'],
  ['Connection', 'Bluetooth'],
  ['Power', 'Rechargeable battery. Full charge in about 2 hours with the fast charge kit'],
  ['Works with', 'Seznik app on Android. Website in Chrome or Edge on a computer'],
];

export function PrintersPage({ go }: { go: Go }) {
  const reduce = useReducedMotion();
  return (
    <>
      <section className="v13-page-hero">
        <div className="v13-hero-bg" aria-hidden />
        <div className="v13-wrap v13-pp-grid">
          <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
            <span className="v13-chip">
              <i className="v13-led" /> The printers
            </span>
            <h1 className="v13-h1">
              Two printers.
              <em>One job: true A4, anywhere.</em>
            </h1>
            <p className="v13-page-lead">Seznik A4 Lite and A4 HD print full-width A4 pages with heat, on battery, over Bluetooth. Pair once and they go where you go.</p>
            <div className="v13-ctas">
              <a className="v13-btn v13-btn-signal" href="/store">
                Buy in the store <ArrowRight size={16} />
              </a>
              <button type="button" className="v13-btn v13-btn-line" onClick={() => go('features')}>
                What it prints
              </button>
            </div>
          </motion.div>
          <motion.div initial={reduce ? false : { opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.1, ease: EASE }}>
            <Drawing />
          </motion.div>
        </div>
      </section>
      <SpecStrip />

      <section className="v13-sec">
        <div className="v13-wrap">
          <Head
            kicker="Models"
            title={
              <>
                Same paper, same print. <em>Pick the body.</em>
              </>
            }
            lead="Both print at 8 dots per mm across the full 216 mm and work with the app and the website."
          />
          <Stagger className="v13-models" gap={0.1}>
            {[
              { model: 'a4-lite' as const, name: 'Seznik A4 Lite', fam: 'A80 family', w: '90%' },
              { model: 'a4-hd' as const, name: 'Seznik A4 HD', fam: 'TEJ / Y50 family', w: '76%' },
            ].map((m) => (
              <Item key={m.model} className="v13-model">
                <div className="v13-model-art">
                  <PrinterFeed model={m.model} p={0} kind="notes" style={{ width: m.w }} />
                </div>
                <div className="v13-model-meta">
                  <div>
                    <h3>{m.name}</h3>
                    <small>{m.fam}</small>
                  </div>
                  <ul>
                    <li>
                      <Check size={15} /> 216 mm · ≈ 200 dpi
                    </li>
                    <li>
                      <Check size={15} /> Bluetooth · battery
                    </li>
                    <li>
                      <Check size={15} /> No ink, ever
                    </li>
                  </ul>
                  <a className="v13-link" href="/store">
                    Store <ArrowRight size={15} />
                  </a>
                </div>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v13-sec v13-sec-steel">
        <div className="v13-wrap">
          <Head
            kicker="Connect"
            title={
              <>
                Three ways to send a page. <em>All end on paper.</em>
              </>
            }
          />
          <Stagger className="v13-steps" gap={0.08}>
            {[
              { icon: Smartphone, k: 'Phone app', v: 'Pair over Bluetooth once. Print from any tool, even with no internet.' },
              { icon: Laptop, k: 'Chrome or Edge', v: 'On a computer, connect from the website and print straight from the Studio.' },
              { icon: Cloud, k: 'Send to phone', v: 'From any browser, tap Send to phone. The app picks it up and prints it.' },
            ].map((s, i) => (
              <Item key={s.k} className="v13-step">
                <span className="v13-step-n">0{i + 1}</span>
                <s.icon size={22} />
                <h3>{s.k}</h3>
                <p>{s.v}</p>
              </Item>
            ))}
          </Stagger>
          <Reveal className="v13-aside">
            <Bluetooth size={16} /> iPhone browsers cannot reach Bluetooth printers. Make the page on the website and send it to an Android phone with the app, or save
            a PDF.
          </Reveal>
        </div>
      </section>

      <section className="v13-sec">
        <div className="v13-wrap">
          <Head
            kicker="Paper"
            title={
              <>
                Load the paper <em>for how long it must last.</em>
              </>
            }
          />
          <Stagger className="v13-papers" gap={0.05}>
            {PAPERS.map((p) => (
              <Item key={p.name} className={`v13-paper ${p.best ? 'is-best' : ''}`}>
                <div>
                  <h3>{p.name}</h3>
                  <small>{p.use}</small>
                </div>
                <div className="v13-paper-life">
                  {p.life ? (
                    <span className="v13-life">
                      <i style={{ width: `${p.life * 10}%` }} />
                    </span>
                  ) : null}
                  <em>{p.note}</em>
                </div>
              </Item>
            ))}
          </Stagger>
          <FadeNote />
          <Stagger className="v13-care" gap={0.06}>
            {[
              { icon: Sun, k: 'Keep prints out of the sun', v: 'Sunlight fades thermal print fastest.' },
              { icon: Thermometer, k: 'Away from heat', v: 'Dashboards and hot rooms darken or fade the page.' },
              { icon: Droplets, k: 'Long-life for records', v: 'Resists water, oil and fading. 10+ years.' },
              { icon: BatteryCharging, k: 'Charge before the shift', v: 'About 2 hours to full with the fast charge kit.' },
            ].map((c) => (
              <Item key={c.k} className="v13-care-i">
                <c.icon size={18} />
                <b>{c.k}</b>
                <small>{c.v}</small>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v13-sec v13-sec-steel">
        <div className="v13-wrap v13-split">
          <Head kicker="Spec sheet" title="The numbers." lead="Both models share these." />
          <Reveal className="v13-spec-table">
            {SPECS.map(([k, v]) => (
              <div key={k}>
                <span>{k}</span>
                <b>{v}</b>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="v13-cta">
        <div className="v13-hero-bg" aria-hidden />
        <div className="v13-wrap v13-cta-in">
          <Reveal>
            <h2>
              Pack it. <em>Print on site.</em>
            </h2>
            <p>Order a printer and paper from the Seznik store, then open the Studio to print your first page.</p>
            <div className="v13-ctas">
              <a className="v13-btn v13-btn-signal" href="/store">
                Go to the store <ArrowRight size={16} />
              </a>
              <a className="v13-btn v13-btn-line" href="/studio">
                Open the Studio
              </a>
            </div>
          </Reveal>
          <Reveal className="v13-cta-art" delay={0.1}>
            <PrinterFeed model="a4-lite" p={0.5} kind="affidavit" />
          </Reveal>
        </div>
      </section>
    </>
  );
}
