import {
  ArrowRight,
  BadgeIndianRupee,
  Check,
  CloudSun,
  Download,
  FileSignature,
  Hash,
  KeyRound,
  Moon,
  Plus,
  Printer,
  QrCode,
  Send,
  ShieldCheck,
  Store,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';

import type { SitePage } from '../types';
import { BillList, FeedBill, Laptop, MiniSheet, Phone, PHOTO, Qr, ShopScene, TileArt } from './art';
import { AI_FACTS, ANYWHERE_STEPS, BILL, BILL_ROWS, CLOUD_POINTS, COUNTS, FAQ, FREE_POINTS, HOW_STEPS, inr, MCP_TOOLS, PLUS_POINTS, PRINTABLES, SHOP_TYPES } from './data';
import { Count, EASE, Head, Hi, Item, Marigold, Reveal, Scribble, Stagger, Toran } from './kit';

/* ------------------------------------------------------------------ hero */

function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -90]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -160]);
  const y3 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -50]);
  const lines: ReactNode[] = [
    'Proper GST bills,',
    'printed at your',
    <Scribble key="s" delay={1.1}>
      counter.
    </Scribble>,
  ];
  const pop = (d: number) => ({
    initial: reduce ? false : { opacity: 0, scale: 0.6 },
    animate: { opacity: 1, scale: 1 },
    transition: { type: 'spring' as const, stiffness: 240, damping: 15, delay: d },
  });
  return (
    <section className="v6-hero" ref={ref}>
      <Marigold className="v6-deco is-h1" size={110} />
      <Marigold className="v6-deco is-h2" size={64} tone="turmeric" />
      <div className="v6-wrap v6-hero-in">
        <div className="v6-hero-copy">
          <motion.span className="v6-hero-hi" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <Hi>बिल बनाइए, प्रिंट कीजिए</Hi>
            <span>Make the bill, print it</span>
          </motion.span>
          <h1 className="v6-h1">
            {lines.map((l, i) => (
              <span className="v6-h1-line" key={i}>
                <motion.span initial={reduce ? false : { y: '110%' }} animate={{ y: '0%' }} transition={{ duration: 0.8, delay: 0.15 + i * 0.12, ease: EASE }}>
                  {l}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p className="v6-lead is-hero" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.55, ease: EASE }}>
            Seznik A4 is a small thermal printer and a free app. Make a tax invoice with a UPI QR, hand it over on full A4 paper, and never buy ink again.
          </motion.p>
          <motion.div className="v6-actions" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.7, ease: EASE }}>
            <a href="/download" className="v6-btn">
              <Download size={18} aria-hidden /> Get the app
            </a>
            <a href="/studio" className="v6-btn is-ghost">
              Open Studio <ArrowRight size={18} aria-hidden />
            </a>
          </motion.div>
          <motion.ul className="v6-trust" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.9 }}>
            <li>
              <b>₹0</b> on ink, ever
            </li>
            <li>
              <b>{COUNTS.tools}</b> ready-made tools
            </li>
            <li>
              <b>Offline</b> on your phone
            </li>
          </motion.ul>
        </div>
        <div className="v6-hero-art">
          <ShopScene />
          <motion.div className="v6-float is-paid" style={{ y: y1 }}>
            <motion.span className="v6-chip is-paid" {...pop(3.2)}>
              <Check size={18} aria-hidden />
              <span>
                <Hi>भुगतान मिला</Hi>
                <b>{inr(BILL.total)} via UPI</b>
              </span>
            </motion.span>
          </motion.div>
          <motion.div className="v6-float is-tax" style={{ y: y2 }}>
            <motion.span className="v6-chip is-tax" {...pop(2.4)}>
              <BadgeIndianRupee size={18} aria-hidden /> CGST + SGST, worked out
            </motion.span>
          </motion.div>
          <motion.div className="v6-float is-ink" style={{ y: y3 }}>
            <motion.span className="v6-chip is-ink" {...pop(1.6)}>
              <Hi>स्याही नहीं</Hi> No ink, just heat
            </motion.span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function Marquee() {
  const items = [...SHOP_TYPES, ...SHOP_TYPES];
  return (
    <div className="v6-marquee" aria-hidden>
      <div className="v6-marquee-track">
        {items.map((s, i) => (
          <span key={i}>
            <Hi>{s.hi}</Hi>
            <b>{s.en}</b>
            <Marigold size={22} spin={false} />
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ a day at Sharma General Store */

const DAY = [
  {
    time: '8:30',
    ap: 'am',
    hi: 'सुबह',
    icon: Sunrise,
    title: 'Shutter up. Fresh price tags.',
    body: 'Price tags with MRP and % off for the new stock, and a Hindi and English sign for the door, all from the Shop kit.',
    tools: [
      ['Price tags', '/shop-kit'],
      ['Shop signs', '/shop-kit'],
    ],
    art: 'tags' as const,
  },
  {
    time: '11:15',
    ap: 'am',
    hi: 'दोपहर से पहले',
    icon: Sun,
    title: 'The first big order of the day.',
    body: 'Ramesh Traders buys for the week. Pick the saved customer, add four items and the tax works itself out. The bill prints with a UPI QR for the exact amount.',
    tools: [['GST bills', '/bills']],
    art: 'bill' as const,
  },
  {
    time: '2:00',
    ap: 'pm',
    hi: 'दोपहर',
    icon: CloudSun,
    title: 'Homework, between customers.',
    body: 'The teacher sent a PDF on WhatsApp. Share it to the app and it prints. Then a tracing sheet and a maths sheet for tomorrow.',
    tools: [
      ['Homework PDF', '/print'],
      ['Kids corner', '/kids'],
    ],
    art: 'worksheet' as const,
  },
  {
    time: '5:30',
    ap: 'pm',
    hi: 'शाम',
    icon: Sunset,
    title: 'A Diwali sale poster for the window.',
    body: 'One big poster across 4 A4 sheets, ready to glue. Or design your own offer in Canvas with text, photos and a QR code.',
    tools: [
      ['Big poster', '/poster'],
      ['Canvas', '/canvas'],
    ],
    art: 'poster' as const,
  },
  {
    time: '9:00',
    ap: 'pm',
    hi: 'रात',
    icon: Moon,
    title: 'Shop shut. Bills from home.',
    body: 'On the laptop at home, make tomorrow’s bills on the website and tap Send to phone. They wait in the queue and print when the shop phone connects.',
    tools: [['Print from anywhere', '#v6-anywhere']],
    art: 'send' as const,
    plus: true,
  },
];

function Day() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 55%'] });
  const top = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  return (
    <section className="v6-band is-cream v6-day" id="v6-print">
      <div className="v6-wrap">
        <Head
          hi="एक दिन, शर्मा जनरल स्टोर में"
          kicker="What you can print"
          title={
            <>
              A day at <Scribble>Sharma General Store.</Scribble>
            </>
          }
          lead="One counter, one small printer, and everything a shop prints between shutter up and shutter down."
        />
        <div className="v6-tl" ref={ref}>
          <div className="v6-tl-line" aria-hidden>
            <motion.span className="v6-tl-fill" style={reduce ? { scaleY: 1 } : { scaleY: scrollYProgress }} />
            <motion.span className="v6-tl-sun" style={reduce ? { top: '0%' } : { top }}>
              <Sun size={20} />
            </motion.span>
          </div>
          {DAY.map((m, i) => (
            <div key={m.time} className={`v6-moment${i % 2 ? ' is-flip' : ''}`}>
              <Reveal className="v6-moment-time" x={i % 2 ? 30 : -30} y={0}>
                <b>
                  {m.time}
                  <small>{m.ap}</small>
                </b>
                <Hi>{m.hi}</Hi>
              </Reveal>
              <span className="v6-moment-dot" aria-hidden>
                <m.icon size={18} />
              </span>
              <Reveal className="v6-moment-card" x={i % 2 ? -40 : 40} y={10} delay={0.1}>
                <div className="v6-moment-text">
                  <h3 className="v6-h3">
                    {m.title} {m.plus ? <em className="v6-tag is-plus">Plus</em> : null}
                  </h3>
                  <p>{m.body}</p>
                  <div className="v6-moment-tools">
                    {m.tools.map(([label, href]) => (
                      <a key={label} href={href}>
                        {label} <ArrowRight size={14} aria-hidden />
                      </a>
                    ))}
                  </div>
                </div>
                <div className="v6-moment-art">
                  <MiniSheet kind={m.art} />
                </div>
              </Reveal>
            </div>
          ))}
        </div>
        <Reveal className="v6-more-head">
          <h3 className="v6-h3">
            And everything else the counter needs. <Hi>और भी बहुत कुछ।</Hi>
          </h3>
        </Reveal>
        <Stagger className="v6-chips" gap={0.04}>
          {PRINTABLES.map((p) => (
            <Item key={p.label}>
              <a href={p.href} className="v6-pchip">
                <span className="v6-pchip-ic">
                  <p.icon size={18} aria-hidden />
                </span>
                <span>
                  <b>{p.label}</b>
                  <small>{p.note}</small>
                </span>
              </a>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ GST billing */

const GST_POINTS = [
  { icon: Store, t: 'Your shop, saved once', b: 'Name, address, GSTIN and state, printed on top of every bill.' },
  { icon: Hash, t: 'Numbered per financial year', b: 'INV/25-26/104, with your own prefix.' },
  { icon: BadgeIndianRupee, t: 'Tax split for you', b: 'CGST + SGST inside your state, IGST across states, with HSN and rate per item.' },
  { icon: QrCode, t: 'Scan-to-pay UPI QR', b: 'Every bill carries a QR for the exact amount.' },
  { icon: FileSignature, t: 'Amount in words, signed', b: 'Sign once with your finger in the app. Six bill designs.' },
  { icon: Check, t: 'Paid, part-paid or unpaid', b: 'See who still owes you, and an Excel sales register for your CA.' },
];

export function BigBill({ inter }: { inter: boolean }) {
  const reduce = useReducedMotion();
  const fade = { initial: reduce ? false : { opacity: 0, y: -8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35 } };
  return (
    <Reveal className="v6-bill" y={50}>
      <div className="v6-bill-perf" aria-hidden />
      <header className="v6-bill-head">
        <div>
          <b>Sharma General Store</b>
          <Hi>शर्मा जनरल स्टोर</Hi>
          <small>12, Sarafa Bazaar, Indore, Madhya Pradesh</small>
          <small>GSTIN 23ABCDE1234F1Z5 · State code 23</small>
        </div>
        <div className="v6-bill-no">
          <span>Tax invoice</span>
          <b>{BILL.no}</b>
          <small>14 Oct 2025</small>
        </div>
      </header>
      <div className="v6-bill-to">
        <span>Bill to</span>
        <b>Ramesh Traders</b>
        <motion.small key={inter ? 'gj' : 'mp'} {...fade}>
          {inter ? 'Surat, Gujarat · State code 24' : 'Indore, Madhya Pradesh · State code 23'}
        </motion.small>
      </div>
      <div className="v6-bill-table" role="table" aria-label="Bill items">
        <div className="v6-bill-tr is-th" role="row">
          <span role="columnheader">Item</span>
          <span role="columnheader">HSN</span>
          <span role="columnheader">Qty × rate</span>
          <span role="columnheader">GST</span>
          <span role="columnheader">Amount</span>
        </div>
        {BILL_ROWS.map((r) => (
          <div className="v6-bill-tr" role="row" key={r.name}>
            <span role="cell">
              {r.name}
              <Hi>{r.hi}</Hi>
            </span>
            <span role="cell">{r.hsn}</span>
            <span role="cell">
              {r.qty} × {inr(r.rate)}
            </span>
            <span role="cell">{r.gst}%</span>
            <b role="cell">{inr(r.qty * r.rate, true)}</b>
          </div>
        ))}
      </div>
      <div className="v6-bill-bottom">
        <div className="v6-bill-pay">
          <Qr />
          <span>
            <b>Scan to pay {inr(BILL.total)}</b>
            <small>Any UPI app</small>
          </span>
        </div>
        <dl className="v6-bill-sum">
          <div>
            <dt>Taxable value</dt>
            <dd>{inr(BILL.taxable, true)}</dd>
          </div>
          {inter ? (
            <motion.div key="igst" {...fade}>
              <dt>IGST</dt>
              <dd>{inr(132, true)}</dd>
            </motion.div>
          ) : (
            <>
              <motion.div key="cgst" {...fade}>
                <dt>CGST</dt>
                <dd>{inr(66, true)}</dd>
              </motion.div>
              <motion.div key="sgst" {...fade}>
                <dt>SGST</dt>
                <dd>{inr(66, true)}</dd>
              </motion.div>
            </>
          )}
          <div className="is-total">
            <dt>Total</dt>
            <dd>
              <Count to={BILL.total} prefix="₹" format={(n) => n.toLocaleString('en-IN') + '.00'} />
            </dd>
          </div>
        </dl>
      </div>
      <p className="v6-bill-words">{BILL.words}</p>
      <div className="v6-bill-sign">
        <svg viewBox="0 0 120 36" aria-hidden>
          <path d="M4 26 C 14 6, 22 6, 24 22 S 34 30, 40 14 S 52 4, 54 22 C 56 30, 66 12, 74 18 S 92 26, 116 10" />
        </svg>
        <small>For Sharma General Store</small>
      </div>
      <motion.span
        className="v6-stamp"
        initial={reduce ? false : { scale: 2.6, opacity: 0, rotate: -30 }}
        whileInView={{ scale: 1, opacity: 1, rotate: -12 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ delay: 1.1, type: 'spring', stiffness: 320, damping: 16 }}>
        Paid
        <Hi>भुगतान</Hi>
      </motion.span>
    </Reveal>
  );
}

function Billing() {
  const [inter, setInter] = useState(false);
  return (
    <section className="v6-band is-green v6-gst" id="v6-gst">
      <div className="v6-jaali" aria-hidden />
      <div className="v6-wrap v6-gst-in">
        <div className="v6-gst-copy">
          <Head
            tone="dark"
            hi="पक्का GST बिल"
            kicker="Billing and GST"
            title={
              <>
                Proper GST bills. <Scribble tone="turmeric">Every time.</Scribble>
              </>
            }
            lead="Save your shop once: GSTIN, state, UPI ID, bank details, terms and signature. Products and customers are remembered, so the next bill is a few taps."
          />
          <Stagger as="ul" className="v6-gst-points">
            {GST_POINTS.map((p) => (
              <Item as="li" key={p.t}>
                <span className="v6-gst-ic">
                  <p.icon size={18} aria-hidden />
                </span>
                <span>
                  <b>{p.t}</b>
                  <small>{p.b}</small>
                </span>
              </Item>
            ))}
          </Stagger>
          <Reveal className="v6-gst-types">
            {['Tax invoice', 'Bill of supply', 'Estimate', '6 bill designs'].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </Reveal>
        </div>
        <div className="v6-gst-bill">
          <div className="v6-toggle" role="group" aria-label="Where is the customer?">
            <button type="button" aria-pressed={!inter} onClick={() => setInter(false)}>
              Same state <small>CGST + SGST</small>
            </button>
            <button type="button" aria-pressed={inter} onClick={() => setInter(true)}>
              Other state <small>IGST</small>
            </button>
          </div>
          <BigBill inter={inter} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ cloud sync */

function CloudSync() {
  return (
    <section className="v6-band is-cream v6-cloud" id="v6-cloud">
      <div className="v6-wrap">
        <Head
          align="center"
          hi="दुकान पे फ़ोन, घर पे लैपटॉप"
          kicker="Cloud sync · Plus"
          title={
            <>
              The same bills on the phone <Scribble tone="green">and the laptop.</Scribble>
            </>
          }
          lead="Sign in only if you want to. With Seznik Plus, cloud sync keeps every phone and browser you use up to date, live."
        />
        <div className="v6-sync">
          <Reveal className="v6-sync-dev" x={-50} y={0}>
            <Phone>
              <BillList compact />
            </Phone>
            <span className="v6-dev-cap">
              <Hi>दुकान</Hi> At the shop
            </span>
          </Reveal>
          <div className="v6-sync-mid" aria-hidden>
            <svg viewBox="0 0 120 80" className="v6-sync-cloud">
              <path d="M30 64 H92 A20 20 0 0 0 90 24 A28 28 0 0 0 38 28 A18 18 0 0 0 30 64 Z" />
            </svg>
            <span className="v6-sync-live">Live</span>
            <div className="v6-lane is-r">
              <i />
              <i />
              <i />
            </div>
            <div className="v6-lane is-l">
              <i />
              <i />
              <i />
            </div>
          </div>
          <Reveal className="v6-sync-dev" x={50} y={0}>
            <Laptop>
              <BillList />
            </Laptop>
            <span className="v6-dev-cap">
              <Hi>घर</Hi> At home
            </span>
          </Reveal>
        </div>
        <Stagger className="v6-cards4">
          {CLOUD_POINTS.map((c, i) => (
            <Item key={c.title} className={`v6-card${i === 3 ? ' is-green' : ''}`}>
              <span className="v6-card-ic">
                <c.icon size={20} aria-hidden />
              </span>
              <b>{c.title}</b>
              <p>{c.body}</p>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ print from anywhere */

function Anywhere() {
  const reduce = useReducedMotion();
  return (
    <section className="v6-band is-saffron v6-any" id="v6-anywhere">
      <Marigold className="v6-deco is-a1" size={90} tone="turmeric" />
      <div className="v6-wrap">
        <Head
          hi="घर से भेजिए, दुकान पे छपेगा"
          kicker="Print from anywhere · Plus"
          title={
            <>
              Send it from anywhere. <Scribble tone="green">It prints at the shop.</Scribble>
            </>
          }
          lead="Make a page on the website or on another phone. The phone that is connected to your Seznik prints it."
        />
        <div className="v6-route">
          <svg className="v6-route-line" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden>
            <motion.path
              d="M10 20 C 170 -4, 330 44, 500 20 S 830 -4, 990 20"
              initial={reduce ? false : { pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 1.6, ease: 'easeInOut' }}
            />
          </svg>
          <span className="v6-route-plane" aria-hidden>
            <Send size={18} />
          </span>
          <Stagger as="ol" className="v6-route-stops" gap={0.18}>
            {ANYWHERE_STEPS.map((s, i) => (
              <Item as="li" key={s.title}>
                <span className="v6-stop">
                  <s.icon size={24} aria-hidden />
                  <em>{i + 1}</em>
                </span>
                <Hi className="v6-stop-hi">{s.hi}</Hi>
                <b>{s.title}</b>
                <p>{s.body}</p>
              </Item>
            ))}
          </Stagger>
        </div>
        <Reveal className="v6-note">
          <ShieldCheck size={20} aria-hidden />
          <p>
            <b>What you need:</b> Seznik Cloud (part of Plus) signed in on both, and the Seznik A4 app open on the phone that is connected to the printer.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ AI assistant + MCP */

const PROVIDERS = [
  { id: 'claude', name: 'Claude', by: 'Anthropic', key: 'sk-ant-…a1cd' },
  { id: 'gemini', name: 'Gemini', by: 'Google', key: 'AIza…k9Qe' },
  { id: 'chatgpt', name: 'ChatGPT', by: 'OpenAI', key: 'sk-…7fTb' },
];

function ChatMock({ provider }: { provider: string }) {
  const reduce = useReducedMotion();
  const msg = (d: number) => ({
    initial: reduce ? false : { opacity: 0, y: 16, scale: 0.96 },
    whileInView: { opacity: 1, y: 0, scale: 1 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.5, delay: d, ease: EASE },
  });
  return (
    <div className="v6-chat">
      <div className="v6-chat-top">
        <span className="v6-chat-av" aria-hidden>
          S
        </span>
        <span>
          <b>Seznik assistant</b>
          <small>running on your {provider}</small>
        </span>
      </div>
      <div className="v6-chat-body">
        <motion.div className="v6-msg is-me" {...msg(0.2)}>
          Ramesh Traders ka bill banao: 2 basmati 5 kg 540 wala, 3 sunflower oil 160, 2 toor dal 148, 1 detergent 300
        </motion.div>
        <motion.div className="v6-msg is-ai" {...msg(0.9)}>
          Ho gaya. Tax invoice INV/25-26/105 is ready. CGST + SGST, because Ramesh Traders is in Madhya Pradesh too.
        </motion.div>
        <motion.div className="v6-billcard" {...msg(1.5)}>
          <div className="v6-billcard-sheet" aria-hidden>
            <FeedBill />
          </div>
          <div className="v6-billcard-info">
            <small>INV/25-26/105</small>
            <b>Ramesh Traders</b>
            <span>4 items · {inr(BILL.total, true)}</span>
            <div className="v6-billcard-btns">
              <span className="v6-mini-btn">Preview</span>
              <span className="v6-mini-btn is-print">
                <Printer size={14} aria-hidden /> Print
              </span>
            </div>
          </div>
        </motion.div>
        <motion.p className="v6-chat-hint" {...msg(2)}>
          The AI never prints by itself. You tap Print.
        </motion.p>
      </div>
      <div className="v6-chat-input" aria-hidden>
        <span>Ask for a bill, a customer, a document…</span>
        <i>
          <Send size={16} />
        </i>
      </div>
    </div>
  );
}

function Ai() {
  const [pid, setPid] = useState('claude');
  const p = PROVIDERS.find((x) => x.id === pid) ?? PROVIDERS[0];
  return (
    <section className="v6-band is-cream2 v6-ai" id="v6-ai">
      <div className="v6-wrap">
        <div className="v6-ai-in">
          <div className="v6-ai-copy">
            <Head
              hi="अपना AI, अपनी चाबी"
              kicker="AI assistant · Plus"
              title={
                <>
                  Ask in plain words. <Scribble tone="rani">Get a bill.</Scribble>
                </>
              }
              lead="The Seznik assistant runs on your own Claude, Gemini or ChatGPT. Type the way you talk, in English or Hinglish, and it makes the bill."
            />
            <Reveal className="v6-prov">
              <span className="v6-prov-label">Connect your own AI</span>
              <div className="v6-prov-btns" role="group" aria-label="AI provider">
                {PROVIDERS.map((x) => (
                  <button key={x.id} type="button" aria-pressed={x.id === pid} onClick={() => setPid(x.id)}>
                    <b>{x.name}</b>
                    <small>{x.by}</small>
                  </button>
                ))}
              </div>
              <div className="v6-key">
                <KeyRound size={18} aria-hidden />
                <span>
                  Your {p.name} key <code>{p.key}</code>
                </span>
                <em>
                  <ShieldCheck size={14} aria-hidden /> Encrypted
                </em>
              </div>
            </Reveal>
            <Stagger as="ul" className="v6-facts">
              {AI_FACTS.map((f) => (
                <Item as="li" key={f.k}>
                  <b>{f.k}</b>
                  <span>{f.v}</span>
                </Item>
              ))}
            </Stagger>
            <Reveal className="v6-actions">
              <a href="/account/ai" className="v6-btn is-rani">
                <KeyRound size={18} aria-hidden /> Connect your AI
              </a>
              <a href="/assistant" className="v6-btn is-ghost">
                Open the assistant <ArrowRight size={18} aria-hidden />
              </a>
            </Reveal>
          </div>
          <Reveal className="v6-ai-chat" x={40} y={0}>
            <ChatMock provider={p.name} />
          </Reveal>
        </div>
        <Reveal className="v6-mcp">
          <div className="v6-mcp-copy">
            <span className="v6-tag is-turmeric">Seznik MCP · Plus</span>
            <h3 className="v6-h3 is-big">Already chat with Claude, ChatGPT or Cursor? Plug Seznik in.</h3>
            <p>After you sign in and allow it, the AI app you already use can find your bills and customers, create and edit bills, and send a bill to your phone to print.</p>
            <ol className="v6-mcp-steps">
              <li>
                <em>1</em> Add the Seznik connector in your AI app
              </li>
              <li>
                <em>2</em> Sign in to Seznik and allow access
              </li>
              <li>
                <em>3</em> Ask: “Make a bill for Ramesh Traders and print it”
              </li>
            </ol>
            <a href="/account/ai" className="v6-btn is-turmeric">
              <Plus size={18} aria-hidden /> Connect an AI app
            </a>
          </div>
          <Stagger as="ul" className="v6-mcp-tools" gap={0.05}>
            {MCP_TOOLS.map(([code, label]) => (
              <Item as="li" key={code}>
                <code>{code}</code>
                <span>{label}</span>
              </Item>
            ))}
          </Stagger>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ printers */

export const PRINTER_CARDS = [
  {
    kind: 'lite' as const,
    name: 'A4 Lite',
    sub: 'A80 family · Charcoal',
    for: ['Shop counters and billing desks', 'Students with a school bag', 'Field work, where there is no plug point'],
  },
  {
    kind: 'hd' as const,
    name: 'A4 HD',
    sub: 'TEJ / Y50 family · White',
    for: ['Offices, clinics and front desks', 'Agreements, letters, receipts and slips', 'Homes with kids’ worksheets and charts'],
  },
];

function Printers({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <section className="v6-band is-paper v6-pr" id="v6-printers">
      <div className="v6-wrap">
        <Head
          align="center"
          hi="दो प्रिंटर, एक ऐप"
          kicker="The printers"
          title={
            <>
              Two printers. <Scribble>One app.</Scribble> Zero ink.
            </>
          }
          lead="Both print true A4 on thermal paper, 8 dots per millimetre, over Bluetooth. Pick the finish that suits your counter."
        />
        <div className="v6-duo">
          {PRINTER_CARDS.map((c, i) => (
            <Reveal key={c.kind} className={`v6-pcard is-${c.kind}`} delay={i * 0.12}>
              <span className="v6-pricetag">
                <b>{c.name}</b>
                <small>{c.sub}</small>
              </span>
              <div className="v6-pcard-photo">
                <img src={PHOTO[c.kind].src} alt={PHOTO[c.kind].alt} loading="lazy" decoding="async" />
              </div>
              <ul className="v6-ticks">
                {c.for.map((f) => (
                  <li key={f}>
                    <Check size={16} aria-hidden /> {f}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
        <Reveal className="v6-actions is-center">
          <button type="button" className="v6-btn is-green" onClick={() => onNavigate('printers')}>
            Compare the printers <ArrowRight size={18} aria-hidden />
          </button>
          <a href="/store?cat=printers" className="v6-btn is-ghost">
            Shop printers
          </a>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ kids, study, labels, canvas */

export const MAKE_TILES = [
  { kind: 'kids' as const, hi: 'बच्चों का कोना', name: 'Kids corner', count: `${COUNTS.kids} sheets`, body: 'Letter tracing, maths practice, puzzles, charts, colouring and name stickers.', href: '/kids' },
  { kind: 'study' as const, hi: 'पढ़ाई', name: 'Study', count: `${COUNTS.study} sheets`, body: `Worksheets, exam papers, planners and ${COUNTS.papers} kinds of ruled and graph paper.`, href: '/study' },
  { kind: 'labels' as const, hi: 'लेबल', name: 'Labels', count: `${COUNTS.labels} sizes`, body: 'Sticker sheets, round labels, serial numbers and barcodes, on A4 or a label printer.', href: '/labels' },
  { kind: 'canvas' as const, hi: 'डिज़ाइन', name: 'Canvas design', count: 'Your own', body: 'Drag in text, photos, shapes, QR codes and barcodes on A4, labels or cards. Snap, rotate, undo.', href: '/canvas' },
];

function Make() {
  return (
    <section className="v6-band is-cream v6-make">
      <div className="v6-wrap">
        <Head
          hi="बच्चे, पढ़ाई, लेबल, डिज़ाइन"
          kicker="Beyond the bill book"
          title={
            <>
              Kids, study, labels <Scribble tone="green">and your own designs.</Scribble>
            </>
          }
          lead="The same printer does homework at night and labels for the shelves in the morning."
        />
        <Stagger className="v6-tiles">
          {MAKE_TILES.map((t) => (
            <Item key={t.kind} className={`v6-tile is-${t.kind}`}>
              <a href={t.href}>
                <TileArt kind={t.kind} />
                <span className="v6-tile-top">
                  <Hi>{t.hi}</Hi>
                  <em>{t.count}</em>
                </span>
                <b>{t.name}</b>
                <p>{t.body}</p>
                <span className="v6-tile-go">
                  Open <ArrowRight size={16} aria-hidden />
                </span>
              </a>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ how it works */

function How() {
  return (
    <section className="v6-band is-green v6-how">
      <div className="v6-wrap">
        <Head
          align="center"
          tone="dark"
          hi="बस तीन कदम"
          kicker="How it works"
          title={
            <>
              Three steps. <Scribble tone="turmeric">That’s it.</Scribble>
            </>
          }
        />
        <Stagger as="ol" className="v6-steps" gap={0.15}>
          {HOW_STEPS.map((s, i) => (
            <Item as="li" key={s.title}>
              <span className="v6-step-n" aria-hidden>
                <Hi>{s.n}</Hi>
              </span>
              <span className="v6-step-ic">
                <s.icon size={18} aria-hidden /> Step {i + 1}
              </span>
              <b>{s.title}</b>
              <p>{s.body}</p>
            </Item>
          ))}
        </Stagger>
        <Reveal className="v6-actions is-center">
          <a href="/how-it-works" className="v6-btn is-turmeric">
            The full guide <ArrowRight size={18} aria-hidden />
          </a>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ plans */

function Plans() {
  return (
    <section className="v6-band is-paper v6-plans" id="v6-plans">
      <div className="v6-wrap">
        <Head
          align="center"
          hi="छपाई मुफ़्त, क्लाउड आपकी मर्ज़ी"
          kicker="Plans"
          title={
            <>
              Printing is free. <Scribble>The cloud is optional.</Scribble>
            </>
          }
          lead="Your printer never needs a subscription. Plus adds the cloud and the AI when you want them."
        />
        <div className="v6-plan-row">
          <Reveal className="v6-plan">
            <div className="v6-plan-perf" aria-hidden />
            <span className="v6-plan-name">
              Free <Hi>मुफ़्त</Hi>
            </span>
            <span className="v6-plan-price">₹0</span>
            <p>For everyone with a Seznik printer.</p>
            <ul className="v6-ticks">
              {FREE_POINTS.map((f) => (
                <li key={f}>
                  <Check size={16} aria-hidden /> {f}
                </li>
              ))}
            </ul>
            <a href="/download" className="v6-btn is-ghost is-block">
              Get the app
            </a>
          </Reveal>
          <Reveal className="v6-plan is-plus" delay={0.12}>
            <div className="v6-plan-perf" aria-hidden />
            <span className="v6-plan-name">
              Plus <em className="v6-tag is-turmeric">Coming soon</em>
            </span>
            <span className="v6-plan-price is-soon">Price soon</span>
            <p>For shops and people who work on more than one device.</p>
            <ul className="v6-ticks">
              {PLUS_POINTS.map((f) => (
                <li key={f}>
                  <Check size={16} aria-hidden /> {f}
                </li>
              ))}
            </ul>
            <a href="/auth/sign-up" className="v6-btn is-turmeric is-block">
              Create an account
            </a>
          </Reveal>
        </div>
        <Reveal>
          <p className="v6-fine">If a plan ends, your data stays yours: you can still open, export and print everything on your phone.</p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ FAQ */

function Faq() {
  const [open, setOpen] = useState(0);
  const reduce = useReducedMotion();
  return (
    <section className="v6-band is-cream v6-faq" id="v6-faq">
      <div className="v6-wrap v6-faq-in">
        <div>
          <Head
            hi="सवाल-जवाब"
            kicker="FAQ"
            title={
              <>
                Questions shop owners <Scribble>ask us.</Scribble>
              </>
            }
            lead="Still unsure? Write to us and a person will reply."
          />
          <Reveal className="v6-actions">
            <a href="/support" className="v6-btn is-ghost">
              Ask support <ArrowRight size={18} aria-hidden />
            </a>
          </Reveal>
        </div>
        <Reveal className="v6-notebook">
          {FAQ.map((f, i) => {
            const on = open === i;
            return (
              <div key={f.q} className={`v6-qa${on ? ' is-open' : ''}`}>
                <button type="button" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)}>
                  <span>{f.q}</span>
                  <Plus size={20} aria-hidden />
                </button>
                <motion.div className="v6-qa-a" initial={false} animate={{ height: on ? 'auto' : 0, opacity: on ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}>
                  <p>{f.a}</p>
                </motion.div>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ CTA */

export function Cta({ title, lead, primary }: { title?: ReactNode; lead?: string; primary?: { label: string; href: string } }) {
  const reduce = useReducedMotion();
  return (
    <section className="v6-cta">
      <Toran count={60} className="is-top" />
      <Marigold className="v6-deco is-c1" size={140} />
      <Marigold className="v6-deco is-c2" size={90} tone="rani" />
      <div className="v6-wrap v6-cta-in">
        <motion.p
          className="v6-cta-hi"
          lang="hi"
          initial={reduce ? false : { opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
          बिल बनाइए, प्रिंट कीजिए।
        </motion.p>
        <Reveal>
          <h2 className="v6-h2">{title ?? 'Make the bill. Print it. Never buy ink.'}</h2>
          <p className="v6-lead">{lead ?? 'The free Seznik A4 app for Android, and the Studio on the website. Your Seznik printer does the rest.'}</p>
        </Reveal>
        <Reveal className="v6-actions is-center" delay={0.15}>
          {primary ? (
            <a href={primary.href} className="v6-btn is-green">
              {primary.label} <ArrowRight size={18} aria-hidden />
            </a>
          ) : (
            <a href="/download" className="v6-btn is-green">
              <Download size={18} aria-hidden /> Get the app
            </a>
          )}
          <a href="/studio" className="v6-btn is-ghost">
            Open Studio <ArrowRight size={18} aria-hidden />
          </a>
        </Reveal>
      </div>
    </section>
  );
}

export function Home({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <>
      <Hero />
      <Marquee />
      <Day />
      <Billing />
      <CloudSync />
      <Anywhere />
      <Ai />
      <Printers onNavigate={onNavigate} />
      <Make />
      <How />
      <Plans />
      <Faq />
      <Cta />
    </>
  );
}
