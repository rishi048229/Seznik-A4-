import { ArrowRight, ArrowUpRight, Bot, Check, Cloud, Download, KeyRound, Laptop, Plug, Printer, ShieldCheck, Smartphone } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { Fragment, useRef, useState } from 'react';

import type { SitePage } from '../types';
import { Elev, FeedBill, Invoice, TileArt, XView } from './drawings';
import { ANYWHERE_STEPS, CLOUD_POINTS, COUNTS, FAQ, HERO_CALLOUTS, HOW_STEPS, PLAN_ROWS, PRINTABLES } from './data';
import { Count, Draw, EASE, Item, Mark, Reveal, SheetHead, Stagger, Ticks } from './kit';

type Nav = (page: SitePage) => void;

/* ------------------------------------------------------------------ Hero */

function Hero() {
  const reduce = useReducedMotion();
  const words = ['Print', 'A4', 'from', 'your', 'phone.', 'Or', 'from', 'anywhere.'];
  return (
    <section className="v5-hero v5-dark">
      <div className="v5-wrap">
        <div className="v5-hero-top">
          <div>
            <motion.p className="v5-kicker" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
              <span className="v5-dotlive" /> Seznik A4 · printer, phone app, website and cloud
            </motion.p>
            <h1 className="v5-h1">
              {words.map((w, i) => (
                <Fragment key={i}>
                  <span className="v5-h1-w">
                    <motion.span
                      className={i >= 5 ? 'is-accent' : undefined}
                      initial={reduce ? false : { y: '110%' }}
                      animate={{ y: '0%' }}
                      transition={{ duration: 0.8, delay: 0.08 + i * 0.06, ease: EASE }}>
                      {w}
                    </motion.span>
                  </span>{' '}
                </Fragment>
              ))}
            </h1>
          </div>
          <motion.div className="v5-hero-side" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.55, ease: EASE }}>
            <p className="v5-lead">
              A palm-size thermal printer, no ink, and {COUNTS.tools} ready-made tools. Make a GST bill, resume or design on your phone or on the
              website, then print it on your Seznik.
            </p>
            <div className="v5-actions">
              <a href="/download" className="v5-btn">
                <Download size={18} aria-hidden /> Download the app
              </a>
              <a href="/studio" className="v5-btn is-ghost">
                Open Studio <ArrowRight size={18} aria-hidden />
              </a>
            </div>
          </motion.div>
        </div>

        <motion.div className="v5-sheet v5-hero-sheet" initial={reduce ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.3, ease: EASE }}>
          <Ticks />
          <div className="v5-sheet-bar">
            <span>DWG A4-001</span>
            <span>Seznik A4 Lite · front view</span>
            <span>Scale 1:4</span>
          </div>
          <XView model="a4-lite" callouts={HERO_CALLOUTS} feed={<FeedBill />} onLoad label="Seznik A4 Lite printing a GST bill, with callouts for its parts" />
          <dl className="v5-sheet-tb" aria-hidden>
            <div>
              <dt>Part</dt>
              <dd>Seznik A4 Lite</dd>
            </div>
            <div>
              <dt>Family</dt>
              <dd>A80</dd>
            </div>
            <div>
              <dt>Media</dt>
              <dd>Thermal A4</dd>
            </div>
            <div>
              <dt>Ink</dt>
              <dd>None</dd>
            </div>
          </dl>
        </motion.div>

        <Stagger className="v5-specstrip" as="ul">
          {[
            { v: <>216<small>mm</small></>, k: 'Full A4 width' },
            { v: <>8<small>dots/mm</small></>, k: 'About 200 dpi' },
            { v: <Count to={0} from={9} />, k: 'Ink cartridges, ever' },
            { v: <Count to={COUNTS.tools} />, k: 'Ready-made tools' },
          ].map((s) => (
            <Item as="li" key={s.k}>
              <b>{s.v}</b>
              <span>{s.k}</span>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ What you can print */

function Printables() {
  return (
    <section className="v5-sec v5-paper" id="v5-print">
      <div className="v5-wrap">
        <SheetHead wide sheet="02" label="Parts list · what you can print" title={<>One printer. <em>Every page</em> you need.</>} lead="Bills, documents, school sheets and your own designs. Each one is a ready tool with a live A4 preview." />
        <Stagger className="v5-sched" gap={0.05}>
          {PRINTABLES.map((p, i) => (
            <Item key={p.label} className="v5-sched-cell">
              <span className="v5-sched-no">P-{String(i + 1).padStart(2, '0')}</span>
              <span className="v5-sched-icon">
                <p.icon size={22} strokeWidth={1.6} aria-hidden />
              </span>
              <b>{p.label}</b>
              <span className="v5-sched-note">{p.note}</span>
            </Item>
          ))}
          <Item className="v5-sched-cell is-total">
            <span className="v5-sched-no">Σ</span>
            <b>
              <Count to={COUNTS.tools} /> tools
            </b>
            <span className="v5-sched-note">
              {COUNTS.agreements} agreement formats · {COUNTS.labels} label sizes · {COUNTS.papers} ruled papers
            </span>
          </Item>
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ GST billing */

const GST_NOTES = [
  { k: 'A', t: 'Your shop, printed on top', b: 'Name, address, GSTIN and state code, saved once.' },
  { k: 'B', t: 'Numbered per financial year', b: 'INV/25-26/104, with your own prefix. Tax invoice, bill of supply or estimate.' },
  { k: 'C', t: 'HSN and GST rate per item', b: 'Products and customers are saved, so the next bill is a few taps.' },
  { k: 'D', t: 'Tax split for you', b: 'CGST + SGST inside your state, IGST across states. Composition dealers get a bill of supply.' },
  { k: 'E', t: 'Scan-to-pay UPI QR', b: 'Add your UPI ID and every bill carries a QR for the exact amount.' },
  { k: 'F', t: 'Amount in words, signed', b: 'Sign once with your finger in the app. Six bill designs to choose from.' },
];

function Billing() {
  return (
    <section className="v5-sec v5-dark" id="v5-gst">
      <div className="v5-wrap v5-split">
        <div>
          <SheetHead sheet="03" label="GST billing" title={<>A proper GST bill, <em>to the rupee.</em></>} lead="Fill a short form on your phone or the website. The bill is laid out on A4, taxes worked out, ready to print or send as a PDF." />
          <Stagger className="v5-notes" as="ol">
            {GST_NOTES.map((n) => (
              <Item as="li" key={n.k}>
                <span className="v5-note-k">{n.k}</span>
                <div>
                  <b>{n.t}</b>
                  <p>{n.b}</p>
                </div>
              </Item>
            ))}
          </Stagger>
          <Reveal className="v5-actions">
            <a href="/bills" className="v5-btn">
              Make a GST bill <ArrowRight size={18} aria-hidden />
            </a>
          </Reveal>
        </div>
        <Reveal className="v5-inv-wrap" y={50}>
          <span className="v5-dimv" aria-hidden>
            <i />
            <span>297 mm</span>
          </span>
          <Invoice />
          <span className="v5-dimh" aria-hidden>
            <i />
            <span>210 mm</span>
          </span>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Cloud sync */

function CloudSync() {
  const docs = ['GST bill #104', 'Resume, final', 'Shop labels', 'Class 3 worksheet'];
  return (
    <section className="v5-sec v5-paper" id="v5-cloud">
      <div className="v5-wrap">
        <SheetHead wide sheet="04" label="Seznik Cloud · Plus" title={<>Your pages follow you. <em>Phone, website, both.</em></>} lead="Sign in only if you want to. With Seznik Plus, cloud sync keeps every phone and browser you use up to date, live." />
        <Reveal className="v5-schem">
          <Ticks />
          <div className="v5-schem-node">
            <Smartphone size={30} strokeWidth={1.5} aria-hidden />
            <b>Phone app</b>
            <span>Android · works offline</span>
          </div>
          <div className="v5-schem-wire" aria-hidden>
            <span className="v5-schem-line" />
            {docs.slice(0, 2).map((d, i) => (
              <span key={d} className={`v5-pkt ${i ? 'is-back' : ''}`} style={{ animationDelay: `${i * 1.7}s` }}>
                {d}
              </span>
            ))}
          </div>
          <div className="v5-schem-node is-hub">
            <Cloud size={34} strokeWidth={1.5} aria-hidden />
            <b>Your Seznik account</b>
            <span>Synced in moments</span>
          </div>
          <div className="v5-schem-wire" aria-hidden>
            <span className="v5-schem-line" />
            {docs.slice(2).map((d, i) => (
              <span key={d} className={`v5-pkt ${i ? 'is-back' : ''}`} style={{ animationDelay: `${0.8 + i * 1.7}s` }}>
                {d}
              </span>
            ))}
          </div>
          <div className="v5-schem-node">
            <Laptop size={30} strokeWidth={1.5} aria-hidden />
            <b>Website Studio</b>
            <span>Any browser</span>
          </div>
        </Reveal>
        <Stagger className="v5-grid4">
          {CLOUD_POINTS.map((p) => (
            <Item key={p.title} className="v5-spec">
              <p.icon size={22} strokeWidth={1.6} aria-hidden />
              <b>{p.title}</b>
              <p>{p.body}</p>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Print from anywhere */

function Anywhere() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 60%'] });
  const len = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <section className="v5-sec v5-dark" id="v5-anywhere">
      <div className="v5-wrap">
        <SheetHead wide sheet="05" label="Print from anywhere · Plus" title={<>Make it on the web. <em>Print it at the shop.</em></>} lead="Your phone is the bridge to the printer. Anything you make on the website, or on another phone signed in to your account, can be sent to it and printed." />
        <div ref={ref} className="v5-flow">
          <svg className="v5-flow-wire" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden>
            <path d="M40 20H960" className="v5-flow-base" />
            <motion.path d="M40 20H960" className="v5-flow-live" style={reduce ? undefined : { pathLength: len }} />
          </svg>
          <Stagger className="v5-flow-steps" as="ol" gap={0.12}>
            {ANYWHERE_STEPS.map((s, i) => (
              <Item as="li" key={s.title} className="v5-flow-step">
                <span className="v5-flow-node">
                  <s.icon size={24} strokeWidth={1.6} aria-hidden />
                </span>
                <span className="v5-flow-n">STEP {String(i + 1).padStart(2, '0')}</span>
                <b>{s.title}</b>
                <p>{s.body}</p>
              </Item>
            ))}
          </Stagger>
        </div>
        <Reveal className="v5-callnote">
          <ShieldCheck size={20} aria-hidden />
          <p>
            <b>Note 1.</b> Seznik Cloud (part of Plus) signed in on both, and the Seznik A4 app open on the phone that is connected to the printer. Jobs
            sent while the phone is away wait in its queue.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ AI + MCP */

function Wiring({ left, mid, right, tone }: { left: string[]; mid: string; right: string[]; tone: 'a' | 'b' }) {
  const ys = (n: number) => Array.from({ length: n }, (_, i) => 30 + (i * 140) / Math.max(1, n - 1));
  const ly = ys(left.length);
  const ry = ys(right.length);
  return (
    <svg className={`v5-wiring is-${tone}`} viewBox="0 0 520 200" role="img" aria-label={`${left.join(', ')} connect to ${mid}, which ${right.join(', ').toLowerCase()}`}>
      {ly.map((y, i) => (
        <g key={`l${i}`}>
          <rect x="6" y={y - 14} width="128" height="28" rx="3" className="v5-w-term" />
          <text x="70" y={y + 4.5} textAnchor="middle" className="v5-w-text">
            {left[i]}
          </text>
          <Draw d={`M134 ${y}C180 ${y} 170 100 206 100`} className="v5-w-wire" delay={0.2 + i * 0.12} />
          <circle cx="134" cy={y} r="3.5" className="v5-w-pin" />
        </g>
      ))}
      <rect x="206" y="72" width="108" height="56" rx="4" className="v5-w-core" />
      <text x="260" y="97" textAnchor="middle" className="v5-w-core-t">
        {mid}
      </text>
      <text x="260" y="114" textAnchor="middle" className="v5-w-core-s">
        SEZNIK
      </text>
      {ry.map((y, i) => (
        <g key={`r${i}`}>
          <Draw d={`M314 100C350 100 340 ${y} 386 ${y}`} className="v5-w-wire is-out" delay={0.7 + i * 0.12} />
          <circle cx="386" cy={y} r="3.5" className="v5-w-pin" />
          <rect x="386" y={y - 14} width="128" height="28" rx="3" className="v5-w-term is-out" />
          <text x="450" y={y + 4.5} textAnchor="middle" className="v5-w-text">
            {right[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}

function ChatMock() {
  return (
    <div className="v5-chat" aria-label="Example chat with the Seznik assistant">
      <div className="v5-chat-bar">
        <Bot size={16} aria-hidden /> Seznik assistant <span className="v5-chat-model">your Claude · Haiku</span>
      </div>
      <Stagger className="v5-chat-body" gap={0.35}>
        <Item className="v5-msg is-me">Make a GST bill for Gupta Traders: 2 bags basmati 5 kg at ₹540, 5% GST.</Item>
        <Item className="v5-msg-tool">
          <Check size={14} aria-hidden /> Created INV/25-26/105
        </Item>
        <Item className="v5-billcard">
          <div className="v5-billcard-page" aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </div>
          <div>
            <b>Tax invoice · Gupta Traders</b>
            <span>₹1,080.00 + GST ₹54.00</span>
            <strong>₹1,134.00</strong>
          </div>
          <span className="v5-billcard-print">
            <Printer size={15} aria-hidden /> Print
          </span>
        </Item>
      </Stagger>
    </div>
  );
}

function Ai() {
  return (
    <section className="v5-sec v5-paper" id="v5-ai">
      <div className="v5-wrap">
        <SheetHead
          wide
          sheet="06"
          label="AI assistant + MCP · Plus"
          title={<>Bring your own AI. <em>It makes the bill.</em></>}
          lead="Connect your own Claude, Gemini or ChatGPT and ask for a bill in plain words. Or plug Seznik into the AI apps you already use."
        />
        <div className="v5-ai">
          <Reveal className="v5-ai-card">
            <Ticks />
            <span className="v5-tag">
              <KeyRound size={14} aria-hidden /> In-app assistant
            </span>
            <h3 className="v5-h3">Runs on your key, inside Seznik.</h3>
            <Wiring left={['Claude', 'Gemini', 'ChatGPT']} mid="Assistant" right={['Makes bills', 'Finds customers', 'A4 preview']} tone="a" />
            <ChatMock />
            <ul className="v5-ticklist">
              <li>Your key is stored encrypted and never shown again</li>
              <li>Seznik has no AI key and never charges for the model</li>
              <li>Up to 200 messages a month on Plus, on the app and the website</li>
              <li>The AI never prints on its own: you tap Print</li>
            </ul>
          </Reveal>
          <Reveal className="v5-ai-card is-dark" delay={0.12}>
            <Ticks />
            <span className="v5-tag">
              <Plug size={14} aria-hidden /> Seznik MCP connector
            </span>
            <h3 className="v5-h3">Or work from the AI app you already use.</h3>
            <Wiring left={['Claude', 'ChatGPT', 'Cursor']} mid="MCP" right={['create_bill', 'update_bill', 'print_document']} tone="b" />
            <div className="v5-term" aria-label="Example request in an AI app">
              <span className="v5-term-l">
                <span className="v5-term-p">you ›</span> Bill Mehta Medicals for 3 strips of paracetamol at ₹30 and print 2 copies.
              </span>
              <span className="v5-term-l is-ok">✓ create_bill · INV/25-26/106</span>
              <span className="v5-term-l is-ok">✓ print_document · sent to your phone · 2 copies</span>
              <span className="v5-term-cursor" aria-hidden />
            </div>
            <ul className="v5-ticklist">
              <li>Sign in once and allow access, from Claude, ChatGPT or Cursor</li>
              <li>Find bills and customers, create and edit bills</li>
              <li>Print jobs go to the Seznik app on your phone</li>
            </ul>
            <ol className="v5-mcp-steps">
              {['Add the Seznik connector', 'Sign in and allow', 'Ask for a bill'].map((s, i) => (
                <li key={s}>
                  <span>0{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            <a href="/account/ai" className="v5-btn is-ghost v5-ai-go">
              <Plug size={16} aria-hidden /> Connect an AI app
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Printers */

function Printers({ onNavigate }: { onNavigate: Nav }) {
  const list = [
    { model: 'a4-lite' as const, name: 'A4 Lite', fam: 'A80 family', finish: 'Charcoal', line: 'For bills, documents, homework and designs.' },
    { model: 'a4-hd' as const, name: 'A4 HD', fam: 'TEJ / Y50 family', finish: 'White', line: 'The same full-width A4 pages, in white.' },
  ];
  return (
    <section className="v5-sec v5-dark" id="v5-printers">
      <div className="v5-wrap">
        <SheetHead wide sheet="07" label="The printers" title={<>Two A4 printers. <em>One app.</em></>} lead="The app recognises your printer by its Bluetooth name when it connects and sets the page width for it." />
        <div className="v5-duo">
          {list.map((p, i) => (
            <Reveal key={p.model} className="v5-ds" delay={i * 0.12}>
              <Ticks />
              <div className="v5-ds-head">
                <span>DWG A4-00{i + 2}</span>
                <span>{p.fam}</span>
              </div>
              <div className={`v5-ds-photo is-${p.model}`}>
                <Elev model={p.model} />
              </div>
              <h3 className="v5-h3">Seznik {p.name}</h3>
              <p className="v5-muted">{p.line}</p>
              <table className="v5-mini-table">
                <tbody>
                  <tr>
                    <th>Paper</th>
                    <td>216 mm thermal, full A4</td>
                  </tr>
                  <tr>
                    <th>Resolution</th>
                    <td>8 dots/mm ≈ 200 dpi</td>
                  </tr>
                  <tr>
                    <th>Connection</th>
                    <td>Bluetooth · phone app and Chrome or Edge</td>
                  </tr>
                  <tr>
                    <th>Finish</th>
                    <td>{p.finish}</td>
                  </tr>
                </tbody>
              </table>
            </Reveal>
          ))}
        </div>
        <Reveal className="v5-actions is-center">
          <button type="button" className="v5-btn" onClick={() => onNavigate('printers')}>
            Compare the printers <ArrowRight size={18} aria-hidden />
          </button>
          <a href="/store?cat=printers" className="v5-btn is-ghost">
            Shop printers and paper
          </a>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Kids, study, labels, canvas */

function Tiles() {
  const tiles = [
    { kind: 'kids' as const, title: 'Kids corner', count: COUNTS.kids, unit: 'sheets', body: 'Tracing, puzzles, colouring, charts, crafts and routines.', to: '/kids' },
    { kind: 'study' as const, title: 'Study', count: COUNTS.study, unit: 'sheets', body: `Worksheets, exam papers, planners and ${COUNTS.papers} kinds of ruled and graph paper.`, to: '/study' },
    { kind: 'labels' as const, title: 'Labels', count: COUNTS.labels, unit: 'sizes', body: 'Sticker sheets, round labels, serial numbers and barcodes.', to: '/labels' },
    { kind: 'canvas' as const, title: 'Canvas', count: null, unit: '', body: 'Text, photos, shapes, QR codes and barcodes. Snap, rotate, undo, print true to size.', to: '/canvas' },
  ];
  return (
    <section className="v5-sec v5-paper" id="v5-tiles">
      <div className="v5-wrap">
        <SheetHead wide sheet="08" label="Kids · study · labels · canvas" title={<>For homework, the shelf <em>and your own ideas.</em></>} lead="Sheets for school and home, labels for the shop shelf, and a blank Canvas for everything else. All true to size." />
        <Stagger className="v5-tiles">
          {tiles.map((t, i) => (
            <Item key={t.kind} className="v5-tile">
              <a href={t.to} className="v5-tile-in">
                <span className="v5-tile-no">D-{String(i + 1).padStart(2, '0')}</span>
                <div className="v5-tile-art">
                  <TileArt kind={t.kind} />
                </div>
                <b className="v5-tile-title">
                  {t.title}
                  {t.count !== null ? (
                    <span>
                      {' '}
                      · <Count to={t.count} /> {t.unit}
                    </span>
                  ) : null}
                </b>
                <p>{t.body}</p>
                <span className="v5-link">
                  Open <ArrowUpRight size={16} aria-hidden />
                </span>
              </a>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ How it works */

function How() {
  return (
    <section className="v5-sec v5-dark" id="v5-how">
      <div className="v5-wrap">
        <SheetHead wide sheet="09" label="Process" title={<>Three steps. <em>No drivers.</em></>} lead="Heat does the printing: a row of tiny heaters warms thermal paper, dot by dot. Where it warms, the paper turns black." />
        <Stagger className="v5-how" as="ol" gap={0.15}>
          {HOW_STEPS.map((s, i) => (
            <Item as="li" key={s.title} className="v5-how-step">
              <span className="v5-how-n">{String(i + 1).padStart(2, '0')}</span>
              <s.icon size={26} strokeWidth={1.5} aria-hidden className="v5-how-icon" />
              <b>{s.title}</b>
              <p>{s.body}</p>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Plans */

function Plans() {
  return (
    <section className="v5-sec v5-paper" id="v5-plans">
      <div className="v5-wrap">
        <SheetHead sheet="10" label="Plans" title={<>Printing is free. <em>The cloud is optional.</em></>} lead="Your printer never needs a subscription. Plus adds the cloud, printing from anywhere and AI when you want them." align="center" />
        <Reveal className="v5-plans">
          <table className="v5-plan-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="v5-sr">Feature</span>
                </th>
                <th scope="col">
                  <span className="v5-plan-name">Free</span>
                  <span className="v5-plan-price">₹0</span>
                  <span className="v5-plan-for">For everyone with a Seznik printer</span>
                </th>
                <th scope="col" className="is-plus">
                  <span className="v5-plan-name">
                    Plus <span className="v5-chip">Coming soon</span>
                  </span>
                  <span className="v5-plan-price">Price soon</span>
                  <span className="v5-plan-for">For shops and people on more than one device</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {PLAN_ROWS.map((r) => (
                <tr key={r.label}>
                  <th scope="row">{r.label}</th>
                  <td>
                    <Mark ok={r.free} label={r.free ? 'Included' : 'Not included'} />
                  </td>
                  <td className="is-plus">
                    <Mark ok={r.plus} label={r.plus ? 'Included' : 'Not included'} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td />
                <td>
                  <a href="/download" className="v5-btn is-ghost is-block">
                    Get the app
                  </a>
                </td>
                <td className="is-plus">
                  <a href="/auth/sign-up" className="v5-btn is-block">
                    Create an account
                  </a>
                </td>
              </tr>
            </tfoot>
          </table>
          <div className="v5-plan-ctas">
            <a href="/download" className="v5-btn is-ghost">
              Get the app
            </a>
            <a href="/auth/sign-up" className="v5-btn">
              Create an account
            </a>
          </div>
        </Reveal>
        <Reveal>
          <p className="v5-foot-note">If a plan ends, your data stays yours: you can still open, export and print everything on your phone.</p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ FAQ */

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="v5-sec v5-paper is-tight" id="v5-faq">
      <div className="v5-wrap v5-faq-grid">
        <SheetHead sheet="11" label="General notes" title={<>Good to <em>know.</em></>} lead="Questions we hear most. Anything else, the support page has it." />
        <ol className="v5-faq">
          {FAQ.map((f, i) => {
            const isOpen = open === i;
            return (
              <li key={f.q} className={isOpen ? 'is-open' : undefined}>
                <button type="button" aria-expanded={isOpen} aria-controls={`v5-faq-${i}`} onClick={() => setOpen(isOpen ? -1 : i)}>
                  <span className="v5-faq-n">N{i + 1}</span>
                  <span className="v5-faq-q">{f.q}</span>
                  <span className="v5-faq-x" aria-hidden />
                </button>
                <div id={`v5-faq-${i}`} className="v5-faq-a" role="region" hidden={!isOpen}>
                  <p>{f.a}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ CTA */

export function Cta({ title, lead, primary }: { title: string; lead: string; primary?: { href: string; label: string } }) {
  const reduce = useReducedMotion();
  return (
    <section className="v5-cta v5-dark">
      <div className="v5-wrap">
        <Reveal className="v5-cta-box">
          <Ticks />
          <motion.span
            className="v5-stamp"
            aria-hidden
            initial={reduce ? false : { scale: 1.8, opacity: 0, rotate: -24 }}
            whileInView={{ scale: 1, opacity: 1, rotate: -12 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.4 }}>
            Approved
            <small>for print</small>
          </motion.span>
          <h2 className="v5-cta-title">{title}</h2>
          <p className="v5-lead">{lead}</p>
          <div className="v5-actions">
            {primary ? (
              <a href={primary.href} className="v5-btn">
                {primary.label} <ArrowRight size={18} aria-hidden />
              </a>
            ) : (
              <a href="/download" className="v5-btn">
                <Download size={18} aria-hidden /> Get the app
              </a>
            )}
            <a href="/studio" className="v5-btn is-ghost">
              Open Studio <ArrowRight size={18} aria-hidden />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Home({ onNavigate }: { onNavigate: Nav }) {
  return (
    <>
      <Hero />
      <Printables />
      <Billing />
      <CloudSync />
      <Anywhere />
      <Ai />
      <Printers onNavigate={onNavigate} />
      <Tiles />
      <How />
      <Plans />
      <Faq />
      <Cta title="Your next page is one tap away." lead="Get the phone app to print on your Seznik, or open the Studio in your browser and send the page to your phone." />
    </>
  );
}
