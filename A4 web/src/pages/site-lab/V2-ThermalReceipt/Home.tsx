import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";

import type { SitePage } from "../types";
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
} from "./content";
import { BillSheet, MiniDoc } from "./docs";
import { DotText } from "./dots";
import {
  Arrow,
  Band,
  Barcode,
  EASE,
  Faq,
  Feeder,
  Head,
  Leader,
  Line,
  Lines,
  Printout,
  Rise,
  Roll,
  Tick,
} from "./parts";

const HEAT = "#ff5a1f";
const PAPER_INK = "#f3f2ee";

/* ------------------------------------------------------------------ Hero */

function Hero() {
  const reduce = useReducedMotion();
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.6, delay },
  });
  return (
    <section className="v2-hero">
      <motion.p className="v2-hero-status" {...fade(0.1)}>
        <span className="v2-led on" aria-hidden /> Connected · Seznik A4 Lite ·
        Printing job #0001
      </motion.p>
      <div className="v2-hero-printer">
        <Feeder model="a4-lite" delay={0.5} duration={2.6}>
          <div className="v2-hero-paper">
            <div className="v2-jobline">
              <span>
                <b>JOB 0001</b> SEZNIK A4 · APP, WEBSITE AND CLOUD
              </span>
              <span className="v2-jobline-right">22 DEC 2026 · 12:04</span>
            </div>
            <h1 className="v2-h1 v2-hero-title">
              Print A4 from your phone. <em>Or from anywhere.</em>
            </h1>
            <p className="v2-lead">
              A palm-size thermal printer, no ink, and {COUNTS.tools} ready-made
              tools. Make a bill, resume or design on your phone or on the
              website, then print it on your Seznik.
            </p>
            <div className="v2-cta-row">
              <a className="v2-btn v2-btn-ink" href={LINKS.download}>
                Download the app
              </a>
              <a className="v2-btn v2-btn-line" href={LINKS.studio}>
                Open Studio <Arrow />
              </a>
            </div>
            <div className="v2-hero-items">
              <Leader left="Printing" right="Free" />
              <Leader left="Works offline" right="Yes" />
              <Leader left="Cloud sync" right="Optional" />
              <Leader left="Ink cartridges" right="0" strong />
            </div>
            <div className="v2-hero-foot">
              <Barcode />
              <span>
                {COUNTS.tools} TOOLS · NO INK · TRUE A4
                <br />
                THANK YOU
              </span>
            </div>
          </div>
        </Feeder>
      </div>
    </section>
  );
}

function Ticker() {
  const reduce = useReducedMotion();
  const items = [...PRINTABLES, ...PRINTABLES];
  return (
    <div className="v2-ticker" aria-label="Things you can print">
      <motion.div
        className="v2-ticker-track"
        animate={reduce ? undefined : { x: ["0%", "-50%"] }}
        transition={{ duration: 38, repeat: Infinity, ease: "linear" }}
      >
        {items.map((item, i) => (
          <span key={i} aria-hidden={i >= PRINTABLES.length}>
            {item.label}
            <i>✕</i>
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ What you can print */

function Catalogue() {
  const [hover, setHover] = useState(0);
  return (
    <Roll id="v2-print" job="02" title="WHAT YOU CAN PRINT">
      <div className="v2-cat">
        <div className="v2-cat-left">
          <Head
            align="stack"
            label="The catalogue"
            title="Everything that fits on a sheet of A4."
            accent={["A4."]}
            lead="From the shop counter to the school bag. Fill in a short form and watch the page build itself, or bring your own PDF, photo or design."
          />
          <div className="v2-cat-preview" aria-hidden>
            <motion.div
              key={hover}
              className="v2-cat-doc"
              initial={{ y: "-12%", opacity: 0.4 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <MiniDoc kind={PRINTABLES[hover].kind} />
            </motion.div>
          </div>
        </div>
        <div className="v2-receipt v2-cat-receipt">
          <p className="v2-receipt-title">ITEMS</p>
          <Lines as="ol" className="v2-items">
            {PRINTABLES.map((item, i) => (
              <Line as="li" key={item.label}>
                <button
                  type="button"
                  className={hover === i ? "on" : ""}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onClick={() => setHover(i)}
                >
                  <span className="v2-items-n">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="v2-items-name">{item.label}</span>
                  <i aria-hidden />
                  <span className="v2-items-note">{item.note}</span>
                </button>
              </Line>
            ))}
          </Lines>
          <div className="v2-receipt-rule" />
          <Leader
            left={<b>READY-MADE TOOLS</b>}
            right={<b>{COUNTS.tools}</b>}
            strong
          />
          <Leader left="INK USED" right="0 ML" />
        </div>
      </div>
    </Roll>
  );
}

/* ------------------------------------------------------------------ Billing */

function Billing() {
  return (
    <Roll id="v2-bills" job="03" title="BILLS AND GST" tone="grey">
      <div className="v2-bills">
        <div>
          <Head
            align="stack"
            label="For shops and offices"
            title="Business papers that fill themselves."
            accent={["fill", "themselves."]}
          />
          <Lines as="ol" className="v2-points">
            {BILLING_POINTS.map((point, i) => (
              <Line as="li" key={point.title}>
                <span className="v2-points-n">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              </Line>
            ))}
          </Lines>
          <a className="v2-link" href="/bills">
            Make a bill <Arrow />
          </a>
        </div>
        <div className="v2-bills-art">
          <div className="v2-minihead" aria-hidden>
            <span className="v2-mouth-led" />
            <span className="v2-mouth-slot" />
          </div>
          <div className="v2-bills-slot">
            <Printout duration={2.2} className="v2-bills-sheet">
              <BillSheet />
            </Printout>
          </div>
          <p className="v2-caption">
            ↑ A GST bill, printed at 8 dots per millimetre
          </p>
        </div>
      </div>
    </Roll>
  );
}

/* ------------------------------------------------------------------ Cloud */

function SyncLog() {
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setTick((v) => v + 1), 2200);
    return () => window.clearInterval(t);
  }, [reduce]);
  const rows = Array.from({ length: 6 }, (_, k) => {
    const n = tick + k;
    const item = SYNC_ITEMS[n % SYNC_ITEMS.length];
    const dir = n % 2 ? "WEB → PHONE" : "PHONE → WEB";
    const t = 12 * 3600 + 4 * 60 + 31 + n * 13;
    const time = [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60]
      .map((u) => String(u).padStart(2, "0"))
      .join(":");
    return { key: n, time, item, dir };
  }).reverse();
  return (
    <div className="v2-log" aria-hidden>
      <div className="v2-log-head">
        <span>SYNC LOG</span>
        <span className="v2-log-live">
          <span className="v2-led on" /> LIVE
        </span>
      </div>
      <div className="v2-log-rows">
        {rows.map((row, i) => (
          <motion.div
            key={row.key}
            layout={!reduce}
            className="v2-log-row"
            initial={reduce ? false : { opacity: 0, y: -14 }}
            animate={{ opacity: i === 0 ? 1 : 1 - i * 0.13, y: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <span>{row.time}</span>
            <span>{row.dir}</span>
            <span className="v2-log-item">{row.item.toUpperCase()}</span>
            <span className="v2-log-ok">✓</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Cloud() {
  return (
    <Band id="v2-cloud">
      <div className="v2-split">
        <Head
          align="stack"
          label="Seznik Cloud · Plus"
          title="Your pages follow you. Phone, website, both."
          accent={["follow", "you."]}
          lead="Sign in only if you want to. With Seznik Plus, cloud sync keeps every phone and browser you use up to date, live."
        />
        <Rise y={40}>
          <SyncLog />
        </Rise>
      </div>
      <Lines className="v2-cols four">
        {CLOUD_POINTS.map((point, i) => (
          <Line key={point.title} className="v2-col">
            <span className="v2-col-n">{String(i + 1).padStart(2, "0")}</span>
            <h3>{point.title}</h3>
            <p>{point.body}</p>
          </Line>
        ))}
      </Lines>
    </Band>
  );
}

/* ------------------------------------------------------------------ Print from anywhere */

function Anywhere() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 80%", "end 60%"],
  });
  const fill = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <Roll id="v2-anywhere" job="05" title="PRINT FROM ANYWHERE">
      <Head
        label="New · Plus"
        title="Make it on the web. Print it at the shop."
        accent={["web.", "shop."]}
        lead="Your phone is the bridge to the printer. Anything you make on the website, or on another phone signed in to your account, can be sent to it and printed."
      />
      <div className="v2-route" ref={ref}>
        <div className="v2-route-track" aria-hidden>
          <motion.span style={reduce ? { scaleX: 1 } : { scaleX: fill }} />
        </div>
        <div className="v2-tickets">
          {ANYWHERE_STEPS.map((step, i) => (
            <Printout key={step.title} delay={i * 0.18} className="v2-ticket">
              <div className="v2-ticket-top">
                <DotText
                  text={`0${i + 1}`}
                  className="v2-ticket-n"
                  heat={HEAT}
                />
                <span>STEP {i + 1}/4</span>
              </div>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </Printout>
          ))}
        </div>
      </div>
      <Printout>
        <p className="v2-note">
          <b>WHAT YOU NEED —</b> {ANYWHERE_NOTE}
        </p>
      </Printout>
    </Roll>
  );
}

/* ------------------------------------------------------------------ AI + MCP */

function Chat() {
  const reduce = useReducedMotion();
  const [provider, setProvider] = useState(0);
  return (
    <div className="v2-chat">
      <div className="v2-chat-head">
        <span>SEZNIK ASSISTANT</span>
        <div className="v2-seg" role="group" aria-label="Your AI">
          {AI_PROVIDERS.map((name, i) => (
            <button
              key={name}
              type="button"
              className={provider === i ? "on" : ""}
              aria-pressed={provider === i}
              onClick={() => setProvider(i)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <p className="v2-chat-conn">
        YOUR {AI_PROVIDERS[provider].toUpperCase()} KEY ·{" "}
        {["sk-ant-…abcd", "AIza…9f2c", "sk-…7e1b"][provider]} · 12/200 THIS
        MONTH
      </p>
      <Lines className="v2-chat-body">
        <Line className="v2-msg me">
          <span className="v2-msg-who">YOU</span>
          {CHAT.ask}
        </Line>
        <Line className="v2-msg tool">
          <span className="v2-msg-who">TOOL</span>
          <span>
            <Tick /> {CHAT.tool}
          </span>
        </Line>
        <Line className="v2-msg ai">
          <span className="v2-msg-who">AI</span>
          {CHAT.reply}
        </Line>
        <Line className="v2-billcard">
          <div className="v2-billcard-doc">
            <BillSheet />
          </div>
          <div className="v2-billcard-info">
            <small>BILL · {BILL.no}</small>
            <b>Sharma Traders</b>
            <span>{rupees(BILL_TOTAL, true)} with GST</span>
            <motion.span
              className="v2-btn v2-btn-heat v2-btn-sm"
              whileHover={reduce ? undefined : { scale: 1.04 }}
            >
              Print
            </motion.span>
          </div>
        </Line>
      </Lines>
    </div>
  );
}

function Assistant() {
  return (
    <Band id="v2-ai" className="v2-ai-band">
      <Head
        label="AI assistant · MCP · Plus"
        title="Ask your own AI. Get a bill you can print."
        accent={["own", "AI."]}
        lead="The Seznik Assistant runs on the AI you already use. Connect your Claude, Gemini or ChatGPT key, then make and edit bills in plain words, on the phone or the website."
      />
      <div className="v2-ai">
        <Rise y={40}>
          <Chat />
        </Rise>
        <Lines className="v2-ai-points">
          {AI_POINTS.map((point, i) => (
            <Line key={point.title} className="v2-ai-point">
              <span className="v2-col-n">{String.fromCharCode(65 + i)}</span>
              <div>
                <h3>{point.title}</h3>
                <p>{point.body}</p>
              </div>
            </Line>
          ))}
        </Lines>
      </div>
      <div className="v2-mcp">
        <div className="v2-mcp-copy">
          <p className="v2-label">
            <span className="v2-led" aria-hidden />
            Or work from your AI app
          </p>
          <h3 className="v2-h3">
            The Seznik <em>MCP</em> connector.
          </h3>
          {MCP_POINTS.map((point) => (
            <div key={point.title} className="v2-mcp-point">
              <h4>{point.title}</h4>
              <p>{point.body}</p>
            </div>
          ))}
          <div className="v2-cta-row">
            <a className="v2-btn v2-btn-heat" href={LINKS.assistant}>
              Open the assistant
            </a>
            <a className="v2-btn v2-btn-line-light" href={LINKS.mcpGuide}>
              MCP setup guide <Arrow />
            </a>
          </div>
        </div>
        <Printout className="v2-term" duration={1.6}>
          <div className="v2-term-head">
            <span>YOUR AI APP</span>
            <span>{MCP_APPS.join(" · ")}</span>
          </div>
          <p className="v2-term-ask">
            &gt; Bill Sharma Traders for 20 notebooks at ₹45 and print it.
          </p>
          <p>
            <span className="v2-term-tool">seznik.create_bill</span> →
            INV/25-26/007 <span className="v2-term-ok">OK</span>
          </p>
          <p>
            <span className="v2-term-tool">seznik.print_document</span> → queued
            on your phone <span className="v2-term-ok">OK</span>
          </p>
          <p className="v2-term-done">✓ Printed on Seznik A4 Lite</p>
        </Printout>
      </div>
    </Band>
  );
}

/* ------------------------------------------------------------------ Printers */

function Printers({ onNavigate }: { onNavigate: (page: SitePage) => void }) {
  return (
    <Roll id="v2-printers" job="07" title="THE PRINTERS">
      <Head
        label="Hardware"
        title="Two A4 printers. One app."
        accent={["One", "app."]}
        lead="Both print full-width A4 pages with heat instead of ink. The app recognises your printer when it connects and sets the page for it."
      />
      <div className="v2-duo">
        {PRINTERS.map((p, i) => (
          <Rise
            key={p.id}
            delay={i * 0.12}
            className={`v2-duo-card ${i ? "is-hd" : ""}`}
          >
            <div className="v2-duo-photo">
              <motion.img
                src={p.src}
                alt={p.name}
                whileHover={{ y: -8, rotate: i ? 1 : -1 }}
                transition={{ type: "spring", stiffness: 220, damping: 16 }}
              />
            </div>
            <div className="v2-duo-body">
              <p className="v2-mono-sm">{p.family}</p>
              <h3 className="v2-h3">{p.name}</h3>
              <p className="v2-muted">{p.tagline}</p>
              <div className="v2-duo-specs">
                <Leader left="Paper" right="216 mm, full A4" />
                <Leader left="Resolution" right="8 dots/mm ≈ 200 dpi" />
                <Leader left="Connection" right="Bluetooth" />
              </div>
            </div>
          </Rise>
        ))}
      </div>
      <Lines className="v2-cols four v2-noink">
        {NO_INK.map((point, i) => (
          <Line key={point.title} className="v2-col">
            <span className="v2-col-n">{String(i + 1).padStart(2, "0")}</span>
            <h3>{point.title}</h3>
            <p>{point.body}</p>
          </Line>
        ))}
      </Lines>
      <div className="v2-cta-row v2-center">
        <button
          type="button"
          className="v2-btn v2-btn-ink"
          onClick={() => onNavigate("printers")}
        >
          Compare printers <Arrow />
        </button>
        <a className="v2-btn v2-btn-line" href={LINKS.store}>
          Shop printers and paper
        </a>
      </div>
    </Roll>
  );
}

/* ------------------------------------------------------------------ Corners */

const CORNER_DOC: Record<string, DocKind> = {
  kids: "worksheet",
  study: "pdf",
  labels: "label",
  canvas: "design",
};

function Corners() {
  return (
    <section className="v2-section" id="v2-corners">
      <div className="v2-wrap">
        <Head
          label="Kids · Study · Labels · Canvas"
          title="For homework, the shelf, and everything else."
          accent={["everything", "else."]}
          lead="Four corners of the app that families, teachers and sellers open every week."
        />
        <div className="v2-stubs">
          {CORNERS.map((corner, i) => (
            <Printout key={corner.id} delay={i * 0.12} className="v2-stub">
              <a href={corner.href}>
                <div className="v2-stub-top">
                  <DotText
                    text={corner.count ? String(corner.count) : "∞"}
                    className="v2-stub-n"
                    heat={HEAT}
                  />
                  <span className="v2-mono-sm">
                    {corner.count ? corner.unit : "blank pages"}
                  </span>
                </div>
                <div className="v2-stub-doc">
                  <MiniDoc kind={CORNER_DOC[corner.id]} />
                </div>
                <h3>{corner.title}</h3>
                <p>{corner.body}</p>
                <span className="v2-link">
                  Open <Arrow />
                </span>
              </a>
            </Printout>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ How it works */

function How() {
  return (
    <Roll id="v2-how" job="09" title="HOW IT WORKS" tone="grey">
      <Head
        label="How it works"
        title="Three taps from blank to printed."
        accent={["printed."]}
        lead="A row of tiny heaters warms special paper, dot by dot. Where it warms, the paper turns black. That is the whole trick."
      />
      <div className="v2-steps">
        {HOW_STEPS.map((step, i) => (
          <Printout key={step.title} delay={i * 0.2} className="v2-step">
            <DotText text={String(i + 1)} className="v2-step-n" heat={HEAT} />
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </Printout>
        ))}
      </div>
    </Roll>
  );
}

/* ------------------------------------------------------------------ Plans */

function Plans() {
  return (
    <section className="v2-section" id="v2-plans">
      <div className="v2-wrap">
        <Head
          align="center"
          label="Plans"
          title="Printing is free. The cloud is optional."
          accent={["free."]}
          lead="Your printer never needs a subscription. Plus adds the cloud and your AI when you want your pages everywhere."
        />
        <div className="v2-plans">
          <Printout className="v2-plan" duration={1.3}>
            <p className="v2-plan-store">SEZNIK A4 · PLAN</p>
            <DotText text="FREE" className="v2-plan-name" heat={HEAT} />
            <p className="v2-plan-for">For everyone with a Seznik printer.</p>
            <div className="v2-receipt-rule" />
            {FREE_POINTS.map((point) => (
              <Leader key={point} left={point} right="✓" />
            ))}
            <div className="v2-receipt-rule" />
            <Leader left={<b>TOTAL</b>} right={<b>₹0</b>} strong />
            <a
              className="v2-btn v2-btn-line v2-btn-block"
              href={LINKS.download}
            >
              Get the app
            </a>
            <Barcode seed={3} />
          </Printout>
          <Printout className="v2-plan plus" duration={1.5} delay={0.15}>
            <p className="v2-plan-store">SEZNIK A4 · PLAN</p>
            <DotText
              text="PLUS"
              className="v2-plan-name"
              heat={HEAT}
              ink={PAPER_INK}
            />
            <p className="v2-plan-for">
              For shops and people who work on more than one device.
            </p>
            <div className="v2-receipt-rule" />
            {PLUS_POINTS.map((point) => (
              <Leader key={point} left={point} right="✓" />
            ))}
            <div className="v2-receipt-rule" />
            <Leader left={<b>TOTAL</b>} right={<b>PRICE SOON</b>} strong />
            <a className="v2-btn v2-btn-heat v2-btn-block" href={LINKS.signUp}>
              Create an account
            </a>
            <Barcode seed={11} />
          </Printout>
        </div>
        <p className="v2-caption v2-center">{PLANS_FOOT}</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ FAQ */

function Questions() {
  return (
    <Roll id="v2-faq" job="11" title="QUESTIONS">
      <div className="v2-faq-layout">
        <Head
          align="stack"
          label="Good to know"
          title="Questions, answered plainly."
          accent={["plainly."]}
        />
        <Faq />
      </div>
    </Roll>
  );
}

/* ------------------------------------------------------------------ CTA */

export function FinalCta({
  word = "PRINT.",
  title = "Your next page is one tap away.",
  lead = "Get the phone app to print on your Seznik, or open the Studio in your browser and send the page to your phone.",
  primary = { label: "Get the app", href: LINKS.download },
  secondary = { label: "Open Studio", href: LINKS.studio },
}: {
  word?: string;
  title?: string;
  lead?: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href?: string; onClick?: () => void };
}) {
  return (
    <Band className="v2-final">
      <DotText
        text={word}
        className="v2-final-word"
        ink={PAPER_INK}
        heat={HEAT}
      />
      <Printout>
        <h2 className="v2-h2 v2-final-title">{title}</h2>
      </Printout>
      <p className="v2-lead v2-final-lead">{lead}</p>
      <div className="v2-cta-row v2-center">
        <a className="v2-btn v2-btn-heat" href={primary.href}>
          {primary.label}
        </a>
        {secondary.onClick ? (
          <button
            type="button"
            className="v2-btn v2-btn-line-light"
            onClick={secondary.onClick}
          >
            {secondary.label} <Arrow />
          </button>
        ) : (
          <a className="v2-btn v2-btn-line-light" href={secondary.href}>
            {secondary.label} <Arrow />
          </a>
        )}
      </div>
    </Band>
  );
}

export function HomePage({
  onNavigate,
}: {
  onNavigate: (page: SitePage) => void;
}) {
  return (
    <>
      <Hero />
      <Ticker />
      <Catalogue />
      <Billing />
      <Cloud />
      <Anywhere />
      <Assistant />
      <Printers onNavigate={onNavigate} />
      <Corners />
      <How />
      <Plans />
      <Questions />
      <FinalCta />
    </>
  );
}
