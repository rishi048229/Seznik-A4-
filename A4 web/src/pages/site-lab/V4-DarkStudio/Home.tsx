import { ArrowRight, ArrowUpRight, Bot, Check, Cloud, Cpu, Plus, ShieldCheck, Sparkles, WifiOff } from 'lucide-react';
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { SitePage } from '../types';
import { AI_POINTS, APP_HREF, BILLING_POINTS, CLOUD_POINTS, COUNTS, FAQ, FREE_POINTS, HOW_STEPS, MCP_POINTS, PLUS_POINTS, PRINTABLES } from './content';
import { AiTerminal, EASE, Glass, Kicker, Lines, LitPrinter, Page, Reveal, STORY, StoryStage, VIEW, ThermalBill, useWide } from './kit';

/* ------------------------------------------------------------------ shared bits */

export function Head({ kicker, lines, glow, lead, center = false, children }: { kicker: ReactNode; lines: string[]; glow?: number; lead?: ReactNode; center?: boolean; children?: ReactNode }) {
  return (
    <header className={`d-head ${center ? 'center' : ''}`}>
      <Reveal blur={false} y={16}>
        <Kicker>{kicker}</Kicker>
      </Reveal>
      <Lines lines={lines} glow={glow} className="d-h2" />
      {lead ? (
        <Reveal delay={0.15} className="d-lead-wrap">
          <p className="d-lead">{lead}</p>
        </Reveal>
      ) : null}
      {children}
    </header>
  );
}

/** Slow drifting colour fields behind a section. */
export function Mesh({ variant = 'a' }: { variant?: 'a' | 'b' | 'c' }) {
  return (
    <div className={`d-mesh m-${variant}`} aria-hidden>
      <i />
      <i />
      <i />
    </div>
  );
}

/* ------------------------------------------------------------------ hero */

function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const wide = useWide(760);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, wide && !reduce ? -80 : 0]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, wide && !reduce ? 0 : 1]);
  return (
    <section ref={ref} className="d-hero">
      <Mesh variant="a" />
      <div className="d-beams" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <div className="d-spot" aria-hidden />
      <motion.div className="d-hero-copy" style={{ y: textY, opacity: fade }}>
        <motion.span className="d-pill" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 }}>
          <b>New</b> AI assistant on your own Claude, Gemini or ChatGPT <ArrowRight size={14} />
        </motion.span>
        <Lines as="h1" lines={['Print A4 from your phone.', 'Or from anywhere.']} glow={1} className="d-h1" />
        <Reveal delay={0.35} className="d-hero-lead">
          <p>
            A palm-size Seznik printer with no ink, the Seznik A4 phone app and the website. GST bills, resumes, agreements, labels, school sheets and your own designs, printed on real A4.
          </p>
        </Reveal>
        <Reveal delay={0.5} blur={false} className="d-hero-cta">
          <a href={APP_HREF} className="d-btn d-btn-glow">
            Get the app <ArrowRight size={17} />
          </a>
          <a href="/studio" className="d-btn d-btn-ghost">
            Open the Studio
          </a>
        </Reveal>
      </motion.div>
      <div className="d-hero-stage">
        <motion.div
          className="d-hero-printer"
          initial={reduce ? false : { opacity: 0, y: 60, filter: 'blur(14px) brightness(0.2)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px) brightness(1)' }}
          transition={{ duration: 1.6, delay: 0.3, ease: EASE }}>
          <LitPrinter model="a4-lite" feed="invoice" depth={2.4} reflect={false} />
          <span className="d-floor" aria-hidden />
        </motion.div>
        <motion.div className="d-hero-tag t1" initial={reduce ? false : { opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.4, duration: 0.8, ease: EASE }}>
          <i /> Connected · Bluetooth
        </motion.div>
        <motion.div className="d-hero-tag t2" initial={reduce ? false : { opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.7, duration: 0.8, ease: EASE }}>
          <b>₹1,344</b> GST bill · printing
        </motion.div>
      </div>
      <div className="d-hero-facts">
        {[
          ['0', 'ink or toner'],
          ['216 mm', 'true A4 width'],
          [`${COUNTS.tools}`, 'ready-made tools'],
          ['Offline', 'basics on the phone'],
        ].map(([v, l], i) => (
          <Reveal key={l} delay={0.2 + i * 0.06} blur={false} y={14} className="d-fact">
            <b>{v}</b>
            <span>{l}</span>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Marquee() {
  const words = ['GST bills', 'Resumes', 'Agreements', 'Labels', 'Posters', 'Worksheets', 'Biodata', 'Price tags', 'Passport photos', 'Canvas'];
  return (
    <div className="d-marquee" aria-hidden>
      <div className="d-marquee-row">
        {[0, 1].map((k) => (
          <span key={k}>
            {words.map((w) => (
              <em key={w}>
                {w}
                <i>✦</i>
              </em>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ what you can print */

function Printables() {
  const reduce = useReducedMotion();
  return (
    <section className="d-sec" id="print">
      <div className="d-wrap">
        <Head
          kicker="What you can print"
          lines={['Eleven kinds of page.', 'One tiny printer.']}
          glow={1}
          lead={`${COUNTS.tools} ready-made tools fill the page for you. Type a few details, see the live A4 preview, tap Print.`}
        />
        <div className="d-gal-stage">
          <div className="d-gal">
            {PRINTABLES.map((p, i) => (
              <motion.figure
                key={p.label}
                className="d-pc"
                initial={reduce ? false : { opacity: 0, y: 50, rotateX: 28 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                viewport={VIEW}
                transition={{ duration: 1, delay: (i % 4) * 0.08, ease: EASE }}>
                <div className="d-pc-art">
                  <Page kind={p.kind} />
                </div>
                <figcaption>
                  <b>{p.label}</b>
                  <span>{p.note}</span>
                </figcaption>
              </motion.figure>
            ))}
            <motion.a
              href="/studio"
              className="d-pc d-pc-more"
              initial={reduce ? false : { opacity: 0, y: 50, rotateX: 28 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={VIEW}
              transition={{ duration: 1, delay: 0.24, ease: EASE }}>
              <b>{COUNTS.tools}</b>
              <span>tools in the Studio</span>
              <em>
                Browse all <ArrowUpRight size={15} />
              </em>
            </motion.a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ billing */

function Billing() {
  return (
    <section className="d-sec d-billing" id="billing">
      <Mesh variant="b" />
      <div className="d-wrap d-split">
        <div>
          <Head kicker="Billing & GST" lines={['GST bills that', 'add themselves up.']} glow={1} lead="Make a GST bill on your phone in a minute and print it on the spot. Or send it on WhatsApp as a PDF." />
          <ol className="d-steps-list">
            {BILLING_POINTS.map((p, i) => (
              <Reveal key={p.title} delay={0.1 + i * 0.08} blur={false} y={18}>
                <li>
                  <span>0{i + 1}</span>
                  <div>
                    <b>{p.title}</b>
                    <p>{p.body}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
        <Glass className="d-bill-glass">
          <span className="d-glass-label">Live · printing line by line</span>
          <ThermalBill />
        </Glass>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ sticky scroll story */

function Chapter({ i, active, onActive, inline }: { i: number; active: boolean; onActive: (i: number) => void; inline: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '-45% 0px -45% 0px' });
  useEffect(() => {
    if (inView) onActive(i);
  }, [inView, i, onActive]);
  const c = STORY[i];
  return (
    <div ref={ref} className={`d-ch ${active ? 'on' : ''}`}>
      <span className="d-ch-k">
        0{i + 1} · {c.k}
      </span>
      <h3>{c.title}</h3>
      <p>{c.body}</p>
      {inline ? (
        <div className="d-ch-stage">
          <StoryStage step={i} />
        </div>
      ) : null}
    </div>
  );
}

function Story() {
  const wide = useWide(900);
  const [step, setStep] = useState(0);
  return (
    <section className="d-sec d-story" id="anywhere">
      <div className="d-wrap">
        <Head
          kicker={
            <>
              <Cloud size={14} /> Cloud sync · Print from anywhere · Seznik Plus
            </>
          }
          lines={['Make it anywhere.', 'It prints at your desk.']}
          glow={1}
          lead="Your phone and the website stay in sync, and any page can be sent to the phone that drives your printer. Scroll to follow one bill."
        />
        <div className="d-story-grid">
          <div className="d-story-chapters">
            {STORY.map((_, i) => (
              <Chapter key={i} i={i} active={wide ? step === i : true} onActive={setStep} inline={!wide} />
            ))}
          </div>
          {wide ? (
            <div className="d-story-aside">
              <div className="d-story-sticky">
                <div className="d-story-frame">
                  <StoryStage step={step} />
                </div>
                <div className="d-story-dots" aria-hidden>
                  {STORY.map((c, i) => (
                    <span key={c.k} className={i === step ? 'on' : ''}>
                      {c.k}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
        <div className="d-quad">
          {CLOUD_POINTS.map((p, i) => {
            const Icon = [Cloud, ShieldCheck, Cpu, WifiOff][i];
            return (
              <Glass key={p.title} delay={i * 0.07} className="d-quad-card">
                <Icon size={20} className="d-ico" />
                <b>{p.title}</b>
                <p>{p.body}</p>
              </Glass>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ AI + MCP */

const PROVIDERS = [
  { name: 'Claude', by: 'Anthropic', mark: 'Cl' },
  { name: 'Gemini', by: 'Google', mark: 'Ge' },
  { name: 'ChatGPT', by: 'OpenAI', mark: 'Ch' },
];

function AiSection() {
  return (
    <section className="d-sec d-ai" id="ai">
      <Mesh variant="c" />
      <div className="d-wrap">
        <Head
          center
          kicker={
            <>
              <Sparkles size={14} /> AI assistant + Seznik MCP
            </>
          }
          lines={['Bring your own AI.', 'It makes the bills.']}
          glow={1}
          lead="Seznik has no AI of its own. Connect yours with your own key, or plug Seznik into the AI app you already use."
        />
        <div className="d-ai-grid">
          <Glass className="d-ai-term">
            <AiTerminal />
          </Glass>
          <div className="d-ai-side">
            <div className="d-prov">
              {PROVIDERS.map((p, i) => (
                <Glass key={p.name} delay={i * 0.08} className="d-prov-tile">
                  <span className="d-prov-mark" aria-hidden>
                    {p.mark}
                  </span>
                  <b>{p.name}</b>
                  <small>your {p.by} key</small>
                </Glass>
              ))}
            </div>
            <ul className="d-ai-points">
              {AI_POINTS.map((p, i) => (
                <Reveal key={p.title} delay={0.1 + i * 0.08} blur={false} y={16}>
                  <li>
                    <Bot size={18} className="d-ico" />
                    <div>
                      <b>{p.title}</b>
                      <p>{p.body}</p>
                    </div>
                  </li>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
        <Glass className="d-mcp">
          <div className="d-mcp-head">
            <span className="d-tag">Seznik MCP</span>
            <h3>Or let your AI app drive Seznik.</h3>
            <p>Add the Seznik connector to Claude, ChatGPT or Cursor. Ask in plain words and it makes, finds, edits and prints your bills.</p>
          </div>
          <div className="d-mcp-flow" aria-hidden>
            <div className="d-mcp-apps">
              {['Claude', 'ChatGPT', 'Cursor'].map((a) => (
                <span key={a}>{a}</span>
              ))}
            </div>
            <span className="d-mcp-wire">
              <i />
            </span>
            <span className="d-mcp-core">
              <b>A4</b>
              <small>Seznik MCP</small>
            </span>
            <span className="d-mcp-wire">
              <i />
            </span>
            <span className="d-mcp-out">
              <small>Bill #105</small>
              <b>Printed</b>
            </span>
          </div>
          <ol className="d-mcp-steps">
            {MCP_POINTS.map((p, i) => (
              <li key={p.title}>
                <span>{i + 1}</span>
                <div>
                  <b>{p.title}</b>
                  <p>{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Glass>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ printers */

function Printers({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <section className="d-sec d-duo-sec" id="printers">
      <div className="d-wrap">
        <Head kicker="The printers" lines={['Two printers.', 'Both print real A4.']} glow={1} lead="216 mm thermal paper, 8 dots per millimetre, no ink. Pick the finish that suits your desk." />
        <div className="d-duo">
          {[
            { model: 'a4-lite' as const, name: 'A4 Lite', tone: 'Dark finish', body: 'The everyday one. In a bag, at the counter, on the go.' },
            { model: 'a4-hd' as const, name: 'A4 HD', tone: 'White finish', body: 'Bright and clean for a desk, an office or a clinic.' },
          ].map((p, i) => (
            <Reveal key={p.model} delay={i * 0.12} className={`d-duo-card ${p.model}`}>
              <div className="d-duo-light" aria-hidden />
              <LitPrinter model={p.model} />
              <div className="d-duo-meta">
                <div>
                  <small>{p.tone}</small>
                  <h3>Seznik {p.name}</h3>
                  <p>{p.body}</p>
                </div>
                <button type="button" className="d-btn d-btn-ghost d-btn-sm" onClick={() => onNavigate('printers')}>
                  Compare <ArrowRight size={15} />
                </button>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ kids, study, labels, canvas */

const CORNERS = [
  { kind: 'worksheet' as const, title: 'Kids corner', count: `${COUNTS.kids} activities`, body: 'Tracing letters, maths sheets, colouring pages and puzzles.', href: '/kids', hue: 'g' },
  { kind: 'ruled' as const, title: 'Study corner', count: `${COUNTS.study} sheets`, body: 'Ruled, graph and practice papers, flash cards and planners.', href: '/study', hue: 'c' },
  { kind: 'labels' as const, title: 'Labels', count: `${COUNTS.labels} sizes`, body: 'Shipping, jar, name and price labels on A4 sticker sheets.', href: '/labels', hue: 'l' },
  { kind: 'canvas' as const, title: 'Canvas', count: 'Free design', body: 'Text, shapes, photos and QR codes on a true-size A4 page.', href: '/canvas', hue: 'a' },
];

function Corners() {
  return (
    <section className="d-sec" id="corners">
      <div className="d-wrap">
        <Head kicker="Kids · Study · Labels · Canvas" lines={['Not just for the shop.', 'For the whole house.']} glow={1} />
        <div className="d-neon">
          {CORNERS.map((c, i) => (
            <Glass key={c.title} delay={i * 0.08} className={`d-neon-card h-${c.hue}`}>
              <a href={c.href} className="d-neon-link">
                <div className="d-neon-art">
                  <Page kind={c.kind} />
                </div>
                <small>{c.count}</small>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
                <em>
                  Open <ArrowUpRight size={14} />
                </em>
              </a>
            </Glass>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ how it works */

function How() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 60%'] });
  const reduce = useReducedMotion();
  const fill = useTransform(scrollYProgress, [0, 1], [reduce ? 1 : 0, 1]);
  return (
    <section className="d-sec" id="how">
      <div className="d-wrap">
        <Head kicker="How it works" lines={['Three steps.', 'No drivers.']} glow={1} />
        <div className="d-how" ref={ref}>
          <div className="d-how-line" aria-hidden>
            <motion.i style={{ scaleX: fill }} />
          </div>
          {HOW_STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.12} className="d-how-step">
              <span className="d-how-num">0{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ plans, FAQ, CTA */

export function Plans() {
  return (
    <section className="d-sec" id="plans">
      <div className="d-wrap">
        <Head center kicker="Plans" lines={['Free to print.', 'Plus to go further.']} glow={1} lead="Everything on the phone is free and works offline. Plus adds your account: sync, print from anywhere and AI." />
        <div className="d-plans">
          <Glass className="d-plan">
            <small>Free</small>
            <div className="d-plan-price">
              <b>₹0</b>
              <span>forever</span>
            </div>
            <p>For printing at home and at the shop.</p>
            <ul>
              {FREE_POINTS.map((p) => (
                <li key={p}>
                  <Check size={16} /> {p}
                </li>
              ))}
            </ul>
            <a href={APP_HREF} className="d-btn d-btn-ghost d-btn-block">
              Get the app
            </a>
          </Glass>
          <Glass className="d-plan plus" delay={0.1}>
            <span className="d-plan-ring" aria-hidden />
            <small>
              Seznik Plus <Plus size={13} />
            </small>
            <div className="d-plan-price">
              <b>Everywhere.</b>
            </div>
            <p>Upgrade in the phone app: Me → Plan. The price is shown there.</p>
            <ul>
              {PLUS_POINTS.map((p) => (
                <li key={p}>
                  <Check size={16} /> {p}
                </li>
              ))}
            </ul>
            <a href={APP_HREF} className="d-btn d-btn-glow d-btn-block">
              Get Plus in the app <ArrowRight size={16} />
            </a>
          </Glass>
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="d-sec" id="faq">
      <div className="d-wrap d-faq">
        <Head kicker="FAQ" lines={['Questions,', 'answered.']} glow={1} lead={<>Still stuck? <a href="/support">Ask support</a>.</>} />
        <div className="d-faq-list">
          {FAQ.map((f, i) => (
            <Reveal key={f.q} delay={i * 0.04} blur={false} y={14} className={`d-faq-item ${open === i ? 'open' : ''}`}>
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                <span>{f.q}</span>
                <Plus size={18} />
              </button>
              <AnimatePresence initial={false}>
                {open === i ? (
                  <motion.div key="a" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="d-faq-a">
                    <p>{f.a}</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Cta({ lines = ['Your next page', 'is one tap away.'] }: { lines?: string[] }) {
  return (
    <section className="d-cta" id="cta">
      <Mesh variant="a" />
      <div className="d-spot small" aria-hidden />
      <div className="d-wrap">
        <Lines lines={lines} glow={1} className="d-h1 d-cta-h" />
        <Reveal delay={0.2} className="d-cta-row" blur={false}>
          <a href={APP_HREF} className="d-btn d-btn-glow">
            Get the app <ArrowRight size={17} />
          </a>
          <a href="/studio" className="d-btn d-btn-ghost">
            Open the Studio
          </a>
          <a href="/download" className="d-link">
            All downloads <ArrowUpRight size={15} />
          </a>
        </Reveal>
        <Reveal delay={0.3} className="d-cta-printer">
          <LitPrinter model="a4-lite" />
        </Reveal>
      </div>
    </section>
  );
}

export default function Home({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <>
      <Hero />
      <Marquee />
      <Printables />
      <Billing />
      <Story />
      <AiSection />
      <Printers onNavigate={onNavigate} />
      <Corners />
      <How />
      <Plans />
      <Faq />
      <Cta />
    </>
  );
}
