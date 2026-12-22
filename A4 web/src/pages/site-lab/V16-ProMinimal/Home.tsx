/** V16 home: a printer that turns as you scroll, a pinned screen per tool, the people, the film, the numbers. */
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { PERSONAS, PRINTER_FACTS, PRINTER_MODELS } from '../a4kit/content';
import { EASE } from '../a4kit/core';
import { Laptop, Phone, PRINTER_IMG, Printer } from '../a4kit/devices';
import { Doc } from '../a4kit/docs';
import { Assistant, CanvasEditor, ConverterApp, Looping, PdfEditor, RemoteQueue, TemplatesGallery } from '../a4kit/screens';
import { StoryPlayer } from '../a4kit/story';
import { Cta, Head, More, PaperLine, Plans, Reveal, useSeen, type Go } from './parts';

export function HomePage({ go }: { go: Go }) {
  return (
    <>
      <Hero />
      <Statement />
      <section className="v16-sec" id="tools">
        <div className="v16-wrap">
          <Head eyebrow="The app" title={<>Six tools.<br />One perfect page.</>} />
          <Pinned />
        </div>
      </section>
      <People />
      <section className="v16-sec v16-dark" id="film">
        <div className="v16-wrap">
          <Head eyebrow="The film" title="See it work." lead="Six short chapters, all real screens. Pause any time." center />
          <Reveal className="v16-film">
            <div className="v16-film-bezel">
              <StoryPlayer skin="pro" className="v16-player" label="Seznik A4 film" />
            </div>
          </Reveal>
        </div>
      </section>
      <Specs go={go} />
      <section className="v16-sec v16-gray" id="plans">
        <div className="v16-wrap">
          <Head eyebrow="Plans" title="Free. Or Plus." lead="Every tool works free with limited use. Plus is for daily printing: very high limits, premium templates, cloud and print from anywhere." center />
          <Plans />
          <PaperLine />
        </div>
      </section>
      <Cta go={go} />
    </>
  );
}

/* ------------------------------------------------------------------ hero: the printer turns flat and prints as you scroll */

function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const rx = useTransform(scrollYProgress, [0, 0.55], [26, 0]);
  const rz = useTransform(scrollYProgress, [0, 0.55], [-7, 0]);
  const ry = useTransform(scrollYProgress, [0, 0.55], [10, 0]);
  const sc = useTransform(scrollYProgress, [0, 0.55], [0.86, 1.04]);
  const ty = useTransform(scrollYProgress, [0, 0.55], [0, -30]);
  const pv = useTransform(scrollYProgress, [0.04, 0.62], [0.3, 0.7]);
  const [p, setP] = useState(0.3);
  useMotionValueEvent(pv, 'change', (v) => setP(Math.round(v * 50) / 50));
  return (
    <section className="v16-hero" ref={ref}>
      <div className="v16-wrap v16-hero-copy">
        <motion.span className="v16-eyebrow" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}>
          Seznik A4
        </motion.span>
        <motion.h1 className="v16-h1" initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease: EASE }}>
          Paper, <span className="g">anywhere.</span>
        </motion.h1>
        <motion.p className="v16-lead" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.15, ease: EASE }}>
          A portable A4 printer, and an app that turns any file into a perfect page.
        </motion.p>
        <motion.div className="v16-ctas" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.28, ease: EASE }}>
          <a href="/studio" className="v16-btn v16-btn-g">
            Open the Studio
          </a>
          <More href="#film">Watch the film</More>
        </motion.div>
      </div>
      <div className="v16-hero-stage">
        <div className="v16-hero-glow" aria-hidden />
        <motion.div className="v16-hero-3d" style={reduce ? undefined : { rotateX: rx, rotateZ: rz, rotateY: ry, scale: sc, y: ty }}>
          <Printer model="hd" doc="certificate" p={reduce ? 0.6 : p} />
        </motion.div>
      </div>
      <div className="v16-hero-note">
        <span>
          <b>216 mm</b> full A4
        </span>
        <span>
          <b>No ink</b> heat prints
        </span>
        <span>
          <b>Bluetooth</b> phone or computer
        </span>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ statement */

const STATEMENT = 'Made for the desks that need paper most. Government offices. Advocates. Police stations. Teachers, students and kids. Shop counters too.';

function Statement() {
  const reduce = useReducedMotion();
  const [ref, seen] = useSeen<HTMLParagraphElement>();
  const words = STATEMENT.split(' ');
  return (
    <section className="v16-state">
      <div className="v16-wrap">
        <p className="v16-state-p" ref={ref}>
          {words.map((w, i) => (
            <motion.span key={i} initial={reduce ? false : { opacity: 0.14 }} animate={seen || reduce ? { opacity: 1 } : undefined} transition={{ duration: 0.6, delay: i * 0.035 }}>
              {w}{' '}
            </motion.span>
          ))}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ pinned: the screen changes as you scroll the copy */

interface Step {
  k: string;
  title: string;
  body: string;
  tags: string[];
  device: 'laptop' | 'phone';
  url?: string;
  ms: number;
  still: number;
  screen: (t: number) => ReactNode;
}

const STEPS: Step[] = [
  {
    k: 'Canvas',
    title: 'Design on a real A4 page.',
    body: 'Posters, certificates, worksheets, resumes. Text, shapes, photos and QR codes, at true size.',
    tags: ['Posters', 'Certificates', 'Resumes', 'Biodata'],
    device: 'laptop',
    url: 'seznik.in/studio/canvas',
    ms: 9500,
    still: 0.8,
    screen: (t) => <CanvasEditor t={t} />,
  },
  {
    k: 'PDF editor',
    title: 'Highlight. Sign. Stamp.',
    body: 'Open any PDF, mark the clause, add text, sign it, put your stamp on it. Print.',
    tags: ['Affidavits', 'Agreements', 'Notices'],
    device: 'laptop',
    url: 'seznik.in/studio/pdf',
    ms: 9000,
    still: 0.85,
    screen: (t) => <PdfEditor t={t} />,
  },
  {
    k: 'Converters',
    title: 'Any file in. A4 out.',
    body: 'Word, Markdown, photos and scans become clean PDF pages, ready to print.',
    tags: ['Word → PDF', 'Markdown → PDF', 'Image → PDF', 'Scan → PDF'],
    device: 'phone',
    ms: 8000,
    still: 0.9,
    screen: (t) => <ConverterApp t={t} kind="md" />,
  },
  {
    k: 'Templates',
    title: 'Start from something beautiful.',
    body: 'Free templates for everyone. Premium templates in every section with Plus.',
    tags: ['Worksheets', 'Study sheets', 'Labels', 'Stencils'],
    device: 'laptop',
    url: 'seznik.in/studio/templates',
    ms: 8000,
    still: 0.06,
    screen: (t) => <TemplatesGallery t={t} />,
  },
  {
    k: 'Print anywhere',
    title: 'Send from anywhere.',
    body: 'Phone and website stay in sync. With Plus, send a page from any browser and the phone beside your printer prints it.',
    tags: ['Cloud sync', 'Print queue', 'Plus'],
    device: 'phone',
    ms: 8000,
    still: 0.8,
    screen: (t) => <RemoteQueue t={t} />,
  },
  {
    k: 'AI',
    title: 'Your AI. Your key.',
    body: 'The Assistant runs on your own Claude, Gemini or ChatGPT key. AI apps can connect over MCP to make, edit and print.',
    tags: ['Claude', 'Gemini', 'ChatGPT', 'MCP'],
    device: 'phone',
    ms: 9000,
    still: 0.7,
    screen: (t) => <Assistant t={t} />,
  },
];

function Device({ s }: { s: Step }) {
  return (
    <div className="v16-dev">
      {s.device === 'laptop' ? (
        <Laptop url={s.url} className="v16-dev-laptop">
          <Looping ms={s.ms} still={s.still}>
            {s.screen}
          </Looping>
        </Laptop>
      ) : (
        <div className="v16-dev-phone">
          <Phone>
            <Looping ms={s.ms} still={s.still}>
              {s.screen}
            </Looping>
          </Phone>
        </div>
      )}
    </div>
  );
}

function Pinned() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    let raf = 0;
    const pick = () => {
      raf = 0;
      const mid = window.innerHeight / 2;
      let best = 0;
      refs.current.forEach((r, i) => {
        if (r && r.getBoundingClientRect().top < mid) best = i;
      });
      setActive(best);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(pick);
    };
    pick();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      cancelAnimationFrame(raf);
    };
  }, []);
  const s = STEPS[active];
  return (
    <div className="v16-pin">
      <div className="v16-pin-steps">
        {STEPS.map((x, i) => (
          <div
            key={x.k}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-i={i}
            className={`v16-step ${i === active ? 'is-on' : ''}`}
          >
            <span className="v16-step-k">
              {x.k} <small>0{i + 1}</small>
            </span>
            <h3 className="v16-h3">{x.title}</h3>
            <p>{x.body}</p>
            <div className="v16-step-tags">
              {x.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <div className="v16-step-inline">
              <Device s={x} />
            </div>
          </div>
        ))}
      </div>
      <div className="v16-pin-stage" aria-hidden>
        <div className="v16-pin-sticky">
          <motion.div key={active} initial={{ opacity: 0, scale: 0.97, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <Device s={s} />
          </motion.div>
          <div className="v16-pin-dots">
            {STEPS.map((x, i) => (
              <i key={x.k} className={i === active ? 'is-on' : ''} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ the people */

const PEOPLE = ['government', 'advocates', 'police', 'teachers', 'students', 'kids', 'shops', 'tattoo', 'home'];

function People() {
  const [on, setOn] = useState(0);
  const list = PEOPLE.map((id) => PERSONAS.find((p) => p.id === id)!);
  const p = list[on];
  const shown = p.tasks.find((t) => t.doc === p.doc) ?? p.tasks[0];
  return (
    <section className="v16-sec v16-gray" id="people">
      <div className="v16-wrap">
        <Head eyebrow="Who it is for" title="Every desk." />
        <div className="v16-people">
          <div className="v16-names" role="tablist" aria-label="Who uses Seznik">
            {list.map((x, i) => (
              <button key={x.id} type="button" role="tab" aria-selected={i === on} className={i === on ? 'is-on' : ''} onClick={() => setOn(i)} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)}>
                {x.who}
              </button>
            ))}
          </div>
          <Reveal>
            <motion.div key={p.id} className="v16-pcard" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} role="tabpanel">
              <div className="v16-pcard-top">
                <span className="v16-pcard-ic">
                  <p.icon size={22} aria-hidden />
                </span>
                <b>{p.who}</b>
              </div>
              <p>{p.line}</p>
              <div className="v16-pcard-body">
                <ul className="v16-pcard-tasks">
                  {p.tasks.map((t) => (
                    <li key={t.label}>
                      <t.icon size={18} aria-hidden />
                      <span>
                        <b>{t.label}</b>
                        <small>{t.sub}</small>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="v16-pcard-doc" aria-label={shown.label}>
                  <Doc kind={p.doc} />
                </div>
              </div>
            </motion.div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ specs */

function Specs({ go }: { go: Go }) {
  return (
    <section className="v16-sec" id="specs">
      <div className="v16-wrap">
        <Head eyebrow="The printer" title={<>Small enough for a bag.<br />Wide enough for A4.</>} />
        <Reveal className="v16-specs">
          {PRINTER_FACTS.map((f) => (
            <div key={f.k} className="v16-spec">
              <small>{f.k}</small>
              <b>{f.v}</b>
              <span>{f.d}</span>
            </div>
          ))}
        </Reveal>
        <div className="v16-duo">
          {PRINTER_MODELS.map((m, i) => (
            <Reveal key={m.id} delay={i * 0.08} className={`v16-duo-card is-${m.id}`}>
              <img src={PRINTER_IMG[m.id].src} alt={PRINTER_IMG[m.id].alt} loading="lazy" />
              <small>{m.family}</small>
              <b>{m.name}</b>
              <p>{m.line}</p>
            </Reveal>
          ))}
        </div>
        <div className="v16-ctas">
          <More onClick={() => go('printers')}>Compare the printers</More>
          <More href="/store?cat=printers">Buy</More>
        </div>
      </div>
    </section>
  );
}
