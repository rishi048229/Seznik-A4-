import { ArrowRight, Bot, Check, Cloud, Laptop, Play, Plug, Printer, Smartphone, Sparkles } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';

import type { SitePage } from '../types';
import { CONVERTERS, PEOPLE } from './content';
import { CanvasDemo, ConvertDemo, PdfDemo } from './demos';
import { Sheet } from './docs';
import { ph, useLoop, useOnScreen } from './engine';
import { EASE, Faq, FadeNote, Head, Item, Loop, Plans, Reveal, Stagger } from './kit';
import { FileIcon, PrinterFeed } from './screens';
import { StoryReel } from './story';

type Go = (p: SitePage) => void;

/* ------------------------------------------------------------ hero + film */

function Hero() {
  const reduce = useReducedMotion();
  const up = (d: number) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay: d, ease: EASE },
  });
  return (
    <section className="v12-hero">
      <div className="v12-hero-glow" aria-hidden />
      <div className="v12-wrap">
        <div className="v12-hero-top">
          <motion.div {...up(0)}>
            <span className="v12-eyebrow">
              <Play size={12} /> A short film · four chapters · 36 seconds
            </span>
            <h1 className="v12-h1">
              Every story ends <em>on paper.</em>
            </h1>
          </motion.div>
          <motion.div className="v12-hero-side" {...up(0.12)}>
            <p>
              Design on the Canvas, fix a PDF, turn a Word or Markdown file into a PDF, and print a true A4 page on a printer that fits in a bag. No ink,
              ever.
            </p>
            <div className="v12-ctas">
              <a className="v12-btn v12-btn-gold" href="/studio">
                Open the Studio <ArrowRight size={16} />
              </a>
              <a className="v12-btn v12-btn-line" href="/download">
                Get the app
              </a>
            </div>
          </motion.div>
        </div>
        <motion.div
          className="v12-hero-reel"
          initial={reduce ? false : { opacity: 0, y: 30, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1, delay: 0.2, ease: EASE }}>
          <StoryReel />
        </motion.div>
        <Reveal className="v12-credits">
          <span>Featuring</span>
          {['Canvas designer', 'PDF editor', 'Word → PDF', 'Markdown → PDF', 'Image → PDF', 'Seznik A4 Lite', 'Seznik A4 HD'].map((x) => (
            <b key={x}>{x}</b>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ the three tools */

function ToolRow({ num, kicker, title, lead, points, flip, children }: { num: string; kicker: string; title: ReactNode; lead: string; points: string[]; flip?: boolean; children: ReactNode }) {
  return (
    <div className={`v12-row ${flip ? 'is-flip' : ''}`}>
      <Reveal className="v12-row-copy">
        <span className="v12-num">{num}</span>
        <span className="v12-kicker">{kicker}</span>
        <h3 className="v12-h3">{title}</h3>
        <p className="v12-lead">{lead}</p>
        <ul className="v12-ticks">
          {points.map((p) => (
            <li key={p}>
              <Check size={16} /> {p}
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal className="v12-row-art" delay={0.08} y={36}>
        {children}
      </Reveal>
    </div>
  );
}

function Tools({ go }: { go: Go }) {
  return (
    <section className="v12-sec v12-light" id="tools">
      <div className="v12-wrap">
        <Head
          kicker="The tools behind the film"
          title={
            <>
              Three things people use most. <em>All of them print.</em>
            </>
          }
          lead="The same Canvas, PDF editor and converters run in the phone app and in the website Studio, and your work syncs between them."
        />
        <ToolRow
          num="01"
          kicker="Canvas designer"
          title="Start from a template. Make it yours."
          lead="Certificates, notices, worksheets, price tags and resumes, laid out on a live A4 page at the real 216 mm width."
          points={['Premium templates in every section with Plus', 'Text in English and Hindi, photos, QR codes, barcodes and stickers', 'Saves to the cloud and opens on the other device']}>
          <Loop Demo={CanvasDemo} seconds={12} />
        </ToolRow>
        <ToolRow
          num="02"
          kicker="PDF editor"
          flip
          title="Fix the PDF you were sent."
          lead="Open any PDF, add text, highlight a clause, sign it and put the pages in order. Then print it, or save it back."
          points={['Add text, highlight and sign', 'Reorder pages by dragging the thumbnails', 'Prints page by page at true A4 size']}>
          <Loop Demo={PdfDemo} seconds={12} />
        </ToolRow>
        <ToolRow
          num="03"
          kicker="Converters"
          title="Word, Markdown and photos in. A4 PDF out."
          lead="Drop a file and get a clean PDF that keeps its headings, lists and tables. Send it to your phone and it prints."
          points={['Word → PDF, Markdown → PDF, Image → PDF', 'Camera scan to PDF in the app', 'Posters across 4, 9 or 16 sheets and passport photo sheets']}>
          <Loop Demo={ConvertDemo} seconds={12} />
        </ToolRow>
        <Stagger className="v12-conv-strip" gap={0.05}>
          {CONVERTERS.map((c) => (
            <Item key={c.from + c.to} className="v12-conv">
              <FileIcon ext={c.ext} size={26} />
              <span>
                <b>
                  {c.from} <i>→</i> {c.to}
                </b>
                <small>{c.note}</small>
              </span>
            </Item>
          ))}
        </Stagger>
        <Reveal className="v12-more">
          <button type="button" className="v12-link" onClick={() => go('features')}>
            Every feature, explained <ArrowRight size={16} />
          </button>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ the cast */

function Cast() {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const person = PEOPLE[active];
  return (
    <section className="v12-sec v12-dark v12-cast">
      <div className="v12-wrap">
        <Head
          kicker="The cast"
          title={
            <>
              Who A4 is for, <em>and what it prints for them.</em>
            </>
          }
          lead="Government offices, advocates, police, students, kids and shopkeepers. Point at a name to see their page."
        />
        <div className="v12-cast-grid">
          <ol className="v12-cast-list">
            {PEOPLE.map((p, i) => (
              <li key={p.name}>
                <Reveal delay={i * 0.03} y={14}>
                  <button
                    type="button"
                    className={`v12-cast-row ${i === active ? 'on' : ''}`}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => setActive(i)}
                    aria-pressed={i === active}>
                    <span className="v12-cast-i">{String(i + 1).padStart(2, '0')}</span>
                    <span className="v12-cast-name">{p.name}</span>
                    <span className="v12-cast-line">{p.line}</span>
                    <span className="v12-cast-thumb" aria-hidden>
                      <Sheet kind={p.doc} />
                    </span>
                  </button>
                </Reveal>
              </li>
            ))}
          </ol>
          <div className="v12-cast-stage" aria-hidden>
            <div className="v12-cast-spot" />
            <AnimatePresence mode="wait">
              <motion.div
                key={person.name}
                className="v12-cast-sheet"
                initial={reduce ? false : { opacity: 0, y: 24, rotate: -4 }}
                animate={{ opacity: 1, y: 0, rotate: -2 }}
                exit={reduce ? undefined : { opacity: 0, y: -16, rotate: 2 }}
                transition={{ duration: 0.45, ease: EASE }}>
                <Sheet kind={person.doc} />
              </motion.div>
            </AnimatePresence>
            <span className="v12-cast-caption">{person.name}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ printer */

function PrinterShot({ go }: { go: Go }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const t = useLoop(7, on, 0.7);
  return (
    <section className="v12-sec v12-light v12-printer">
      <div className="v12-wrap v12-printer-grid">
        <div>
          <Head
            kicker="The printer in every chapter"
            title={
              <>
                Bag-sized. True A4. <em>No ink.</em>
              </>
            }
            lead="Seznik A4 Lite and A4 HD print full-width A4 pages with heat on thermal paper. Charge it, pair it once, and print wherever the work is."
          />
          <Stagger className="v12-specs" gap={0.06}>
            {[
              ['216 mm', 'Full A4 width'],
              ['≈ 200 dpi', '8 dots per mm'],
              ['No ink', 'Nothing to refill'],
              ['Battery', 'Rechargeable, runs anywhere'],
            ].map(([k, v]) => (
              <Item key={k} className="v12-spec">
                <b>{k}</b>
                <small>{v}</small>
              </Item>
            ))}
          </Stagger>
          <Reveal className="v12-ways">
            <span>
              <Smartphone size={16} /> Phone app, Bluetooth
            </span>
            <span>
              <Laptop size={16} /> Chrome or Edge on a computer
            </span>
            <span>
              <Cloud size={16} /> Send from the website to your phone
            </span>
          </Reveal>
          <Reveal>
            <button type="button" className="v12-link" onClick={() => go('printers')}>
              Meet both printers <ArrowRight size={16} />
            </button>
          </Reveal>
        </div>
        <Reveal className="v12-printer-art" delay={0.1}>
          <div ref={ref} className="v12-printer-stage">
            <div className="v12-printer-hd">
              <PrinterFeed model="a4-hd" p={ph(t, 0.08, 0.78)} kind="certificate" busy={t > 0.08 && t < 0.78} />
            </div>
            <div className="v12-printer-lite">
              <PrinterFeed model="a4-lite" p={0} kind="notes" />
            </div>
          </div>
          <div className="v12-printer-names">
            <span>
              <b>A4 HD</b> TEJ / Y50 family
            </span>
            <span>
              <b>A4 Lite</b> A80 family
            </span>
          </div>
        </Reveal>
      </div>
      <div className="v12-wrap">
        <FadeNote />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ between chapters */

function Between() {
  return (
    <section className="v12-sec v12-ivory-2">
      <div className="v12-wrap">
        <Head
          kicker="Between chapters"
          title={
            <>
              Make it anywhere. <em>It prints where your printer is.</em>
            </>
          }
        />
        <Stagger className="v12-between" gap={0.08}>
          <Item className="v12-bt">
            <div className="v12-bt-art sync" aria-hidden>
              <Smartphone size={24} />
              <span className="v12-flow">
                <i />
                <i />
              </span>
              <Laptop size={28} />
            </div>
            <h3>Cloud sync</h3>
            <p>Save on the phone and it is on the website moments later, and the other way round.</p>
          </Item>
          <Item className="v12-bt">
            <div className="v12-bt-art" aria-hidden>
              <Laptop size={22} />
              <span className="v12-dots" />
              <Smartphone size={20} />
              <span className="v12-dots" />
              <Printer size={22} />
            </div>
            <h3>Print from anywhere</h3>
            <p>Tap Send to phone on the website. Your phone with the app picks it up and prints it.</p>
          </Item>
          <Item className="v12-bt">
            <div className="v12-bt-art chat" aria-hidden>
              <span className="me">Make a revision sheet for chapter 6</span>
              <span className="bot">
                <Sparkles size={12} /> Study sheet · A4 · <b>Print</b>
              </span>
            </div>
            <h3>AI on your own key</h3>
            <p>Chat with your own Claude, Gemini or ChatGPT in the app and on the website. It makes the page, you print it.</p>
          </Item>
          <Item className="v12-bt">
            <div className="v12-bt-art" aria-hidden>
              <span className="v12-tag">
                <Bot size={15} /> AI app
              </span>
              <span className="v12-dots" />
              <span className="v12-tag">
                <Plug size={15} /> Seznik MCP
              </span>
            </div>
            <h3>Seznik MCP</h3>
            <p>Connect Claude, ChatGPT or Cursor with one prompt. They can create documents and send them to print.</p>
          </Item>
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ page */

export function HomePage({ go }: { go: Go }) {
  return (
    <>
      <Hero />
      <Tools go={go} />
      <Cast />
      <PrinterShot go={go} />
      <Between />
      <section className="v12-sec v12-light" id="plans">
        <div className="v12-wrap">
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
      <section className="v12-sec v12-ivory-2">
        <div className="v12-wrap v12-faq-grid">
          <Head kicker="Questions" title="Before the credits roll" lead="Still unsure? Write to support from the app or the website." />
          <Faq />
        </div>
      </section>
      <section className="v12-cta">
        <div className="v12-hero-glow" aria-hidden />
        <div className="v12-wrap v12-cta-in">
          <Reveal>
            <span className="v12-eyebrow">Chapter V</span>
            <h2>
              Your chapter <em>is next.</em>
            </h2>
            <p>Open the Studio in your browser or get the app on your phone. Both are free to start.</p>
            <div className="v12-ctas is-center">
              <a className="v12-btn v12-btn-gold" href="/studio">
                Open the Studio <ArrowRight size={16} />
              </a>
              <button type="button" className="v12-btn v12-btn-line" onClick={() => go('printers')}>
                See the printers
              </button>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
