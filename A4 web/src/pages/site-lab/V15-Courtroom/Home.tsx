/** V15 home: editorial hero, six persona chapters to swipe, the story to watch, the wall, the tools, plans, paper. */
import { ArrowRight, Play } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState, type ReactNode } from 'react';

import { EASE, seg } from '../a4kit/core';
import { Browser, Phone, Printer } from '../a4kit/devices';
import { Assistant, CanvasEditor, ConverterApp, Looping, PdfEditor, RemoteQueue, TemplatesGallery } from '../a4kit/screens';
import { StoryPlayer } from '../a4kit/story';
import { CHAPTERS, Cta, Journeys, PaperNote, Plans, Reveal, Rubric, Stagger, Item, Wall, toneStyle, type Go } from './parts';
import { Figure, type FigureId } from './figures';

export function HomePage({ go }: { go: Go }) {
  return (
    <>
      <Hero go={go} />
      <section className="v15-sec" id="journeys">
        <div className="v15-wrap">
          <Rubric no="I" label="Six desks" title={<>A day in six lives, <em>one printer.</em></>} lead="Swipe across. Each person opens the same app, does their three most common jobs, and the page comes out of the same small printer." />
        </div>
        <Journeys />
      </section>
      <StorySection />
      <section className="v15-sec" id="wall">
        <div className="v15-wrap">
          <Rubric no="III" label="Who uses Seznik" title={<>Not one kind of customer. <em>Every kind of desk.</em></>} lead="Offices, courts, classrooms, police stations, shop counters, tattoo studios and kitchen tables. What they print is what you see here." center />
          <Wall />
        </div>
      </section>
      <Tools />
      <section className="v15-sec v15-sec-paper" id="plans">
        <div className="v15-wrap">
          <Rubric no="V" label="Plans" title={<>Free to begin. <em>Plus</em> for every day.</>} lead="Converters, the PDF editor and Canvas all work on a free account with limited use. Plus raises the limits very high and adds premium templates, cloud sync and printing from anywhere." center />
          <Plans />
          <PaperNote />
        </div>
      </section>
      <Cta go={go} />
    </>
  );
}

/* ------------------------------------------------------------------ hero */

const HERO_WORDS = ['classroom', 'courtroom'];

function Hero({ go }: { go: Go }) {
  const reduce = useReducedMotion();
  return (
    <section className="v15-hero">
      <div className="v15-wrap v15-hero-in">
        <div className="v15-hero-copy">
          <motion.span className="v15-hero-k" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
            Seznik A4 · portable A4 printer and app
          </motion.span>
          <h1 className="v15-h1">
            {['From', 'the', HERO_WORDS[0], 'to', 'the', HERO_WORDS[1] + '.'].map((w, i) => (
              <motion.span
                key={i}
                className={i === 2 || i === 5 ? 'em' : ''}
                initial={reduce ? false : { opacity: 0, y: '0.5em' }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.1 + i * 0.07, ease: EASE }}
              >
                {w}{' '}
              </motion.span>
            ))}
          </h1>
          <motion.p className="v15-hero-lead" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.6, ease: EASE }}>
            One small printer and one app for everyone who needs paper: a Canvas designer with premium templates, a PDF editor to highlight, sign and stamp, and converters for Word, Markdown and photos. Kids use it at the kitchen table. Advocates use it outside the court.
          </motion.p>
          <motion.div className="v15-hero-btns" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.72, ease: EASE }}>
            <a href="/studio" className="v15-btn v15-btn-ink v15-btn-lg">
              Open the Studio <ArrowRight size={17} aria-hidden />
            </a>
            <a href="#story" className="v15-btn v15-btn-line v15-btn-lg">
              <Play size={16} aria-hidden /> Watch the story
            </a>
          </motion.div>
          <motion.button type="button" className="v15-hero-printers" onClick={() => go('printers')} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.9 }}>
            A4 Lite and A4 HD · 216 mm · no ink <ArrowRight size={14} aria-hidden />
          </motion.button>
        </div>
        <HeroStage />
      </div>
    </section>
  );
}

function HeroStage() {
  return (
    <Looping ms={CHAPTERS.length * 3400} still={0.5 / CHAPTERS.length + (2 / CHAPTERS.length)} className="v15-hero-stage">
      {(t) => {
        const n = CHAPTERS.length;
        const i = Math.min(n - 1, Math.floor(t * n));
        const lt = t * n - i;
        const c = CHAPTERS[i];
        const task = c.tasks[0];
        return (
          <>
            <div className="v15-arches" aria-hidden>
              {CHAPTERS.map((p, j) => (
                <span key={p.id} className={`v15-arch ${j === i ? 'is-on' : ''}`} style={toneStyle(p.id)}>
                  <Figure id={p.id as FigureId} />
                  <small>{p.short}</small>
                </span>
              ))}
            </div>
            <div className="v15-hero-pr" style={toneStyle(c.id)}>
              <Printer model="lite" p={0.62 * seg(lt, 0.12, 0.78)} doc={task.doc} busy={lt > 0.12 && lt < 0.78} />
              <span className="v15-hero-cap" aria-live="off">
                <i aria-hidden />
                {c.who} · {task.label}
              </span>
            </div>
          </>
        );
      }}
    </Looping>
  );
}

/* ------------------------------------------------------------------ story */

function StorySection() {
  return (
    <section className="v15-sec v15-sec-film" id="story">
      <div className="v15-wrap">
        <div className="v15-film-head">
          <Reveal y={10}>
            <span className="v15-rubric-k is-light">
              <b>II</b>A short film, made of the app itself
            </span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="v15-h2 is-light">
              Sit back. <em>Watch it work.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="v15-lead is-light">Six short chapters: a file becomes a PDF, gets signed, turns into a Canvas design, prints from across the city, gets help from your own AI and lands on every kind of desk. Press pause whenever you like.</p>
          </Reveal>
        </div>
        <Reveal className="v15-film-frame">
          <StoryPlayer skin="film" className="v15-player" label="Seznik A4, the story" />
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ tools, editorial list with one live screen */

const ALL_USERS: FigureId[] = ['kids', 'students', 'teachers', 'advocates', 'government', 'police', 'shops', 'tattoo', 'home'];

interface ToolRow {
  title: string;
  body: string;
  users: FigureId[];
  screen: ReactNode;
}

const TOOLS: ToolRow[] = [
  {
    title: 'Canvas, with premium templates',
    body: 'Design posters, certificates, worksheets, resumes and biodata on a real A4 page. Free templates for everyone, premium ones in every section with Plus.',
    users: ['kids', 'teachers', 'students', 'shops', 'home'],
    screen: (
      <Browser url="seznik.in/studio/canvas">
        <Looping ms={9500} still={0.8}>
          {(t) => <CanvasEditor t={t} />}
        </Looping>
      </Browser>
    ),
  },
  {
    title: 'The PDF editor',
    body: 'Open any PDF, highlight a line, add text, sign it and put your stamp on it. Then print or save.',
    users: ['advocates', 'government', 'police', 'students'],
    screen: (
      <Browser url="seznik.in/studio/pdf">
        <Looping ms={9000} still={0.85}>
          {(t) => <PdfEditor t={t} doc="affidavit" file="Affidavit.pdf" />}
        </Looping>
      </Browser>
    ),
  },
  {
    title: 'Converters',
    body: 'Word → PDF, Markdown → PDF, Image → PDF and Scan → PDF. Drop the file in, get a clean A4 page out.',
    users: ['government', 'students', 'teachers', 'advocates', 'police'],
    screen: (
      <div className="v15-tool-phone">
        <Phone>
          <Looping ms={8000} still={0.9}>
            {(t) => <ConverterApp t={t} kind="word" />}
          </Looping>
        </Phone>
      </div>
    ),
  },
  {
    title: 'Templates for every desk',
    body: 'Worksheets, study sheets, labels, tattoo stencils, agreements, ID photos, resumes and, when a shop needs one, a GST bill.',
    users: ALL_USERS,
    screen: (
      <Browser url="seznik.in/studio/templates">
        <Looping ms={8000} still={0.06}>
          {(t) => <TemplatesGallery t={t} />}
        </Looping>
      </Browser>
    ),
  },
  {
    title: 'Phone and website, in sync',
    body: 'Start on the website, finish on the phone. With Plus, documents sync through the cloud and you can print from anywhere: the phone near the printer does the printing.',
    users: ['government', 'advocates', 'teachers', 'shops'],
    screen: (
      <div className="v15-tool-phone">
        <Phone>
          <Looping ms={8000} still={0.8}>
            {(t) => <RemoteQueue t={t} />}
          </Looping>
        </Phone>
      </div>
    ),
  },
  {
    title: 'Your own AI, and MCP',
    body: 'The Seznik Assistant runs on your own Claude, Gemini or ChatGPT key, in the app and on the website. AI apps can connect over MCP to make, edit and print pages.',
    users: ['students', 'advocates', 'government', 'teachers'],
    screen: (
      <div className="v15-tool-phone">
        <Phone>
          <Looping ms={9000} still={0.7}>
            {(t) => <Assistant t={t} />}
          </Looping>
        </Phone>
      </div>
    ),
  },
];

function Tools() {
  const [on, setOn] = useState(0);
  return (
    <section className="v15-sec v15-sec-tint" id="tools">
      <div className="v15-wrap">
        <Rubric no="IV" label="What is inside the app" title={<>The tools people <em>actually</em> reach for.</>} lead="Most people come for three things: Canvas, the PDF editor and the converters. Everything else grows around them." />
        <div className="v15-tools">
          <Stagger className="v15-tools-list" gap={0.06}>
            {TOOLS.map((r, i) => (
              <Item key={r.title}>
                <button type="button" className={`v15-tool ${i === on ? 'is-on' : ''}`} onClick={() => setOn(i)} onMouseEnter={() => setOn(i)} aria-pressed={i === on}>
                  <span className="v15-tool-no">{String(i + 1).padStart(2, '0')}</span>
                  <span className="v15-tool-main">
                    <b className="v15-tool-t">{r.title}</b>
                    <span className="v15-tool-b">{r.body}</span>
                    <span className="v15-tool-users" aria-label="Used by">
                      {r.users.slice(0, 5).map((u) => (
                        <i key={u} style={toneStyle(u)} title={u} />
                      ))}
                    </span>
                  </span>
                </button>
                {i === on ? <div className="v15-tool-inline">{r.screen}</div> : null}
              </Item>
            ))}
          </Stagger>
          <div className="v15-tools-screen">
            <motion.div key={on} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
              {TOOLS[on].screen}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
