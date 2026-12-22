import { motion, useInView } from "motion/react";
import { useRef } from "react";

import {
  AGREEMENT_TITLES,
  AI_POINTS,
  ANYWHERE_STEPS,
  AUDIENCES,
  CLOUD_POINTS,
  COMPARE,
  COUNTS,
  DATA_MODES,
  KIDS_SAMPLES,
  KIDS_SECTIONS,
  LINKS,
  MCP_POINTS,
  STUDIO_FEATURES,
  STUDY_SAMPLES,
  STUDY_SECTIONS,
  TOOL_SECTIONS,
} from "./content";
import { BillSheet, MiniDoc, QrMark } from "./docs";
import { DotText } from "./dots";
import { FinalCta } from "./Home";
import {
  Arrow,
  Band,
  Barcode,
  EASE,
  Feeder,
  Head,
  Leader,
  Line,
  Lines,
  Printout,
  Rise,
  Roll,
} from "./parts";

const HEAT = "#ff5a1f";
const PAPER_INK = "#f3f2ee";

function Opening() {
  const stats = [
    { n: String(COUNTS.tools), label: "Ready-made tools" },
    { n: String(COUNTS.agreements), label: "Agreement and letter formats" },
    { n: String(COUNTS.labels), label: "Label sizes" },
    { n: "0", label: "Ink cartridges to buy" },
  ];
  return (
    <section className="v2-hero v2-hero-sub">
      <div className="v2-subhero">
        <div className="v2-subhero-copy">
          <p className="v2-label">
            <span className="v2-led on" aria-hidden />
            Features · the full roll
          </p>
          <Printout duration={1.1}>
            <h1 className="v2-h1">
              Everything it prints, <em>itemised.</em>
            </h1>
          </Printout>
          <Printout delay={0.3}>
            <p className="v2-lead">
              The tools, the formats and the Plus features, on one long receipt.
              Free on the phone, offline by default, and the same on the
              website.
            </p>
          </Printout>
          <div className="v2-cta-row">
            <a className="v2-btn v2-btn-ink" href={LINKS.studio}>
              Open Studio <Arrow />
            </a>
            <a className="v2-btn v2-btn-line" href={LINKS.download}>
              Get the app
            </a>
          </div>
        </div>
        <div className="v2-subhero-printer">
          <Feeder model="a4-hd" delay={0.4} duration={2.2}>
            <div className="v2-stats-paper">
              <div className="v2-jobline">
                <span>
                  <b>JOB F-001</b> TOTALS
                </span>
                <span className="v2-jobline-right">SEZNIK A4 HD</span>
              </div>
              {stats.map((s) => (
                <div key={s.label} className="v2-stat">
                  <DotText text={s.n} className="v2-stat-n" heat={HEAT} />
                  <span>{s.label}</span>
                </div>
              ))}
              <Barcode seed={21} />
            </div>
          </Feeder>
        </div>
      </div>
    </section>
  );
}

function LivePreview() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: true, amount: 0.3 });
  const fields = [
    ["CUSTOMER", "Sharma Traders"],
    ["ITEM", "Notebook, 200 pages × 20"],
    ["GST", "18% (CGST + SGST)"],
  ];
  return (
    <div className={`v2-live ${on ? "is-on" : ""}`} ref={ref} aria-hidden>
      <div className="v2-live-form">
        <p className="v2-mono-sm">NEW GST BILL</p>
        {fields.map(([label, value], i) => (
          <div key={label} className="v2-live-field">
            <small>{label}</small>
            <span>
              <i style={{ animationDelay: `${0.3 + i * 0.7}s` }}>{value}</i>
            </span>
          </div>
        ))}
        <span className="v2-btn v2-btn-heat v2-btn-sm">Print</span>
      </div>
      <div className="v2-live-page">
        <BillSheet />
      </div>
    </div>
  );
}

function Paperwork() {
  return (
    <Roll id="v2f-built" job="F-002" title="BUILT IN">
      <Head
        label="Built in"
        title="Made for real paperwork."
        accent={["real"]}
        lead="The things you print every week, done properly and fast. On the phone, in the browser, or both."
      />
      <div className="v2-feature-lead">
        <Rise>
          <LivePreview />
        </Rise>
        <div>
          <h3 className="v2-h3">{STUDIO_FEATURES[0].title}</h3>
          <p className="v2-lead">{STUDIO_FEATURES[0].body}</p>
        </div>
      </div>
      <Lines className="v2-cols four v2-grid-features">
        {STUDIO_FEATURES.slice(1).map((feature, i) => (
          <Line key={feature.title} className="v2-col">
            <span className="v2-col-n">{String(i + 2).padStart(2, "0")}</span>
            <h3>{feature.title}</h3>
            <p>{feature.body}</p>
          </Line>
        ))}
      </Lines>
    </Roll>
  );
}

function Business() {
  return (
    <Band id="v2f-business">
      <div className="v2-split">
        <div>
          <Head
            align="stack"
            label="Business"
            title="Bills, agreements and letters."
            accent={["agreements"]}
            lead={`GST bills with CGST, SGST and a UPI QR. ${COUNTS.agreements} agreement and letter formats. Rent receipts, salary slips, certificates and visiting cards, all from your saved shop details.`}
          />
          <a className="v2-link v2-link-light" href="/bills">
            Make a bill <Arrow />
          </a>
        </div>
        <Printout className="v2-receipt v2-formats" duration={1.6}>
          <p className="v2-receipt-title">FORMATS · {COUNTS.agreements}</p>
          <ol className="v2-formats-list">
            {AGREEMENT_TITLES.map((title, i) => (
              <li key={title}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {title}
              </li>
            ))}
          </ol>
          <div className="v2-receipt-rule" />
          <Leader left="FILL THE BLANKS" right="PRINT, SIGN" />
        </Printout>
      </div>
    </Band>
  );
}

/** Nine sheets that make one poster. They follow the card's print-out (inherited hidden/show variants). */
function PosterTiles() {
  return (
    <div className="v2-poster" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <motion.span
          key={i}
          variants={{
            hidden: { opacity: 0, scale: 0.8 },
            show: {
              opacity: 1,
              scale: 1,
              transition: { duration: 0.5, delay: 0.5 + i * 0.08, ease: EASE },
            },
          }}
        />
      ))}
    </div>
  );
}

function Making() {
  return (
    <Roll id="v2f-make" job="F-004" title="MAKE YOUR OWN">
      <Head
        label="Canvas · posters · photos"
        title="Or start from a blank sheet."
        accent={["blank"]}
        lead="Design anything on A4, labels or cards. Text, photos, shapes, QR codes and barcodes, printed true to size."
      />
      <div className="v2-make">
        <Printout className="v2-make-card v2-make-canvas" duration={1.2}>
          <div className="v2-canvas" aria-hidden>
            <div className="v2-canvas-bar">
              <span>T</span>
              <span>◻</span>
              <span>◯</span>
              <span>▦</span>
              <span>⌗</span>
            </div>
            <div className="v2-canvas-page">
              <p className="v2-canvas-title">DIWALI SALE</p>
              <p className="v2-canvas-sub">
                Flat 20% off · Gupta General Store
              </p>
              <QrMark className="v2-canvas-qr" />
              <Barcode className="v2-canvas-code" seed={5} />
              <span className="v2-canvas-sel" />
            </div>
          </div>
          <h3>Canvas</h3>
          <p>
            Layers, text, photos, shapes, QR codes and barcodes on A4, label or
            card sizes. Saved designs sync with Plus.
          </p>
          <a className="v2-link" href="/canvas">
            Open Canvas <Arrow />
          </a>
        </Printout>
        <Printout className="v2-make-card" duration={1.2} delay={0.12}>
          <PosterTiles />
          <h3>{STUDIO_FEATURES[3].title}</h3>
          <p>{STUDIO_FEATURES[3].body}</p>
          <a className="v2-link" href="/poster">
            Make a poster <Arrow />
          </a>
        </Printout>
        <Printout className="v2-make-card" duration={1.2} delay={0.24}>
          <div className="v2-make-doc">
            <MiniDoc kind="photos" />
          </div>
          <h3>{STUDIO_FEATURES[4].title}</h3>
          <p>{STUDIO_FEATURES[4].body}</p>
          <a className="v2-link" href="/id-photos">
            Print photos <Arrow />
          </a>
        </Printout>
      </div>
    </Roll>
  );
}

function School() {
  const blocks = [
    {
      title: "Kids corner",
      word: String(COUNTS.kids),
      sections: KIDS_SECTIONS,
      samples: KIDS_SAMPLES,
      href: "/kids",
      doc: "worksheet" as const,
    },
    {
      title: "Study",
      word: String(COUNTS.study),
      sections: STUDY_SECTIONS,
      samples: STUDY_SAMPLES,
      href: "/study",
      doc: "pdf" as const,
    },
  ];
  return (
    <Roll id="v2f-school" job="F-005" title="SCHOOL" tone="grey">
      <Head
        label="Kids · Study"
        title="Homework, printed fresh."
        accent={["fresh."]}
        lead={`${COUNTS.kids} kids sheets and ${COUNTS.study} study sheets, made fresh each time with your child’s name, level and topic.`}
      />
      <div className="v2-school">
        {blocks.map((block, i) => (
          <Printout
            key={block.title}
            className="v2-receipt v2-school-col"
            delay={i * 0.15}
            duration={1.4}
          >
            <div className="v2-school-top">
              <div>
                <DotText
                  text={block.word}
                  className="v2-school-n"
                  heat={HEAT}
                />
                <h3 className="v2-h3">{block.title}</h3>
              </div>
              <div className="v2-school-doc">
                <MiniDoc kind={block.doc} />
              </div>
            </div>
            <div className="v2-receipt-rule" />
            {block.sections.map((section) => (
              <div key={section.id} className="v2-school-row">
                <b>{section.title}</b>
                <span>{section.hint}</span>
              </div>
            ))}
            <div className="v2-receipt-rule" />
            <p className="v2-school-samples">
              {block.samples.slice(0, 14).join(" · ")}
              {block.samples.length > 14 ? " · and more" : ""}
            </p>
            <a className="v2-link" href={block.href}>
              Open {block.title.toLowerCase()} <Arrow />
            </a>
          </Printout>
        ))}
      </div>
    </Roll>
  );
}

function PlusFeatures() {
  const blocks = [
    {
      title: "Cloud sync",
      kicker: "Phone and website, live",
      body: CLOUD_POINTS[0].body,
      more: CLOUD_POINTS.slice(1).map((p) => p.title),
    },
    {
      title: "Print from anywhere",
      kicker: "Your phone is the bridge",
      body: ANYWHERE_STEPS[1].body,
      more: ANYWHERE_STEPS.map((s) => s.title),
    },
    {
      title: "AI assistant",
      kicker: "On your own AI key",
      body: AI_POINTS[0].body,
      more: AI_POINTS.slice(1).map((p) => p.title),
    },
    {
      title: "Seznik MCP",
      kicker: "Claude, ChatGPT, Cursor",
      body: MCP_POINTS[0].body,
      more: [MCP_POINTS[1].title],
    },
  ];
  return (
    <Band id="v2f-plus">
      <Head
        label="Seznik Plus"
        title="The cloud, your phone, and your AI."
        accent={["your", "AI."]}
        lead="Optional. Sign in when you want your pages everywhere and an assistant that runs on your own Claude, Gemini or ChatGPT."
      />
      <div className="v2-plus-grid">
        {blocks.map((block, i) => (
          <Printout key={block.title} className="v2-plus-card" delay={i * 0.1}>
            <p className="v2-mono-sm">
              {String(i + 1).padStart(2, "0")} · {block.kicker}
            </p>
            <h3>{block.title}</h3>
            <p>{block.body}</p>
            <ul>
              {block.more.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </Printout>
        ))}
      </div>
      <div className="v2-cta-row">
        <a className="v2-btn v2-btn-heat" href={LINKS.signUp}>
          Create an account
        </a>
        <a className="v2-btn v2-btn-line-light" href={LINKS.mcpGuide}>
          MCP setup guide <Arrow />
        </a>
      </div>
    </Band>
  );
}

function ToolIndex() {
  return (
    <Roll id="v2f-index" job="F-007" title="TOOL INDEX">
      <Head
        label="Index"
        title="Every tool, grouped."
        accent={["grouped."]}
        lead="The same groups as the phone app. Pick one and start typing. Your details are saved for next time."
      />
      <div className="v2-toolindex">
        {TOOL_SECTIONS.map((section, i) => (
          <Rise
            key={section.title}
            delay={(i % 4) * 0.06}
            className="v2-toolindex-col"
          >
            <p className="v2-toolindex-head">
              <b>{section.title}</b>
              <span>{section.caption}</span>
            </p>
            <ul>
              {section.tools.map((tool) => (
                <li key={tool.key}>
                  <a href={tool.path}>
                    <span>{tool.label}</span>
                    {tool.tag ? <em>{tool.tag}</em> : null}
                    <i aria-hidden />
                    <Arrow />
                  </a>
                </li>
              ))}
            </ul>
          </Rise>
        ))}
      </div>
    </Roll>
  );
}

function Compare() {
  return (
    <Roll id="v2f-compare" job="F-008" title="WEBSITE VS APP" tone="grey">
      <Head
        label="Website or app"
        title="Same tools. Pick your screen."
        accent={["your", "screen."]}
        lead="The website needs nothing installed. The phone app works fully offline and adds the camera and your finger."
      />
      <Printout className="v2-receipt v2-compare" duration={1.6}>
        <div className="v2-compare-row v2-compare-head">
          <span>FEATURE</span>
          <span>WEBSITE</span>
          <span>APP</span>
        </div>
        {COMPARE.map((row) => (
          <div key={row.label} className="v2-compare-row">
            <span>
              <b>{row.label}</b>
              {row.note ? <small>{row.note}</small> : null}
            </span>
            <span
              className={row.web ? "yes" : "no"}
              aria-label={row.web ? "Yes" : "No"}
            >
              {row.web ? "✓" : "—"}
            </span>
            <span
              className={row.app ? "yes" : "no"}
              aria-label={row.app ? "Yes" : "No"}
            >
              {row.app ? "✓" : "—"}
            </span>
          </div>
        ))}
      </Printout>
    </Roll>
  );
}

function Data() {
  return (
    <section className="v2-section" id="v2f-data">
      <div className="v2-wrap">
        <Head
          align="center"
          label="Your data"
          title="Offline by default. Cloud if you want it."
          accent={["Offline"]}
        />
        <div className="v2-plans">
          {DATA_MODES.map((mode, i) => (
            <Printout
              key={mode.title}
              className={`v2-plan ${i ? "plus" : ""}`}
              delay={i * 0.15}
              duration={1.2}
            >
              <p className="v2-plan-store">MODE {i + 1} OF 2</p>
              <DotText
                text={i ? "CLOUD" : "OFFLINE"}
                className="v2-plan-name"
                heat={HEAT}
                ink={i ? PAPER_INK : undefined}
              />
              <h3 className="v2-plan-title">{mode.title}</h3>
              <p className="v2-plan-for">{mode.body}</p>
            </Printout>
          ))}
        </div>
        <p className="v2-label v2-audience-label">
          <span className="v2-led" aria-hidden />
          Made for
        </p>
        <Lines className="v2-audience">
          {AUDIENCES.map((a) => (
            <Line key={a.title} className="v2-audience-row">
              <b>{a.title}</b>
              <i aria-hidden />
              <span>{a.body}</span>
            </Line>
          ))}
        </Lines>
      </div>
    </section>
  );
}

export function FeaturesPage() {
  return (
    <>
      <Opening />
      <Paperwork />
      <Business />
      <Making />
      <School />
      <PlusFeatures />
      <ToolIndex />
      <Compare />
      <Data />
      <FinalCta
        word={`${COUNTS.tools} TOOLS`}
        title="Pick a tool. Start typing."
        lead="Every tool works in the phone app and on the website. Print over Bluetooth, save a PDF, or send it to your phone."
      />
    </>
  );
}
