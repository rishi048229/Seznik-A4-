import { ArrowRight, BatteryCharging, Bluetooth, Bot, Cloud, FileText, Layers, Palette, Plug, Printer, Smartphone, Sparkles } from 'lucide-react';
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { useRef, useState, type PointerEvent } from 'react';

import type { SitePage } from '../types';
import { CREW } from './content';
import { CanvasDemo, ConvertDemo, PdfDemo } from './demos';
import { Sheet } from './docs';
import { ph, useLoop, useOnScreen } from './engine';
import { EASE, Faq, FadeNote, Head, Item, Loop, Plans, Reveal, Stagger, useNarrow } from './kit';
import { PrinterFeed } from './screens';
import { FieldReel } from './field';

type Go = (p: SitePage) => void;

/* ------------------------------------------------------------ hero: the printer close-up */

function HeroUnit() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const on = useOnScreen(ref);
  const t = useLoop(12, on, 0.5);
  const paper = t > 0.97 ? 0 : ph(t, 0.06, 0.55);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), { stiffness: 120, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 120, damping: 18 });
  const { scrollY } = useScroll();
  const yBack = useTransform(scrollY, [0, 700], [0, 60]);
  const yFront = useTransform(scrollY, [0, 700], [0, -50]);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const leave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div ref={ref} className="v13-unit" onPointerMove={move} onPointerLeave={leave}>
      <motion.div className="v13-unit-plate" style={reduce ? undefined : { y: yBack }} aria-hidden>
        <span className="v13-unit-ring" />
      </motion.div>
      <motion.div className="v13-unit-tilt" style={reduce ? undefined : { rotateX: rx, rotateY: ry }}>
        <div className="v13-unit-printer">
          <PrinterFeed model="a4-lite" p={paper} kind="notice" fill={{ ref: 'Ref. 214/2026', name: 'Suresh Kumar' }} busy={paper > 0 && paper < 1} />
          <motion.div className="v13-callouts" style={reduce ? undefined : { y: yFront }} aria-hidden>
            <span className="v13-dim">
              <i />
              <b>216 mm · true A4</b>
            </span>
            <span className="v13-call c1">
              <b>Bluetooth</b>
              <small>Phone or Chrome / Edge</small>
            </span>
            <span className="v13-call c2">
              <b>No ink</b>
              <small>Prints with heat</small>
            </span>
            <span className="v13-call c3">
              <b>Battery</b>
              <small>Prints with no socket</small>
            </span>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

function Hero({ go }: { go: Go }) {
  const reduce = useReducedMotion();
  const up = (d: number) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay: d, ease: EASE },
  });
  return (
    <section className="v13-hero">
      <div className="v13-hero-bg" aria-hidden />
      <div className="v13-wrap v13-hero-grid">
        <div className="v13-hero-copy">
          <motion.span className="v13-chip" {...up(0)}>
            <i className="v13-led" /> Field kit · Seznik A4
          </motion.span>
          <motion.h1 className="v13-h1" {...up(0.06)}>
            Print the original.
            <em>Wherever the work is.</em>
          </motion.h1>
          <motion.p className="v13-hero-lead" {...up(0.14)}>
            A bag-size A4 printer with no ink, and an app that turns a Word file, a PDF or a ready template into a printed page, right where you are standing.
          </motion.p>
          <motion.div className="v13-ctas" {...up(0.2)}>
            <a className="v13-btn v13-btn-signal" href="/studio">
              Open the Studio <ArrowRight size={16} />
            </a>
            <button type="button" className="v13-btn v13-btn-line" onClick={() => go('printers')}>
              See the printers
            </button>
          </motion.div>
          <motion.ul className="v13-status" {...up(0.26)}>
            <li>
              <Bluetooth size={14} /> Bluetooth
            </li>
            <li>
              <BatteryCharging size={14} /> Battery
            </li>
            <li>
              <Printer size={14} /> No ink
            </li>
          </motion.ul>
        </div>
        <motion.div className="v13-hero-art" initial={reduce ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, delay: 0.1, ease: EASE }}>
          <HeroUnit />
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ spec strip */

export function SpecStrip() {
  return (
    <section className="v13-strip">
      <div className="v13-wrap">
        <Stagger className="v13-strip-in" gap={0.06}>
          {[
            ['216', 'mm', 'True A4 width'],
            ['≈200', 'dpi', '8 dots per mm'],
            ['0', 'ink', 'Thermal, nothing to refill'],
            ['~2', 'h', 'Full charge with the fast kit'],
            ['BT', '', 'Phone app or Chrome / Edge'],
          ].map(([n, u, l]) => (
            <Item key={l} className="v13-strip-cell">
              <b>
                {n}
                {u ? <small>{u}</small> : null}
              </b>
              <span>{l}</span>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ software in the kit */

const TABS = [
  { id: 'canvas', icon: Palette, name: 'Canvas', line: 'Templates, names, photos, QR codes. Then Print.', Demo: CanvasDemo },
  { id: 'pdf', icon: FileText, name: 'PDF editor', line: 'Add text, highlight, sign and reorder pages.', Demo: PdfDemo },
  { id: 'convert', icon: Layers, name: 'Converters', line: 'Word, Markdown and images to an A4 PDF.', Demo: ConvertDemo },
];

function Software() {
  const [tab, setTab] = useState(0);
  const T = TABS[tab];
  return (
    <section className="v13-sec v13-sec-steel">
      <div className="v13-wrap">
        <Head
          kicker="Software in the kit"
          title={
            <>
              The app does the paperwork. <em>The printer does the paper.</em>
            </>
          }
          lead="The same three tools on the phone and on the website. Free with limited use, very high limits with Plus."
        />
        <Reveal className="v13-console">
          <div className="v13-console-tabs" role="tablist" aria-label="Tools">
            {TABS.map((x, i) => (
              <button key={x.id} type="button" role="tab" aria-selected={i === tab} className={i === tab ? 'on' : ''} onClick={() => setTab(i)}>
                <x.icon size={17} />
                <span>
                  <b>{x.name}</b>
                  <small>{x.line}</small>
                </span>
              </button>
            ))}
          </div>
          <div className="v13-console-screen">
            <Loop key={T.id} Demo={T.Demo} seconds={12} />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ crew */

function Crew() {
  return (
    <section className="v13-sec">
      <div className="v13-wrap">
        <Head
          kicker="Who carries it"
          title={
            <>
              Built for people <em>who work away from a desk.</em>
            </>
          }
        />
        <Stagger className="v13-crew" gap={0.06}>
          {CREW.map((c, i) => (
            <Item key={c.name} className="v13-crew-card">
              <div className="v13-crew-top">
                <span className="v13-crew-n">{String(i + 1).padStart(2, '0')}</span>
                <h3>{c.name}</h3>
              </div>
              <p>{c.line}</p>
              <div className="v13-crew-foot">
                <div className="v13-crew-chips">
                  {c.prints.map((x) => (
                    <span key={x}>{x}</span>
                  ))}
                </div>
                <div className="v13-crew-sheet" aria-hidden>
                  <Sheet kind={c.doc} />
                </div>
              </div>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ connect + link */

function Link() {
  return (
    <section className="v13-sec v13-sec-steel">
      <div className="v13-wrap">
        <Head
          kicker="Linked up"
          title={
            <>
              Make it at the office. <em>Print it in the field.</em>
            </>
          }
          lead="Cloud sync, Send to phone, an AI on your own key and the Seznik MCP. All part of Plus."
        />
        <Stagger className="v13-linkgrid" gap={0.07}>
          {[
            { icon: Cloud, k: 'Cloud sync', v: 'Save on the website, open it on the phone in the field. And back.' },
            { icon: Smartphone, k: 'Print from anywhere', v: 'Tap Send to phone on the website. The phone with the app prints it on its Seznik.' },
            { icon: Sparkles, k: 'AI on your own key', v: 'Chat with your own Claude, Gemini or ChatGPT in the app and on the website. It makes the page.' },
            { icon: Plug, k: 'Seznik MCP', v: 'Connect Claude, ChatGPT or Cursor with one prompt. They can create documents and send them to print.' },
          ].map((x, i) => (
            <Item key={x.k} className="v13-lk-row">
              <span className="v13-lk-n">0{i + 1}</span>
              <x.icon size={20} />
              <b>{x.k}</b>
              <p>{x.v}</p>
            </Item>
          ))}
        </Stagger>
        <Reveal className="v13-term" aria-hidden>
          <div className="v13-term-bar">
            <i />
            <i />
            <i />
            <span>AI app · Seznik MCP</span>
          </div>
          <p>
            <span className="u">you</span> Make a bill for Sharma Traders, 3 items, and print it
          </p>
          <p>
            <span className="a">
              <Bot size={13} /> ai
            </span>{' '}
            Bill ready · A4 · sent to your phone
          </p>
          <p className="ok">
            <Printer size={13} /> Printing on Seznik A4 Lite… done
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ page */

export function HomePage({ go }: { go: Go }) {
  const narrow = useNarrow(860);
  return (
    <>
      <Hero go={go} />
      <SpecStrip />
      <section className="v13-sec v13-sec-reel">
        <div className="v13-wrap">
          <Head
            kicker="Field reel · 4 scenes"
            title={
              <>
                Four jobs. <em>Four places with no printer.</em>
              </>
            }
            lead={narrow ? 'Tap a scene, or let it play.' : 'Pick a scene on the left, or let it play through.'}
          />
          <Reveal>
            <FieldReel />
          </Reveal>
        </div>
      </section>
      <Software />
      <Crew />
      <Link />
      <section className="v13-sec">
        <div className="v13-wrap">
          <FadeNote />
        </div>
      </section>
      <section className="v13-sec v13-sec-steel" id="plans">
        <div className="v13-wrap">
          <Head
            kicker="Plans"
            title={
              <>
                Free to start. <em>Plus for daily field work.</em>
              </>
            }
            lead="Editors and converters are free with limited use. Plus gives very high limits, premium templates and everything that needs the cloud."
            center
          />
          <Plans />
        </div>
      </section>
      <section className="v13-sec">
        <div className="v13-wrap v13-faq-grid">
          <Head kicker="Questions" title="Before you pack it" lead="Still unsure? Write to support from the app or the website." />
          <Faq />
        </div>
      </section>
      <section className="v13-cta">
        <div className="v13-hero-bg" aria-hidden />
        <div className="v13-wrap v13-cta-in">
          <Reveal>
            <h2>
              Pack it. <em>Print on site.</em>
            </h2>
            <p>Open the Studio in your browser or get the app. Both are free to start.</p>
            <div className="v13-ctas">
              <a className="v13-btn v13-btn-signal" href="/studio">
                Open the Studio <ArrowRight size={16} />
              </a>
              <a className="v13-btn v13-btn-line" href="/store">
                Buy a printer
              </a>
            </div>
          </Reveal>
          <Reveal className="v13-cta-art" delay={0.1}>
            <PrinterFeed model="a4-hd" p={0.5} kind="certificate" />
          </Reveal>
        </div>
      </section>
    </>
  );
}
