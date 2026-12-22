import {
  ArrowRight,
  BadgeIndianRupee,
  Bot,
  Check,
  Cloud,
  CloudOff,
  Download,
  FileDown,
  FileText,
  GraduationCap,
  Heart,
  IdCard,
  KeyRound,
  Laptop,
  Lock,
  Maximize2,
  Package,
  Palette,
  Printer,
  Receipt,
  RefreshCw,
  Scale,
  Send,
  Smartphone,
  Sparkles,
  Tag,
  Terminal,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { Nav } from './index';
import { CLOUD_POINTS, FAQ, FREE_POINTS, HOW_STEPS, KIDS_COUNT, LABEL_COUNT, PLUS_POINTS, STUDY_COUNT, AGREEMENT_COUNT, TOOL_COUNT } from './data';
import { CITIES, Count, EASE, Faq, Head, IndiaMap, Invoice, Item, MAP_H, MAP_W, Reveal, Stagger, Wire, cityXY, type CityId } from './parts';

export function HomePage({ go }: { go: Nav }) {
  return (
    <>
      <Hero go={go} />
      <Printables />
      <Anywhere />
      <CloudSync />
      <Assistant />
      <Mcp />
      <Billing />
      <Printers go={go} />
      <Beyond />
      <How />
      <Plans />
      <section className="v10-sec" id="faq">
        <div className="v10-wrap v10-faq-grid">
          <Head kicker="FAQ" title="Questions, answered." lead="Short answers about ink, accounts, printing from anywhere and the AI." />
          <Faq items={FAQ} />
        </div>
      </section>
      <FinalCta />
    </>
  );
}

/* ------------------------------------------------------------------ hero */

const PINS: { city: CityId; state: string; text: string; tone: 'sent' | 'queued' | 'done' }[] = [
  { city: 'delhi', state: 'Sent', text: 'GST bill from the website', tone: 'sent' },
  { city: 'pune', state: 'Queued', text: 'Waiting on the phone', tone: 'queued' },
  { city: 'bengaluru', state: 'Printed', text: 'Seznik A4 Lite · 1 page', tone: 'done' },
];

const LOG = [
  'website  → send_to_phone   INV/25-26/104',
  'cloud    → job queued      phone: Shop counter',
  'phone    → printing        A4 Lite · 216 mm',
  'printer  → done            1 page · no ink',
  'claude   → create_bill     via Seznik MCP',
  'phone    → printing        Resume, final',
];

function Hero({ go }: { go: Nav }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const mapY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const gridY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const [line, setLine] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setLine((n) => (n + 1) % LOG.length), 1800);
    return () => window.clearInterval(t);
  }, [reduce]);

  const words = ['Make', 'it', 'in', 'Delhi.'];
  return (
    <section ref={ref} className="v10-hero">
      <motion.div className="v10-hero-grid-bg" aria-hidden style={reduce ? undefined : { y: gridY }} />
      <span className="v10-glow g1" aria-hidden />
      <span className="v10-glow g2" aria-hidden />
      <div className="v10-wrap v10-hero-in">
        <div className="v10-hero-copy">
          <motion.span className="v10-kicker" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <i aria-hidden /> Print from anywhere · Plus
          </motion.span>
          <h1 className="v10-h1">
            <span className="v10-h1-line">
              {words.map((w, i) => (
                <motion.span
                  key={w}
                  className="v10-word"
                  initial={reduce ? false : { opacity: 0, y: '60%', filter: 'blur(10px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{ duration: 0.9, delay: 0.1 + i * 0.07, ease: EASE }}>
                  {w}
                </motion.span>
              ))}
            </span>
            <motion.span
              className="v10-h1-line v10-grad-text"
              initial={reduce ? false : { opacity: 0, y: 30, filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 1, delay: 0.45, ease: EASE }}>
              It prints in Bengaluru.
            </motion.span>
          </h1>
          <motion.p className="v10-lead" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.65, ease: EASE }}>
            Seznik A4 is a palm-size thermal printer with no ink, a phone app and a website, joined by your account. Make a bill on the web, on another phone or
            with your own AI, and the phone connected to your Seznik prints it.
          </motion.p>
          <motion.div className="v10-cta-row" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.8, ease: EASE }}>
            <a href="/download" className="v10-btn v10-btn-primary v10-btn-lg">
              <Download size={18} /> Get the app
            </a>
            <button type="button" className="v10-btn v10-btn-ghost v10-btn-lg" onClick={() => go('features')}>
              See the network <ArrowRight size={18} />
            </button>
          </motion.div>
          <motion.div className="v10-log" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 1.1 }} aria-hidden>
            <span className="v10-log-head">
              <i /> example job log
            </span>
            <div className="v10-log-lines">
              <AnimatePresence initial={false} mode="popLayout">
                {[0, 1, 2].map((k) => {
                  const idx = (line + k) % LOG.length;
                  return (
                    <motion.code
                      key={`${idx}-${line}`}
                      layout={!reduce}
                      initial={reduce ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: k === 2 ? 1 : 0.45 + k * 0.2, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.5, ease: EASE }}>
                      {LOG[idx]}
                    </motion.code>
                  );
                })}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

        <motion.div
          className="v10-hero-map"
          style={reduce ? undefined : { y: mapY }}
          initial={reduce ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.4, delay: 0.2, ease: EASE }}>
          <IndiaMap />
          {PINS.map((pin, i) => {
            const [x, y] = cityXY(pin.city);
            return (
              <div
                key={pin.city}
                className={`v10-pin-anchor v10-pin-${pin.city}`}
                style={{ left: `${(x / MAP_W) * 100}%`, top: `${(y / MAP_H) * 100}%` }}>
                <motion.div
                  className={`v10-pin is-${pin.tone}`}
                  initial={reduce ? false : { opacity: 0, scale: 0.8, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 1.2 + i * 0.9, ease: EASE }}>
                  <span className="v10-pin-state">
                    <i aria-hidden /> {pin.state} · {CITIES[pin.city].name}
                  </span>
                  <span className="v10-pin-text">{pin.text}</span>
                </motion.div>
              </div>
            );
          })}
        </motion.div>
      </div>

      <div className="v10-wrap">
        <Stagger className="v10-stats" gap={0.08}>
          {[
            { n: TOOL_COUNT, l: 'ready-made tools', suf: '' },
            { n: 3, l: 'AI providers you can connect', suf: '' },
            { n: 216, l: 'mm wide, full A4 pages', suf: '' },
            { n: 0, l: 'ink cartridges, ever', suf: '', from: 9 },
          ].map((s) => (
            <Item key={s.l} className="v10-stat">
              <b className="v10-mono">
                <Count to={s.n} from={s.from ?? 0} />
                {s.suf}
              </b>
              <span>{s.l}</span>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ what you can print */

const PRINTABLE_NODES: { icon: LucideIcon; t: string; s: string }[] = [
  { icon: Receipt, t: 'GST bills', s: 'invoices, estimates' },
  { icon: GraduationCap, t: 'Study sheets', s: `${STUDY_COUNT} sheets` },
  { icon: Sparkles, t: 'Kids worksheets', s: `${KIDS_COUNT} sheets` },
  { icon: Tag, t: 'Labels & stickers', s: `${LABEL_COUNT} sizes` },
  { icon: FileText, t: 'Resumes', s: 'clean, one page' },
  { icon: Scale, t: 'Rent agreements', s: `${AGREEMENT_COUNT} formats` },
  { icon: Package, t: 'Shipping labels', s: 'from your phone' },
  { icon: Heart, t: 'Marriage biodata', s: 'ready to share' },
  { icon: Maximize2, t: 'Big posters', s: '4, 9 or 16 sheets' },
  { icon: IdCard, t: 'Passport photos', s: 'ID on one page' },
  { icon: FileDown, t: 'PDFs from WhatsApp', s: 'print as is' },
  { icon: Palette, t: 'Your own designs', s: 'Canvas' },
];

function Printables() {
  return (
    <section className="v10-sec v10-printables" id="what">
      <div className="v10-wrap">
        <Head
          align="center"
          kicker="What you can print"
          title={
            <>
              Every page type. <span className="v10-grad-text">One network.</span>
            </>
          }
          lead={`${TOOL_COUNT} ready-made tools on the phone and the website. Fill a short form, watch the A4 page build itself, print it here or send it anywhere.`}
        />
        <Stagger className="v10-nodes" gap={0.04}>
          {PRINTABLE_NODES.map((n) => (
            <Item key={n.t} className="v10-node-card">
              <span className="v10-node-icon">
                <n.icon size={20} />
              </span>
              <span className="v10-node-text">
                <b>{n.t}</b>
                <small className="v10-mono">{n.s}</small>
              </span>
              <i className="v10-node-port" aria-hidden />
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ print from anywhere */

const HOPS: { icon: LucideIcon; t: string; b: string; tag: string }[] = [
  { icon: Laptop, t: 'Make it anywhere', b: 'Fill a bill, a resume or a Canvas design on the website, on a computer or on another phone.', tag: 'website · phone' },
  { icon: Cloud, t: 'Send to your phone', b: 'Tap Send to phone. The page goes through your Seznik account to the phone signed in to it.', tag: 'Seznik Cloud' },
  { icon: Smartphone, t: 'Phone picks it up', b: 'The Seznik A4 app shows the print job and keeps it in a queue until it can print.', tag: 'queue' },
  { icon: Printer, t: 'Seznik prints it', b: 'The app prints the page on the printer it is connected to. No ink, true A4.', tag: 'Bluetooth' },
];

function Anywhere() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 50%'] });
  const fill = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  return (
    <section className="v10-sec v10-anywhere" id="anywhere">
      <div className="v10-wrap">
        <div className="v10-split-head">
          <Head
            kicker="Print from anywhere"
            title={
              <>
                Your phone is the bridge. <span className="v10-grad-text">Everything else is the network.</span>
              </>
            }
          />
          <Reveal delay={0.1}>
            <p className="v10-lead">
              Anything you make on the website, or on another phone signed in to your account, can be sent to the phone connected to your Seznik, and it prints.
              Jobs wait in the queue if that phone is away.
            </p>
          </Reveal>
        </div>

        <div ref={ref} className="v10-pipe">
          <div className="v10-pipe-track" aria-hidden>
            <motion.span className="v10-pipe-fill" style={reduce ? { width: '100%' } : { width: fill }} />
            {!reduce ? <span className="v10-pipe-packet" /> : null}
          </div>
          <Stagger className="v10-pipe-steps" gap={0.12}>
            {HOPS.map((hop, i) => (
              <Item key={hop.t} className="v10-hop">
                <span className="v10-hop-node">
                  <hop.icon size={24} />
                  <span className="v10-hop-ring" aria-hidden />
                </span>
                <span className="v10-hop-n v10-mono">
                  0{i + 1} · {hop.tag}
                </span>
                <h3>{hop.t}</h3>
                <p>{hop.b}</p>
              </Item>
            ))}
          </Stagger>
        </div>

        <div className="v10-anywhere-foot">
          <Reveal className="v10-queue">
            <div className="v10-queue-head">
              <Smartphone size={16} /> Seznik A4 · print queue
              <span className="v10-live">
                <i /> live
              </span>
            </div>
            {[
              { t: 'GST bill #104', f: 'from the website', s: 'printing', p: 72 },
              { t: 'Resume, final', f: 'from another phone', s: 'next', p: 0 },
              { t: 'Shop labels', f: 'from Claude via MCP', s: 'queued', p: 0 },
            ].map((j, i) => (
              <div key={j.t} className="v10-job">
                <span className="v10-job-doc" aria-hidden>
                  <i />
                  <i />
                  <i />
                </span>
                <span className="v10-job-text">
                  <b>{j.t}</b>
                  <small>{j.f}</small>
                </span>
                <span className={`v10-job-state s-${j.s}`}>{j.s}</span>
                {i === 0 ? (
                  <span className="v10-job-bar" aria-hidden>
                    <motion.i initial={reduce ? false : { width: '8%' }} whileInView={{ width: `${j.p}%` }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 2.2, ease: EASE }} />
                  </span>
                ) : null}
              </div>
            ))}
          </Reveal>
          <Reveal className="v10-need" delay={0.1}>
            <KeyRound size={20} />
            <div>
              <b>What you need</b>
              <p>
                Seznik Cloud (part of Plus) signed in on both, and the Seznik A4 app open on the phone that is connected to the printer. Jobs sent while the
                phone is away wait in its queue.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ cloud sync */

const CLOUD_ICONS: LucideIcon[] = [RefreshCw, Cloud, Lock, CloudOff];

function CloudSync() {
  return (
    <section className="v10-sec v10-cloud" id="cloud">
      <div className="v10-wrap v10-split">
        <Reveal className="v10-net" y={40}>
          <svg className="v10-net-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <path d="M20 22 C 34 30, 40 44, 50 50" />
            <path d="M80 22 C 66 30, 60 44, 50 50" />
            <path d="M50 50 C 44 62, 30 70, 22 80" />
            <path d="M50 50 C 58 64, 70 72, 80 80" className="is-off" />
          </svg>
          <span className="v10-net-core">
            <span className="v10-net-orbit" aria-hidden />
            <Cloud size={30} />
            <b>Your Seznik account</b>
            <small className="v10-mono">synced · live</small>
          </span>
          {[
            { cls: 'n1', icon: Laptop, t: 'Website', s: 'bill saved' },
            { cls: 'n2', icon: Smartphone, t: 'Second phone', s: 'up to date' },
            { cls: 'n3', icon: Smartphone, t: 'Phone app', s: 'up to date' },
            { cls: 'n4', icon: CloudOff, t: 'This phone only', s: 'offline mode' },
          ].map((n) => (
            <span key={n.cls} className={`v10-net-node ${n.cls}`}>
              <n.icon size={20} />
              <span>
                <b>{n.t}</b>
                <small className="v10-mono">{n.s}</small>
              </span>
            </span>
          ))}
        </Reveal>
        <div>
          <Head
            kicker="Seznik Cloud · Plus"
            title={
              <>
                Your pages follow you. <span className="v10-grad-text">Phone, website, both.</span>
              </>
            }
            lead="Sign in only if you want to. With Seznik Plus, cloud sync keeps every phone and browser you use up to date, live."
          />
          <Stagger className="v10-points" gap={0.08}>
            {CLOUD_POINTS.map((p, i) => {
              const Icon = CLOUD_ICONS[i];
              return (
                <Item key={p.title} className="v10-point">
                  <span className="v10-point-icon">
                    <Icon size={18} />
                  </span>
                  <div>
                    <h3>{p.title}</h3>
                    <p>{p.body}</p>
                  </div>
                </Item>
              );
            })}
          </Stagger>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ AI assistant */

function Assistant() {
  const reduce = useReducedMotion();
  return (
    <section className="v10-sec v10-ai" id="ai">
      <span className="v10-glow g3" aria-hidden />
      <div className="v10-wrap">
        <Head
          align="center"
          kicker="AI assistant · your own key"
          title={
            <>
              Connect <span className="v10-grad-text">your AI</span>. Seznik does the paperwork.
            </>
          }
          lead="The Seznik assistant runs on your own Claude, Gemini or ChatGPT key. Ask in plain words: it makes and edits bills, finds customers and shows an A4 preview. Seznik has no AI key of its own."
        />
        <div className="v10-ai-map">
          <svg className="v10-ai-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <path d="M24 18 C 38 18, 38 50, 50 50" />
            <path d="M24 50 L 50 50" />
            <path d="M24 82 C 38 82, 38 50, 50 50" />
            <path d="M50 50 C 62 50, 62 50, 76 50" className="is-out" />
          </svg>
          <Stagger className="v10-ai-col v10-ai-in" gap={0.12}>
            {[
              { n: 'Claude', m: 'Anthropic key' },
              { n: 'Gemini', m: 'Google key' },
              { n: 'ChatGPT', m: 'OpenAI key' },
            ].map((p) => (
              <Item key={p.n} className="v10-provider">
                <span className="v10-provider-mark" aria-hidden>
                  {p.n[0]}
                </span>
                <span>
                  <b>{p.n}</b>
                  <small className="v10-mono">{p.m} · encrypted</small>
                </span>
                <i className="v10-provider-port" aria-hidden />
              </Item>
            ))}
          </Stagger>
          <Wire className="v10-only-phone" />
          <Reveal className="v10-ai-core" delay={0.15}>
            <span className="v10-core-rings" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <span className="v10-core-in">
              <Bot size={30} />
              <b>Seznik assistant</b>
              <small className="v10-mono">app + website</small>
            </span>
          </Reveal>
          <Wire className="v10-only-phone" />
          <Reveal className="v10-ai-col v10-ai-out" delay={0.3}>
            <div className="v10-chat">
              <motion.p
                className="v10-msg me"
                initial={reduce ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: 0.5, ease: EASE }}>
                Bill Bright Kids School for 20 notebooks at ₹45 and 30 gel pens at ₹10, 12% GST.
              </motion.p>
              <motion.div
                className="v10-msg bot"
                initial={reduce ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: 1.1, ease: EASE }}>
                <span className="v10-tool v10-mono">
                  <Check size={13} /> create_bill · INV/25-26/104
                </span>
                <div className="v10-bill-card">
                  <span className="v10-bill-thumb" aria-hidden>
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>
                    <b>₹1,881.60</b>
                    <small>A4 preview ready</small>
                  </span>
                  <span className="v10-btn v10-btn-primary v10-btn-xs">
                    <Printer size={13} /> Print
                  </span>
                </div>
              </motion.div>
            </div>
          </Reveal>
        </div>
        <Stagger className="v10-facts" gap={0.08}>
          {[
            { k: '200', v: 'assistant messages a month on Plus' },
            { k: 'AES-256', v: 'your key is stored encrypted, never shown back' },
            { k: '0', v: 'AI keys of Seznik’s own. It only uses yours' },
            { k: 'You', v: 'tap Print. The AI never prints by itself' },
          ].map((f) => (
            <Item key={f.k} className="v10-fact">
              <b className="v10-mono">{f.k}</b>
              <span>{f.v}</span>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ MCP */

const MCP_CMD = 'claude mcp add --transport http --scope user seznik https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp';

function Mcp() {
  const reduce = useReducedMotion();
  const [typed, setTyped] = useState(reduce ? MCP_CMD.length : 0);
  const ref = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (reduce || !ref.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setStarted(true), { threshold: 0.2 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [reduce]);
  useEffect(() => {
    if (!started || typed >= MCP_CMD.length) return;
    const t = window.setTimeout(() => setTyped((n) => Math.min(MCP_CMD.length, n + 3)), 22);
    return () => window.clearTimeout(t);
  }, [started, typed]);
  const done = typed >= MCP_CMD.length;
  return (
    <section className="v10-sec v10-mcp" id="mcp">
      <div className="v10-wrap v10-split">
        <div>
          <Head
            kicker="Seznik MCP connector"
            title={
              <>
                Or let your AI app <span className="v10-grad-text">drive the printer.</span>
              </>
            }
            lead="Connect Claude, ChatGPT, Cursor or Gemini CLI to your Seznik account with the Seznik MCP. Then just ask: they can make, find, edit and print your bills."
          />
          <Stagger className="v10-clients" gap={0.06}>
            {['Claude', 'ChatGPT', 'Cursor', 'Gemini CLI'].map((c) => (
              <Item key={c} className="v10-client">
                <i aria-hidden /> {c}
              </Item>
            ))}
          </Stagger>
          <Reveal delay={0.1}>
            <p className="v10-fine">
              Sign-in is OAuth: you approve on a Seznik page in your browser. Needs a Seznik account on the Plus plan.{' '}
              <a href="/mcp.md" className="v10-link">
                Setup guide <ArrowRight size={14} />
              </a>
            </p>
          </Reveal>
        </div>
        <div ref={ref}>
          <Reveal className="v10-term" y={40}>
            <div className="v10-term-bar">
              <i />
              <i />
              <i />
              <span className="v10-mono">
                <Terminal size={13} /> terminal
              </span>
            </div>
            <pre className="v10-mono">
              <span className="v10-term-prompt">$ </span>
              {MCP_CMD.slice(0, typed)}
              {!done ? <span className="v10-caret" /> : null}
              {done ? (
                <>
                  {'\n'}
                  <span className="v10-term-ok">✓ Added HTTP MCP server seznik</span>
                  {'\n\n'}
                  <span className="v10-term-dim">{'> '}</span>Make a bill for Priya Nair, 2 hours of tuition at ₹600, and print it.
                  {'\n'}
                  <span className="v10-term-tool">⏺ seznik · create_bill</span>
                  <span className="v10-term-dim"> → INV/25-26/105</span>
                  {'\n'}
                  <span className="v10-term-tool">⏺ seznik · print</span>
                  <span className="v10-term-dim"> → sent to your phone</span>
                  {'\n'}
                  <span className="v10-term-ok">✓ Printing on Seznik A4 Lite</span>
                  <span className="v10-caret" />
                </>
              ) : null}
            </pre>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ billing */

function Billing() {
  const reduce = useReducedMotion();
  const json = [
    ['"customer"', '"Bright Kids School"'],
    ['"items"', '[ notebooks × 20 @ ₹45, pens × 30 @ ₹10, … ]'],
    ['"gst"', '"12% · CGST + SGST"'],
    ['"gstin"', '"07ABCDE1234F1Z5"'],
    ['"total"', '"₹1,881.60"'],
  ];
  return (
    <section className="v10-sec v10-billing" id="billing">
      <div className="v10-wrap">
        <Head
          align="center"
          kicker="Billing & GST"
          title={
            <>
              Fill the form. <span className="v10-grad-text">The bill does the maths.</span>
            </>
          }
          lead={`GST bills and estimates with CGST, SGST and totals, ${AGREEMENT_COUNT} agreement and letter formats, rent receipts, salary slips and certificates. Plus a shop kit with price tags and a UPI QR standee.`}
        />
        <div className="v10-bill-flow">
          <Reveal className="v10-json" y={30}>
            <span className="v10-json-head v10-mono">bill.form</span>
            <code className="v10-mono">
              {'{'}
              {json.map(([k, v], i) => (
                <motion.span
                  key={k}
                  className="v10-json-row"
                  initial={reduce ? false : { opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.5, delay: 0.2 + i * 0.12, ease: EASE }}>
                  <i>{k}</i>: <em>{v}</em>
                  {i < json.length - 1 ? ',' : ''}
                </motion.span>
              ))}
              {'}'}
            </code>
          </Reveal>
          <div className="v10-bill-arrow" aria-hidden>
            <span />
            <BadgeIndianRupee size={22} />
          </div>
          <Reveal className="v10-bill-a4" delay={0.2} y={30}>
            <Invoice />
          </Reveal>
        </div>
        <Reveal className="v10-center">
          <a href="/bills" className="v10-btn v10-btn-ghost v10-btn-lg">
            <Receipt size={18} /> Make a GST bill
          </a>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ printers */

function Printers({ go }: { go: Nav }) {
  return (
    <section className="v10-sec v10-endpoints" id="printers">
      <div className="v10-wrap">
        <Head
          kicker="The endpoints"
          title={
            <>
              Two A4 printers. <span className="v10-grad-text">One app.</span>
            </>
          }
          lead="Where the network ends and the paper begins. The app recognises your printer when it connects and sets the page width for it."
        />
        <Stagger className="v10-ep-grid" gap={0.12}>
          {[
            { model: 'a4-lite', name: 'Seznik A4 Lite', fam: 'A80 family', id: 'EP-01' },
            { model: 'a4-hd', name: 'Seznik A4 HD', fam: 'TEJ / Y50 family', id: 'EP-02' },
          ].map((p) => (
            <Item key={p.model} className="v10-ep">
              <div className="v10-ep-photo">
                <span className="v10-ep-scan" aria-hidden />
                <img src={`/printers/${p.model}.webp`} alt={p.name} />
              </div>
              <div className="v10-ep-meta">
                <span className="v10-mono v10-ep-id">
                  <i /> {p.id} · online
                </span>
                <h3>{p.name}</h3>
                <dl className="v10-readout v10-mono">
                  <div>
                    <dt>family</dt>
                    <dd>{p.fam}</dd>
                  </div>
                  <div>
                    <dt>paper</dt>
                    <dd>216 mm A4</dd>
                  </div>
                  <div>
                    <dt>dots</dt>
                    <dd>8/mm ≈ 200 dpi</dd>
                  </div>
                  <div>
                    <dt>link</dt>
                    <dd>Bluetooth</dd>
                  </div>
                </dl>
              </div>
            </Item>
          ))}
        </Stagger>
        <Reveal className="v10-center">
          <button type="button" className="v10-btn v10-btn-ghost v10-btn-lg" onClick={() => go('printers')}>
            Compare the printers <ArrowRight size={18} />
          </button>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ beyond business */

function Beyond() {
  return (
    <section className="v10-sec v10-beyond" id="kids">
      <div className="v10-wrap">
        <Head
          align="center"
          kicker="Kids · Study · Labels · Canvas"
          title={
            <>
              Not just bills. <span className="v10-grad-text">The whole household.</span>
            </>
          }
          lead="Tracing sheets for the little one, exam papers for the big one, stickers for every notebook and your own designs."
        />
        <Stagger className="v10-beyond-grid" gap={0.1}>
          {[
            { n: KIDS_COUNT, t: 'Kids corner', b: 'Alphabet and number tracing, mazes, dot to dot, colouring, star charts and party kits.', href: '/kids', art: 'kids' },
            { n: STUDY_COUNT, t: 'Study sheets', b: 'Maths drills, times tables, OMR sheets, Cornell notes, planners and ruled or graph paper.', href: '/study', art: 'study' },
            { n: LABEL_COUNT, t: 'Label sizes', b: 'Name stickers, round labels, serial numbers and barcodes, on A4 sheets or a label printer.', href: '/labels', art: 'labels' },
            { n: 1, t: 'Blank Canvas', b: 'Drag in text, photos, shapes, QR codes and barcodes. Snap, rotate and print true to size.', href: '/canvas', art: 'canvas' },
          ].map((c) => (
            <Item key={c.t} className={`v10-beyond-card art-${c.art}`}>
              <div className="v10-beyond-art" aria-hidden>
                {c.art === 'kids' ? (
                  <span className="v10-trace">
                    <b>Aa</b>
                    <i>Aa</i>
                    <i>Aa</i>
                    <i>Aa</i>
                  </span>
                ) : null}
                {c.art === 'study' ? (
                  <span className="v10-tt v10-mono">
                    {[1, 2, 3, 4, 5, 6].map((k) => (
                      <span key={k}>
                        7×{k}={k % 3 ? 7 * k : '__'}
                      </span>
                    ))}
                  </span>
                ) : null}
                {c.art === 'labels' ? (
                  <span className="v10-stickers">
                    {['Aarav', 'Diya', 'Kabir', 'Meera'].map((n) => (
                      <span key={n}>{n}</span>
                    ))}
                  </span>
                ) : null}
                {c.art === 'canvas' ? (
                  <span className="v10-cv">
                    <span className="v10-cv-box" />
                    <span className="v10-cv-circle" />
                    <span className="v10-cv-qr" />
                  </span>
                ) : null}
              </div>
              <b className="v10-beyond-n v10-mono">{c.art === 'canvas' ? '∞' : <Count to={c.n} />}</b>
              <h3>{c.t}</h3>
              <p>{c.b}</p>
              <a href={c.href} className="v10-link">
                Open <ArrowRight size={14} />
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
  const icons: LucideIcon[] = [Smartphone, FileText, Send];
  return (
    <section className="v10-sec v10-how" id="how">
      <div className="v10-wrap">
        <Head
          kicker="How it works"
          title={
            <>
              Three steps. <span className="v10-grad-text">No drivers, no ink.</span>
            </>
          }
        />
        <Stagger className="v10-how-grid" gap={0.14}>
          {HOW_STEPS.map((s, i) => {
            const Icon = icons[i];
            return (
              <Item key={s.title} className="v10-how-step">
                <span className="v10-how-top">
                  <span className="v10-how-icon">
                    <Icon size={20} />
                  </span>
                  <span className="v10-mono v10-how-n">step 0{i + 1}</span>
                </span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </Item>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ plans */

function Plans() {
  return (
    <section className="v10-sec v10-plans" id="plans">
      <div className="v10-wrap">
        <Head
          align="center"
          kicker="Plans"
          title={
            <>
              Printing is free. <span className="v10-grad-text">The network is Plus.</span>
            </>
          }
          lead="Your printer never needs a subscription. Plus adds the cloud, printing from anywhere and your own AI."
        />
        <Stagger className="v10-plan-grid" gap={0.12}>
          <Item className="v10-plan">
            <span className="v10-mono v10-plan-tag">
              <i className="off" /> local node
            </span>
            <h3>Free</h3>
            <b className="v10-plan-price">₹0</b>
            <p>For everyone with a Seznik printer. Works fully on your phone, offline.</p>
            <ul>
              {FREE_POINTS.map((t) => (
                <li key={t}>
                  <Check size={16} /> {t}
                </li>
              ))}
            </ul>
            <a href="/download" className="v10-btn v10-btn-ghost v10-btn-block">
              Get the app
            </a>
          </Item>
          <Item className="v10-plan plus">
            <span className="v10-plan-border" aria-hidden />
            <span className="v10-mono v10-plan-tag">
              <i /> networked · coming soon
            </span>
            <h3>Plus</h3>
            <b className="v10-plan-price">Price soon</b>
            <p>For shops and people who work on more than one device.</p>
            <ul>
              {PLUS_POINTS.map((t) => (
                <li key={t}>
                  <Check size={16} /> {t}
                </li>
              ))}
            </ul>
            <a href="/auth/sign-up" className="v10-btn v10-btn-primary v10-btn-block">
              Create an account
            </a>
          </Item>
        </Stagger>
        <Reveal>
          <p className="v10-fine v10-center-text">If a plan ends, your data stays yours: you can still open, export and print everything on your phone.</p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ CTA */

function FinalCta() {
  return (
    <section className="v10-sec v10-final">
      <div className="v10-wrap">
        <Reveal className="v10-final-card" y={40}>
          <div className="v10-final-map" aria-hidden>
            <IndiaMap labels={false} dense />
          </div>
          <div className="v10-final-copy">
            <span className="v10-kicker">
              <i aria-hidden /> ready when you are
            </span>
            <h2 className="v10-h2">Put your printer on the network.</h2>
            <p className="v10-lead">Get the phone app to print on your Seznik, or open the Studio in your browser and send the page to your phone.</p>
            <div className="v10-cta-row">
              <a href="/download" className="v10-btn v10-btn-primary v10-btn-lg">
                <Download size={18} /> Get the app
              </a>
              <a href="/studio" className="v10-btn v10-btn-ghost v10-btn-lg">
                Open Studio <ArrowRight size={18} />
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
