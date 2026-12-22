import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef, useState } from 'react';

import type { SitePage } from '../types';
import { Chat, Invoice, McpLog, MCP_TOOLS, Page, SyncMap } from './art';
import {
  AGREEMENT_COUNT,
  AI_PROVIDERS,
  ANYWHERE_STEPS,
  CLOUD_POINTS,
  HOW_STEPS,
  KIDS_COUNT,
  LABEL_COUNT,
  PRINTABLES,
  PRINTERS,
  STUDY_COUNT,
  TOOL_COUNT,
} from './content';
import { Btn, Count, Cta, Drift, EASE, Faq, Marquee, Mask, Plans, Rise, SecHead, SOFT, stagger, up, VIEW } from './kit';

export function Home({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <>
      <Hero />
      <Marquee items={PRINTABLES.map((p) => p.label)} tone="black" speed={60} />
      <Marquee items={['No ink', 'True A4', '216 mm', 'Bluetooth', 'Works offline', 'Made in India', 'Your own AI', 'Print from anywhere']} tone="green" reverse speed={44} />
      <WhatYouPrint />
      <Billing />
      <Sync />
      <Anywhere />
      <YourAi />
      <PrintersBlock onNavigate={onNavigate} />
      <Corners />
      <How />
      <section className="v8-sec v8-black" id="v8-plans">
        <div className="v8-wrap">
          <SecHead n="09" label="Plans" lines={['Free to print.', '*Plus* for the rest.']} lead="Every tool and every print is free. Plus adds the cloud, printing from anywhere and AI that runs on your own key." side="Free vs Plus" />
          <Plans />
        </div>
      </section>
      <section className="v8-sec" id="v8-faq">
        <div className="v8-wrap v8-faq-grid">
          <SecHead n="10" label="Questions" lines={['Asked', 'and *answered.*']} />
          <Faq />
        </div>
      </section>
      <Cta n="11" lines={['Print it.', 'No *ink.*']} lead="Get the phone app to print on your Seznik, or open the Studio in your browser and send the page to your phone." />
    </>
  );
}

/* ------------------------------------------------------------------ hero */

function Hero() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const yArt = useTransform(scrollYProgress, [0, 1], ['0%', '-22%']);
  const yType = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const spin = useTransform(scrollYProgress, [0, 1], [0, 140]);
  return (
    <section className="v8-hero" ref={ref}>
      <div className="v8-wrap">
        <motion.div className="v8-hero-meta" initial={reduce ? false : 'hidden'} animate="show" variants={stagger(0.08, 0.1)}>
          <motion.span variants={up}>Seznik A4</motion.span>
          <motion.span variants={up}>Thermal A4 printer, phone app and website</motion.span>
          <motion.span variants={up}>Index 01 — 12</motion.span>
          <motion.span variants={up}>Made in India</motion.span>
        </motion.div>
        <div className="v8-hero-stage">
          <motion.div style={reduce ? undefined : { y: yType }}>
            <Mask as="h1" lines={['Print', 'without', '*ink.*']} className="v8-h1" immediate delay={0.15} />
          </motion.div>
          <motion.div className="v8-hero-art" style={reduce ? undefined : { y: yArt }} aria-hidden>
            <motion.div className="v8-hero-printer" initial={reduce ? false : { x: '30%', opacity: 0 }} animate={{ x: '0%', opacity: 1 }} transition={{ duration: 1.2, delay: 0.35, ease: EASE }}>
              <div className="v8-hero-feed">
                <Page kind="bill" className="v8-hero-sheet" />
              </div>
              <img src={PRINTERS[0].src} alt="" />
            </motion.div>
            <motion.div className="v8-badge" style={reduce ? undefined : { rotate: spin }}>
              <svg viewBox="0 0 200 200">
                <defs>
                  <path id="v8-badge-c" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
                </defs>
                <text>
                  <textPath href="#v8-badge-c">NO INK · TRUE A4 · 216 MM · NO INK · TRUE A4 · 216 MM ·</textPath>
                </text>
              </svg>
              <b>A4</b>
            </motion.div>
          </motion.div>
        </div>
        <div className="v8-hero-foot">
          <Rise as="p" className="v8-hero-lead" delay={0.6}>
            A palm-size thermal printer that prints true A4 with heat, plus a phone app and website that make the page: GST bills, agreements, resumes, worksheets and {TOOL_COUNT} tools in all.
          </Rise>
          <Rise className="v8-row" delay={0.75}>
            <Btn href="/download">Get the app</Btn>
            <Btn href="/studio" kind="line">
              Open Studio
            </Btn>
          </Rise>
        </div>
        <motion.dl className="v8-stats" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.1, 0.2)}>
          {[
            { n: TOOL_COUNT, l: 'ready-made tools' },
            { n: AGREEMENT_COUNT, l: 'legal formats' },
            { n: 216, l: 'mm, true A4 width' },
            { n: 0, l: 'ml of ink, ever' },
          ].map((s) => (
            <motion.div key={s.l} variants={up}>
              <dt>
                <Count to={s.n} />
              </dt>
              <dd>{s.l}</dd>
            </motion.div>
          ))}
        </motion.dl>
      </div>
    </section>
  );
}

/* ------------------------------------------------------- 01 what you print */

function WhatYouPrint() {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const current = PRINTABLES[active];
  return (
    <section className="v8-sec" id="v8-print">
      <div className="v8-wrap">
        <SecHead n="01" label="What you can print" lines={['One printer.', 'Every *page.*']} lead="Bills for the shop, papers for the home, sheets for school. Fill a short form, watch the A4 page build itself, then print it, save a PDF or send it to your phone." side={`${PRINTABLES.length} kinds of page`} />
        <div className="v8-index">
          <motion.ol initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.05)}>
            {PRINTABLES.map((p, i) => (
              <motion.li key={p.label} variants={up}>
                <a href="/studio" className={active === i ? 'is-on' : undefined} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}>
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  <span className="t">{p.label}</span>
                  <span className="d">{p.note}</span>
                  <Page kind={p.kind} className="v8-index-thumb" />
                </a>
              </motion.li>
            ))}
          </motion.ol>
          <div className="v8-index-view" aria-hidden>
            <div className="v8-index-sticky">
              <motion.div key={current.kind} initial={reduce ? false : { clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} transition={{ duration: 0.6, ease: EASE }}>
                <Page kind={current.kind} className="v8-index-page" />
              </motion.div>
              <span className="v8-index-cap">
                <b>{String(active + 1).padStart(2, '0')}</b> {current.label} · A4 · 216 mm
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- 02 billing */

const BILL_POINTS = [
  { t: 'GSTIN and UPI QR', b: 'Your shop name, GSTIN and a pay-by-UPI QR on every bill.' },
  { t: 'HSN codes', b: 'Saved products keep their HSN code and rate.' },
  { t: 'CGST + SGST or IGST', b: 'Worked out for you, line by line.' },
  { t: 'Three kinds of bill', b: 'Tax invoice, bill of supply or estimate.' },
  { t: 'Six bill designs', b: 'Classic, modern, bill book and more.' },
  { t: 'Paid, unpaid, partial', b: 'Mark it and find it later with saved customers.' },
];

function Billing() {
  const reduce = useReducedMotion();
  return (
    <section className="v8-sec v8-black" id="v8-bills">
      <div className="v8-wrap">
        <SecHead n="02" label="Billing · GST" lines={['GST bills', 'that add *themselves.*']} lead="Type the items. Seznik works out the tax, adds your UPI QR and lays out a proper A4 tax invoice, ready to print at the counter." side="For shops and small business" />
        <div className="v8-bill-grid">
          <motion.ol className="v8-points" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.08)}>
            {BILL_POINTS.map((p, i) => (
              <motion.li key={p.t} variants={up}>
                <span>02.{i + 1}</span>
                <b>{p.t}</b>
                <p>{p.b}</p>
              </motion.li>
            ))}
          </motion.ol>
          <Invoice />
        </div>
      </div>
      <Drift from={-10} className="v8-ghost-row">
        <span aria-hidden>CGST · SGST · IGST · HSN · UPI · CGST · SGST · IGST</span>
      </Drift>
    </section>
  );
}

/* ---------------------------------------------------------------- 03 sync */

function Sync() {
  const reduce = useReducedMotion();
  return (
    <section className="v8-sec" id="v8-sync">
      <div className="v8-wrap">
        <SecHead n="03" label="Cloud sync · Plus" lines={['Save on the phone.', 'Open on the *web.*']} lead="Sign in once. Bills, Canvas designs, shop details and settings follow you between the phone app and the website, in real time." side="Seznik Cloud" />
        <Rise>
          <SyncMap />
        </Rise>
        <motion.div className="v8-cols4" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.1)}>
          {CLOUD_POINTS.map((p, i) => (
            <motion.div key={p.title} variants={up}>
              <span>03.{i + 1}</span>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ 04 anywhere */

function Anywhere() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 45%'] });
  const line = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <section className="v8-sec v8-green" id="v8-anywhere">
      <div className="v8-wrap">
        <SecHead n="04" label="Print from anywhere · Plus" lines={['Made in Mumbai.', 'Printed in *Pune.*']} lead="Your phone is the bridge to the printer. Send a page from the website, or from another phone signed in to your account, and the Seznik A4 app prints it." side="Send to phone" />
        <div className="v8-route" ref={ref}>
          <div className="v8-route-line">
            <motion.i style={reduce ? { scaleX: 1 } : { scaleX: line }} />
          </div>
          <motion.ol initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.14)}>
            {ANYWHERE_STEPS.map((s, i) => (
              <motion.li key={s.title} variants={up}>
                <span className="v8-route-n">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                {i === 3 ? <img src={PRINTERS[0].src} alt="Seznik A4 Lite" className="v8-route-img" /> : null}
              </motion.li>
            ))}
          </motion.ol>
        </div>
        <Rise as="p" className="v8-note">
          <b>What you need:</b> Seznik Plus signed in on both, and the Seznik A4 app open on the phone that is connected to the printer. Jobs sent while the phone is away wait in its queue.
        </Rise>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- 05 your AI */

function YourAi() {
  const reduce = useReducedMotion();
  return (
    <section className="v8-sec" id="v8-ai">
      <div className="v8-wrap">
        <SecHead n="05" label="AI assistant + MCP · Plus" lines={['Bring your', 'own *AI.*']} lead="Seznik has no AI of its own. Connect your Claude, Gemini or ChatGPT key and the assistant makes bills from a sentence. Or add the Seznik MCP to the AI app you already use." side="Your key, your AI" />
        <div className="v8-ai-grid">
          <div className="v8-ai-a">
            <span className="v8-tag">05.A · Seznik Assistant</span>
            <motion.ul className="v8-prov" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.1)}>
              {AI_PROVIDERS.map((p) => (
                <motion.li key={p.id} variants={up}>
                  <span>{p.name}</span>
                  <em>Your API key</em>
                </motion.li>
              ))}
            </motion.ul>
            <Chat />
            <ul className="v8-facts">
              <li>Keys are encrypted; you only ever see a preview like sk-…abcd.</li>
              <li>200 messages a month on Plus.</li>
              <li>The AI never prints by itself. You tap Print on the bill it makes.</li>
            </ul>
          </div>
          <div className="v8-ai-b">
            <span className="v8-tag">05.B · Seznik MCP</span>
            <h3 className="v8-h3">Claude, ChatGPT and Cursor can make and print your bills.</h3>
            <McpLog />
            <ol className="v8-mcp-steps">
              <li>
                <b>Add Seznik</b> Paste one prompt or the server URL into your AI app’s connector settings.
              </li>
              <li>
                <b>Sign in and Allow</b> A Seznik page opens. Sign in with your Plus account and press Allow.
              </li>
              <li>
                <b>Ask</b> “Make a bill for Mehta Traders and print it.” It’s made, saved and sent to your phone.
              </li>
            </ol>
            <div className="v8-chips" aria-label="MCP tools">
              {MCP_TOOLS.map((t) => (
                <code key={t}>{t}</code>
              ))}
            </div>
            <Btn href="/mcp.md" kind="line-w">
              Set up the MCP
            </Btn>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ 06 printers */

function PrintersBlock({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const xa = useTransform(scrollYProgress, [0, 1], ['-6%', '4%']);
  const xb = useTransform(scrollYProgress, [0, 1], ['6%', '-4%']);
  return (
    <section className="v8-sec v8-black" id="v8-printers">
      <div className="v8-wrap">
        <SecHead n="06" label="Printers" lines={['Two printers.', 'One true *A4.*']} lead="Both print full-width A4 on 216 mm thermal paper, 8 dots per millimetre, over Bluetooth. Pick the body that suits where it will live." side="A4 Lite · A4 HD" />
        <div className="v8-duo" ref={ref}>
          {PRINTERS.map((p, i) => (
            <Rise key={p.id} className={`v8-duo-card ${i ? 'white' : ''}`} delay={i * 0.12}>
              <motion.img src={p.src} alt={p.name} style={reduce ? undefined : { x: i ? xb : xa }} />
              <div className="v8-duo-body">
                <span className="v8-duo-k">{String(i + 1).padStart(2, '0')} · {p.family}</span>
                <h3>{p.short}</h3>
                <p>{p.forWho}. {p.tagline}</p>
                <dl>
                  <div>
                    <dt>Paper</dt>
                    <dd>216 mm</dd>
                  </div>
                  <div>
                    <dt>Dots</dt>
                    <dd>8 / mm</dd>
                  </div>
                  <div>
                    <dt>Ink</dt>
                    <dd>None</dd>
                  </div>
                  <div>
                    <dt>Body</dt>
                    <dd>{p.body}</dd>
                  </div>
                </dl>
              </div>
            </Rise>
          ))}
        </div>
        <Rise className="v8-row v8-row-end">
          <Btn onClick={() => onNavigate('printers')} kind="green">
            Compare the printers
          </Btn>
          <Btn href="/store?cat=printers" kind="line-w">
            Shop printers
          </Btn>
        </Rise>
      </div>
    </section>
  );
}

/* ------------------------------------------------- 07 kids, study, labels */

function Corners() {
  const reduce = useReducedMotion();
  const tiles = [
    { n: KIDS_COUNT, t: 'Kids corner', b: 'Tracing, maths with new problems at a tap, colouring, name stickers and charts.', kind: 'worksheet' as const, href: '/kids' },
    { n: STUDY_COUNT, t: 'Study sheets', b: 'Ruled and graph paper, worksheets, exam sheets, planners and notes.', kind: 'pdf' as const, href: '/study' },
    { n: LABEL_COUNT, t: 'Label sizes', b: 'Stickers, address labels and price tags with serial numbers and barcodes.', kind: 'label' as const, href: '/labels' },
    { n: 1, t: 'Blank Canvas', b: 'Text, photos, shapes, QR codes and barcodes, true to size. Snap, rotate, print.', kind: 'design' as const, href: '/canvas' },
  ];
  return (
    <section className="v8-sec" id="v8-corners">
      <div className="v8-wrap">
        <SecHead n="07" label="Kids · Study · Labels · Canvas" lines={['Homework, stickers', 'and your own *designs.*']} lead={`${KIDS_COUNT + STUDY_COUNT} school sheets, ${LABEL_COUNT} label sizes and a blank Canvas for everything else.`} side="For home and school" />
        <motion.div className="v8-tiles" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.1)}>
          {tiles.map((t, i) => (
            <motion.a key={t.t} href={t.href} className="v8-tile" variants={up}>
              <span className="v8-tile-k">07.{i + 1}</span>
              <span className="v8-tile-n">{t.n}</span>
              <h3>{t.t}</h3>
              <p>{t.b}</p>
              <Page kind={t.kind} className="v8-tile-page" />
            </motion.a>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 08 how */

function How() {
  const reduce = useReducedMotion();
  return (
    <section className="v8-sec v8-ruled" id="v8-how">
      <div className="v8-wrap">
        <SecHead n="08" label="How it works" lines={['Three steps.', 'No *setup.*']} side="Phone or computer" />
        <motion.ol className="v8-how" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.15)}>
          {HOW_STEPS.map((s, i) => (
            <motion.li key={s.title} variants={up}>
              <span className="v8-how-n" aria-hidden>
                <motion.span variants={{ hidden: { y: '100%' }, show: { y: '0%', transition: { duration: 1, delay: 0.15, ease: EASE } } }}>
                  {i + 1}
                </motion.span>
              </span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </motion.li>
          ))}
        </motion.ol>
        <Rise className="v8-how-foot" y={20}>
          <span>Works the same on the A4 Lite and the A4 HD.</span>
          <motion.span initial={reduce ? false : { opacity: 0 }} whileInView={{ opacity: 1 }} viewport={VIEW} transition={{ duration: 0.8, ease: SOFT }}>
            <a href="/how-it-works">Read the full guide →</a>
          </motion.span>
        </Rise>
      </div>
    </section>
  );
}
