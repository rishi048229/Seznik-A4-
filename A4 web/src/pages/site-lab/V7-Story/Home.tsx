import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { SitePage } from '../types';
import {
  AGREEMENT_COUNT,
  AI_PROVIDERS,
  HOW_STEPS,
  KIDS_COUNT,
  KIDS_GROUPS,
  LABEL_COUNT,
  MCP_APPS,
  PAPER_COUNT,
  PRINTABLES,
  PRINTERS,
  STUDY_COUNT,
  TOOL_COUNT,
} from './content';
import { ChapterHead, Cta, EASE, Faq, Plans, ProgressRail, Reveal, Tick, VIEW, Words, rise, stagger, useScreen, type RailItem } from './parts';
import { Sheet } from './Sheets';
import { Stage } from './Stage';

export const HOME_RAIL: RailItem[] = [
  { id: 'v7-c01', n: '01', label: 'What you can print' },
  { id: 'v7-c02', n: '02', label: 'The bill' },
  { id: 'v7-c03', n: '03', label: 'GST' },
  { id: 'v7-c04', n: '04', label: 'Cloud sync' },
  { id: 'v7-c05', n: '05', label: 'Print from anywhere' },
  { id: 'v7-c06', n: '06', label: 'The printer' },
  { id: 'v7-c07', n: '07', label: 'Ask your AI' },
  { id: 'v7-c08', n: '08', label: 'Your AI, your key' },
  { id: 'v7-c09', n: '09', label: 'Printers' },
  { id: 'v7-c10', n: '10', label: 'Kids, study, labels' },
  { id: 'v7-c11', n: '11', label: 'How it works' },
  { id: 'v7-c12', n: '12', label: 'Plans' },
  { id: 'v7-c13', n: '13', label: 'Questions' },
];

export function Home({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <>
      <ProgressRail items={HOME_RAIL} />
      <Hero />
      <WhatYouPrint />
      <Story />
      <YourAi />
      <PrintersBand onNavigate={onNavigate} />
      <Corners />
      <How />
      <section className="v7-band" id="v7-c12">
        <div className="v7-wrap">
          <ChapterHead n="12" eyebrow="Plans" title="Printing is free. The cloud is optional." accent={['free.']} lead="Your printer never needs a subscription. Plus adds the cloud, printing from anywhere and your own AI when you want them." align="center" />
          <Plans />
          <Reveal>
            <p className="v7-fine v7-center">If a plan ends, your data stays yours: you can still open, export and print everything on your phone.</p>
          </Reveal>
        </div>
      </section>
      <section className="v7-band v7-band-soft" id="v7-c13">
        <div className="v7-wrap v7-faq-grid">
          <div className="v7-faq-side">
            <ChapterHead n="13" eyebrow="Questions" title="Good to know." accent={['know.']} lead="Still unsure? Write to us from the Support page and a person will reply." />
          </div>
          <Faq />
        </div>
      </section>
      <Cta title="Your next page is one tap away." accent={['one', 'tap']} lead="Get the phone app to print on your Seznik, or open the Studio in your browser and send the page to your phone." />
    </>
  );
}

/* ---------------------------------------------------------------- hero */

function Hero() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const artY = useTransform(scrollY, [0, 800], [0, 120]);
  const copyY = useTransform(scrollY, [0, 800], [0, -60]);
  return (
    <section className="v7-hero">
      <div className="v7-hero-sky" aria-hidden>
        <span className="a" />
        <span className="b" />
      </div>
      <div className="v7-wrap v7-hero-grid">
        <motion.div className="v7-hero-copy" style={reduce ? undefined : { y: copyY }}>
          <motion.span className="v7-eyebrow" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <i /> Seznik A4 · printer, phone app and website
          </motion.span>
          <Words as="h1" text="One bill. Two cities. Zero ink." accent={['Zero', 'ink.']} className="v7-h1" immediate delay={0.1} />
          <motion.p className="v7-lead" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.55, ease: EASE }}>
            A palm-size thermal printer that prints true A4 with no ink, and {TOOL_COUNT} ready-made tools on your phone and the web. Scroll to follow one GST bill from a shop
            in Pune, through a laptop in Mumbai, onto paper.
          </motion.p>
          <motion.div className="v7-row" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.7, ease: EASE }}>
            <a href="/download" className="v7-btn v7-btn-lg">
              Download the app
            </a>
            <a href="/studio" className="v7-btn v7-btn-ghost v7-btn-lg">
              Open Studio →
            </a>
          </motion.div>
          <motion.ul className="v7-hero-points" initial={reduce ? false : 'hidden'} animate="show" variants={stagger(0.08, 0.9)}>
            {['Printing is free', 'Works offline', 'Cloud and AI when you want them'].map((t) => (
              <motion.li key={t} variants={{ hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0 } }}>
                <Tick /> {t}
              </motion.li>
            ))}
          </motion.ul>
        </motion.div>
        <motion.div
          className="v7-hero-art"
          style={reduce ? undefined : { y: artY }}
          initial={reduce ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, delay: 0.2, ease: EASE }}>
          <div className="v7-hero-disc" aria-hidden />
          <div className="v7-hero-printer">
            <div className="v7-hero-feed" aria-hidden>
              <Sheet kind="bill" className="v7-hero-sheet s1" />
              <Sheet kind="resume" className="v7-hero-sheet s2" />
              <Sheet kind="worksheet" className="v7-hero-sheet s3" />
            </div>
            <img src="/printers/a4-lite.webp" alt="Seznik A4 Lite thermal printer" draggable={false} />
          </div>
          <span className="v7-float f1">No ink, ever</span>
          <span className="v7-float f2">
            <b>216 mm</b> true A4
          </span>
          <span className="v7-float f3">
            <i /> Bluetooth
          </span>
        </motion.div>
      </div>
      <a href="#v7-c01" className="v7-scrollcue">
        <span>Scroll to follow the bill</span>
        <i aria-hidden />
      </a>
    </section>
  );
}

/* ---------------------------------------------------------------- 01 what you can print */

function WhatYouPrint() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x1 = useTransform(scrollYProgress, [0, 1], ['2%', '-24%']);
  const x2 = useTransform(scrollYProgress, [0, 1], ['-24%', '2%']);
  const rowA = [...PRINTABLES, ...PRINTABLES.slice(0, 4)];
  const rowB = [...PRINTABLES.slice(5), ...PRINTABLES, ...PRINTABLES.slice(0, 2)];
  const stats = [
    { v: TOOL_COUNT, l: 'ready-made tools' },
    { v: AGREEMENT_COUNT, l: 'agreement and letter formats' },
    { v: KIDS_COUNT + STUDY_COUNT, l: 'kids and study sheets' },
    { v: 0, l: 'ink cartridges to buy' },
  ];
  return (
    <section ref={ref} className="v7-band v7-print-wall" id="v7-c01">
      <div className="v7-wrap">
        <ChapterHead
          n="01"
          eyebrow="What you can print"
          title="Almost anything that fits on A4."
          accent={['anything']}
          lead="Fill in a short form and watch the A4 page build itself, or start from a blank page in Canvas. Print it, save a PDF, or send it to your phone."
        />
      </div>
      <div className="v7-wall" aria-label="Things you can print">
        <motion.div className="v7-wall-row" style={reduce ? undefined : { x: x1 }}>
          {rowA.map((p, i) => (
            <PrintCard key={`a${i}`} p={p} i={i} />
          ))}
        </motion.div>
        <motion.div className="v7-wall-row" style={reduce ? undefined : { x: x2 }}>
          {rowB.map((p, i) => (
            <PrintCard key={`b${i}`} p={p} i={i} />
          ))}
        </motion.div>
      </div>
      <div className="v7-wrap">
        <motion.dl className="v7-stats" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.1)}>
          {stats.map((s) => (
            <motion.div key={s.l} variants={rise}>
              <dt>
                <Count to={s.v} />
              </dt>
              <dd>{s.l}</dd>
            </motion.div>
          ))}
        </motion.dl>
      </div>
    </section>
  );
}

function PrintCard({ p, i }: { p: (typeof PRINTABLES)[number]; i: number }) {
  return (
    <motion.figure className="v7-pcard" whileHover={{ y: -10, rotate: i % 2 ? 1.5 : -1.5 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
      <Sheet kind={p.kind} />
      <figcaption>
        <b>{p.label}</b>
        <span>{p.note}</span>
      </figcaption>
    </motion.figure>
  );
}

/** Counts up once when visible. */
function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (reduce || done || !ref.current) return;
    const el = ref.current;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setDone(true);
        const start = performance.now();
        const from = to === 0 ? 9 : 0;
        const tick = (now: number) => {
          const k = Math.min(1, (now - start) / 1200);
          setV(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [to, reduce, done]);
  return <span ref={ref}>{reduce || done ? v : to === 0 ? 9 : 0}</span>;
}

/* ---------------------------------------------------------------- 02-07 the story */

const STORY: { id: string; n: string; eyebrow: string; title: string; body: string; points: string[]; tag?: string }[] = [
  {
    id: 'v7-c02',
    n: '02',
    eyebrow: 'Billing · GST',
    title: 'It starts with a bill on a phone.',
    body: 'At Gupta General Store in Pune, the owner opens GST bills in the Seznik A4 app, picks a customer and adds three items. No account, no internet needed.',
    points: ['Shop details, GSTIN and a UPI QR on every bill', 'Saved customers and products', 'Tax invoice, bill of supply or estimate'],
  },
  {
    id: 'v7-c03',
    n: '03',
    eyebrow: 'GST, worked out',
    title: 'The GST adds itself up.',
    body: 'Set a GST rate per item and the tax is worked out as you type: CGST and SGST inside your state, IGST for another. The A4 page builds itself next to the form.',
    points: ['HSN codes, discounts and units', 'Six printed bill designs', 'Paid, unpaid or part-paid'],
  },
  {
    id: 'v7-c04',
    n: '04',
    eyebrow: 'Cloud sync',
    title: 'Seconds later, it’s on the laptop.',
    body: 'With cloud sync, a bill saved on the phone shows up on the website moments later, and the other way round. Documents, Canvas designs, photos and settings are backed up to your account.',
    points: ['Real-time, phone and website', 'See devices, sign out everywhere', 'Or stay in "This phone only" mode'],
    tag: 'Plus',
  },
  {
    id: 'v7-c05',
    n: '05',
    eyebrow: 'Print from anywhere',
    title: 'Mumbai taps Print. Pune gets the page.',
    body: 'The accountant in Mumbai opens the bill on the website and taps Send to phone. It goes through the Seznik account to the phone at the shop, which keeps it in a queue until it can print.',
    points: ['From the website or another phone', 'Jobs wait while the phone is away', 'The app prints on the printer it is connected to'],
    tag: 'Plus',
  },
  {
    id: 'v7-c06',
    n: '06',
    eyebrow: 'The printer',
    title: 'The A4 Lite feeds the page. No ink.',
    body: 'A row of tiny heaters, 8 in every millimetre, warms thermal paper dot by dot. Where it warms, the paper turns black. Full-width A4, sharp and black, with nothing to refill.',
    points: ['216 mm paper, full A4', 'About 200 dpi', 'Runs on battery, pairs over Bluetooth'],
  },
  {
    id: 'v7-c07',
    n: '07',
    eyebrow: 'AI assistant',
    title: 'Or just ask for the bill.',
    body: 'Type what you want in plain words. The Seznik assistant runs on your own Claude, Gemini or ChatGPT, makes the bill and shows it as a card with a Print button. It never prints on its own: you tap Print.',
    points: ['Makes and edits bills, finds customers', 'On the phone app and the website', '200 messages a month with Plus'],
    tag: 'Plus',
  },
];

function Story() {
  const { h, tall } = useScreen();
  const reduce = useReducedMotion();
  const staticMode = !!reduce || tall;
  const chaptersRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [T, setT] = useState(-0.8);
  const { scrollY } = useScroll();

  const compute = useCallback(() => {
    const el = chaptersRef.current;
    if (!el || staticMode) return;
    const r = el.getBoundingClientRect();
    const C = r.height / STORY.length;
    const mobile = window.innerWidth < 900;
    let line = window.innerHeight / 2;
    if (mobile && stageRef.current) {
      const s = stageRef.current.getBoundingClientRect();
      line = (s.bottom + window.innerHeight) / 2;
    }
    const t = (line - r.top - C / 2) / C;
    setT(Math.round(Math.min(5, Math.max(-0.8, t)) * 400) / 400);
  }, [staticMode]);
  useMotionValueEvent(scrollY, 'change', compute);
  useEffect(() => {
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, [compute, h]);

  const active = Math.max(0, Math.min(5, Math.round(T)));

  return (
    <section className={`v7-story ${staticMode ? 'is-static' : 'is-pinned'}`} style={{ ['--v7-h' as string]: `${h}px` }} aria-label="The story of one bill">
      <div className="v7-wrap v7-story-intro">
        <Reveal>
          <p className="v7-story-kicker">
            <span>Chapters 02 – 07</span> One GST bill, from a phone in Pune to paper, by way of a laptop in Mumbai.
          </p>
        </Reveal>
      </div>
      <div className="v7-wrap v7-story-grid">
        {!staticMode ? (
          <div className="v7-story-stage" ref={stageRef}>
            <Stage T={T} />
            <div className="v7-story-dots" aria-hidden>
              {STORY.map((c, i) => (
                <span key={c.id} className={i === active ? 'on' : i < active ? 'past' : ''} />
              ))}
            </div>
          </div>
        ) : null}
        <div className="v7-story-chapters" ref={chaptersRef}>
          {STORY.map((c, i) => (
            <article key={c.id} id={c.id} className={`v7-schap ${staticMode || i === active ? 'on' : ''}`}>
              {staticMode ? (
                <div className="v7-schap-stage">
                  <Stage T={i} />
                </div>
              ) : null}
              <div className="v7-schap-text">
                <span className="v7-schap-n" aria-hidden>
                  {c.n}
                </span>
                <Reveal y={20}>
                  <span className="v7-eyebrow">
                    <i /> Chapter {c.n} · {c.eyebrow}
                    {c.tag ? <em className="v7-tag">{c.tag}</em> : null}
                  </span>
                </Reveal>
                <Reveal y={24} delay={0.05}>
                  <h2 className="v7-h3">{c.title}</h2>
                </Reveal>
                <Reveal y={24} delay={0.1}>
                  <p>{c.body}</p>
                </Reveal>
                <Reveal y={20} delay={0.15}>
                  <ul className="v7-schap-points">
                    {c.points.map((p) => (
                      <li key={p}>
                        <Tick /> {p}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 08 your AI */

function YourAi() {
  const reduce = useReducedMotion();
  return (
    <section className="v7-band v7-ai" id="v7-c08">
      <div className="v7-wrap">
        <ChapterHead
          n="08"
          eyebrow="Connect your own AI"
          title="Your AI makes the paperwork. Seznik prints it."
          accent={['Your', 'AI']}
          lead="Two ways to bring AI in, both on Plus. Seznik has no AI key of its own: you connect yours, and you stay in charge of what prints."
        />
        <motion.div className="v7-ai-grid" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.15)}>
          <motion.article className="v7-ai-card" variants={rise}>
            <span className="v7-pill">In the app and on the website</span>
            <h3>Seznik Assistant</h3>
            <p>A chat that makes and edits bills, looks up customers and documents, and shows each bill as a card with an A4 preview and a Print button.</p>
            <div className="v7-ai-providers">
              {AI_PROVIDERS.map((p) => (
                <span key={p.id}>
                  <i>{p.mark}</i> {p.name}
                </span>
              ))}
            </div>
            <ul>
              <li>
                <Tick /> Bring a Claude, Gemini or ChatGPT API key
              </li>
              <li>
                <Tick /> Keys are encrypted; you only ever see a preview like sk-…abcd
              </li>
              <li>
                <Tick /> 200 messages a month with Plus
              </li>
            </ul>
          </motion.article>
          <motion.article className="v7-ai-card dark" variants={rise}>
            <span className="v7-pill">For the AI apps you already use</span>
            <h3>Seznik MCP connector</h3>
            <p>Add Seznik to {MCP_APPS.join(', ').replace(/, ([^,]*)$/, ' or $1')} once. Sign in with your Plus account and press Allow. Then ask for a bill and it’s made, edited and printed.</p>
            <div className="v7-mcp-chat" aria-hidden>
              <div className="me">Make a bill for Mehta Traders, 10 reams of A4 at ₹450, 18% GST, and print it.</div>
              <div className="tool">
                <i>●</i> seznik · create_bill <b>INV/25-26/105</b>
              </div>
              <div className="tool">
                <i>●</i> seznik · print_document <b>sent to your phone</b>
              </div>
              <div className="ai">Done. ₹5,310 with GST. It’s printing on the A4 Lite at the shop.</div>
            </div>
            <a href="/mcp.md" className="v7-link-light">
              Set-up guide for AI apps →
            </a>
          </motion.article>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 09 printers */

function PrintersBand({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y1 = useTransform(scrollYProgress, [0, 1], [50, -50]);
  const y2 = useTransform(scrollYProgress, [0, 1], [90, -30]);
  return (
    <section ref={ref} className="v7-band v7-band-soft" id="v7-c09">
      <div className="v7-wrap">
        <ChapterHead n="09" eyebrow="The printers" title="Two A4 printers. One app." accent={['One', 'app.']} lead="The app recognises your printer when it connects and sets the page width for it." />
        <div className="v7-duo">
          {PRINTERS.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.12} className={`v7-duo-card ${i === 0 ? 'dark' : ''}`}>
              <motion.div className="v7-duo-art" style={reduce ? undefined : { y: i === 0 ? y1 : y2 }}>
                <img src={p.src} alt={p.name} draggable={false} />
              </motion.div>
              <div className="v7-duo-body">
                <span className="v7-pill">{p.family}</span>
                <h3>{p.name}</h3>
                <p>{p.tagline}</p>
                <ul>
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
                <span className="v7-duo-for">Made for: {p.forWho.toLowerCase()}</span>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="v7-center v7-row v7-row-center">
          <button type="button" className="v7-btn v7-btn-ghost v7-btn-lg" onClick={() => onNavigate('printers')}>
            Compare the printers
          </button>
          <a href="/store?cat=printers" className="v7-btn v7-btn-lg">
            Shop printers & paper
          </a>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 10 kids, study, labels, canvas */

function Corners() {
  const reduce = useReducedMotion();
  const tiles = [
    {
      k: 'kids',
      title: `Kids corner · ${KIDS_COUNT} sheets`,
      body: `${KIDS_GROUPS.join(', ')}: tracing, puzzles, colouring, charts, crafts and routines.`,
      href: '/kids',
      cta: 'For kids',
    },
    {
      k: 'study',
      title: `Study · ${STUDY_COUNT} sheets`,
      body: `Worksheets, exam papers, planners and ${PAPER_COUNT} kinds of ruled and graph paper.`,
      href: '/study',
      cta: 'For study',
    },
    {
      k: 'labels',
      title: `Labels · ${LABEL_COUNT} sizes`,
      body: 'Sticker sheets, round labels, serial numbers and barcodes, on A4 or the label printer.',
      href: '/labels',
      cta: 'Make labels',
    },
    {
      k: 'canvas',
      title: 'Canvas · your own design',
      body: 'Drag in text, photos, shapes, QR codes and barcodes. Snap, rotate, undo, and print it true to size.',
      href: '/canvas',
      cta: 'Open Canvas',
    },
  ];
  return (
    <section className="v7-band" id="v7-c10">
      <div className="v7-wrap">
        <ChapterHead
          n="10"
          eyebrow="Kids, study, labels and canvas"
          title="Homework, stickers and your own designs."
          accent={['own', 'designs.']}
          lead="Not just paperwork. The same printer makes school sheets, shelf labels and anything you can draw on a page."
        />
        <motion.div className="v7-corners" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.1)}>
          {tiles.map((t) => (
            <motion.a key={t.k} href={t.href} className={`v7-corner c-${t.k}`} variants={rise} whileHover={{ y: -6 }}>
              <CornerArt k={t.k} />
              <h3>{t.title}</h3>
              <p>{t.body}</p>
              <span className="v7-more">{t.cta} →</span>
            </motion.a>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function CornerArt({ k }: { k: string }) {
  if (k === 'kids')
    return (
      <div className="v7-cart kids" aria-hidden>
        <span className="trace">Aa</span>
        <span className="trace dim">Bb</span>
        <span className="star s1">★</span>
        <span className="star s2">★</span>
        <span className="star s3">★</span>
      </div>
    );
  if (k === 'study')
    return (
      <div className="v7-cart study" aria-hidden>
        <svg viewBox="0 0 120 70" preserveAspectRatio="none">
          <path d="M4 60 C 30 58, 40 20, 60 30 S 96 8, 116 12" />
        </svg>
      </div>
    );
  if (k === 'labels')
    return (
      <div className="v7-cart labels" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i}>
            <i />
            <b />
          </span>
        ))}
      </div>
    );
  return (
    <div className="v7-cart canvas" aria-hidden>
      <span className="t">Grand opening</span>
      <span className="o" />
      <span className="q" />
      <span className="sel" />
    </div>
  );
}

/* ---------------------------------------------------------------- 11 how it works */

function How() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 60%'] });
  const line = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <section className="v7-band v7-band-soft" id="v7-c11">
      <div className="v7-wrap">
        <ChapterHead n="11" eyebrow="How it works" title="From your screen to paper in seconds." accent={['paper']} lead="No cartridges, no drivers, no cables. Three steps, every time." />
        <div className="v7-how" ref={ref}>
          <div className="v7-how-line" aria-hidden>
            <motion.span style={reduce ? { scaleX: 1 } : { scaleX: line }} />
          </div>
          <motion.ol initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.15)}>
            {HOW_STEPS.map((s, i) => (
              <motion.li key={s.title} variants={rise}>
                <span className="v7-how-n">{i + 1}</span>
                <HowArt i={i} />
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </motion.li>
            ))}
          </motion.ol>
        </div>
      </div>
    </section>
  );
}

function HowArt({ i }: { i: number }) {
  if (i === 0)
    return (
      <div className="v7-how-art bt" aria-hidden>
        <span className="ring r1" />
        <span className="ring r2" />
        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m7 7 10 10-5 5V2l5 5L7 17" />
        </svg>
      </div>
    );
  if (i === 1)
    return (
      <div className="v7-how-art pick" aria-hidden>
        <Sheet kind="bill" />
        <Sheet kind="resume" />
      </div>
    );
  return (
    <div className="v7-how-art out" aria-hidden>
      <img src="/printers/a4-lite.webp" alt="" />
      <span className="paper" />
    </div>
  );
}
