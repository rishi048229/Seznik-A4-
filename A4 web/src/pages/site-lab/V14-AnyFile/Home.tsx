import { ArrowRight, Bluetooth, Check, Cloud, Crown, Highlighter, KeyRound, Layers, PenLine, Plug, Printer as PrinterIcon, Smartphone, Sparkles, Stamp, Type } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { CSSProperties } from 'react';

import { CONVERTER_LIST } from '../a4kit/content';
import { EASE } from '../a4kit/core';
import { Browser, FileIcon, Phone, Printer } from '../a4kit/devices';
import { Assistant, CanvasEditor, Looping, PdfEditor, RemoteQueue, WebSend } from '../a4kit/screens';
import { StoryPlayer } from '../a4kit/story';
import { HeroDemo } from './demo';
import { Cta, Head, Item, PaperNote, PersonaGrid, Plans, Reveal, Stagger, TemplateCarousel, type Go } from './parts';

function Hero({ go }: { go: Go }) {
  const reduce = useReducedMotion();
  const word = (w: string, i: number, cls = '') => (
    <motion.span key={w + i} className={`v14-w ${cls}`} initial={reduce ? false : { opacity: 0, y: '0.5em' }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 + i * 0.07, ease: EASE }}>
      {w}
    </motion.span>
  );
  return (
    <section className="v14-hero">
      <div className="v14-hero-bg" aria-hidden />
      <div className="v14-wrap v14-hero-grid">
        <div className="v14-hero-copy">
          <motion.span className="v14-pill" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <i /> Converters · PDF editor · Canvas · A4 printer
          </motion.span>
          <h1 className="v14-h1">
            {word('Any', 0)} {word('file.', 1)}
            <br />
            {word('Perfect', 2, 'g')} {word('paper.', 3, 'g')}
          </h1>
          <Reveal delay={0.35}>
            <p className="v14-hero-lead">
              Word, Markdown, photos and scanned pages become clean PDFs. Edit and sign them, design on Canvas with premium templates, and print real A4 anywhere on a printer that
              needs no ink.
            </p>
          </Reveal>
          <Reveal delay={0.45} className="v14-hero-ctas">
            <a href="/studio" className="v14-btn v14-btn-green v14-btn-lg">
              Convert a file free <ArrowRight size={18} aria-hidden />
            </a>
            <button type="button" className="v14-btn v14-btn-ghost v14-btn-lg" onClick={() => go('printers')}>
              See the A4 printer
            </button>
          </Reveal>
          <Reveal delay={0.55} className="v14-hero-meta">
            <span>
              <Check size={15} aria-hidden /> Free account
            </span>
            <span>
              <Check size={15} aria-hidden /> Phone and web
            </span>
            <span>
              <Check size={15} aria-hidden /> No ink, ever
            </span>
          </Reveal>
        </div>
        <Reveal delay={0.2} y={40} className="v14-hero-demo">
          <HeroDemo />
        </Reveal>
      </div>
    </section>
  );
}

function Converters() {
  return (
    <section className="v14-sec" id="converters">
      <div className="v14-wrap">
        <Head kicker="Converters" tone="blue" title={<>Four converters. One clean A4 PDF.</>} lead="Free with an account, with limited use. Plus raises the limits very high for people who convert every day." center />
        <Stagger className="v14-conv">
          {CONVERTER_LIST.map((c) => (
            <Item key={c.kind} className="v14-conv-card">
              <div className="v14-conv-anim" aria-hidden>
                <FileIcon kind={c.kind} className="from" />
                <span className="v14-conv-arrow">
                  <ArrowRight size={16} />
                </span>
                <FileIcon kind="pdf" className="to" />
              </div>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </Item>
          ))}
        </Stagger>
        <Reveal className="v14-conv-more">
          <span>More converters are on the way.</span>
        </Reveal>
      </div>
    </section>
  );
}

function Editor() {
  const tools = [
    { icon: Highlighter, t: 'Highlight', d: 'Mark the clause that matters.' },
    { icon: PenLine, t: 'Sign', d: 'Draw it once, reuse it.' },
    { icon: Stamp, t: 'Stamp', d: 'Verified, received, copy.' },
    { icon: Type, t: 'Add text', d: 'Fill gaps in any PDF.' },
    { icon: Layers, t: 'Pages', d: 'Reorder, rotate, remove.' },
    { icon: PrinterIcon, t: 'Print', d: 'Straight to your A4.' },
  ];
  return (
    <section className="v14-sec v14-sec-alt">
      <div className="v14-wrap v14-split">
        <div>
          <Head kicker="PDF editor" tone="violet" title={<>Edit the PDF. Then print it.</>} lead="Open any PDF, or one you just converted. Highlight, sign and stamp it in the browser or on the phone, and send it to the printer from the same screen." />
          <Stagger className="v14-toolgrid">
            {tools.map((x) => (
              <Item key={x.t} className="v14-tool">
                <x.icon size={18} aria-hidden />
                <b>{x.t}</b>
                <small>{x.d}</small>
              </Item>
            ))}
          </Stagger>
        </div>
        <Reveal y={40}>
          <Browser url="seznik.in/studio/pdf" className="v14-shadow">
            <Looping ms={9000} still={0.78}>
              {(t) => <PdfEditor t={t} />}
            </Looping>
          </Browser>
        </Reveal>
      </div>
    </section>
  );
}

function CanvasSection() {
  return (
    <section className="v14-sec">
      <div className="v14-wrap">
        <div className="v14-split v14-split-rev">
          <Reveal y={40}>
            <Browser url="seznik.in/studio/canvas" className="v14-shadow">
              <Looping ms={9500} still={0.8}>
                {(t) => <CanvasEditor t={t} />}
              </Looping>
            </Browser>
          </Reveal>
          <div>
            <Head
              kicker="Canvas"
              tone="orange"
              title={
                <>
                  Start from a <em>premium</em> template.
                </>
              }
              lead="Canvas is a full A4 designer: text, shapes, photos and layers. Pick a template made for what you print most, change the words, and print."
            />
            <Reveal delay={0.1}>
              <ul className="v14-checks">
                <li>
                  <Check size={16} aria-hidden /> Templates for kids, study, legal, office, personal and tattoo
                </li>
                <li>
                  <Check size={16} aria-hidden /> Preview any template before you use it
                </li>
                <li>
                  <Crown size={16} aria-hidden /> Premium templates in every section with Plus
                </li>
              </ul>
            </Reveal>
          </div>
        </div>
        <TemplateCarousel />
      </div>
    </section>
  );
}

function Story() {
  return (
    <section className="v14-sec v14-story" id="story">
      <div className="v14-wrap">
        <Head kicker="Watch" tone="green" title="See a day of printing in under a minute." lead="Six short chapters, played in the browser. Tap the picture to pause, or jump to a chapter." center />
        <Reveal y={30}>
          <StoryPlayer skin="bright" className="v14-player" />
        </Reveal>
      </div>
    </section>
  );
}

function People() {
  return (
    <section className="v14-sec v14-sec-alt">
      <div className="v14-wrap">
        <Head
          kicker="Who it’s for"
          tone="teal"
          title="Made for the people who print the most."
          lead="Government offices, advocates, police stations, teachers, students, kids, shops and tattoo studios. Here is what each of them prints."
          center
        />
        <PersonaGrid />
      </div>
    </section>
  );
}

function Anywhere() {
  return (
    <section className="v14-sec">
      <div className="v14-wrap">
        <Head kicker="Phone + web" tone="blue" title="Make it anywhere. Print it where the printer is." lead="Sign in on the phone and the website and your work syncs between them. Send a page from the website and the phone next to the printer prints it." center />
        <div className="v14-anywhere">
          <Reveal y={40} className="v14-anywhere-web">
            <Browser url="seznik.in/studio" className="v14-shadow">
              <Looping ms={8000} still={0.5}>
                {(t) => <WebSend t={t} />}
              </Looping>
            </Browser>
            <span className="v14-tag">
              <Cloud size={14} aria-hidden /> Website · your laptop
            </span>
          </Reveal>
          <div className="v14-anywhere-link" aria-hidden>
            <i />
            <i />
            <i />
          </div>
          <Reveal y={40} delay={0.1} className="v14-anywhere-phone">
            <Phone>
              <Looping ms={8000} still={0.8}>
                {(t) => <RemoteQueue t={t} />}
              </Looping>
            </Phone>
            <span className="v14-tag">
              <Smartphone size={14} aria-hidden /> Phone · next to the printer
            </span>
          </Reveal>
          <Reveal y={40} delay={0.2} className="v14-anywhere-printer">
            <Looping ms={8000} still={0.9}>
              {(t) => <Printer model="lite" doc="agreement" p={Math.max(0, Math.min(1, (t - 0.3) / 0.45))} />}
            </Looping>
            <span className="v14-tag">
              <Bluetooth size={14} aria-hidden /> A4 Lite
            </span>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function AI() {
  return (
    <section className="v14-sec v14-sec-dark">
      <div className="v14-wrap v14-split">
        <div>
          <Head
            kicker="Your own AI"
            tone="green"
            title="Ask for a page. It writes it. You print it."
            lead="The Seznik Assistant runs on your own Claude, Gemini or ChatGPT key, in the app and on the website. AI apps can also connect to Seznik over MCP to make, edit and print pages."
          />
          <Stagger className="v14-ai-points">
            <Item className="v14-ai-point">
              <KeyRound size={18} aria-hidden />
              <span>
                <b>Bring your own key</b>
                <small>Use the AI account you already have.</small>
              </span>
            </Item>
            <Item className="v14-ai-point">
              <Sparkles size={18} aria-hidden />
              <span>
                <b>Letters, worksheets, notices</b>
                <small>Ask in plain words. It fills in the page.</small>
              </span>
            </Item>
            <Item className="v14-ai-point">
              <Plug size={18} aria-hidden />
              <span>
                <b>MCP connector</b>
                <small>Connect an AI app with one prompt.</small>
              </span>
            </Item>
          </Stagger>
        </div>
        <Reveal y={40} className="v14-ai-art">
          <Phone>
            <Looping ms={9000} still={0.7}>
              {(t) => <Assistant t={t} />}
            </Looping>
          </Phone>
          <div className="v14-mcp" aria-hidden>
            <small>AI app · MCP</small>
            <p>
              <b>seznik</b> › make document
            </p>
            <p>
              <b>seznik</b> › print · A4 HD
            </p>
            <span>
              <Check size={12} /> printed
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function PlansSection() {
  return (
    <section className="v14-sec v14-sec-alt" id="plans">
      <div className="v14-wrap">
        <Head kicker="Plans" tone="green" title="Free to start. Plus when you print every day." lead="Every converter and editor works on the free plan with limited use. Plus is for heavy use: very high limits, premium templates, cloud and print from anywhere." center />
        <Plans />
        <PaperNote />
      </div>
    </section>
  );
}

export function HomePage({ go }: { go: Go }) {
  return (
    <>
      <Hero go={go} />
      <div className="v14-ticker" aria-hidden>
        <div style={{ '--n': 2 } as CSSProperties}>
          {[0, 1].map((k) => (
            <span key={k}>
              Word → PDF <i /> Markdown → PDF <i /> Image → PDF <i /> Scan → PDF <i /> PDF editor <i /> Canvas <i /> Premium templates <i /> Print anywhere <i /> Your own AI <i /> Kids worksheets <i /> Study sheets <i /> Agreements <i /> Tattoo stencils <i />
            </span>
          ))}
        </div>
      </div>
      <Converters />
      <Editor />
      <CanvasSection />
      <Story />
      <People />
      <Anywhere />
      <AI />
      <PlansSection />
      <Cta go={go} />
    </>
  );
}
