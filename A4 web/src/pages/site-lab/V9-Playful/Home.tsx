import {
  ArrowRight,
  Bot,
  Check,
  Cloud,
  CloudOff,
  Download,
  Flame,
  GraduationCap,
  Laptop,
  Lock,
  Palette,
  Plug,
  Printer,
  RefreshCw,
  Receipt,
  Send,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';

import type { Nav } from './index';
import {
  BOUNCE,
  BillDoc,
  CanvasDoc,
  Confetti,
  Count,
  Faq,
  Head,
  LabelDoc,
  Mascot,
  Pop,
  PopGroup,
  PopItem,
  Ribbon,
  Squiggle,
  StickerSheet,
  TablesDoc,
  WorksheetDoc,
} from './bits';
import {
  AGREEMENT_COUNT,
  ANYWHERE_STEPS,
  CLOUD_POINTS,
  FAQ,
  FREE_POINTS,
  HOW_STEPS,
  KIDS_COUNT,
  LABEL_COUNT,
  PAPER_COUNT,
  PLUS_POINTS,
  PRINTABLES,
  STUDY_COUNT,
  TOOL_COUNT,
} from './data';

const HERO_BITS = [
  { kind: 'star', x: '4%', y: '12%', c: 'var(--v9-sun)', s: 30, r: 12, d: 0.4 },
  { kind: 'dot', x: '46%', y: '6%', c: 'var(--v9-tomato)', s: 16, r: 0, d: 1 },
  { kind: 'tri', x: '90%', y: '14%', c: 'var(--v9-grape)', s: 24, r: 20, d: 0.2 },
  { kind: 'wave', x: '80%', y: '86%', c: 'var(--v9-sky)', s: 26, r: -12, d: 0.8 },
  { kind: 'sq', x: '8%', y: '82%', c: 'var(--v9-mint)', s: 18, r: 30, d: 1.3 },
  { kind: 'ring', x: '56%', y: '92%', c: 'var(--v9-pink-strong)', s: 22, r: 0, d: 0.6 },
  { kind: 'star', x: '94%', y: '52%', c: 'var(--v9-tomato)', s: 20, r: -10, d: 1.1 },
  { kind: 'dot', x: '30%', y: '96%', c: 'var(--v9-sun)', s: 12, r: 0, d: 0.3 },
] as const;

export function HomePage({ go }: { go: Nav }) {
  return (
    <>
      <Hero go={go} />
      <WhatYouPrint />
      <Playground />
      <Billing />
      <CloudSync />
      <Anywhere />
      <Assistant />
      <Printers go={go} />
      <HowItWorks />
      <Plans />
      <section className="v9-sec" id="faq">
        <div className="v9-wrap v9-faq-wrap">
          <Head eyebrow="Questions" title="Good to know" tone="sky" />
          <Faq items={FAQ} />
        </div>
      </section>
      <FinalCta />
    </>
  );
}

/* ------------------------------------------------------------ hero */

function Hero({ go }: { go: Nav }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const stickY = useTransform(scrollYProgress, [0, 1], [0, -120]);
  const mascotY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const words = ['Print', 'the', 'fun', 'stuff.'];
  return (
    <section ref={ref} className="v9-hero">
      <Confetti bits={[...HERO_BITS]} />
      <div className="v9-wrap v9-hero-grid">
        <div className="v9-hero-copy">
          <motion.span
            className="v9-eyebrow t9-mint v9-hero-badge"
            initial={reduce ? { rotate: -3 } : { opacity: 0, scale: 0.6, rotate: -12 }}
            animate={{ opacity: 1, scale: 1, rotate: -3 }}
            transition={{ ...BOUNCE, delay: 0.1 }}>
            <Sparkles size={15} /> Kids corner · Study · Labels · Bills
          </motion.span>
          <h1 className="v9-h1">
            {words.map((w, i) => (
              <motion.span
                key={w}
                className={`v9-h1-word ${w === 'fun' ? 'is-fun' : ''}`}
                initial={reduce ? false : { opacity: 0, y: 60, rotate: i % 2 ? 8 : -8 }}
                animate={{ opacity: 1, y: 0, rotate: w === 'fun' ? -4 : 0 }}
                transition={{ ...BOUNCE, delay: 0.2 + i * 0.09 }}>
                {w}
              </motion.span>
            ))}
            <motion.span
              className="v9-h1-line2"
              initial={reduce ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...BOUNCE, delay: 0.62 }}>
              And the <span className="v9-under">bills<Squiggle /></span> too.
            </motion.span>
          </h1>
          <motion.p className="v9-lead v9-hero-lead" initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...BOUNCE, delay: 0.8 }}>
            A palm-size thermal printer that never needs ink, plus {TOOL_COUNT} ready-made tools. Tracing sheets, name stickers, times tables, GST bills and
            resumes. Make it on your phone or the website, then print it on your Seznik.
          </motion.p>
          <motion.div className="v9-cta-row" initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...BOUNCE, delay: 0.92 }}>
            <a href="/download" className="v9-btn v9-btn-sun v9-btn-lg">
              <Download size={20} strokeWidth={2.6} /> Get the free app
            </a>
            <button type="button" className="v9-btn v9-btn-white v9-btn-lg" onClick={() => go('features')}>
              See what it prints <ArrowRight size={20} strokeWidth={2.6} />
            </button>
          </motion.div>
          <motion.ul
            className="v9-hero-chips"
            initial={reduce ? false : 'hidden'}
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 1.05 } } }}>
            {[
              { icon: Flame, t: 'No ink, ever' },
              { icon: WifiOff, t: 'Works offline' },
              { icon: Check, t: 'Printing is free' },
            ].map(({ icon: Icon, t }) => (
              <motion.li key={t} variants={{ hidden: { opacity: 0, scale: 0.5 }, show: { opacity: 1, scale: 1, transition: BOUNCE } }}>
                <Icon size={16} strokeWidth={2.6} /> {t}
              </motion.li>
            ))}
          </motion.ul>
        </div>

        <motion.div className="v9-hero-stage" style={reduce ? undefined : { y: mascotY }}>
          <motion.span
            className="v9-hero-blob"
            aria-hidden
            initial={reduce ? false : { scale: 0.4, opacity: 0 }}
            animate={reduce ? { scale: 1, opacity: 1 } : { scale: 1, opacity: 1, borderRadius: ['42% 58% 61% 39% / 45% 41% 59% 55%', '58% 42% 39% 61% / 55% 59% 41% 45%', '42% 58% 61% 39% / 45% 41% 59% 55%'] }}
            transition={{ scale: { ...BOUNCE, delay: 0.15 }, opacity: { duration: 0.3 }, borderRadius: { duration: 9, repeat: Infinity, ease: 'easeInOut' } }}
          />
          <motion.div className="v9-hero-mascot" initial={reduce ? false : { opacity: 0, y: -120, rotate: -10 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ ...BOUNCE, delay: 0.4 }}>
            <Mascot />
          </motion.div>
          <motion.div className="v9-hero-stickers" style={reduce ? undefined : { y: stickY }}>
            {[
              { cls: 's1', icon: Star, t: 'Star chart', tone: 'sun', r: -8 },
              { cls: 's2', icon: Receipt, t: 'GST bill · ₹1,881', tone: 'mint', r: 6 },
              { cls: 's3', icon: Tag, t: 'Name stickers', tone: 'pink', r: 5 },
              { cls: 's4', icon: GraduationCap, t: 'Times tables', tone: 'sky', r: -5 },
            ].map((s, i) => (
              <motion.span
                key={s.cls}
                className={`v9-float-sticker ${s.cls} t9-${s.tone}`}
                initial={reduce ? { rotate: s.r } : { opacity: 0, scale: 0, rotate: s.r * 4 }}
                animate={reduce ? { rotate: s.r } : { opacity: 1, scale: 1, rotate: [s.r, -s.r, s.r] }}
                transition={
                  reduce
                    ? undefined
                    : { opacity: { delay: 0.8 + i * 0.12 }, scale: { ...BOUNCE, delay: 0.8 + i * 0.12 }, rotate: { duration: 5 + i, repeat: Infinity, ease: 'easeInOut' } }
                }>
                <s.icon size={16} strokeWidth={2.6} /> {s.t}
              </motion.span>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ what you can print */

const WALL: { t: string; tone: string; doc: 'ws' | 'bill' | 'stk' | 'tables' | 'label' | 'canvas'; tilt: number; note: string }[] = [
  { t: 'Kids worksheets', tone: 'peach', doc: 'ws', tilt: -3, note: `${KIDS_COUNT} sheets` },
  { t: 'Name stickers', tone: 'butter', doc: 'stk', tilt: 2.5, note: `${LABEL_COUNT} label sizes` },
  { t: 'Study sheets', tone: 'sky', doc: 'tables', tilt: -1.5, note: `${STUDY_COUNT} sheets` },
  { t: 'GST bills', tone: 'mint', doc: 'bill', tilt: 2, note: 'Fills itself' },
  { t: 'Shipping labels', tone: 'lilac', doc: 'label', tilt: -2, note: 'From your phone' },
  { t: 'Your own designs', tone: 'pink', doc: 'canvas', tilt: 3, note: 'Canvas' },
];

function WallDoc({ doc }: { doc: (typeof WALL)[number]['doc'] }) {
  if (doc === 'ws') return <WorksheetDoc compact />;
  if (doc === 'bill') return <BillDoc compact />;
  if (doc === 'stk') return <StickerSheet compact />;
  if (doc === 'tables') return <TablesDoc />;
  if (doc === 'label') return <LabelDoc />;
  return <CanvasDoc />;
}

function WhatYouPrint() {
  return (
    <section className="v9-sec v9-print" id="what">
      <div className="v9-ribbons" aria-label="Things you can print">
        <Ribbon items={PRINTABLES} tone="ink" tilt={-2.5} />
        <Ribbon items={[...PRINTABLES].reverse()} tone="sun" tilt={1.5} reverse />
      </div>
      <div className="v9-wrap">
        <Head
          eyebrow="What you can print"
          title={
            <>
              One little printer. <span className="v9-mark t9-sun">Loads</span> of pages.
            </>
          }
          lead="Homework at night, stickers for the school bag, a bill at the shop counter in the morning. Every page comes out sharp and black, on full A4."
          tone="tomato"
        />
        <PopGroup className="v9-wall" gap={0.09}>
          {WALL.map((card) => (
            <PopItem key={card.t} className={`v9-wall-card t9-${card.tone}`} tilt={card.tilt}>
              <span className="v9-tape" aria-hidden />
              <div className="v9-wall-doc">
                <WallDoc doc={card.doc} />
              </div>
              <div className="v9-wall-text">
                <h3>{card.t}</h3>
                <span className="v9-pill">{card.note}</span>
              </div>
            </PopItem>
          ))}
        </PopGroup>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ kids, study, labels, canvas */

function Playground() {
  return (
    <section className="v9-sec v9-play" id="kids">
      <div className="v9-wrap">
        <Head
          eyebrow="Kids · Study · Labels · Canvas"
          title={
            <>
              The <span className="v9-mark t9-pink">playground</span> drawer
            </>
          }
          lead="Ready-made sheets for little hands and big exams. Pick one, type a name, and watch the A4 page build itself."
          tone="pink"
        />
        <div className="v9-play-grid">
          <Pop className="v9-play-card t9-peach span-2" tilt={-1} hover>
            <div className="v9-play-copy">
              <span className="v9-badge">
                <Sparkles size={16} strokeWidth={2.6} /> Kids corner
              </span>
              <h3>
                <Count to={KIDS_COUNT} /> sheets for small hands
              </h3>
              <p>Alphabet and number tracing, mazes, dot to dot, word search, colouring, star charts, birthday party kits and daily routines.</p>
              <div className="v9-chips">
                {['Trace my name', 'Mazes', 'Dot to dot', 'Bingo cards', 'Chore chart', 'Paper crafts'].map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <a href="/kids" className="v9-link">
                Open Kids corner <ArrowRight size={18} strokeWidth={2.6} />
              </a>
            </div>
            <div className="v9-play-art">
              <motion.div className="v9-paper-stack" whileHover={{ rotate: 0 }}>
                <span className="v9-paper-back" />
                <WorksheetDoc />
              </motion.div>
            </div>
          </Pop>
          <Pop className="v9-play-card t9-sky" tilt={1.2} delay={0.06} hover>
            <span className="v9-badge">
              <GraduationCap size={16} strokeWidth={2.6} /> Study
            </span>
            <h3>
              <Count to={STUDY_COUNT} /> study sheets
            </h3>
            <p>
              Maths drills, times tables, OMR answer sheets, Cornell notes, exam countdowns and <Count to={PAPER_COUNT} /> kinds of ruled and graph paper.
            </p>
            <div className="v9-play-mini">
              <TablesDoc />
            </div>
            <a href="/study" className="v9-link">
              Open Study <ArrowRight size={18} strokeWidth={2.6} />
            </a>
          </Pop>
          <Pop className="v9-play-card t9-butter" tilt={-1.4} delay={0.1} hover>
            <span className="v9-badge">
              <Tag size={16} strokeWidth={2.6} /> Labels & stickers
            </span>
            <h3>
              <Count to={LABEL_COUNT} /> sticker sizes
            </h3>
            <p>Name stickers for every notebook, round labels, serial numbers and barcodes, on A4 sheets or the label printer.</p>
            <div className="v9-play-mini">
              <StickerSheet peel />
            </div>
            <a href="/labels" className="v9-link">
              Make labels <ArrowRight size={18} strokeWidth={2.6} />
            </a>
          </Pop>
          <Pop className="v9-play-card t9-lilac" tilt={1} delay={0.14} hover>
            <span className="v9-badge">
              <Palette size={16} strokeWidth={2.6} /> Canvas
            </span>
            <h3>Design anything</h3>
            <p>Drag in text, photos, shapes, QR codes and barcodes. Snap, rotate, undo, and print it true to size.</p>
            <div className="v9-play-mini">
              <CanvasDoc />
            </div>
            <a href="/canvas" className="v9-link">
              Open Canvas <ArrowRight size={18} strokeWidth={2.6} />
            </a>
          </Pop>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ billing */

function Billing() {
  return (
    <section className="v9-sec v9-bills" id="billing">
      <div className="v9-wrap v9-split">
        <div>
          <Head
            align="left"
            eyebrow="Billing & GST"
            title={
              <>
                Grown-up stuff, <span className="v9-mark t9-mint">sorted</span>.
              </>
            }
            lead="Same printer, serious paperwork. Fill a short form and the GST bill does its own maths: CGST, SGST, totals and your shop details."
            tone="mint"
          />
          <PopGroup className="v9-ticks" gap={0.07}>
            {[
              'GST bills and estimates with your logo and GSTIN',
              `${AGREEMENT_COUNT} agreement and letter formats, ready to sign`,
              'Rent receipts, salary slips and certificates',
              'Shop kit: price tags, signs and a UPI QR standee',
            ].map((t) => (
              <PopItem key={t} className="v9-tick" hover={false}>
                <span className="v9-tick-dot">
                  <Check size={16} strokeWidth={3} />
                </span>
                {t}
              </PopItem>
            ))}
          </PopGroup>
          <Pop delay={0.1}>
            <a href="/bills" className="v9-btn v9-btn-ink v9-btn-lg">
              <Receipt size={20} strokeWidth={2.6} /> Make a GST bill
            </a>
          </Pop>
        </div>
        <Pop className="v9-bill-stage" tilt={2.5} y={60}>
          <span className="v9-bill-shadow" aria-hidden />
          <BillDoc stamp />
          <motion.span className="v9-bubble v9-bubble-a" animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>
            Taxes add up by themselves
          </motion.span>
        </Pop>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ cloud */

const CLOUD_ICONS: LucideIcon[] = [RefreshCw, Cloud, Lock, CloudOff];

function CloudSync() {
  const reduce = useReducedMotion();
  return (
    <section className="v9-sec v9-cloud" id="cloud">
      <div className="v9-wrap v9-split rev">
        <Pop className="v9-sync" y={50}>
          <div className="v9-device v9-laptop">
            <div className="v9-device-bar">
              <i />
              <i />
              <i />
              <span>Website</span>
            </div>
            <div className="v9-device-list">
              {['GST bill #104', 'Class 3 worksheet', 'Name stickers'].map((t) => (
                <span key={t}>
                  <Check size={14} strokeWidth={3} /> {t}
                </span>
              ))}
            </div>
          </div>
          <motion.div
            className="v9-cloud-puff"
            aria-hidden
            animate={reduce ? undefined : { y: [0, -14, 0], scale: [1, 1.06, 1] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}>
            <Cloud size={46} strokeWidth={2.4} fill="#fff" />
          </motion.div>
          {!reduce
            ? [0, 1, 2].map((k) => (
                <motion.span
                  key={k}
                  className="v9-hop"
                  aria-hidden
                  initial={{ left: '22%', top: '62%', opacity: 0 }}
                  animate={{ left: ['22%', '50%', '78%'], top: ['62%', '8%', '62%'], opacity: [0, 1, 0], rotate: [0, 180, 360] }}
                  transition={{ duration: 2.4, repeat: Infinity, delay: k * 0.8, ease: 'easeInOut' }}
                />
              ))
            : null}
          <div className="v9-device v9-phone">
            <div className="v9-phone-notch" />
            <span className="v9-phone-title">Phone</span>
            <div className="v9-device-list">
              {['GST bill #104', 'Class 3 worksheet', 'Name stickers'].map((t) => (
                <span key={t}>
                  <Check size={14} strokeWidth={3} /> {t}
                </span>
              ))}
            </div>
          </div>
        </Pop>
        <div>
          <Head
            align="left"
            eyebrow="Seznik Cloud · Plus"
            title={
              <>
                Your pages <span className="v9-mark t9-sky">follow</span> you.
              </>
            }
            lead="Sign in only if you want to. With Seznik Plus, cloud sync keeps every phone and browser you use up to date, live."
            tone="sky"
          />
          <PopGroup className="v9-mini-grid" gap={0.08}>
            {CLOUD_POINTS.map((point, i) => {
              const Icon = CLOUD_ICONS[i];
              return (
                <PopItem key={point.title} className="v9-mini" tilt={i % 2 ? 1 : -1}>
                  <span className="v9-mini-icon">
                    <Icon size={20} strokeWidth={2.6} />
                  </span>
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </PopItem>
              );
            })}
          </PopGroup>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ print from anywhere */

const ANY_ICONS: LucideIcon[] = [Laptop, Send, Smartphone, Printer];
const ANY_TONES = ['sun', 'pink', 'sky', 'mint'];

function Anywhere() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 60%'] });
  const draw = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <section className="v9-sec v9-any" id="anywhere">
      <div className="v9-wrap">
        <Head
          eyebrow="New · Print from anywhere"
          title={
            <>
              Make it on the web. <span className="v9-mark t9-sun">Print it</span> at home.
            </>
          }
          lead="Your phone is the bridge to the printer. Anything you make on the website, or on another phone signed in to your account, can be sent to it and printed."
          tone="grape"
        />
        <div ref={ref} className="v9-board">
          <svg className="v9-board-path" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden>
            <path d="M60 120 C 200 -10, 300 230, 500 110 S 800 -10, 940 110" fill="none" stroke="rgba(30,27,58,.14)" strokeWidth="14" strokeLinecap="round" strokeDasharray="2 26" />
            <motion.path
              d="M60 120 C 200 -10, 300 230, 500 110 S 800 -10, 940 110"
              fill="none"
              stroke="var(--v9-grape)"
              strokeWidth="8"
              strokeLinecap="round"
              style={reduce ? undefined : { pathLength: draw }}
            />
          </svg>
          {ANYWHERE_STEPS.map((step, i) => {
            const Icon = ANY_ICONS[i];
            return (
              <Pop key={step.title} className={`v9-step t9-${ANY_TONES[i]}`} tilt={[-2, 1.5, -1, 2][i]} delay={i * 0.1} hover>
                <span className="v9-step-n">{i + 1}</span>
                <span className="v9-step-icon">
                  <Icon size={26} strokeWidth={2.4} />
                </span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </Pop>
            );
          })}
        </div>
        <Pop className="v9-note" tilt={-0.5}>
          <Plug size={20} strokeWidth={2.6} />
          <p>
            <b>What you need:</b> Seznik Cloud (part of Plus) signed in on both, and the Seznik A4 app open on the phone that is connected to the printer. Jobs sent
            while the phone is away wait in its queue.
          </p>
        </Pop>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ AI */

function Assistant() {
  const reduce = useReducedMotion();
  const bubble = (delay: number) => ({
    initial: reduce ? false : ({ opacity: 0, y: 24, scale: 0.8 } as const),
    whileInView: { opacity: 1, y: 0, scale: 1 },
    viewport: { once: true, amount: 0.2 },
    transition: { ...BOUNCE, delay },
  });
  return (
    <section className="v9-sec v9-ai" id="ai">
      <div className="v9-wrap v9-split">
        <div>
          <Head
            align="left"
            eyebrow="Plus · AI assistant + MCP"
            title={
              <>
                Bring your <span className="v9-mark t9-grape">own AI</span> buddy.
              </>
            }
            lead="Ask in plain words and the Seznik assistant makes the bill, finds the customer and shows an A4 preview. It runs on your own Claude, Gemini or ChatGPT key. Seznik has no AI key of its own."
            tone="grape"
          />
          <PopGroup className="v9-providers" gap={0.08}>
            {[
              { n: 'Claude', c: 'peach' },
              { n: 'Gemini', c: 'sky' },
              { n: 'ChatGPT', c: 'mint' },
            ].map((p) => (
              <PopItem key={p.n} className={`v9-provider t9-${p.c}`} tilt={0}>
                <span className="v9-provider-mark" aria-hidden>
                  {p.n[0]}
                </span>
                {p.n}
                <small>your key</small>
              </PopItem>
            ))}
          </PopGroup>
          <PopGroup className="v9-ai-facts" gap={0.08}>
            <PopItem className="v9-ai-fact t9-butter" tilt={-1.5}>
              <b>200</b>
              <span>assistant messages a month on Plus</span>
            </PopItem>
            <PopItem className="v9-ai-fact t9-lilac" tilt={1.5}>
              <b>MCP</b>
              <span>Claude, ChatGPT and Cursor can make and print bills with the Seznik connector</span>
            </PopItem>
          </PopGroup>
        </div>
        <div className="v9-chat">
          <div className="v9-chat-head">
            <span className="v9-chat-bot">
              <Bot size={20} strokeWidth={2.4} />
            </span>
            <div>
              <b>Seznik assistant</b>
              <small>on your Claude key</small>
            </div>
            <span className="v9-chat-live">Live</span>
          </div>
          <motion.div className="v9-msg me" {...bubble(0.1)}>
            Make a bill for Bright Kids School: 20 notebooks at ₹45, 30 gel pens at ₹10, 4 geometry boxes at ₹120. GST 12%.
          </motion.div>
          <motion.div className="v9-msg bot" {...bubble(0.5)}>
            <span className="v9-tool">
              <Check size={14} strokeWidth={3} /> Created INV/25-26/104
            </span>
            Done! Here is the bill with CGST and SGST added.
          </motion.div>
          <motion.div className="v9-msg-card" {...bubble(0.9)}>
            <div className="v9-msg-card-doc">
              <BillDoc compact />
            </div>
            <div className="v9-msg-card-row">
              <span>
                <b>₹1,881.60</b> · A4
              </span>
              <span className="v9-btn v9-btn-sun v9-btn-xs">
                <Printer size={14} strokeWidth={2.6} /> Print
              </span>
            </div>
          </motion.div>
          <p className="v9-chat-foot">The assistant makes and edits. You tap Print.</p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ printers */

function Printers({ go }: { go: Nav }) {
  const reduce = useReducedMotion();
  return (
    <section className="v9-sec v9-duo" id="printers">
      <div className="v9-wrap">
        <Head
          eyebrow="The printers"
          title={
            <>
              Two A4 printers. <span className="v9-mark t9-tomato">One</span> app.
            </>
          }
          lead="Both print full-width A4 on 216 mm thermal paper at 8 dots per mm. The app recognises your printer when it connects."
          tone="tomato"
        />
        <div className="v9-duo-grid">
          {[
            { model: 'a4-lite', name: 'A4 Lite', fam: 'A80 family', tone: 'tomato', body: 'Graphite body. Bills at the counter, homework at home.' },
            { model: 'a4-hd', name: 'A4 HD', fam: 'TEJ / Y50 family', tone: 'grape', body: 'Clean white body with the same full-width A4 pages.' },
          ].map((p, i) => (
            <Pop key={p.model} className={`v9-duo-card t9-${p.tone}`} tilt={i ? 1.5 : -1.5} delay={i * 0.1} hover>
              <div className="v9-duo-photo">
                <motion.span className="v9-duo-blob" aria-hidden animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 24, repeat: Infinity, ease: 'linear' }} />
                <motion.img
                  src={`/printers/${p.model}.webp`}
                  alt={`Seznik ${p.name}`}
                  animate={reduce ? undefined : { y: [0, -10, 0], rotate: [-1.5, 1.5, -1.5] }}
                  transition={{ duration: 3.4 + i, repeat: Infinity, ease: 'easeInOut' }}
                />
              </div>
              <span className="v9-pill">{p.fam}</span>
              <h3>Seznik {p.name}</h3>
              <p>{p.body}</p>
              <ul className="v9-spec-bubbles">
                <li>216 mm A4</li>
                <li>≈ 200 dpi</li>
                <li>Bluetooth</li>
                <li>No ink</li>
              </ul>
            </Pop>
          ))}
        </div>
        <Pop className="v9-center">
          <button type="button" className="v9-btn v9-btn-white v9-btn-lg" onClick={() => go('printers')}>
            Compare the printers <ArrowRight size={20} strokeWidth={2.6} />
          </button>
        </Pop>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ how it works */

function HowItWorks() {
  return (
    <section className="v9-sec v9-how" id="how">
      <div className="v9-wrap">
        <Head eyebrow="How it works" title="One, two, print!" lead="No cartridges, no drivers, no cables. Here’s everything between your tap and the page in your hand." tone="sun" />
        <PopGroup className="v9-how-grid" gap={0.12}>
          {HOW_STEPS.map((step, i) => (
            <PopItem key={step.title} className={`v9-how-card t9-${['sun', 'mint', 'pink'][i]}`} tilt={[-2, 1, -1][i]}>
              <span className="v9-how-n">{i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </PopItem>
          ))}
        </PopGroup>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ plans */

function Plans() {
  const reduce = useReducedMotion();
  return (
    <section className="v9-sec v9-plans" id="plans">
      <div className="v9-wrap">
        <Head
          eyebrow="Plans"
          title={
            <>
              Printing is <span className="v9-mark t9-mint">free</span>. The cloud is optional.
            </>
          }
          lead="Your printer never needs a subscription. Plus adds the cloud, printing from anywhere and your own AI."
          tone="mint"
        />
        <div className="v9-plan-grid">
          <Pop className="v9-plan" tilt={-1.5} hover>
            <span className="v9-plan-name">Free</span>
            <span className="v9-plan-price">₹0</span>
            <p>For everyone with a Seznik printer.</p>
            <ul>
              {FREE_POINTS.map((t) => (
                <li key={t}>
                  <Check size={18} strokeWidth={3} /> {t}
                </li>
              ))}
            </ul>
            <a href="/download" className="v9-btn v9-btn-white v9-btn-block">
              Get the app
            </a>
          </Pop>
          <Pop className="v9-plan plus" tilt={1.5} delay={0.1} hover>
            <span className="v9-plan-burst">
              <i aria-hidden />
              <span>Coming soon</span>
            </span>
            <span className="v9-plan-name">Plus</span>
            <span className="v9-plan-price">Price soon</span>
            <p>For shops, families and anyone on more than one device.</p>
            <ul>
              {PLUS_POINTS.map((t) => (
                <li key={t}>
                  <Check size={18} strokeWidth={3} /> {t}
                </li>
              ))}
            </ul>
            <a href="/auth/sign-up" className="v9-btn v9-btn-sun v9-btn-block">
              Create an account
            </a>
          </Pop>
        </div>
        <Pop>
          <p className="v9-fine v9-center">If a plan ends, your data stays yours: you can still open, export and print everything on your phone.</p>
        </Pop>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ CTA */

const CTA_BITS = [
  { kind: 'star', x: '3%', y: '8%', c: '#fff', s: 26, r: 0, d: 0.2 },
  { kind: 'dot', x: '18%', y: '78%', c: 'var(--v9-tomato)', s: 18, r: 0, d: 0.8 },
  { kind: 'tri', x: '88%', y: '18%', c: 'var(--v9-grape)', s: 26, r: 10, d: 0.5 },
  { kind: 'wave', x: '78%', y: '80%', c: 'var(--v9-ink)', s: 28, r: 8, d: 1.2 },
  { kind: 'ring', x: '40%', y: '8%', c: 'var(--v9-pink-strong)', s: 20, r: 0, d: 0.4 },
  { kind: 'sq', x: '60%', y: '90%', c: 'var(--v9-sky)', s: 16, r: 20, d: 1 },
] as const;

function FinalCta() {
  return (
    <section className="v9-sec v9-final">
      <div className="v9-wrap">
        <Pop className="v9-final-card" y={60}>
          <Confetti bits={[...CTA_BITS]} />
          <div className="v9-final-copy">
            <h2 className="v9-h2">Your next page is one tap away.</h2>
            <p className="v9-lead">Get the phone app to print on your Seznik, or open the Studio in your browser and send the page to your phone.</p>
            <div className="v9-cta-row">
              <a href="/download" className="v9-btn v9-btn-ink v9-btn-lg">
                <Download size={20} strokeWidth={2.6} /> Get the app
              </a>
              <a href="/studio" className="v9-btn v9-btn-white v9-btn-lg">
                Open Studio <ArrowRight size={20} strokeWidth={2.6} />
              </a>
            </div>
          </div>
          <div className="v9-final-mascot">
            <Mascot sheet="stickers" size="sm" />
          </div>
        </Pop>
      </div>
    </section>
  );
}
