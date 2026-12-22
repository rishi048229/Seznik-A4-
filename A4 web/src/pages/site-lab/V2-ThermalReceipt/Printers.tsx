import { motion, useReducedMotion } from "motion/react";

import {
  CONNECT_WAYS,
  HEAD_FACTS,
  LABEL_FAMILY,
  LINKS,
  PAPER,
  PAPER_TIPS,
  PRINTERS,
  SPECS,
} from "./content";
import { MiniDoc } from "./docs";
import { DotText } from "./dots";
import { FinalCta } from "./Home";
import {
  Arrow,
  Band,
  Barcode,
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

function Opening() {
  return (
    <section className="v2-hero v2-hero-sub v2-hero-printers">
      <div className="v2-wrap">
        <div className="v2-head is-center">
          <div>
            <p className="v2-label">
              <span className="v2-led on" aria-hidden />
              Printers · A4 Lite and A4 HD
            </p>
            <Printout duration={1.1}>
              <h1 className="v2-h1">
                Two printers. Full A4. <em>Zero ink.</em>
              </h1>
            </Printout>
          </div>
          <Printout delay={0.3}>
            <p className="v2-lead">
              Both print full-width A4 pages with heat instead of ink, and both
              work with the same app and website.
            </p>
          </Printout>
        </div>
        <div className="v2-pair">
          {PRINTERS.map((p, i) => (
            <div key={p.id} className="v2-pair-col">
              <Feeder model={p.id} delay={0.5 + i * 0.35} duration={2}>
                <div className="v2-pair-sheet">
                  <MiniDoc kind={i ? "resume" : "agreement"} />
                </div>
              </Feeder>
              <div className="v2-pair-meta">
                <p className="v2-mono-sm">
                  {String(i + 1).padStart(2, "0")} · {p.family} · {p.finish}
                </p>
                <h2 className="v2-h3">{p.name}</h2>
                <p className="v2-muted">{p.tagline}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="v2-cta-row v2-center">
          <a className="v2-btn v2-btn-ink" href={LINKS.storePrinters}>
            Shop printers
          </a>
          <a className="v2-btn v2-btn-line" href={LINKS.printer}>
            Connect a printer <Arrow />
          </a>
        </div>
      </div>
    </section>
  );
}

function SpecReceipt() {
  return (
    <Roll id="v2p-specs" job="P-002" title="SPECIFICATIONS">
      <div className="v2-specs-layout">
        <Head
          align="stack"
          label="Side by side"
          title="The same page, two finishes."
          accent={["two", "finishes."]}
          lead="Same 216 mm paper, same 8 dots per millimetre, same Bluetooth. Pick the body that suits your desk."
        />
        <Printout className="v2-receipt v2-spec" duration={1.5}>
          <div className="v2-spec-row v2-spec-head">
            <span>SPEC</span>
            <span>A4 LITE</span>
            <span>A4 HD</span>
          </div>
          {SPECS.map((row) => (
            <div key={row.label} className="v2-spec-row">
              <span>{row.label}</span>
              <span>{row.lite}</span>
              <span>{row.hd}</span>
            </div>
          ))}
          <div className="v2-receipt-rule" />
          <p className="v2-receipt-title">ALSO WORKS WITH</p>
          <Leader left={LABEL_FAMILY.name} right={LABEL_FAMILY.paper} />
          <Leader left="Resolution" right={LABEL_FAMILY.resolution} />
          <Leader left="Connection" right={LABEL_FAMILY.link} />
          <Barcode seed={17} />
        </Printout>
      </div>
    </Roll>
  );
}

function WhoFor() {
  return (
    <section className="v2-section" id="v2p-who">
      <div className="v2-wrap">
        <Head
          label="Who it is for"
          title="Counter, school bag or office desk."
          accent={["office", "desk."]}
          lead="Both print the same pages. These are the places each one usually ends up."
        />
        <div className="v2-who">
          {PRINTERS.map((p, i) => (
            <Rise
              key={p.id}
              delay={i * 0.12}
              className={`v2-who-card ${i ? "is-hd" : ""}`}
            >
              <div className="v2-who-docs" aria-hidden>
                {(i
                  ? (["agreement", "resume"] as const)
                  : (["invoice", "worksheet"] as const)
                ).map((kind, k) => (
                  <motion.div
                    key={kind}
                    className={`v2-who-doc d${k}`}
                    whileHover={{ y: -10, rotate: k ? 5 : -5 }}
                    transition={{ type: "spring", stiffness: 240, damping: 18 }}
                  >
                    <MiniDoc kind={kind} />
                  </motion.div>
                ))}
                <img className="v2-who-mini" src={p.src} alt="" />
              </div>
              <p className="v2-mono-sm">
                {p.family} · {p.finish}
              </p>
              <h3 className="v2-h3">{p.short}</h3>
              <Lines as="ul" className="v2-who-list">
                {p.forWho.map((who) => (
                  <Line as="li" key={who}>
                    <Tick />
                    {who}
                  </Line>
                ))}
              </Lines>
            </Rise>
          ))}
        </div>
      </div>
    </section>
  );
}

/** 8×8 dot grid that a print head sweeps over, line by line. */
function DotSquare() {
  const reduce = useReducedMotion();
  const pattern = [
    "..####..",
    ".#....#.",
    "#.#..#.#",
    "#......#",
    "#.#..#.#",
    "#..##..#",
    ".#....#.",
    "..####..",
  ];
  return (
    <div className="v2-headsweep" aria-hidden>
      <div className="v2-headsweep-stage">
        <motion.div
          className="v2-headsweep-grid"
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.28 } },
          }}
        >
          {pattern.map((row, y) => (
            <motion.div
              key={y}
              className="v2-headsweep-row"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.02 } },
              }}
            >
              {[...row].map((c, x) => (
                <motion.span
                  key={x}
                  className={c === "#" ? "on" : ""}
                  variants={
                    c === "#"
                      ? {
                          hidden: { backgroundColor: "rgba(243,242,238,0.08)" },
                          show: {
                            backgroundColor: [HEAT, HEAT, "#f3f2ee"],
                            transition: { duration: 0.6, times: [0, 0.4, 1] },
                          },
                        }
                      : undefined
                  }
                />
              ))}
            </motion.div>
          ))}
        </motion.div>
        {reduce ? null : (
          <motion.span
            className="v2-headsweep-bar"
            initial={{ top: "0%", opacity: 1 }}
            whileInView={{ top: ["0%", "100%", "100%"], opacity: [1, 1, 0] }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 8 * 0.28 + 0.9,
              ease: "linear",
              times: [0, 0.85, 1],
            }}
          />
        )}
      </div>
      <p className="v2-mono-sm">8 DOTS = 1 MM</p>
    </div>
  );
}

function HowItPrints() {
  return (
    <Band id="v2p-head">
      <div className="v2-split v2-split-center">
        <div>
          <Head
            align="stack"
            label="How it prints"
            title="Heat, not ink."
            accent={["Heat,"]}
            lead="A row of tiny heaters warms special paper, dot by dot. Where it warms, the paper turns black."
          />
          <Lines className="v2-facts">
            {HEAD_FACTS.map((fact, i) => (
              <Line key={fact.title} className="v2-fact">
                <span className="v2-col-n">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{fact.title}</h3>
                  <p>{fact.body}</p>
                </div>
              </Line>
            ))}
          </Lines>
        </div>
        <Rise y={40}>
          <DotSquare />
        </Rise>
      </div>
    </Band>
  );
}

function Connection() {
  return (
    <Roll id="v2p-connect" job="P-005" title="CONNECTION">
      <Head
        label="Bluetooth · USB · the cloud"
        title="Three ways to send a page."
        accent={["send"]}
        lead="From the phone app, straight from the website in Chrome or Edge, or from anywhere through your phone with Plus."
      />
      <div className="v2-tickets three">
        {CONNECT_WAYS.map((way, i) => (
          <Printout key={way.title} className="v2-ticket" delay={i * 0.15}>
            <div className="v2-ticket-top">
              <DotText text={`0${i + 1}`} className="v2-ticket-n" heat={HEAT} />
              <span className={`v2-tag ${way.tag === "Plus" ? "heat" : ""}`}>
                {way.tag}
              </span>
            </div>
            <h3>{way.title}</h3>
            <p>{way.body}</p>
          </Printout>
        ))}
      </div>
      <Printout>
        <p className="v2-note">
          <b>ON IPHONE —</b> iPhone browsers cannot reach Bluetooth printers.
          Make pages on the website and send them to an Android phone with the
          app, or save a PDF.
        </p>
      </Printout>
      <div className="v2-cta-row">
        <a className="v2-btn v2-btn-ink" href={LINKS.printer}>
          Connect from this browser <Arrow />
        </a>
        <a className="v2-btn v2-btn-line" href={LINKS.download}>
          Get the phone app
        </a>
      </div>
    </Roll>
  );
}

function Paper() {
  return (
    <Roll id="v2p-paper" job="P-006" title="PAPER AND CARE" tone="grey">
      <div className="v2-paper-layout">
        <div>
          <Head
            align="stack"
            label="Paper"
            title="Thermal paper, and how to keep it."
            accent={["keep"]}
          />
          <div className="v2-paper-cards">
            {PAPER.map((item, i) => (
              <Rise key={item.title} delay={i * 0.1} className="v2-paper-card">
                <a href={item.href}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  <span className="v2-link">
                    Shop <Arrow />
                  </span>
                </a>
              </Rise>
            ))}
          </div>
        </div>
        <Printout className="v2-receipt v2-tips" duration={1.3}>
          <p className="v2-receipt-title">CARE TIPS</p>
          <ol>
            {PAPER_TIPS.map((tip, i) => (
              <li key={tip}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {tip}
              </li>
            ))}
          </ol>
          <div className="v2-receipt-rule" />
          <Leader left="INK USED" right="0 ML" strong />
          <p className="v2-tips-thanks">*** THANK YOU ***</p>
        </Printout>
      </div>
    </Roll>
  );
}

export function PrintersPage() {
  return (
    <>
      <Opening />
      <SpecReceipt />
      <WhoFor />
      <HowItPrints />
      <Connection />
      <Paper />
      <FinalCta
        word="A4"
        title="Bring one home. Print the first page tonight."
        lead="Order a Seznik printer and paper from the store, then pair it with the app or this website."
        primary={{ label: "Shop printers", href: LINKS.storePrinters }}
        secondary={{ label: "Get the app", href: LINKS.download }}
      />
    </>
  );
}
