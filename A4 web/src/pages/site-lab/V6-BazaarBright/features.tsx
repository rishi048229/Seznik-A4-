import { ArrowRight, ArrowUpRight, Check, Cloud, FileDown, HardDrive, History, IdCard, KeyRound, Laptop, Maximize2, Moon, Plug, Smartphone, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';

import { TOOL_SECTIONS } from '~/tools';
import type { SitePage } from '../types';
import { TileArt } from './art';
import { AI_FACTS, ANYWHERE_STEPS, COUNTS, MCP_TOOLS } from './data';
import { Cta, MAKE_TILES } from './home';
import { Count, EASE, Head, Hi, Item, Marigold, Reveal, Scribble, Stagger } from './kit';

const RATE_LIST = [
  { label: 'Ready-made tools', hi: 'टूल', n: COUNTS.tools, href: '#v6f-tools' },
  { label: 'Agreement and letter formats', hi: 'फ़ॉर्मेट', n: COUNTS.agreements, href: '#v6f-tools' },
  { label: 'Label sizes', hi: 'लेबल', n: COUNTS.labels, href: '#v6f-make' },
  { label: 'Kinds of ruled and graph paper', hi: 'कागज़', n: COUNTS.papers, href: '#v6f-make' },
  { label: 'Kids sheets', hi: 'बच्चे', n: COUNTS.kids, href: '#v6f-make' },
  { label: 'Study sheets', hi: 'पढ़ाई', n: COUNTS.study, href: '#v6f-make' },
  { label: 'Ink cartridges to buy', hi: 'स्याही', n: 0, href: '#v6f-built' },
];

const SHOPS = [
  {
    id: 'kirana',
    tab: 'Kirana',
    hi: 'गुप्ता किराना',
    name: 'Gupta Kirana',
    tone: 'saffron',
    line: 'Bills for regulars, price tags for the shelves and a sign for the door.',
    items: [
      ['GST bills with a UPI QR', '/bills'],
      ['Price tags with MRP and % off', '/shop-kit'],
      ['Hindi and English shop signs', '/shop-kit'],
      ['Excel sales register for your CA', '/bills'],
    ],
  },
  {
    id: 'medical',
    tab: 'Medical store',
    hi: 'श्री मेडिकल',
    name: 'Shree Medical',
    tone: 'green',
    line: 'Tax invoices with HSN codes, shelf labels and a pay-by-UPI standee.',
    items: [
      ['GST bills with HSN and rate per item', '/bills'],
      ['Shelf labels and barcodes', '/labels'],
      ['Scan-to-pay UPI QR standee', '/shop-kit'],
      ['Salary slips for the staff', '/office/salary-slip'],
    ],
  },
  {
    id: 'tuition',
    tab: 'Tuition teacher',
    hi: 'ब्राइट ट्यूशन',
    name: 'Bright Tuition Classes',
    tone: 'sky',
    line: 'Fresh practice sheets for every batch, as many copies as the class needs.',
    items: [
      ['Worksheets and exam papers', '/study'],
      ['Letter and number tracing', '/kids'],
      ['Ruled and graph paper', '/paper'],
      ['Certificates for the toppers', '/office/certificate'],
    ],
  },
  {
    id: 'tailor',
    tab: 'Tailor',
    hi: 'वर्मा टेलर्स',
    name: 'Verma Tailors',
    tone: 'rani',
    line: 'An estimate when the cloth comes in, a bill when the suit goes out.',
    items: [
      ['Estimate first, bill later', '/bills'],
      ['Visiting cards', '/office/visiting-card'],
      ['A festive offer poster in Canvas', '/canvas'],
      ['Labels for ready orders', '/labels'],
    ],
  },
];

const BUILT = [
  { icon: Maximize2, t: 'Live A4 preview', b: 'Every tool shows the A4 page next to the form. What you see is what prints.' },
  { icon: FileDown, t: 'Save as PDF', b: 'Keep a copy or send it on WhatsApp or email.' },
  { icon: Maximize2, t: 'Big posters', b: 'One picture across 4, 9 or 16 A4 sheets, ready to glue.' },
  { icon: IdCard, t: 'ID and passport photos', b: 'Passport-size photos on one sheet, or both sides of an ID card.' },
  { icon: History, t: 'Recent jobs', b: 'Your last prints stay in the browser, so printing again is one tap.' },
  { icon: Moon, t: 'Light and dark', b: 'Follows your device, or pick one yourself.' },
];

const BILL_TYPES = [
  { hi: 'कर बीजक', t: 'Tax invoice', b: 'GSTIN, HSN, CGST + SGST or IGST, and the amount in words.' },
  { hi: 'आपूर्ति बिल', t: 'Bill of supply', b: 'For composition dealers: no tax lines.' },
  { hi: 'अनुमान', t: 'Estimate', b: 'Quote first, turn it into a bill later.' },
];
const DESIGNS = ['Classic', 'Modern', 'Bill book', 'Minimal', 'Elegant', 'Compact'];
const PROFILE = ['GSTIN and state', 'UPI ID for the QR', 'Bank details', 'Terms on every bill', 'Your signature', 'Your own bill prefix'];

const COMPARE: { label: string; note?: string; web: boolean; app: boolean }[] = [
  { label: 'All the Studio tools', note: 'Bills, agreements, resume, posters, kids sheets and more', web: true, app: true },
  { label: 'Live A4 preview', web: true, app: true },
  { label: 'Connect to the printer directly', note: 'On the web: Chrome or Edge', web: true, app: true },
  { label: 'AI assistant (Plus)', web: true, app: true },
  { label: 'Nothing to install', web: true, app: false },
  { label: 'Works fully offline', web: false, app: true },
  { label: 'Scan papers with the camera', web: false, app: true },
  { label: 'Sign with your finger', note: 'On agreements, bills and receipts', web: false, app: true },
  { label: 'Photo to colouring outline', web: false, app: true },
  { label: 'Tattoo stencils', web: false, app: true },
];

function Hero() {
  const reduce = useReducedMotion();
  return (
    <section className="v6-phero">
      <Marigold className="v6-deco is-h1" size={110} />
      <div className="v6-wrap v6-phero-in">
        <div>
          <motion.span className="v6-hero-hi" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <Hi>सब कुछ, एक ऐप में</Hi>
            <span>Features</span>
          </motion.span>
          <motion.h1 className="v6-h1 is-page" initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1, ease: EASE }}>
            Everything your counter needs. And your <Scribble delay={0.8}>home too.</Scribble>
          </motion.h1>
          <motion.p className="v6-lead is-hero" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3, ease: EASE }}>
            Bills, agreements, resumes, posters and school sheets. Fill a short form, watch the A4 page update, then print it, save a PDF or send it to your phone.
          </motion.p>
          <motion.div className="v6-actions" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.45, ease: EASE }}>
            <a href="/studio" className="v6-btn">
              Open Studio <ArrowRight size={18} aria-hidden />
            </a>
            <a href="#v6f-shops" className="v6-btn is-ghost">
              See it by shop
            </a>
          </motion.div>
        </div>
        <motion.div
          className="v6-ratelist"
          initial={reduce ? false : { opacity: 0, rotate: -4, y: 30 }}
          animate={{ opacity: 1, rotate: -1.5, y: 0 }}
          transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 0.25 }}>
          <span className="v6-ratelist-nail" aria-hidden />
          <div className="v6-ratelist-head">
            <Hi>रेट लिस्ट</Hi>
            <span>Rate list</span>
          </div>
          <ul>
            {RATE_LIST.map((r) => (
              <li key={r.label}>
                <a href={r.href}>
                  <span>
                    {r.label} <Hi>{r.hi}</Hi>
                  </span>
                  <i aria-hidden />
                  <b>
                    <Count to={r.n} />
                  </b>
                </a>
              </li>
            ))}
          </ul>
          <small>All in the free app. No hidden charges.</small>
        </motion.div>
      </div>
    </section>
  );
}

function Shops() {
  const [id, setId] = useState(SHOPS[0].id);
  const reduce = useReducedMotion();
  const s = SHOPS.find((x) => x.id === id) ?? SHOPS[0];
  return (
    <section className="v6-band is-cream v6-shops" id="v6f-shops">
      <div className="v6-wrap">
        <Head
          hi="कौन, क्या छापता है"
          kicker="By shop"
          title={
            <>
              Every shop prints <Scribble>something different.</Scribble>
            </>
          }
          lead="Pick your kind of shop and see what it makes with Seznik on a normal day."
        />
        <div className="v6-tabs" role="tablist" aria-label="Kind of shop">
          {SHOPS.map((x) => (
            <button key={x.id} type="button" role="tab" id={`v6t-${x.id}`} aria-selected={x.id === id} aria-controls="v6-shop-panel" onClick={() => setId(x.id)} className={`is-${x.tone}`}>
              {x.tab}
            </button>
          ))}
        </div>
        <div className="v6-shop-stage" id="v6-shop-panel" role="tabpanel" aria-labelledby={`v6t-${s.id}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={s.id}
              className={`v6-shop is-${s.tone}`}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -16 }}
              transition={{ duration: 0.4, ease: EASE }}>
              <div className="v6-shop-front" aria-hidden>
                <span className="v6-shop-awning" />
                <span className="v6-shop-board">
                  <Hi>{s.hi}</Hi>
                  <small>{s.name}</small>
                </span>
                <span className="v6-shop-door">
                  <span className="v6-shop-printer">
                    <img src="/printers/a4-lite.webp" alt="" />
                  </span>
                </span>
              </div>
              <div className="v6-shop-copy">
                <b className="v6-h3 is-big">{s.name}</b>
                <p>{s.line}</p>
                <ul>
                  {s.items.map(([label, href], i) => (
                    <motion.li key={label} initial={reduce ? false : { opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.08, duration: 0.4 }}>
                      <a href={href}>
                        <Check size={16} aria-hidden /> <span>{label}</span> <ArrowUpRight size={16} aria-hidden className="v6-go" />
                      </a>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function Built() {
  return (
    <section className="v6-band is-paper" id="v6f-built">
      <div className="v6-wrap">
        <Head hi="हर टूल में" kicker="Built into every tool" title={<>Made for real paperwork.</>} lead="The things you print every week, done properly and fast." />
        <Stagger className="v6-cards3">
          {BUILT.map((b) => (
            <Item key={b.t} className="v6-card">
              <span className="v6-card-ic">
                <b.icon size={20} aria-hidden />
              </span>
              <b>{b.t}</b>
              <p>{b.b}</p>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function Tools() {
  return (
    <section className="v6-band is-cream2" id="v6f-tools">
      <div className="v6-wrap">
        <Head
          hi="हर गली में कुछ"
          kicker="Every tool, by aisle"
          title={
            <>
              {COUNTS.tools} tools, <Scribble tone="green">arranged like a shop.</Scribble>
            </>
          }
          lead="The same aisles as the phone app. Pick one and start typing. Your details are saved for next time."
        />
        <div className="v6-aisles">
          {TOOL_SECTIONS.map((sec, i) => (
            <Reveal key={sec.title} className={`v6-aisle is-${sec.tone}`} delay={i * 0.05}>
              <div className="v6-aisle-head">
                <span>Aisle {i + 1}</span>
                <b>{sec.title}</b>
                <small>{sec.caption}</small>
              </div>
              <ul>
                {sec.tools.map((t) => (
                  <li key={t.key}>
                    <a href={t.path}>
                      <t.icon size={17} aria-hidden />
                      <span>{t.label}</span>
                      {t.tag ? <em>New</em> : null}
                    </a>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Gst() {
  return (
    <section className="v6-band is-green v6-gst" id="v6f-gst">
      <div className="v6-jaali" aria-hidden />
      <div className="v6-wrap">
        <Head
          tone="dark"
          hi="पक्का GST बिल"
          kicker="GST billing"
          title={
            <>
              Three bill types. <Scribble tone="turmeric">Six designs.</Scribble>
            </>
          }
          lead="CGST + SGST inside your state, IGST across states, HSN and rate per item, numbers per financial year, and a UPI QR for the exact amount."
        />
        <Stagger className="v6-btypes">
          {BILL_TYPES.map((b, i) => (
            <Item key={b.t} className="v6-btype">
              <span className="v6-btype-n">0{i + 1}</span>
              <Hi>{b.hi}</Hi>
              <b>{b.t}</b>
              <p>{b.b}</p>
            </Item>
          ))}
        </Stagger>
        <div className="v6-gst-split">
          <Reveal className="v6-designs">
            <b className="v6-h3">Six bill designs</b>
            <div className="v6-designs-grid">
              {DESIGNS.map((d, i) => (
                <span key={d} className={`v6-design is-d${i}`}>
                  <span className="v6-design-sheet" aria-hidden>
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  {d}
                </span>
              ))}
            </div>
          </Reveal>
          <Reveal className="v6-profile" delay={0.1}>
            <b className="v6-h3">Save your shop once</b>
            <ul className="v6-ticks">
              {PROFILE.map((p) => (
                <li key={p}>
                  <Check size={16} aria-hidden /> {p}
                </li>
              ))}
            </ul>
            <p>Products and customers are remembered, so the next bill is a few taps. Mark each one paid, part-paid or unpaid.</p>
            <a href="/bills" className="v6-btn is-green">
              Make a bill <ArrowRight size={18} aria-hidden />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Make() {
  return (
    <section className="v6-band is-cream" id="v6f-make">
      <div className="v6-wrap">
        <Head
          hi="बच्चे, पढ़ाई, लेबल, डिज़ाइन"
          kicker="Make anything"
          title={
            <>
              Canvas, kids, study <Scribble tone="rani">and labels.</Scribble>
            </>
          }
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

function Data() {
  return (
    <section className="v6-band is-paper" id="v6f-data">
      <div className="v6-wrap">
        <Head
          hi="आपका डेटा, आपकी मर्ज़ी"
          kicker="Your data, your choice"
          title={
            <>
              Keep it on the phone, <Scribble tone="green">or sync it everywhere.</Scribble>
            </>
          }
          lead="Pick where your saved work lives. You can switch whenever you like."
        />
        <div className="v6-modes">
          <Reveal className="v6-mode">
            <HardDrive size={26} aria-hidden />
            <span className="v6-tag">Free · default</span>
            <b className="v6-h3">This phone only</b>
            <p>Bills, designs and settings stay on the phone or in the browser you are using. No account, and the app sends nothing to a server.</p>
          </Reveal>
          <Reveal className="v6-mode is-plus" delay={0.1}>
            <Cloud size={26} aria-hidden />
            <span className="v6-tag is-turmeric">Plus</span>
            <b className="v6-h3">Signed in and synced</b>
            <p>Sign in with email, Google or a mobile number. Bills, Canvas designs, shop details and settings follow you between the app and the website. Download or delete it all.</p>
          </Reveal>
        </div>
        <Reveal className="v6-mini-route">
          <b className="v6-h3">Print from anywhere, in four steps</b>
          <ol>
            {ANYWHERE_STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="v6-stop is-sm">
                  <s.icon size={18} aria-hidden />
                  <em>{i + 1}</em>
                </span>
                <span>
                  <b>{s.title}</b>
                  <small>{s.body}</small>
                </span>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </section>
  );
}

function AiMcp() {
  return (
    <section className="v6-band is-cream2" id="v6f-ai">
      <div className="v6-wrap">
        <Head
          hi="अपना AI, अपनी चाबी"
          kicker="AI assistant and MCP · Plus"
          title={
            <>
              Your own AI, <Scribble tone="rani">working for your shop.</Scribble>
            </>
          }
          lead="Two ways to bring AI in. Seznik has no AI key of its own: you connect yours, and your provider bills you for what you use."
        />
        <div className="v6-aimcp">
          <Reveal className="v6-aibox">
            <span className="v6-aibox-ic">
              <KeyRound size={22} aria-hidden />
            </span>
            <b className="v6-h3 is-big">The Seznik assistant</b>
            <p>Chat in the app or on the website. Ask for a bill in plain words and get a bill card with an A4 preview and a Print button.</p>
            <div className="v6-provs">
              {['Claude', 'Gemini', 'ChatGPT'].map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
            <dl className="v6-spec">
              {AI_FACTS.map((f) => (
                <div key={f.k}>
                  <dt>{f.k}</dt>
                  <dd>{f.v}</dd>
                </div>
              ))}
            </dl>
            <a href="/account/ai" className="v6-btn is-rani">
              Connect your AI <ArrowRight size={18} aria-hidden />
            </a>
          </Reveal>
          <Reveal className="v6-aibox is-mcp" delay={0.1}>
            <span className="v6-aibox-ic">
              <Plug size={22} aria-hidden />
            </span>
            <b className="v6-h3 is-big">The Seznik MCP</b>
            <p>Plug Seznik into Claude, ChatGPT or Cursor. Sign in once, allow access, and ask the AI app you already use to make and print your bills.</p>
            <ul className="v6-mcp-tools is-list">
              {MCP_TOOLS.map(([code, label]) => (
                <li key={code}>
                  <code>{code}</code>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
            <a href="/account/ai" className="v6-btn is-turmeric">
              Connect an AI app <ArrowRight size={18} aria-hidden />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Compare({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <section className="v6-band is-paper" id="v6f-compare">
      <div className="v6-wrap">
        <Head
          align="center"
          hi="वेब या फ़ोन"
          kicker="Web or phone"
          title={
            <>
              Web Studio <Scribble>or the phone app?</Scribble>
            </>
          }
          lead="Use whichever is in your hand. The phone app adds a few things that need a camera or a finger."
        />
        <Reveal className="v6-table-wrap">
          <table className="v6-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="v6-sr">Feature</span>
                </th>
                <th scope="col">
                  <Laptop size={18} aria-hidden /> Web Studio
                </th>
                <th scope="col">
                  <Smartphone size={18} aria-hidden /> Phone app
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((r) => (
                <tr key={r.label}>
                  <th scope="row">
                    <b>{r.label}</b>
                    {r.note ? <small>{r.note}</small> : null}
                  </th>
                  {[r.web, r.app].map((v, i) => (
                    <td key={i}>
                      {v ? (
                        <span className="v6-yes">
                          <Check size={16} aria-label="Yes" />
                        </span>
                      ) : (
                        <span className="v6-no">
                          <X size={14} aria-label="No" />
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>
        <Reveal className="v6-actions is-center">
          <button type="button" className="v6-btn is-green" onClick={() => onNavigate('printers')}>
            See the printers <ArrowRight size={18} aria-hidden />
          </button>
        </Reveal>
      </div>
    </section>
  );
}

export function Features({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <>
      <Hero />
      <Shops />
      <Built />
      <Tools />
      <Gst />
      <Make />
      <Data />
      <AiMcp />
      <Compare onNavigate={onNavigate} />
      <Cta title="Open the Studio and print." lead="It runs in your browser. No account needed, nothing to install." />
    </>
  );
}
