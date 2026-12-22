import { ArrowRight, Bluetooth, Check, Flame, Laptop as LaptopIcon, ShieldAlert, Smartphone, SunDim } from 'lucide-react';
import type { CSSProperties } from 'react';

import { PERSONAS, PRINTER_FACTS, PRINTER_MODELS } from '../a4kit/content';
import { Printer } from '../a4kit/devices';
import { Doc } from '../a4kit/docs';
import { Looping } from '../a4kit/screens';
import { Cta, Head, Item, PaperNote, Reveal, Stagger, type Go } from './parts';

function DotHead() {
  return (
    <div className="v14-dots" aria-hidden>
      {Array.from({ length: 64 }, (_, i) => (
        <i key={i} style={{ '--d': `${(i % 8) * 0.08 + Math.floor(i / 8) * 0.11}s` } as CSSProperties} />
      ))}
    </div>
  );
}

export function PrintersPage({ go }: { go: Go }) {
  return (
    <>
      <section className="v14-phero v14-pr-hero">
        <div className="v14-hero-bg" aria-hidden />
        <div className="v14-wrap v14-pr-hero-grid">
          <div>
            <Reveal>
              <span className="v14-pill">
                <i /> Printers
              </span>
            </Reveal>
            <Reveal delay={0.05}>
              <h1 className="v14-h1 v14-h1-page">
                Real A4. <span className="g">No ink.</span> Fits in a bag.
              </h1>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="v14-hero-lead">Seznik printers use heat, not ink. Pair one with your phone or a computer and print full A4 pages at a desk, a court, a counter or a classroom.</p>
            </Reveal>
            <Reveal delay={0.15} className="v14-hero-ctas">
              <a href="/store?cat=printers" className="v14-btn v14-btn-green v14-btn-lg">
                Shop printers <ArrowRight size={18} aria-hidden />
              </a>
              <a href="/printer" className="v14-btn v14-btn-ghost v14-btn-lg">
                Connect a printer
              </a>
            </Reveal>
          </div>
          <Reveal delay={0.15} y={40} className="v14-pr-duo">
            <Looping ms={6000} still={0.9} className="v14-pr-a">
              {(t) => <Printer model="lite" doc="certificate" p={Math.min(1, t * 1.25)} />}
            </Looping>
            <Looping ms={6000} still={0.9} className="v14-pr-b">
              {(t) => <Printer model="hd" doc="worksheet" p={Math.min(1, ((t + 0.45) % 1) * 1.25)} />}
            </Looping>
          </Reveal>
        </div>
      </section>

      <section className="v14-sec">
        <div className="v14-wrap">
          <Stagger className="v14-facts">
            {PRINTER_FACTS.map((f) => (
              <Item key={f.k} className="v14-fact">
                <small>{f.k}</small>
                <b>{f.v}</b>
                <span>{f.d}</span>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v14-sec v14-sec-alt">
        <div className="v14-wrap">
          <Head kicker="Two A4 printers" tone="blue" title="A4 Lite and A4 HD. One app." lead="Both print full-width A4 pages from the app and from Chrome or Edge on a computer. The app recognises your printer when it connects." center />
          <div className="v14-models">
            {PRINTER_MODELS.map((m, i) => (
              <Reveal key={m.id} delay={i * 0.08} className={`v14-model ${m.id}`}>
                <div className="v14-model-art">
                  <img src={m.id === 'lite' ? '/printers/a4-lite.webp' : '/printers/a4-hd.webp'} alt={`Seznik ${m.name}`} />
                </div>
                <span className="v14-free">{m.family}</span>
                <h3>{m.name}</h3>
                <p>{m.line}</p>
                <ul>
                  {m.points.map((x) => (
                    <li key={x}>
                      <Check size={15} aria-hidden /> {x}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="v14-sec">
        <div className="v14-wrap v14-split">
          <div>
            <Head kicker="How it prints" tone="orange" title="Heat does the printing. Nothing to refill." lead="A row of tiny heaters in the print head warms special thermal paper, dot by dot. Where it warms, the paper turns black. Eight dots in every millimetre, about 200 dpi." />
          </div>
          <Reveal className="v14-dots-wrap">
            <DotHead />
            <small>8 × 8 dots in one square millimetre</small>
          </Reveal>
        </div>
      </section>

      <section className="v14-sec v14-sec-alt">
        <div className="v14-wrap">
          <Head kicker="On every desk" tone="teal" title="What the A4 does for each person." center />
          <Stagger className="v14-uses">
            {PERSONAS.map((p) => (
              <Item key={p.id} className="v14-use">
                <span className="v14-use-doc">
                  <Doc kind={p.doc} />
                </span>
                <span>
                  <b>
                    <p.icon size={15} aria-hidden /> {p.who}
                  </b>
                  <small>{p.line}</small>
                </span>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v14-sec">
        <div className="v14-wrap">
          <Head kicker="Paper" tone="orange" title="Pick the paper for the job." center />
          <Stagger className="v14-papers">
            <Item className="v14-paperc">
              <h3>Everyday thermal sheets</h3>
              <p>For worksheets, drafts, labels, copies and anything you’ll use soon.</p>
            </Item>
            <Item className="v14-paperc long">
              <span className="v14-free">Recommended for records</span>
              <h3>Seznik long-life paper</h3>
              <p>For office records, legal papers, certificates and anything that has to last.</p>
            </Item>
            <Item className="v14-paperc">
              <h3>Stickers and tattoo stencils</h3>
              <p>Sticker sheets for labels, and stencil paper for tattoo artists.</p>
            </Item>
          </Stagger>
          <Reveal className="v14-govt">
            <ShieldAlert size={22} aria-hidden />
            <p>
              <b>Printing for a government office or a court?</b> Everyday thermal paper is not permanent and can fade. Use Seznik long-life paper for documents that must be kept.
            </p>
          </Reveal>
          <PaperNote compact />
          <Stagger className="v14-tips">
            <Item className="v14-tip">
              <Flame size={17} aria-hidden /> Keep printed pages away from heat.
            </Item>
            <Item className="v14-tip">
              <SunDim size={17} aria-hidden /> Store them out of direct sun.
            </Item>
          </Stagger>
        </div>
      </section>

      <section className="v14-sec v14-sec-alt">
        <div className="v14-wrap">
          <Head kicker="Connect" tone="blue" title="Pair once. Print from phone or computer." center />
          <Stagger className="v14-connect">
            <Item className="v14-conn">
              <Smartphone size={22} aria-hidden />
              <h3>Phone app</h3>
              <p>Turn the printer on and pair it over Bluetooth in the A4 Print app.</p>
            </Item>
            <Item className="v14-conn">
              <LaptopIcon size={22} aria-hidden />
              <h3>Chrome or Edge</h3>
              <p>On a computer, the web Studio talks to the printer directly. Nothing to install.</p>
            </Item>
            <Item className="v14-conn">
              <Bluetooth size={22} aria-hidden />
              <h3>From anywhere</h3>
              <p>With Plus, send a page from the website and the phone next to the printer prints it.</p>
            </Item>
          </Stagger>
        </div>
      </section>
      <Cta go={go} />
    </>
  );
}
