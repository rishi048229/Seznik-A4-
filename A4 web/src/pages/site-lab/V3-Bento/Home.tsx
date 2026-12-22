import {
  ArrowRight,
  BatteryFull,
  Bluetooth,
  Check,
  Cloud,
  CloudOff,
  Download,
  Flame,
  GraduationCap,
  Hand,
  KeyRound,
  Lock,
  MessageSquareText,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef, useState } from 'react';

import type { SitePage } from '../types';
import {
  AI_POINTS,
  ANYWHERE_STEPS,
  APP_HREF,
  BILLING_POINTS,
  CLOUD_POINTS,
  COUNTS,
  FAQ,
  FREE_POINTS,
  HOW_STEPS,
  MCP_POINTS,
  NO_INK,
  PLUS_POINTS,
  PRINTABLES,
} from './content';
import {
  AiChatDemo,
  AnywhereDemo,
  BillDemo,
  CanvasDemo,
  Card,
  Doc,
  EASE,
  LabelsDemo,
  McpDemo,
  PrinterShot,
  Reveal,
  SectionHead,
  SyncDemo,
  TraceDemo,
  useLoop,
  useWide,
} from './kit';

const NO_INK_ICONS: LucideIcon[] = [Flame, Hand, BatteryFull, Bluetooth];
const CLOUD_ICONS: LucideIcon[] = [RefreshCw, Cloud, Lock, CloudOff];

export function Home({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <>
      <Hero />
      <Printables />
      <Billing />
      <CloudSync />
      <Anywhere />
      <AiSection />
      <PrintersTeaser onNavigate={onNavigate} />
      <Corners />
      <How />
      <Plans />
      <Faq />
      <CtaCard />
    </>
  );
}

/* ------------------------------------------------------------------ hero */

function Hero() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const printerY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const wide = useWide();
  const words = ['Print', 'A4', 'from', 'your', 'phone.', 'Or', 'from', 'anywhere.'];
  return (
    <section ref={ref} className="b-sec b-hero">
      <div className="b-wrap b-grid">
        <motion.div
          className="b-card b-hero-main c-7 r-2"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}>
          <span className="b-pill">
            <Sparkles size={14} /> New · an AI assistant on your own AI
          </span>
          <h1 className="b-h1">
            {words.map((w, i) => (
              <motion.span
                key={i}
                className={w === 'anywhere.' ? 'hl' : ''}
                initial={reduce ? false : { opacity: 0, y: '0.5em', filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.7, delay: 0.15 + i * 0.06, ease: EASE }}>
                {w}
              </motion.span>
            ))}
          </h1>
          <motion.p className="b-lead" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.7 }}>
            A palm-size thermal printer, no ink, and {COUNTS.tools} ready-made tools. Make a bill, resume or design on your phone or on the
            website, then print it on your Seznik.
          </motion.p>
          <motion.div className="b-row" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.85 }}>
            <a href={APP_HREF} className="b-btn b-btn-green b-btn-lg">
              <Download size={18} /> Download the app
            </a>
            <a href="/studio" className="b-btn b-btn-ghost b-btn-lg">
              Open Studio <ArrowRight size={18} />
            </a>
          </motion.div>
          <ul className="b-ticks">
            {['Printing is free', 'Works offline', 'Optional cloud sync'].map((t, i) => (
              <motion.li key={t} initial={reduce ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1 + i * 0.08 }}>
                <Check size={15} /> {t}
              </motion.li>
            ))}
          </ul>
        </motion.div>

        <motion.div
          className="b-card b-hero-stage c-5 r-2"
          initial={reduce ? false : { opacity: 0, y: 30, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.2, ease: EASE }}>
          <div className="b-hero-stage-top">
            <span className="b-chip">Seznik A4 Lite</span>
            <span className="b-chip b-chip-live">
              <i /> Printing
            </span>
          </div>
          <motion.div className="b-hero-printer" style={reduce || !wide ? undefined : { y: printerY }}>
            <PrinterShot model="a4-lite" feed="invoice" depth={3.4} />
          </motion.div>
          <motion.div
            className="b-hero-toast"
            initial={reduce ? false : { opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 1.2, ease: EASE }}
            aria-hidden>
            <span className="b-hero-toast-ico">
              <Check size={16} />
            </span>
            <div>
              <b>Bill #104 sent from the website</b>
              <small>Printing on your phone’s Seznik · ₹1,344</small>
            </div>
          </motion.div>
          <div className="b-hero-floor" aria-hidden />
        </motion.div>

        {[
          { big: String(COUNTS.tools), small: 'ready-made tools', tone: '' },
          { big: '0', small: 'ink cartridges, ever', tone: 'mint' },
          { big: '216 mm', small: 'full A4 width', tone: '' },
          { big: 'Offline', small: 'the basics need no internet', tone: 'warm' },
        ].map((s, i) => (
          <motion.div
            key={s.small}
            className={`b-card b-stat c-3 ${s.tone}`}
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5 + i * 0.08, ease: EASE }}>
            <b>{s.big}</b>
            <span>{s.small}</span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ what you can print */

function Printables() {
  const docs = PRINTABLES.filter((p) => p.kind !== 'canvas');
  return (
    <section className="b-sec" id="print">
      <div className="b-wrap">
        <SectionHead
          num="01"
          kicker="What you can print"
          title={
            <>
              The paperwork of a whole week, <em>on one printer.</em>
            </>
          }
          lead="Fill a short form and watch the A4 page build itself. Every page prints sharp and black, with heat instead of ink."
        />
        <div className="b-grid">
          <Card className="c-6 b-print-sum">
            <span className="b-big">{PRINTABLES.length}</span>
            <h3 className="b-h3">kinds of pages, and your own designs.</h3>
            <p className="b-muted">GST bills to kids worksheets. Print it, save a PDF, or send it to your phone.</p>
            <div className="b-print-fan" aria-hidden>
              <Doc kind="agreement" />
              <Doc kind="invoice" />
              <Doc kind="resume" />
            </div>
          </Card>
          {docs.map((p, i) => (
            <Card key={p.label} className="c-3 b-doc-card" delay={(i % 4) * 0.06}>
              <div className="b-doc-stage">
                <Doc kind={p.kind} />
              </div>
              <div className="b-doc-meta">
                <b>{p.label}</b>
                <small>{p.note}</small>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ billing */

function TaxChips() {
  const { ref, step } = useLoop(2, 2200);
  return (
    <div ref={ref} className="b-tax" aria-hidden>
      <span className={step === 0 ? 'on' : ''}>
        Same state <b>CGST + SGST</b>
      </span>
      <span className={step === 1 ? 'on' : ''}>
        Other state <b>IGST</b>
      </span>
    </div>
  );
}

function Standee() {
  return (
    <div className="b-standee" aria-hidden>
      <div className="b-standee-card">
        <small>Scan & pay</small>
        <i className="b-standee-qr" />
        <b>Sharma General Store</b>
      </div>
    </div>
  );
}

function Signature() {
  const reduce = useReducedMotion();
  return (
    <svg className="b-sign" viewBox="0 0 200 70" aria-hidden>
      <motion.path
        d="M8 48 C 22 10, 36 10, 34 44 S 56 64, 66 30 S 84 18, 88 46 C 92 60, 110 30, 120 36 S 140 56, 150 30 C 156 18, 170 26, 192 40"
        initial={reduce ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 1.6, ease: 'easeInOut', delay: 0.2 }}
      />
      <line x1="6" y1="62" x2="194" y2="62" />
    </svg>
  );
}

function Billing() {
  return (
    <section className="b-sec" id="billing">
      <div className="b-wrap">
        <SectionHead
          num="02"
          kicker="Billing & GST"
          title={
            <>
              A GST bill, <em>filled in seconds.</em>
            </>
          }
          lead="Pick a customer, add items, and the tax works itself out. Print it on the counter or send the PDF on WhatsApp."
        />
        <div className="b-grid">
          <Card className="c-7 r-2 b-bill-card" tilt={3}>
            <div className="b-card-label">
              <span className="b-dot" /> Live · GST bill
            </div>
            <BillDemo />
          </Card>
          <Card className="c-5" delay={0.06}>
            <h3 className="b-h3">{BILLING_POINTS[0].title}</h3>
            <p className="b-muted">{BILLING_POINTS[0].body}</p>
            <TaxChips />
          </Card>
          <Card className="c-5 b-split" delay={0.12}>
            <div>
              <h3 className="b-h3">{BILLING_POINTS[1].title}</h3>
              <p className="b-muted">{BILLING_POINTS[1].body}</p>
            </div>
            <Standee />
          </Card>
          <Card className="c-4 warm">
            <h3 className="b-h3">{BILLING_POINTS[2].title}</h3>
            <p className="b-muted">{BILLING_POINTS[2].body}</p>
            <div className="b-tags-row">
              {['Rent receipt', 'Salary slip', 'Certificate', 'Visiting card'].map((t) => (
                <span key={t} className="b-chip">
                  {t}
                </span>
              ))}
            </div>
          </Card>
          <Card className="c-4" delay={0.06}>
            <span className="b-big sm">{COUNTS.agreements}</span>
            <h3 className="b-h3">agreement and letter formats</h3>
            <p className="b-muted">Rent agreements, affidavits, NOCs, vehicle sale and leave letters, ready to sign.</p>
          </Card>
          <Card className="c-4" delay={0.12}>
            <h3 className="b-h3">Sign with your finger</h3>
            <p className="b-muted">On bills, receipts and agreements, in the phone app.</p>
            <Signature />
          </Card>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ cloud */

function ModeToggle() {
  const { ref, step } = useLoop(2, 2000);
  return (
    <div ref={ref} className="b-toggle" aria-hidden>
      <span className={step === 0 ? 'on' : ''}>This phone only</span>
      <span className={step === 1 ? 'on' : ''}>Cloud sync</span>
      <motion.i className="b-toggle-knob" animate={{ x: step === 0 ? '0%' : '100%' }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} />
    </div>
  );
}

function CloudSync() {
  return (
    <section className="b-sec b-sec-tint" id="cloud">
      <div className="b-wrap">
        <SectionHead
          num="03"
          kicker="Cloud sync · Plus"
          title={
            <>
              Your pages follow you. <em>Phone, website, both.</em>
            </>
          }
          lead="Sign in only if you want to. With Seznik Plus, cloud sync keeps every phone and browser you use up to date, live."
        />
        <div className="b-grid">
          <Card className="c-8 r-2 b-sync-card" tilt={3}>
            <SyncDemo />
          </Card>
          {CLOUD_POINTS.slice(0, 2).map((p, i) => {
            const Icon = CLOUD_ICONS[i];
            return (
              <Card key={p.title} className="c-4" delay={i * 0.06}>
                <span className="b-ico">
                  <Icon size={20} />
                </span>
                <h3 className="b-h3">{p.title}</h3>
                <p className="b-muted">{p.body}</p>
              </Card>
            );
          })}
          <Card className="c-6">
            <span className="b-ico">
              <Lock size={20} />
            </span>
            <h3 className="b-h3">{CLOUD_POINTS[2].title}</h3>
            <p className="b-muted">{CLOUD_POINTS[2].body}</p>
          </Card>
          <Card className="c-6 b-split" delay={0.06}>
            <div>
              <h3 className="b-h3">{CLOUD_POINTS[3].title}</h3>
              <p className="b-muted">{CLOUD_POINTS[3].body}</p>
            </div>
            <ModeToggle />
          </Card>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ print from anywhere */

function Anywhere() {
  return (
    <section className="b-sec" id="anywhere">
      <div className="b-wrap">
        <SectionHead
          num="04"
          kicker="Print from anywhere · Plus"
          title={
            <>
              Make it on the web. <em>Print it at the shop.</em>
            </>
          }
          lead="Your phone is the bridge to the printer. Anything you make on the website, or on another phone signed in to your account, can be sent to it and printed."
        />
        <div className="b-grid">
          <Card className="c-12 b-any-card" tilt={2}>
            <AnywhereDemo />
          </Card>
          {ANYWHERE_STEPS.map((s, i) => (
            <Card key={s.title} className="c-3 b-step" delay={i * 0.07}>
              <span className="b-step-n">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="b-h3">{s.title}</h3>
              <p className="b-muted">{s.body}</p>
            </Card>
          ))}
          <Card className="c-12 b-note" tilt={0}>
            <ShieldCheck size={20} />
            <p>
              <b>What you need:</b> Seznik Plus signed in on both, and the Seznik A4 app open on the phone that is connected to the printer. Jobs sent
              while the phone is away wait in its queue.
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ AI + MCP */

function AiSection() {
  return (
    <section className="b-sec b-sec-ai" id="ai">
      <div className="b-wrap">
        <SectionHead
          num="05"
          kicker="AI assistant & MCP · Plus"
          title={
            <>
              Bring your own AI. <em>It makes the bill.</em>
            </>
          }
          lead="Chat in plain words and the assistant makes and edits your GST bills. It runs on your own Claude, Gemini or ChatGPT, and the Seznik MCP lets the AI apps you already use do the same."
        />
        <div className="b-grid">
          <Card className="c-7 r-2 b-chat-card" tilt={3}>
            <AiChatDemo />
          </Card>
          <Card className="c-5 b-ai-own" delay={0.06}>
            <span className="b-ico violet">
              <KeyRound size={20} />
            </span>
            <h3 className="b-h3">{AI_POINTS[0].title}</h3>
            <p className="b-muted">{AI_POINTS[0].body}</p>
            <div className="b-marks" aria-label="Works with Claude, Gemini and ChatGPT">
              {['Claude', 'Gemini', 'ChatGPT'].map((m) => (
                <span key={m}>
                  <i />
                  {m}
                </span>
              ))}
            </div>
          </Card>
          <Card className="c-5 b-ai-quota" delay={0.12}>
            <div>
              <span className="b-big sm">200</span>
              <h3 className="b-h3">messages a month</h3>
              <p className="b-muted">{AI_POINTS[1].body}</p>
            </div>
            <div className="b-meter" aria-hidden>
              <motion.i initial={{ width: '8%' }} whileInView={{ width: '62%' }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 1.6, ease: EASE }} />
            </div>
          </Card>
          <Card className="c-5 b-mcp-steps">
            <span className="b-chip">Seznik MCP</span>
            <h3 className="b-h3">Your AI app, connected to your printer.</h3>
            <ol>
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
          </Card>
          <Card className="c-7 b-mcp-card" delay={0.08}>
            <McpDemo />
            <p className="b-muted b-mcp-foot">{AI_POINTS[2].body}</p>
          </Card>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ printers */

function PrintersTeaser({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <section className="b-sec" id="printers">
      <div className="b-wrap">
        <SectionHead
          num="06"
          kicker="The printers"
          title={
            <>
              Two A4 printers. <em>One app.</em>
            </>
          }
          lead="The app recognises your printer when it connects and sets the page width for it."
        />
        <div className="b-grid">
          <Card className="c-6 b-pcard dark">
            <div className="b-pcard-art">
              <PrinterShot model="a4-lite" />
            </div>
            <span className="b-chip">A80 family · Dark</span>
            <h3 className="b-h3 lg">Seznik A4 Lite</h3>
            <p>Slim and dark, for a shop counter or a bag.</p>
            <ul className="b-checks">
              <li>
                <Check size={15} /> Full A4 width, 216 mm paper
              </li>
              <li>
                <Check size={15} /> 8 dots per mm (about 200 dpi)
              </li>
              <li>
                <Check size={15} /> Bluetooth to the app and computers
              </li>
            </ul>
          </Card>
          <Card className="c-6 b-pcard" delay={0.08}>
            <div className="b-pcard-art">
              <PrinterShot model="a4-hd" />
            </div>
            <span className="b-chip">TEJ / Y50 family · White</span>
            <h3 className="b-h3 lg">Seznik A4 HD</h3>
            <p>The same full-width A4 pages, in white for a desk at home or the office.</p>
            <ul className="b-checks">
              <li>
                <Check size={15} /> Full A4 width, 216 mm paper
              </li>
              <li>
                <Check size={15} /> 8 dots per mm (about 200 dpi)
              </li>
              <li>
                <Check size={15} /> Bluetooth to the app and computers
              </li>
            </ul>
          </Card>
          <Card className="c-12 b-noink" tilt={0}>
            {NO_INK.map((n, i) => {
              const Icon = NO_INK_ICONS[i];
              return (
                <div key={n.title}>
                  <span className="b-ico">
                    <Icon size={18} />
                  </span>
                  <b>{n.title}</b>
                  <p>{n.body}</p>
                </div>
              );
            })}
          </Card>
        </div>
        <Reveal className="b-center">
          <button type="button" className="b-btn b-btn-ghost b-btn-lg" onClick={() => onNavigate('printers')}>
            Compare printers <ArrowRight size={18} />
          </button>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ kids, study, labels, canvas */

function Corners() {
  return (
    <section className="b-sec" id="more">
      <div className="b-wrap">
        <SectionHead
          num="07"
          kicker="Kids, study, labels & canvas"
          title={
            <>
              For homework, <em>stickers and your own designs.</em>
            </>
          }
          lead="Ready sheets for school and play, labels for the shop, and a blank A4 page when you want to design it yourself."
        />
        <div className="b-grid">
          <Card className="c-6 r-2 b-canvas-card">
            <span className="b-chip b-chip-green">Canvas · New</span>
            <h3 className="b-h3 lg">Design anything on A4, labels or cards.</h3>
            <p className="b-muted">Drag in text, photos, shapes, QR codes and barcodes. Snap, rotate, undo, and print it true to size.</p>
            <CanvasDemo />
          </Card>
          <Card className="c-6 b-kids" delay={0.06}>
            <div>
              <span className="b-chip">Kids corner</span>
              <h3 className="b-h3">
                <span className="b-num">{COUNTS.kids}</span> sheets for little hands
              </h3>
              <p className="b-muted">Tracing, puzzles, colouring, charts, crafts and routines.</p>
            </div>
            <TraceDemo />
          </Card>
          <Card className="c-3 b-study" delay={0.1}>
            <GraduationCap size={22} />
            <h3 className="b-h3">
              <span className="b-num">{COUNTS.study}</span> study sheets
            </h3>
            <p className="b-muted">Worksheets, exam papers, planners and {COUNTS.paper} kinds of ruled and graph paper.</p>
            <div className="b-ruled" aria-hidden>
              {Array.from({ length: 6 }, (_, k) => (
                <i key={k} />
              ))}
            </div>
          </Card>
          <Card className="c-3 b-labels" delay={0.14}>
            <Tag size={22} />
            <h3 className="b-h3">
              <span className="b-num">{COUNTS.labels}</span> label sizes
            </h3>
            <p className="b-muted">Sticker sheets, round labels, serial numbers and barcodes.</p>
            <LabelsDemo />
          </Card>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ how it works */

function How() {
  const reduce = useReducedMotion();
  return (
    <section className="b-sec b-sec-tint" id="how">
      <div className="b-wrap">
        <SectionHead
          num="08"
          kicker="How it works"
          title={
            <>
              From your screen to paper <em>in three taps.</em>
            </>
          }
        />
        <div className="b-grid">
          {HOW_STEPS.map((s, i) => (
            <Card key={s.title} className="c-4 b-how" delay={i * 0.1}>
              <div className={`b-how-art art-${i}`} aria-hidden>
                {i === 0 ? (
                  <>
                    {[0, 1, 2].map((k) => (
                      <motion.i
                        key={k}
                        className="ring"
                        animate={reduce ? undefined : { scale: [0.6, 1.6], opacity: [0.7, 0] }}
                        transition={{ duration: 2.4, repeat: Infinity, delay: k * 0.8, ease: 'easeOut' }}
                      />
                    ))}
                    <span className="core">
                      <Bluetooth size={22} />
                    </span>
                  </>
                ) : null}
                {i === 1 ? (
                  <div className="b-how-form">
                    <div className="f">
                      <i />
                      <i />
                      <i />
                    </div>
                    <ArrowRight size={16} />
                    <Doc kind="resume" />
                  </div>
                ) : null}
                {i === 2 ? (
                  <div className="b-how-print">
                    <PrinterShot model="a4-hd" feed="worksheet" depth={1.6} />
                  </div>
                ) : null}
              </div>
              <span className="b-step-n">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="b-h3">{s.title}</h3>
              <p className="b-muted">{s.body}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ plans */

export function Plans() {
  return (
    <section className="b-sec" id="plans">
      <div className="b-wrap">
        <SectionHead
          num="09"
          kicker="Plans"
          title={
            <>
              Printing is free. <em>The cloud and AI are Plus.</em>
            </>
          }
          lead="Your printer never needs a subscription. Plus adds the cloud and the AI features when you want your pages everywhere."
        />
        <div className="b-grid">
          <Card className="c-5 b-plan" tilt={3}>
            <span className="b-plan-name">Free</span>
            <span className="b-plan-price">₹0</span>
            <p className="b-muted">For everyone with a Seznik printer.</p>
            <ul className="b-checks">
              {FREE_POINTS.map((p) => (
                <li key={p}>
                  <Check size={15} /> {p}
                </li>
              ))}
            </ul>
            <a href={APP_HREF} className="b-btn b-btn-ghost b-btn-block">
              Get the app
            </a>
          </Card>
          <Card className="c-7 b-plan plus" delay={0.08} tilt={3}>
            <span className="b-plan-name">
              Plus <span className="b-chip b-chip-warm">Phone + web + AI</span>
            </span>
            <span className="b-plan-price">Everywhere.</span>
            <p>For shops and people who work on more than one device.</p>
            <ul className="b-checks two">
              {PLUS_POINTS.map((p) => (
                <li key={p}>
                  <Check size={15} /> {p}
                </li>
              ))}
            </ul>
            <a href="/login" className="b-btn b-btn-light b-btn-block">
              Create an account
            </a>
            <small className="b-plan-note">Upgrade in the phone app: Me → Plan. Price shown there.</small>
          </Card>
        </div>
        <Reveal>
          <p className="b-fine b-center">If a plan ends, your data stays yours: you can still open, export and print everything on your phone.</p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ FAQ */

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  return (
    <section className="b-sec" id="faq">
      <div className="b-wrap b-grid">
        <Card className="c-4 b-faq-intro" tilt={0}>
          <span className="b-kicker">
            <b>10</b> Questions
          </span>
          <h2 className="b-h2">Good to know.</h2>
          <p className="b-muted">Still stuck? Our team answers on WhatsApp.</p>
          <a href="/support" className="b-btn b-btn-ghost">
            Support <ArrowRight size={16} />
          </a>
        </Card>
        <Card className="c-8 b-faq" tilt={0} delay={0.06}>
          {FAQ.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className={`b-faq-item ${isOpen ? 'open' : ''}`}>
                <button type="button" aria-expanded={isOpen} aria-controls={`v3-faq-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                  <span>{item.q}</span>
                  <Plus size={18} className="b-faq-ico" />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      id={`v3-faq-${i}`}
                      className="b-faq-a"
                      initial={reduce ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: EASE }}>
                      <p>{item.a}</p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </Card>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ CTA */

export function CtaCard({ title = 'Your next page is one tap away.', lead }: { title?: string; lead?: string }) {
  const reduce = useReducedMotion();
  return (
    <section className="b-sec" id="cta">
      <div className="b-wrap">
        <Card className="b-cta" tilt={0}>
          <div className="b-cta-copy">
            <span className="b-pill light">
              <Smartphone size={14} /> Android app · Web Studio
            </span>
            <h2 className="b-h2">{title}</h2>
            <p>{lead ?? 'Get the phone app to print on your Seznik, or open the Studio in your browser and send the page to your phone.'}</p>
            <div className="b-row">
              <a href={APP_HREF} className="b-btn b-btn-light b-btn-lg">
                <Download size={18} /> Get the app
              </a>
              <a href="/studio" className="b-btn b-btn-outline b-btn-lg">
                Open Studio <ArrowRight size={18} />
              </a>
            </div>
          </div>
          <div className="b-cta-art" aria-hidden>
            <motion.div className="b-cta-phone" animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
              <div className="b-cta-screen">
                <b>Seznik A4</b>
                <div className="b-cta-tiles">
                  {['GST bill', 'Resume', 'Labels', 'Canvas', 'Kids', 'Study'].map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
                <span className="b-cta-print">
                  <MessageSquareText size={12} /> Print
                </span>
              </div>
            </motion.div>
            <motion.div className="b-cta-sheet" animate={reduce ? undefined : { rotate: [6, 3, 6], y: [0, 8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}>
              <Doc kind="invoice" />
            </motion.div>
          </div>
        </Card>
      </div>
    </section>
  );
}
