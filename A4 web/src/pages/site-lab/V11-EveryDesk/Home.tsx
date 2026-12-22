import { ArrowRight, Bluetooth, Bot, Check, Cloud, Feather, Laptop, Plug, Printer, Ruler, Smartphone, Sparkles, Zap } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { SitePage } from '../types';
import { PERSONAS, PRINTABLES, type Persona, type PersonaId } from './content';
import { ConvertDemo, CanvasDemo, PdfDemo } from './demos';
import { Fit, Sheet } from './docs';
import { ph, useLoop, useOnScreen } from './engine';
import { EASE, Faq, FadeNote, Head, Item, Plans, Reveal, Stagger, useNarrow } from './kit';
import { AppFlow, Browser, Phone, PrinterFeed, StudioFlow, fillFor } from './screens';
import { StoryPlayer } from './story';

type Go = (p: SitePage) => void;

/* ------------------------------------------------------------ hero */

function HeroStageInner({ persona, narrow }: { persona: Persona; narrow: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const t = useLoop(8, on, 0.86);
  const fill = persona.flow.mode === 'template' ? fillFor(persona.flow.doc, persona.flow.fields) : {};
  const paper = ph(t, 0.68, 0.99);
  return (
    <div ref={ref} className="v11-stage" style={{ ['--acc' as string]: persona.accent }}>
      {narrow ? (
        <Fit w={400} h={590}>
          <div className="v11-stage-in">
            <div className="v11-stage-phone">
              <Phone>
                <AppFlow flow={persona.flow} t={t} accent={persona.accent} />
              </Phone>
            </div>
            <PrinterFeed className="v11-stage-printer-n" p={paper} kind={persona.flow.doc} fill={fill} busy={t > 0.68} />
          </div>
        </Fit>
      ) : (
        <Fit w={720} h={690}>
          <div className="v11-stage-in">
            <div className="v11-stage-browser">
              <Browser>
                <StudioFlow flow={persona.flow} t={t} accent={persona.accent} />
              </Browser>
            </div>
            <PrinterFeed className="v11-stage-printer" p={paper} kind={persona.flow.doc} fill={fill} busy={t > 0.68} />
          </div>
        </Fit>
      )}
    </div>
  );
}

function Hero({ active, setActive, auto, setAuto }: { active: PersonaId; setActive: (id: PersonaId) => void; auto: boolean; setAuto: (v: boolean) => void }) {
  const reduce = useReducedMotion();
  const narrow = useNarrow(860);
  const persona = PERSONAS.find((p) => p.id === active) ?? PERSONAS[0];

  useEffect(() => {
    if (!auto || reduce) return;
    const id = window.setTimeout(() => {
      const i = PERSONAS.findIndex((p) => p.id === active);
      setActive(PERSONAS[(i + 1) % PERSONAS.length].id);
    }, 8000);
    return () => window.clearTimeout(id);
  }, [auto, active, reduce, setActive]);

  return (
    <section className="v11-hero" style={{ ['--acc' as string]: persona.accent, ['--tint' as string]: persona.tint }}>
      <div className="v11-hero-bg" aria-hidden />
      <div className="v11-wrap v11-hero-grid">
        <div className="v11-hero-copy">
          <motion.div className="v11-switch" role="tablist" aria-label="Who are you?" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <span className="v11-switch-label">I work in</span>
            <div className="v11-switch-pills">
              {PERSONAS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={p.id === active}
                  className={p.id === active ? 'on' : ''}
                  style={{ ['--acc' as string]: p.accent }}
                  onClick={() => {
                    setAuto(false);
                    setActive(p.id);
                  }}>
                  {p.id === active ? <motion.span layoutId="v11-switch-bg" className="v11-switch-bg" transition={{ duration: 0.45, ease: EASE }} /> : null}
                  <p.icon size={15} />
                  <span>{p.label}</span>
                  {p.id === active && auto && !reduce ? <span key={active} className="v11-switch-timer" /> : null}
                </button>
              ))}
            </div>
          </motion.div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={persona.id}
              initial={reduce ? false : { opacity: 0, y: 14, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={reduce ? undefined : { opacity: 0, y: -10, filter: 'blur(4px)' }}
              transition={{ duration: 0.45, ease: EASE }}>
              <span className="v11-kicker v11-kicker-acc">{persona.kicker}</span>
              <h1 className="v11-h1">
                {persona.title[0]} <em>{persona.title[1]}</em>
              </h1>
              <p className="v11-hero-lead">{persona.lead}</p>
              <ul className="v11-uses">
                {persona.uses.map((u, i) => (
                  <motion.li key={u} initial={reduce ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 + i * 0.06, duration: 0.4, ease: EASE }}>
                    <Check size={15} /> {u}
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>

          <div className="v11-ctas">
            <a className="v11-btn v11-btn-primary" href="/studio">
              Open the Studio, free <ArrowRight size={16} />
            </a>
            <a className="v11-btn v11-btn-ghost" href="/download">
              <Smartphone size={16} /> Get the app
            </a>
          </div>
        </div>

        <div className="v11-hero-art">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={persona.id}
              initial={reduce ? false : { opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, scale: 0.99, y: -6 }}
              transition={{ duration: 0.45, ease: EASE }}>
              <HeroStageInner persona={persona} narrow={narrow} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="v11-wrap">
        <Stagger className="v11-trust" gap={0.06}>
          {[
            [Feather, 'No ink or toner, ever'],
            [Ruler, 'True A4, 216 mm wide'],
            [Zap, 'Battery powered, prints anywhere'],
            [Bluetooth, 'Phone app or Chrome on a computer'],
          ].map(([Icon, label]) => {
            const I = Icon as typeof Feather;
            return (
              <Item key={label as string} className="v11-trust-i">
                <I size={16} /> {label as string}
              </Item>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ real screens */

const DEMOS = [
  {
    id: 'canvas',
    label: 'Canvas',
    title: 'Design anything on A4',
    body: 'Start from a template, type your text, drop in photos, QR codes, stickers or Hindi text, and print. Plus unlocks premium templates in every section.',
    points: ['Certificates, notices, price tags, worksheets and more', 'Premium templates with Plus', 'Design on the website, print from the phone'],
    Demo: CanvasDemo,
  },
  {
    id: 'pdf',
    label: 'PDF editor',
    title: 'Edit the PDF, then print it',
    body: 'Open any PDF, add a line of text, highlight, sign with your finger or mouse, and reorder or rotate pages. Changes sync to your phone.',
    points: ['Add text, highlight and sign', 'Reorder, rotate and remove pages', 'Saved to your account with Plus'],
    Demo: PdfDemo,
  },
  {
    id: 'convert',
    label: 'Converters',
    title: 'Any file becomes a clean A4 PDF',
    body: 'Word to PDF, Markdown to PDF and Image to PDF, plus camera scans, multi-sheet posters and passport photo sheets. Free with limited use, very high limits on Plus.',
    points: ['Word, Markdown and images to PDF', 'Several photos into one PDF', 'Send to phone: it prints there'],
    Demo: ConvertDemo,
  },
] as const;

function DemoPlayer({ index }: { index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const t = useLoop(11, on, 0.9);
  const { Demo } = DEMOS[index];
  return (
    <div ref={ref} className="v11-demo-stage">
      <Fit w={940} h={560}>
        <Demo t={t} />
      </Fit>
    </div>
  );
}

function RealScreens() {
  const [tab, setTab] = useState(0);
  const reduce = useReducedMotion();
  const d = DEMOS[tab];
  return (
    <section className="v11-sec" id="screens">
      <div className="v11-wrap">
        <Head
          kicker="What people use most"
          title={
            <>
              Canvas, PDF editor and converters. <em>Then print.</em>
            </>
          }
          lead="These are the real screens: the website Studio and the phone app, working together."
        />
        <Reveal className="v11-tabs" y={12}>
          {DEMOS.map((x, i) => (
            <button key={x.id} type="button" className={i === tab ? 'on' : ''} onClick={() => setTab(i)} aria-pressed={i === tab}>
              {i === tab ? <motion.span layoutId="v11-tab-bg" className="v11-tab-bg" transition={{ duration: 0.4, ease: EASE }} /> : null}
              <span>{x.label}</span>
            </button>
          ))}
        </Reveal>
        <div className="v11-demo">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={d.id}
              className="v11-demo-copy"
              initial={reduce ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? undefined : { opacity: 0, x: 8 }}
              transition={{ duration: 0.35, ease: EASE }}>
              <h3>{d.title}</h3>
              <p>{d.body}</p>
              <ul>
                {d.points.map((pt) => (
                  <li key={pt}>
                    <Check size={15} /> {pt}
                  </li>
                ))}
              </ul>
              <a className="v11-link" href="/studio">
                Try it in the Studio <ArrowRight size={15} />
              </a>
            </motion.div>
          </AnimatePresence>
          <Reveal className="v11-demo-frame" delay={0.1}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={d.id} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                <DemoPlayer index={tab} />
              </motion.div>
            </AnimatePresence>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ people */

function People({ pick }: { pick: (id: PersonaId) => void }) {
  return (
    <section className="v11-sec v11-sec-alt">
      <div className="v11-wrap">
        <Head
          kicker="How A4 helps you"
          title={
            <>
              One small printer. <em>Every kind of desk.</em>
            </>
          }
          lead="Government counters, court corridors, patrol bags, study tables and shop counters. Here is what each one prints most."
        />
        <Stagger className="v11-people" gap={0.06}>
          {PERSONAS.map((p) => (
            <Item key={p.id} className="v11-person" style={{ ['--acc' as string]: p.accent, ['--tint' as string]: p.tint }}>
              <button type="button" onClick={() => pick(p.id)} aria-label={`See how ${p.label} uses Seznik A4`}>
                <span className="v11-person-icon">
                  <p.icon size={20} />
                </span>
                <h3>{p.label}</h3>
                <p>{p.helps}</p>
                <span className="v11-person-chips">
                  {p.prints.map((x) => (
                    <i key={x}>{x}</i>
                  ))}
                </span>
                <span className="v11-person-go">
                  See it in action <ArrowRight size={14} />
                </span>
                <span className="v11-person-peek" aria-hidden>
                  <Sheet kind={p.flow.doc} fill={p.flow.mode === 'template' ? fillFor(p.flow.doc, p.flow.fields) : {}} />
                </span>
              </button>
            </Item>
          ))}
        </Stagger>
        <Reveal className="v11-printables">
          <span>Also on A4:</span>
          {PRINTABLES.map((x) => (
            <i key={x}>{x}</i>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ printer */

function PrinterBand() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const t = useLoop(7, on, 0.95);
  const kind = 'certificate';
  return (
    <section className="v11-sec v11-dark">
      <div className="v11-wrap v11-printer-grid">
        <div>
          <Head
            kicker="The printer"
            title={
              <>
                Bag-sized. True A4. <em>No ink.</em>
              </>
            }
            lead="Seznik A4 Lite and A4 HD print full-width A4 pages with heat, not ink. Charge it, pair it once, and print wherever the work is."
          />
          <Stagger className="v11-specs" gap={0.06}>
            {[
              ['216 mm', 'Full A4 width'],
              ['≈ 200 dpi', '8 dots per mm, sharp text'],
              ['0 ink', 'Nothing to refill, ever'],
              ['Battery', 'Rechargeable, prints anywhere'],
            ].map(([k, v]) => (
              <Item key={k} className="v11-spec">
                <b>{k}</b>
                <small>{v}</small>
              </Item>
            ))}
          </Stagger>
          <Reveal className="v11-connect">
            <span>
              <Smartphone size={16} /> Phone app over Bluetooth
            </span>
            <span>
              <Laptop size={16} /> Chrome or Edge on a computer
            </span>
            <span>
              <Cloud size={16} /> Send from the website to your phone
            </span>
          </Reveal>
        </div>
        <Reveal className="v11-printer-art" delay={0.1}>
          <div ref={ref} className="v11-printer-stage">
            <div className="v11-printer-hd">
              <PrinterFeed model="a4-hd" p={ph(t, 0.1, 0.8)} kind={kind} busy={t > 0.1 && t < 0.8} />
            </div>
            <div className="v11-printer-lite">
              <PrinterFeed model="a4-lite" p={0} kind="notes" />
            </div>
          </div>
          <div className="v11-printer-names">
            <span>
              <b>A4 HD</b> TEJ / Y50 family
            </span>
            <span>
              <b>A4 Lite</b> A80 family
            </span>
          </div>
        </Reveal>
      </div>
      <div className="v11-wrap">
        <FadeNote />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ connected */

function Connected() {
  return (
    <section className="v11-sec">
      <div className="v11-wrap">
        <Head
          kicker="Phone, website and your AI"
          title={
            <>
              Make it anywhere. <em>It prints where your printer is.</em>
            </>
          }
        />
        <Stagger className="v11-conn" gap={0.08}>
          <Item className="v11-conn-card">
            <div className="v11-conn-art sync" aria-hidden>
              <Smartphone size={26} />
              <span className="v11-pulse-line">
                <i />
                <i />
              </span>
              <Laptop size={30} />
            </div>
            <h3>Cloud sync</h3>
            <p>Save on the phone and it is on the website moments later, and the other way round. Designs, PDFs and settings.</p>
          </Item>
          <Item className="v11-conn-card">
            <div className="v11-conn-art anywhere" aria-hidden>
              <Laptop size={24} />
              <span className="v11-dash" />
              <Cloud size={24} />
              <span className="v11-dash" />
              <Smartphone size={22} />
              <span className="v11-dash" />
              <Printer size={24} />
            </div>
            <h3>Print from anywhere</h3>
            <p>Tap Send to phone on the website. Your phone with the app picks it up and prints it on its Seznik.</p>
          </Item>
          <Item className="v11-conn-card">
            <div className="v11-conn-art ai" aria-hidden>
              <span className="v11-bubble me">Make a revision sheet for chapter 6</span>
              <span className="v11-bubble bot">
                <Sparkles size={12} /> Study sheet · A4 <b>Print</b>
              </span>
            </div>
            <h3>AI assistant, your own key</h3>
            <p>Chat with your own Claude, Gemini or ChatGPT in the app and on the website. It makes the page, you tap Print.</p>
          </Item>
          <Item className="v11-conn-card">
            <div className="v11-conn-art mcp" aria-hidden>
              <span>
                <Bot size={18} /> AI app
              </span>
              <span className="v11-dash" />
              <span>
                <Plug size={18} /> Seznik MCP
              </span>
              <span className="v11-dash" />
              <span>
                <Printer size={18} /> Prints
              </span>
            </div>
            <h3>Seznik MCP</h3>
            <p>Connect Claude, ChatGPT or Cursor with one prompt. They can create documents and send them to your phone to print.</p>
          </Item>
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ page */

export function HomePage({ go }: { go: Go }) {
  const [active, setActive] = useState<PersonaId>('advocate');
  const [auto, setAuto] = useState(true);
  const pick = (id: PersonaId) => {
    setAuto(false);
    setActive(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return (
    <>
      <Hero active={active} setActive={setActive} auto={auto} setAuto={setAuto} />
      <RealScreens />
      <section className="v11-sec v11-sec-story">
        <div className="v11-wrap">
          <Head
            kicker="Watch · 35 seconds"
            title={
              <>
                A day on paper, <em>from court to hostel.</em>
              </>
            }
            lead="Five people, five places, one small printer. Press play, or jump to a chapter."
            center
          />
          <Reveal>
            <StoryPlayer />
          </Reveal>
        </div>
      </section>
      <People pick={pick} />
      <PrinterBand />
      <Connected />
      <section className="v11-sec v11-sec-alt" id="plans">
        <div className="v11-wrap">
          <Head
            kicker="Plans"
            title={
              <>
                Free to start. <em>Plus for every day.</em>
              </>
            }
            lead="Editors and converters are free with limited use. Plus gives very high limits, premium templates and everything that needs the cloud."
            center
          />
          <Plans />
        </div>
      </section>
      <section className="v11-sec">
        <div className="v11-wrap v11-faq-grid">
          <Head kicker="Questions" title="Good to know" lead="Still unsure? Write to support from the app or the website." />
          <Faq />
        </div>
      </section>
      <section className="v11-cta">
        <div className="v11-wrap v11-cta-in">
          <Reveal>
            <h2>
              Your desk, <em>with a printer in the bag.</em>
            </h2>
            <p>Open the Studio in your browser, or get the app on your phone. Both are free to start.</p>
            <div className="v11-ctas">
              <a className="v11-btn v11-btn-primary" href="/studio">
                Open the Studio <ArrowRight size={16} />
              </a>
              <button type="button" className="v11-btn v11-btn-ghost" onClick={() => go('printers')}>
                See the printers
              </button>
            </div>
          </Reveal>
          <Reveal className="v11-cta-art" delay={0.1}>
            <PrinterFeed model="a4-lite" p={0.42} kind="affidavit" />
          </Reveal>
        </div>
      </section>
    </>
  );
}
