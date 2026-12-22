import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { SitePage } from '../types';
import {
  AI_POINTS,
  AI_PROVIDERS,
  ANYWHERE_NOTE,
  ANYWHERE_STEPS,
  BILL,
  BILL_TOTAL,
  BILLING_POINTS,
  CHAT,
  CLOUD_POINTS,
  CORNERS,
  COUNTS,
  FREE_POINTS,
  HOW_STEPS,
  LINKS,
  MCP_APPS,
  MCP_POINTS,
  NO_INK,
  PLANS_FOOT,
  PLUS_POINTS,
  PRINTABLES,
  PRINTERS,
  SYNC_ITEMS,
  rupees,
  type DocKind,
} from './content';
import { BillSheet, MiniDoc } from './docs';
import { Arrow, EASE, Faq, Headline, Item, Kicker, PrinterFeed, Rise, Sheet, Stagger, Tick } from './parts';

const CONTENTS = [
  { id: 'v1-print', title: 'What you can print' },
  { id: 'v1-bills', title: 'Bills and GST' },
  { id: 'v1-cloud', title: 'Cloud sync' },
  { id: 'v1-anywhere', title: 'Print from anywhere' },
  { id: 'v1-ai', title: 'Your AI, in Seznik' },
  { id: 'v1-printers', title: 'The printers' },
  { id: 'v1-corners', title: 'Kids, study, labels, canvas' },
  { id: 'v1-how', title: 'How it works' },
  { id: 'v1-plans', title: 'Plans' },
  { id: 'v1-faq', title: 'Questions' },
];

/* ------------------------------------------------------------------ Cover */

function Cover() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const backY = useTransform(scrollY, [0, 800], [0, 90]);
  const backY2 = useTransform(scrollY, [0, 800], [0, 50]);
  const fade = { initial: reduce ? false : { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 } } as const;
  return (
    <section className="v1-cover-wrap">
      <div className="v1-cover">
        <span className="v1-crop tl" aria-hidden />
        <span className="v1-crop tr" aria-hidden />
        <span className="v1-crop bl" aria-hidden />
        <span className="v1-crop br" aria-hidden />
        <motion.div className="v1-nameplate" {...fade} transition={{ duration: 0.8, ease: EASE }}>
          <span>The A4 issue</span>
          <span className="v1-nameplate-rule" aria-hidden />
          <span>Vol. 1 · Winter 2026</span>
          <span className="v1-nameplate-rule" aria-hidden />
          <span>Made in India</span>
        </motion.div>
        <div className="v1-cover-grid">
          <div className="v1-cover-copy">
            <motion.p className="v1-kicker" {...fade} transition={{ duration: 0.7, delay: 0.1, ease: EASE }}>
              <span className="v1-kicker-n">Cover story</span>Seznik A4 · app, website and cloud
            </motion.p>
            <Headline as="h1" immediate className="v1-display" text="Print A4 from your phone. Or from anywhere." accent={['anywhere.']} />
            <motion.p className="v1-dek" {...fade} transition={{ duration: 0.8, delay: 0.7, ease: EASE }}>
              A palm-size thermal printer, no ink, and {COUNTS.tools} ready-made tools. Make a bill, resume or design on your phone or on the website,
              then print it on your Seznik.
            </motion.p>
            <motion.div className="v1-cta-row" {...fade} transition={{ duration: 0.8, delay: 0.85, ease: EASE }}>
              <a className="v1-btn v1-btn-ink" href={LINKS.download}>
                Download the app
              </a>
              <a className="v1-btn v1-btn-line" href={LINKS.studio}>
                Open Studio <Arrow />
              </a>
            </motion.div>
            <motion.ul className="v1-cover-points" {...fade} transition={{ duration: 0.8, delay: 1, ease: EASE }}>
              {['Printing is free', 'Works offline', 'Optional cloud sync'].map((point) => (
                <li key={point}>
                  <Tick /> {point}
                </li>
              ))}
            </motion.ul>
          </div>
          <div className="v1-cover-art">
            <motion.div className="v1-cover-back one" style={reduce ? undefined : { y: backY }} aria-hidden>
              <MiniDoc kind="resume" />
            </motion.div>
            <motion.div className="v1-cover-back two" style={reduce ? undefined : { y: backY2 }} aria-hidden>
              <MiniDoc kind="worksheet" />
            </motion.div>
            <motion.div
              className="v1-cover-printer"
              initial={reduce ? false : { opacity: 0, y: -24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.2, ease: EASE }}>
              <PrinterFeed model="a4-lite" delay={0.9} show={0.92}>
                <BillSheet />
              </PrinterFeed>
            </motion.div>
            <p className="v1-caption v1-cover-caption">
              <b>Fig. 1</b> A GST bill sliding out of the Seznik A4 Lite. No ink, true A4.
            </p>
          </div>
        </div>
        <nav className="v1-contents" aria-label="In this issue">
          <p className="v1-contents-head">In this issue</p>
          <ol>
            {CONTENTS.map((item, i) => (
              <li key={item.id}>
                <a href={`#${item.id}`}>
                  <span className="v1-contents-title">{item.title}</span>
                  <span className="v1-contents-dots" aria-hidden />
                  <span className="v1-contents-n">{String(i + 2).padStart(2, '0')}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ What you can print */

function WhatYouCanPrint() {
  return (
    <Sheet id="v1-print" folio={2} running="What you can print">
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="02">The catalogue</Kicker>
          <Headline className="v1-h2" text="Everything that fits on a sheet of A4." accent={['A4.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">
            From the shop counter to the school bag. Fill in a short form and watch the page build itself, or bring your own PDF, photo or design.
          </p>
        </Rise>
      </div>
      <Stagger className="v1-plates">
        {PRINTABLES.map((item, i) => (
          <Item key={item.label} className="v1-plate">
            <div className="v1-plate-doc" style={{ ['--r' as string]: `${(i % 3) - 1}deg` }}>
              <MiniDoc kind={item.kind} />
            </div>
            <p className="v1-plate-cap">
              <span className="v1-plate-n">Pl. {toRoman(i + 1)}</span>
              <b>{item.label}</b>
              <small>{item.note}</small>
            </p>
          </Item>
        ))}
        <Item className="v1-plate v1-plate-more">
          <a href="#v1-corners" className="v1-plate-more-in">
            <span className="v1-plate-more-n">{COUNTS.tools}</span>
            <span>ready-made tools in all</span>
            <Arrow />
          </a>
        </Item>
      </Stagger>
    </Sheet>
  );
}

function toRoman(n: number) {
  const map: [number, string][] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let out = '';
  for (const [v, s] of map) while (n >= v) ((out += s), (n -= v));
  return out;
}

/* ------------------------------------------------------------------ Billing */

function Billing() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const rotate = useTransform(scrollYProgress, [0, 1], [3, -2]);
  const y = useTransform(scrollYProgress, [0, 1], [40, -40]);
  return (
    <Sheet id="v1-bills" folio={3} running="Bills and GST" tilt={-1}>
      <div className="v1-bills">
        <div className="v1-bills-copy">
          <Kicker n="03">For shops and offices</Kicker>
          <Headline className="v1-h2" text="Business papers that fill themselves." accent={['fill', 'themselves.']} />
          <Rise delay={0.1}>
            <p className="v1-lead">Add your shop once. After that, a proper GST bill takes about a minute, and prints on the spot with no ink to run out.</p>
          </Rise>
          <Stagger as="ol" className="v1-numbered">
            {BILLING_POINTS.map((point, i) => (
              <Item as="li" key={point.title}>
                <span className="v1-numbered-n">{i + 1}</span>
                <div>
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              </Item>
            ))}
          </Stagger>
          <Rise>
            <a className="v1-link" href="/bills">
              Make a bill <Arrow />
            </a>
          </Rise>
        </div>
        <div className="v1-bills-art" ref={ref}>
          <motion.div className="v1-bills-paper" style={reduce ? undefined : { rotate, y }}>
            <BillSheet />
          </motion.div>
          <Stagger className="v1-notes">
            <Item className="v1-note n1">
              <span>GSTIN and HSN filled in</span>
            </Item>
            <Item className="v1-note n2">
              <span>CGST + SGST worked out</span>
            </Item>
            <Item className="v1-note n3">
              <span>UPI QR to get paid</span>
            </Item>
          </Stagger>
        </div>
      </div>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ Cloud */

function SyncMock() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduce = useReducedMotion();
  const [count, setCount] = useState(SYNC_ITEMS.length);
  useEffect(() => {
    if (reduce || !inView) return;
    const t = window.setTimeout(() => setCount((c) => (c >= SYNC_ITEMS.length ? 1 : c + 1)), count >= SYNC_ITEMS.length ? 3200 : 1300);
    return () => window.clearTimeout(t);
  }, [count, inView, reduce]);
  const list = (lag: number) => (
    <ul className="v1-sync-list">
      {SYNC_ITEMS.map((item, i) => (
        <motion.li
          key={item}
          initial={false}
          animate={{ opacity: i < count ? 1 : 0.18, x: i < count ? 0 : -8 }}
          transition={{ duration: 0.5, delay: i === count - 1 ? lag : 0, ease: EASE }}>
          <span className="v1-sync-thumb">
            <MiniDoc kind={(['invoice', 'resume', 'label', 'worksheet'] as DocKind[])[i]} />
          </span>
          <span>{item}</span>
          <Tick />
        </motion.li>
      ))}
    </ul>
  );
  return (
    <div className="v1-sync" ref={ref} aria-hidden>
      <div className="v1-sync-web">
        <div className="v1-sync-bar">
          <i />
          <i />
          <i />
          <span>seznik · website</span>
        </div>
        <div className="v1-sync-head">Saved pages</div>
        {list(0)}
      </div>
      <div className="v1-sync-mid">
        <motion.svg viewBox="0 0 40 40" animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}>
          <path d="M8 20a12 12 0 0 1 21-8M32 20a12 12 0 0 1-21 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M29 6v6h-6M11 34v-6h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </motion.svg>
        <span>Live</span>
      </div>
      <div className="v1-sync-phone">
        <span className="v1-sync-notch" />
        <div className="v1-sync-head">Seznik A4</div>
        {list(0.35)}
      </div>
    </div>
  );
}

function Cloud() {
  return (
    <Sheet id="v1-cloud" folio={4} running="Seznik Cloud" tone="ink">
      <div className="v1-split">
        <div>
          <Kicker n="04">Seznik Cloud · Plus</Kicker>
          <Headline className="v1-h2" text="Your pages follow you. Phone, website, both." accent={['follow', 'you.']} />
          <Rise delay={0.1}>
            <p className="v1-lead">Sign in only if you want to. With Seznik Plus, cloud sync keeps every phone and browser you use up to date, live.</p>
          </Rise>
        </div>
        <Rise delay={0.15} y={40}>
          <SyncMock />
        </Rise>
      </div>
      <Stagger className="v1-columns four">
        {CLOUD_POINTS.map((point) => (
          <Item key={point.title} className="v1-col">
            <h3>{point.title}</h3>
            <p>{point.body}</p>
          </Item>
        ))}
      </Stagger>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ Print from anywhere */

const STATION_ICONS = [
  // laptop
  'M6 9h20v12H6z M3 24h26',
  // cloud
  'M10 23h13a5 5 0 0 0 0-10 7 7 0 0 0-13-1 5.5 5.5 0 0 0 0 11z',
  // phone
  'M11 4h10a2 2 0 0 1 2 2v20a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M15 24h2',
  // printer
  'M9 12V5h14v7 M5 12h22v10H5z M9 19h14v8H9z',
];

function Anywhere() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 55%'] });
  const fill = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const left = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  return (
    <Sheet id="v1-anywhere" folio={5} running="Print from anywhere" tilt={-1}>
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="05">New · Plus</Kicker>
          <Headline className="v1-h2" text="Make it on the web. Print it at the shop." accent={['web.', 'shop.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">
            Your phone is the bridge to the printer. Anything you make on the website, or on another phone signed in to your account, can be sent to it
            and printed.
          </p>
        </Rise>
      </div>
      <div className="v1-route" ref={ref}>
        <div className="v1-route-track" aria-hidden>
          <motion.span className="v1-route-fill" style={reduce ? { scaleX: 1 } : { scaleX: fill }} />
          <motion.span className="v1-route-page" style={reduce ? { left: '100%' } : { left }} />
        </div>
        <Stagger className="v1-route-steps">
          {ANYWHERE_STEPS.map((step, i) => (
            <Item key={step.title} className="v1-route-step">
              <span className="v1-route-node">
                <svg viewBox="0 0 32 32" aria-hidden>
                  <path d={STATION_ICONS[i]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="v1-route-n">Step {i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </Item>
          ))}
        </Stagger>
      </div>
      <Rise>
        <aside className="v1-boxnote">
          <b>What you need.</b> {ANYWHERE_NOTE}
        </aside>
      </Rise>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ AI + MCP */

function ChatMock() {
  const reduce = useReducedMotion();
  const [provider, setProvider] = useState(0);
  const msg = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 14 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.6, delay, ease: EASE },
  });
  return (
    <div className="v1-chat">
      <div className="v1-chat-head">
        <span className="v1-chat-title">Seznik Assistant</span>
        <div className="v1-chat-providers" role="group" aria-label="Your AI">
          {AI_PROVIDERS.map((name, i) => (
            <button key={name} type="button" className={provider === i ? 'on' : ''} aria-pressed={provider === i} onClick={() => setProvider(i)}>
              <span className="v1-mark" aria-hidden>
                {name[0]}
              </span>
              {name}
            </button>
          ))}
        </div>
      </div>
      <p className="v1-chat-conn">
        Connected to your own {AI_PROVIDERS[provider]} key · <span className="v1-mono">{['sk-ant-…abcd', 'AIza…9f2c', 'sk-…7e1b'][provider]}</span>
      </p>
      <div className="v1-chat-body">
        <motion.div className="v1-msg me" {...msg(0.1)}>
          {CHAT.ask}
        </motion.div>
        <motion.div className="v1-tool" {...msg(0.5)}>
          <Tick /> {CHAT.tool}
        </motion.div>
        <motion.div className="v1-msg ai" {...msg(0.8)}>
          {CHAT.reply}
        </motion.div>
        <motion.div className="v1-billcard" {...msg(1.1)}>
          <div className="v1-billcard-doc">
            <BillSheet />
          </div>
          <div className="v1-billcard-info">
            <small>Bill · {BILL.no}</small>
            <b>Sharma Traders</b>
            <span>{rupees(BILL_TOTAL, true)} with GST</span>
            <div className="v1-billcard-btns">
              <span className="v1-btn v1-btn-ink v1-btn-sm">Print</span>
              <span className="v1-btn v1-btn-line v1-btn-sm">Open</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function McpMock() {
  const reduce = useReducedMotion();
  const row = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, x: -12 },
    whileInView: { opacity: 1, x: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.55, delay, ease: EASE },
  });
  return (
    <div className="v1-mcp" aria-hidden>
      <div className="v1-mcp-head">
        <span>Your AI app</span>
        <span className="v1-mcp-apps">
          {MCP_APPS.map((app) => (
            <i key={app}>{app}</i>
          ))}
        </span>
      </div>
      <motion.p className="v1-mcp-ask" {...row(0.1)}>
        “Bill Sharma Traders for 20 notebooks at ₹45 and print it.”
      </motion.p>
      <motion.p className="v1-mcp-call" {...row(0.45)}>
        <span className="v1-mono">seznik · create_bill</span>
        <em>INV/25-26/007</em>
      </motion.p>
      <motion.p className="v1-mcp-call" {...row(0.75)}>
        <span className="v1-mono">seznik · print_document</span>
        <em>Queued on your phone</em>
      </motion.p>
      <motion.p className="v1-mcp-done" {...row(1.05)}>
        <Tick /> Printed on Seznik A4 Lite
      </motion.p>
    </div>
  );
}

function Assistant() {
  return (
    <Sheet id="v1-ai" folio={6} running="Your AI, in Seznik" tone="cream">
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="06">AI assistant · MCP · Plus</Kicker>
          <Headline className="v1-h2" text="Ask your own AI. Get a bill you can print." accent={['own', 'AI.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">
            The Seznik Assistant runs on the AI you already use. Connect your Claude, Gemini or ChatGPT key, then make and edit bills in plain words,
            on the phone or the website.
          </p>
        </Rise>
      </div>
      <div className="v1-ai">
        <Rise y={40}>
          <ChatMock />
        </Rise>
        <Stagger className="v1-ai-points">
          {AI_POINTS.map((point, i) => (
            <Item key={point.title} className="v1-ai-point">
              <span className="v1-ai-n">{String.fromCharCode(97 + i)}.</span>
              <div>
                <h3>{point.title}</h3>
                <p>{point.body}</p>
              </div>
            </Item>
          ))}
        </Stagger>
      </div>
      <div className="v1-rule-title">
        <span>Or work from your AI app</span>
      </div>
      <div className="v1-mcp-wrap">
        <div>
          <Headline as="h3" className="v1-h3" text="The Seznik MCP connector." accent={['MCP']} />
          {MCP_POINTS.map((point) => (
            <Rise key={point.title} className="v1-mcp-point">
              <h4>{point.title}</h4>
              <p>{point.body}</p>
            </Rise>
          ))}
          <Rise>
            <div className="v1-cta-row">
              <a className="v1-btn v1-btn-ink" href={LINKS.assistant}>
                Open the assistant
              </a>
              <a className="v1-btn v1-btn-line" href={LINKS.mcpGuide}>
                MCP setup guide <Arrow />
              </a>
            </div>
          </Rise>
        </div>
        <Rise y={30} delay={0.1}>
          <McpMock />
        </Rise>
      </div>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ Printers */

function Printers({ onNavigate }: { onNavigate: (page: SitePage) => void }) {
  return (
    <Sheet id="v1-printers" folio={7} running="The printers" tilt={-1}>
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="07">Hardware</Kicker>
          <Headline className="v1-h2" text="Two A4 printers. One app." accent={['One', 'app.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">Both print full-width A4 pages with heat instead of ink. The app recognises your printer when it connects and sets the page for it.</p>
        </Rise>
      </div>
      <div className="v1-spread">
        {PRINTERS.map((p, i) => (
          <Rise key={p.id} delay={i * 0.12} className={`v1-spread-page ${i ? 'dark' : ''}`}>
            <div className="v1-spread-photo">
              <motion.img src={p.src} alt={p.name} whileHover={{ y: -6, scale: 1.02 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }} />
            </div>
            <p className="v1-spread-family">{p.family}</p>
            <h3 className="v1-h3">{p.name}</h3>
            <p>{p.tagline}</p>
            <ul className="v1-ticks">
              <li>
                <Tick /> Full A4 width, 216 mm paper
              </li>
              <li>
                <Tick /> 8 dots per mm (about 200 dpi)
              </li>
              <li>
                <Tick /> Bluetooth to the app and computers
              </li>
            </ul>
          </Rise>
        ))}
      </div>
      <Stagger className="v1-columns four v1-noink">
        {NO_INK.map((point) => (
          <Item key={point.title} className="v1-col">
            <h3>{point.title}</h3>
            <p>{point.body}</p>
          </Item>
        ))}
      </Stagger>
      <Rise className="v1-center">
        <div className="v1-cta-row">
          <button type="button" className="v1-btn v1-btn-line" onClick={() => onNavigate('printers')}>
            Compare printers <Arrow />
          </button>
          <a className="v1-btn v1-btn-ink" href={LINKS.store}>
            Shop printers and paper
          </a>
        </div>
      </Rise>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ Kids, study, labels, canvas */

const CORNER_DOC: Record<string, DocKind> = { kids: 'worksheet', study: 'pdf', labels: 'label', canvas: 'design' };

function Corners() {
  return (
    <Sheet id="v1-corners" folio={8} running="Kids, study, labels, canvas">
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="08">The back pages</Kicker>
          <Headline className="v1-h2" text="For homework, the shelf, and everything else." accent={['everything', 'else.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">Four corners of the app that families, teachers and sellers open every week.</p>
        </Rise>
      </div>
      <Stagger className="v1-corners">
        {CORNERS.map((corner) => (
          <Item key={corner.id} className="v1-corner">
            <a href={corner.href}>
              <div className="v1-corner-doc">
                <MiniDoc kind={CORNER_DOC[corner.id]} />
              </div>
              <p className="v1-corner-count">{corner.count ? corner.count : '∞'}</p>
              <p className="v1-corner-unit">{corner.count ? corner.unit : 'blank pages'}</p>
              <h3>{corner.title}</h3>
              <p>{corner.body}</p>
              <span className="v1-link">
                Open <Arrow />
              </span>
            </a>
          </Item>
        ))}
      </Stagger>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ How it works */

function How() {
  return (
    <Sheet id="v1-how" folio={9} running="How it works" tone="green" tilt={-1}>
      <div className="v1-how">
        <div className="v1-how-head">
          <Kicker n="09">How it works</Kicker>
          <Headline className="v1-h2" text="Three taps from blank to printed." accent={['printed.']} />
          <Rise delay={0.1}>
            <p className="v1-lead">A row of tiny heaters warms special paper, dot by dot. Where it warms, the paper turns black. That is the whole trick.</p>
          </Rise>
        </div>
        <div className="v1-how-steps">
          {HOW_STEPS.map((step, i) => (
            <Rise key={step.title} className="v1-how-step" style={{ ['--i' as string]: i }}>
              <span className="v1-how-n">{i + 1}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </Rise>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ Plans */

function Plans() {
  return (
    <Sheet id="v1-plans" folio={10} running="Plans">
      <div className="v1-center v1-plans-head">
        <Kicker n="10">Plans</Kicker>
        <Headline className="v1-h2" text="Printing is free. The cloud is optional." accent={['free.']} />
        <Rise delay={0.1}>
          <p className="v1-lead">Your printer never needs a subscription. Plus adds the cloud and your AI when you want your pages everywhere.</p>
        </Rise>
      </div>
      <div className="v1-plans">
        <Rise className="v1-plan">
          <p className="v1-plan-name">Free</p>
          <p className="v1-plan-price">₹0</p>
          <p className="v1-plan-for">For everyone with a Seznik printer.</p>
          <ul className="v1-ticks">
            {FREE_POINTS.map((point) => (
              <li key={point}>
                <Tick /> {point}
              </li>
            ))}
          </ul>
          <a className="v1-btn v1-btn-line v1-btn-block" href={LINKS.download}>
            Get the app
          </a>
        </Rise>
        <Rise className="v1-plan plus" delay={0.12}>
          <span className="v1-plan-stamp" aria-hidden>
            Coming soon
          </span>
          <p className="v1-plan-name">Plus</p>
          <p className="v1-plan-price">Price soon</p>
          <p className="v1-plan-for">For shops and people who work on more than one device.</p>
          <ul className="v1-ticks">
            {PLUS_POINTS.map((point) => (
              <li key={point}>
                <Tick /> {point}
              </li>
            ))}
          </ul>
          <a className="v1-btn v1-btn-green v1-btn-block" href={LINKS.signUp}>
            Create an account
          </a>
        </Rise>
      </div>
      <Rise>
        <p className="v1-caption v1-center">{PLANS_FOOT}</p>
      </Rise>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ FAQ */

function Questions() {
  return (
    <Sheet id="v1-faq" folio={11} running="Questions" tilt={-1}>
      <div className="v1-faq-layout">
        <div>
          <Kicker n="11">Letters to the editor</Kicker>
          <Headline className="v1-h2" text="Good to know." accent={['know.']} />
          <Rise delay={0.1}>
            <p className="v1-lead">The questions people ask us most, answered plainly.</p>
          </Rise>
        </div>
        <Faq />
      </div>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ Back cover CTA */

export function BackCover({
  title = 'Your next page is one tap away.',
  accent = ['one', 'tap'],
  dek = 'Get the phone app to print on your Seznik, or open the Studio in your browser and send the page to your phone.',
  primary = { label: 'Get the app', href: LINKS.download },
  secondary = { label: 'Open Studio', href: LINKS.studio },
}: {
  title?: string;
  accent?: string[];
  dek?: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href?: string; onClick?: () => void };
}) {
  return (
    <section className="v1-back">
      <div className="v1-back-in">
        <Kicker>Back cover</Kicker>
        <Headline className="v1-display v1-back-title" text={title} accent={accent} />
        <Rise delay={0.2}>
          <p className="v1-dek">{dek}</p>
        </Rise>
        <Rise delay={0.3}>
          <div className="v1-cta-row v1-center-row">
            <a className="v1-btn v1-btn-paper" href={primary.href}>
              {primary.label}
            </a>
            {secondary.onClick ? (
              <button type="button" className="v1-btn v1-btn-line-light" onClick={secondary.onClick}>
                {secondary.label} <Arrow />
              </button>
            ) : (
              <a className="v1-btn v1-btn-line-light" href={secondary.href}>
                {secondary.label} <Arrow />
              </a>
            )}
          </div>
        </Rise>
      </div>
    </section>
  );
}

export function HomePage({ onNavigate }: { onNavigate: (page: SitePage) => void }) {
  return (
    <>
      <Cover />
      <div className="v1-stack">
        <WhatYouCanPrint />
        <Billing />
        <Cloud />
        <Anywhere />
        <Assistant />
        <Printers onNavigate={onNavigate} />
        <Corners />
        <How />
        <Plans />
        <Questions />
      </div>
      <BackCover />
    </>
  );
}
