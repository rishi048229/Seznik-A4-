import { ArrowRight, ArrowUpRight, Bot, Check, Cloud, FileDown, HardDrive, Laptop, Maximize2, Minus, Plug, Send, Smartphone, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { TOOL_SECTIONS } from '~/tools';
import type { Nav } from './index';
import { BOUNCE, BillDoc, CanvasDoc, Confetti, Count, Head, Pop, PopGroup, PopItem, StickerSheet, Squiggle, TablesDoc, WorksheetDoc } from './bits';
import { AGREEMENT_COUNT, COMPARE, KIDS_GROUPS, LABEL_COUNT, PAPER_COUNT, STUDY_GROUPS, TOOL_COUNT } from './data';

const TONES: Record<string, string> = { mint: 'mint', peach: 'peach', sky: 'sky', sun: 'butter', lilac: 'lilac' };
const BITS = [
  { kind: 'star', x: '6%', y: '24%', c: 'var(--v9-sun)', s: 26, r: 0, d: 0.3 },
  { kind: 'tri', x: '90%', y: '20%', c: 'var(--v9-tomato)', s: 22, r: 15, d: 0.8 },
  { kind: 'ring', x: '84%', y: '78%', c: 'var(--v9-grape)', s: 22, r: 0, d: 1.1 },
  { kind: 'wave', x: '10%', y: '80%', c: 'var(--v9-sky)', s: 26, r: -8, d: 0.5 },
] as const;

export function FeaturesPage({ go }: { go: Nav }) {
  return (
    <>
      <FeatHero />
      <LivePreview />
      <KidsStudy />
      <Groups />
      <BigBits />
      <CloudAi go={go} />
      <Compare />
      <DataChoice />
      <section className="v9-sec v9-final">
        <div className="v9-wrap">
          <Pop className="v9-final-card is-simple" y={50}>
            <div className="v9-final-copy">
              <h2 className="v9-h2">Open the Studio and print</h2>
              <p className="v9-lead">It runs in your browser. No account needed, nothing to install.</p>
              <div className="v9-cta-row">
                <a href="/studio" className="v9-btn v9-btn-ink v9-btn-lg">
                  Open the Studio <ArrowRight size={20} strokeWidth={2.6} />
                </a>
                <button type="button" className="v9-btn v9-btn-white v9-btn-lg" onClick={() => go('printers')}>
                  Meet the printers
                </button>
              </div>
            </div>
          </Pop>
        </div>
      </section>
    </>
  );
}

function FeatHero() {
  const reduce = useReducedMotion();
  return (
    <section className="v9-page-hero">
      <Confetti bits={[...BITS]} />
      <div className="v9-wrap">
        <motion.span className="v9-eyebrow t9-sun" initial={reduce ? { rotate: -3 } : { opacity: 0, scale: 0.5, rotate: -14 }} animate={{ opacity: 1, scale: 1, rotate: -3 }} transition={BOUNCE}>
          Features
        </motion.span>
        <motion.h1 className="v9-h1 v9-h1-page" initial={reduce ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ ...BOUNCE, delay: 0.1 }}>
          Everything it prints, in one <span className="v9-under">toy box<Squiggle color="var(--v9-grape)" /></span>
        </motion.h1>
        <motion.p className="v9-lead" initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...BOUNCE, delay: 0.25 }}>
          Worksheets, stickers, bills, agreements, resumes and posters. Fill a short form, watch the A4 page update, then print it or save a PDF.
        </motion.p>
        <PopGroup className="v9-stats" gap={0.1}>
          {[
            { n: TOOL_COUNT, l: 'ready-made tools', tone: 'sun', from: 0 },
            { n: AGREEMENT_COUNT, l: 'agreement and letter formats', tone: 'mint', from: 0 },
            { n: LABEL_COUNT, l: 'label and sticker sizes', tone: 'pink', from: 0 },
            { n: 0, l: 'ink cartridges to buy', tone: 'sky', from: 9 },
          ].map((s, i) => (
            <PopItem key={s.l} className={`v9-stat t9-${s.tone}`} tilt={[-3, 2, -2, 3][i]}>
              <b>
                <Count to={s.n} from={s.from} />
              </b>
              <span>{s.l}</span>
            </PopItem>
          ))}
        </PopGroup>
      </div>
    </section>
  );
}

function LivePreview() {
  const reduce = useReducedMotion();
  const fields = [
    { l: 'Child’s name', v: 'Diya' },
    { l: 'Letters', v: 'A, B, C' },
    { l: 'Lines', v: '3 rows' },
  ];
  return (
    <section className="v9-sec">
      <div className="v9-wrap v9-split">
        <div>
          <Head
            align="left"
            eyebrow="Live A4 preview"
            title={
              <>
                Type on the left. <span className="v9-mark t9-sun">Watch</span> the page.
              </>
            }
            lead="Every tool shows a live A4 preview next to the form. What you see is what prints, so there are no surprises and no wasted paper."
            tone="sun"
          />
          <PopGroup className="v9-ticks" gap={0.07}>
            {['Your details are remembered for next time', 'Print, Save PDF or Send to phone from any tool', 'Light and dark mode, on phone or computer'].map((t) => (
              <PopItem key={t} className="v9-tick" hover={false}>
                <span className="v9-tick-dot">
                  <Check size={16} strokeWidth={3} />
                </span>
                {t}
              </PopItem>
            ))}
          </PopGroup>
        </div>
        <Pop className="v9-live" tilt={1.5} y={50}>
          <div className="v9-live-form">
            {fields.map((f, i) => (
              <div key={f.l} className="v9-field">
                <small>{f.l}</small>
                <span>
                  <motion.i
                    initial={reduce ? false : { width: 0 }}
                    whileInView={{ width: 'auto' }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.8, delay: 0.4 + i * 0.5, ease: 'easeOut' }}>
                    {f.v}
                  </motion.i>
                </span>
              </div>
            ))}
            <span className="v9-btn v9-btn-sun v9-btn-sm">Print</span>
          </div>
          <motion.div className="v9-live-page" initial={reduce ? false : { scale: 0.9, rotate: 4 }} whileInView={{ scale: 1, rotate: -2 }} viewport={{ once: true, amount: 0.2 }} transition={{ ...BOUNCE, delay: 1.6 }}>
            <WorksheetDoc />
          </motion.div>
        </Pop>
      </div>
    </section>
  );
}

function KidsStudy() {
  return (
    <section className="v9-sec v9-play">
      <div className="v9-wrap">
        <Head
          eyebrow="Kids corner & Study"
          title={
            <>
              Sheets for <span className="v9-mark t9-pink">every</span> school day
            </>
          }
          lead="The same groups as the phone app. Every sheet below is a ready-made tool: pick it, type a name or a number, and print."
          tone="pink"
        />
        <div className="v9-shelf">
          <Pop className="v9-shelf-col t9-peach" tilt={-0.6}>
            <div className="v9-shelf-top">
              <span className="v9-badge">
                <Sparkles size={16} strokeWidth={2.6} /> Kids corner
              </span>
              <div className="v9-shelf-doc">
                <WorksheetDoc compact />
              </div>
            </div>
            {KIDS_GROUPS.map((g) => (
              <div key={g.title} className="v9-shelf-group">
                <h3>
                  {g.title} <small>{g.hint}</small>
                </h3>
                <div className="v9-chips">
                  {g.tools.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </Pop>
          <Pop className="v9-shelf-col t9-sky" tilt={0.6} delay={0.08}>
            <div className="v9-shelf-top">
              <span className="v9-badge">
                <Sparkles size={16} strokeWidth={2.6} /> Study · {PAPER_COUNT} papers
              </span>
              <div className="v9-shelf-doc">
                <TablesDoc />
              </div>
            </div>
            {STUDY_GROUPS.map((g) => (
              <div key={g.title} className="v9-shelf-group">
                <h3>
                  {g.title} <small>{g.hint}</small>
                </h3>
                <div className="v9-chips">
                  {g.tools.slice(0, 8).map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </Pop>
        </div>
      </div>
    </section>
  );
}

function Groups() {
  return (
    <section className="v9-sec v9-groups">
      <div className="v9-wrap">
        <Head eyebrow="The Studio" title="Every tool, grouped" lead="The same groups as the phone app. Pick one and start typing." tone="mint" />
        <div className="v9-group-list">
          {TOOL_SECTIONS.map((section, si) => (
            <div key={section.title} className={`v9-group t9-${TONES[section.tone] ?? 'mint'}`}>
              <Pop className="v9-group-head" tilt={si % 2 ? 1.5 : -1.5} y={16}>
                <h3>{section.title}</h3>
                <span>{section.caption}</span>
              </Pop>
              <PopGroup className="v9-tool-grid" gap={0.04}>
                {section.tools.map((tool, ti) => {
                  const Icon = tool.icon;
                  return (
                    <PopItem key={tool.key} tilt={[-1.5, 1, -0.5, 1.5, -1, 0.5][ti % 6]}>
                      <a href={tool.path} className="v9-tool">
                        <span className="v9-tool-icon">
                          <Icon size={20} strokeWidth={2.4} />
                        </span>
                        <span className="v9-tool-label">{tool.label}</span>
                        {tool.tag ? <span className="v9-new">New</span> : null}
                        <ArrowUpRight size={16} className="v9-tool-arrow" aria-hidden />
                      </a>
                    </PopItem>
                  );
                })}
              </PopGroup>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function BigBits() {
  const reduce = useReducedMotion();
  return (
    <section className="v9-sec v9-bigbits">
      <div className="v9-wrap">
        <Head
          eyebrow="Built in"
          title={
            <>
              Made for <span className="v9-mark t9-tomato">real</span> paperwork too
            </>
          }
          tone="tomato"
        />
        <div className="v9-bento">
          <Pop className="v9-bento-card t9-mint b-wide" tilt={-1} hover>
            <div>
              <h3>GST bills that do the maths</h3>
              <p>CGST, SGST, totals, your logo and GSTIN. Plus estimates, rent receipts, salary slips and certificates.</p>
              <a href="/bills" className="v9-link">
                Make a bill <ArrowRight size={18} strokeWidth={2.6} />
              </a>
            </div>
            <div className="v9-bento-doc">
              <BillDoc compact stamp />
            </div>
          </Pop>
          <Pop className="v9-bento-card t9-butter" tilt={1.2} delay={0.06} hover>
            <h3>{AGREEMENT_COUNT} agreements & letters</h3>
            <p>Rent agreement, affidavit, NOC, vehicle sale and leave letters, ready to sign.</p>
            <div className="v9-chips">
              {['Rent agreement', 'Affidavit', 'NOC', 'Vehicle sale', 'Leave letter'].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </Pop>
          <Pop className="v9-bento-card t9-sky" tilt={-1.5} delay={0.08} hover>
            <Maximize2 size={28} strokeWidth={2.4} />
            <h3>Big posters</h3>
            <p>Print one picture across 4, 9 or 16 A4 sheets and glue them into a poster.</p>
            <div className="v9-poster" aria-hidden>
              {Array.from({ length: 9 }, (_, i) => (
                <motion.span
                  key={i}
                  initial={reduce ? false : { opacity: 0, scale: 0.4, rotate: i % 2 ? 14 : -14 }}
                  whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ ...BOUNCE, delay: 0.06 * i }}
                />
              ))}
            </div>
          </Pop>
          <Pop className="v9-bento-card t9-pink" tilt={1} delay={0.1} hover>
            <h3>Name stickers & labels</h3>
            <p>{LABEL_COUNT} sizes of sticker sheets, round labels, serial numbers and barcodes.</p>
            <div className="v9-bento-doc sm">
              <StickerSheet compact peel />
            </div>
          </Pop>
          <Pop className="v9-bento-card t9-lilac" tilt={-1} delay={0.12} hover>
            <h3>Canvas</h3>
            <p>Design anything on A4, labels or cards. Text, photos, shapes, QR codes and barcodes.</p>
            <div className="v9-bento-doc sm">
              <CanvasDoc />
            </div>
          </Pop>
          <Pop className="v9-bento-card t9-peach b-full" tilt={-0.6} delay={0.14} hover>
            <FileDown size={28} strokeWidth={2.4} />
            <h3>PDFs, photos & ID</h3>
            <p>Print a PDF from WhatsApp, passport photos on one sheet, or both sides of an ID card on one page. Save any page as a PDF.</p>
          </Pop>
        </div>
      </div>
    </section>
  );
}

function CloudAi({ go }: { go: Nav }) {
  return (
    <section className="v9-sec v9-plusfeat">
      <div className="v9-wrap">
        <Head
          eyebrow="Seznik Plus"
          title={
            <>
              Phone, website, <span className="v9-mark t9-grape">your AI</span>
            </>
          }
          lead="Optional extras for people who work on more than one device. The basics always work offline on the phone."
          tone="grape"
        />
        <PopGroup className="v9-plus-grid" gap={0.1}>
          {[
            { icon: Cloud, t: 'Cloud sync', b: 'Bills, Canvas designs, photos, shop details and settings follow you between the phone app and the website, live.', tone: 'sky' },
            { icon: Send, t: 'Print from anywhere', b: 'Make a page on the website or another phone, tap Send to phone, and the phone connected to your Seznik prints it.', tone: 'sun' },
            { icon: Bot, t: 'AI assistant', b: 'Chat to make and edit bills and find customers, on your own Claude, Gemini or ChatGPT key. 200 messages a month.', tone: 'lilac' },
            { icon: Plug, t: 'Seznik MCP', b: 'Connect Claude, ChatGPT or Cursor to your Seznik account so they can make, find, edit and print your bills.', tone: 'mint' },
          ].map((f, i) => (
            <PopItem key={f.t} className={`v9-plus-card t9-${f.tone}`} tilt={[-2, 1.5, -1, 2][i]}>
              <span className="v9-mini-icon">
                <f.icon size={22} strokeWidth={2.4} />
              </span>
              <h3>{f.t}</h3>
              <p>{f.b}</p>
            </PopItem>
          ))}
        </PopGroup>
        <Pop className="v9-center">
          <button type="button" className="v9-btn v9-btn-white v9-btn-lg" onClick={() => go('home')}>
            See how it all fits <ArrowRight size={20} strokeWidth={2.6} />
          </button>
        </Pop>
      </div>
    </section>
  );
}

function Compare() {
  const reduce = useReducedMotion();
  return (
    <section className="v9-sec">
      <div className="v9-wrap v9-compare-wrap">
        <Head eyebrow="Web or phone" title="Web Studio vs phone app" lead="Use whichever is in your hand. The phone app adds a few things that need a camera or a finger." tone="sky" />
        <Pop className="v9-compare" tilt={-0.5}>
          <div className="v9-compare-row head">
            <span />
            <span>
              <Laptop size={18} strokeWidth={2.6} /> Web
            </span>
            <span>
              <Smartphone size={18} strokeWidth={2.6} /> App
            </span>
          </div>
          {COMPARE.map((row, i) => (
            <motion.div
              key={row.label}
              className="v9-compare-row"
              initial={reduce ? false : { opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ ...BOUNCE, delay: i * 0.04 }}>
              <span>
                <b>{row.label}</b>
                {row.note ? <small>{row.note}</small> : null}
              </span>
              <span className={row.web ? 'yes' : 'no'} aria-label={row.web ? 'Yes' : 'No'}>
                {row.web ? <Check size={18} strokeWidth={3} /> : <Minus size={18} strokeWidth={3} />}
              </span>
              <span className={row.app ? 'yes' : 'no'} aria-label={row.app ? 'Yes' : 'No'}>
                {row.app ? <Check size={18} strokeWidth={3} /> : <Minus size={18} strokeWidth={3} />}
              </span>
            </motion.div>
          ))}
        </Pop>
      </div>
    </section>
  );
}

function DataChoice() {
  return (
    <section className="v9-sec v9-data">
      <div className="v9-wrap">
        <Head eyebrow="Your data, your choice" title="Keep it here, or sync it everywhere" lead="Pick where your saved work lives. You can switch whenever you like." tone="mint" />
        <div className="v9-data-grid">
          <Pop className="v9-data-card t9-butter" tilt={-1.5} hover>
            <span className="v9-mini-icon">
              <HardDrive size={22} strokeWidth={2.4} />
            </span>
            <h3>Offline: this device only</h3>
            <p>The default. Bills, designs and settings are saved on the phone or in the browser you are using. No account, and the app sends nothing to a server.</p>
          </Pop>
          <Pop className="v9-data-card t9-sky" tilt={1.5} delay={0.08} hover>
            <span className="v9-mini-icon">
              <Cloud size={22} strokeWidth={2.4} />
            </span>
            <h3>Cloud: signed in and synced</h3>
            <p>Sign in with email, Google or a mobile number. Saved work follows you between the phone app and the website. You can download or delete it all.</p>
          </Pop>
        </div>
      </div>
    </section>
  );
}
