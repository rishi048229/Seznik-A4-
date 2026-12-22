import { ArrowRight, Bluetooth, Cloud, Flame, Gauge, Laptop, RotateCcw, Smartphone, SunDim } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import type { SitePage } from '../types';
import { PHOTO, XView, type Callout } from './drawings';
import { FAMILIES } from './data';
import { Cta } from './home';
import { Draw, EASE, Item, Reveal, SheetHead, Stagger, Ticks } from './kit';

const LITE: Callout[] = [
  { n: '01', title: 'Power key', sub: 'Ring glows green when ready', at: [0.105, 0.27], label: [30, 6], side: 'l', via: [[49.4, 6]] },
  { n: '02', title: 'A80 family', sub: 'Known by its Bluetooth name', at: [0.86, 0.3], label: [170, 6], side: 'r', via: [[146.1, 6]] },
  { n: '03', title: 'Paper slot', sub: '216 mm thermal A4', at: [0.145, 0.81], label: [30, 46], side: 'l', via: [[44, 46]] },
  { n: '04', title: 'Print head', sub: '8 dots per mm ≈ 200 dpi', at: [0.855, 0.81], label: [170, 46], side: 'r', via: [[156, 46]] },
  { n: '05', title: 'Homework', sub: 'Straight from the phone', at: [0.145, 1.75], label: [30, 63.5], side: 'l' },
  { n: '06', title: 'Battery', sub: 'Print without a plug point', at: [0.855, 1.75], label: [170, 63.5], side: 'r' },
];

const HD: Callout[] = [
  { n: '01', title: 'Power key', sub: 'Ring glows green when ready', at: [0.18, 0.3], label: [30, 5], side: 'l', via: [[62.9, 5]] },
  { n: '02', title: 'TEJ / Y50 family', sub: 'Known by its Bluetooth name', at: [0.85, 0.27], label: [170, 5], side: 'r', via: [[140.6, 5]] },
  { n: '03', title: 'Paper slot', sub: '216 mm thermal A4', at: [0.117, 0.765], label: [30, 48], side: 'l', via: [[44, 48]] },
  { n: '04', title: 'Print head', sub: '8 dots per mm ≈ 200 dpi', at: [0.883, 0.765], label: [170, 48], side: 'r', via: [[156, 48]] },
  { n: '05', title: 'Letters and forms', sub: 'Agreements, receipts, slips', at: [0.117, 1.55], label: [30, 66.9], side: 'l' },
  { n: '06', title: 'White finish', sub: 'For desks and counters', at: [0.883, 1.55], label: [170, 66.9], side: 'r' },
];

function FeedWorksheet() {
  return (
    <div className="v5-feedbill is-sheet">
      <div className="v5-fb-top">
        <b>Practice: letter A</b>
        <span>Class 1</span>
      </div>
      <div className="v5-fb-trace" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i}>A</span>
        ))}
      </div>
      <div className="v5-fb-trace is-light" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i}>a</span>
        ))}
      </div>
    </div>
  );
}

function FeedLetter() {
  return (
    <div className="v5-feedbill is-sheet">
      <div className="v5-fb-top is-center">
        <b>RENT AGREEMENT</b>
      </div>
      <div className="v5-fb-para" aria-hidden>
        {[96, 88, 92, 70, 94, 84, 60].map((w, i) => (
          <i key={i} style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}

function DotGrid() {
  return (
    <svg viewBox="0 0 200 200" className="v5-dotgrid" role="img" aria-label="8 by 8 heating dots in one square millimetre">
      <rect x="10" y="10" width="180" height="180" className="v5-dotgrid-frame" />
      {Array.from({ length: 64 }, (_, k) => {
        const r = Math.floor(k / 8);
        const c = k % 8;
        return <circle key={k} cx={21.25 + c * 22.5} cy={21.25 + r * 22.5} r="7" className="v5-dotgrid-dot" style={{ animationDelay: `${r * 0.18 + c * 0.03}s` }} />;
      })}
      <path d="M10 198H190M10 194V202M190 194V202" className="v5-dotgrid-dim" />
    </svg>
  );
}

function Elevation() {
  const reduce = useReducedMotion();
  return (
    <div className="v5-elev" aria-hidden>
      {(['a4-lite', 'a4-hd'] as const).map((m, i) => {
        const info = PHOTO[m];
        return (
          <motion.div
            key={m}
            className={`v5-elev-item is-${m}`}
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.3 + i * 0.2, ease: EASE }}>
            <span className="v5-elev-tag">
              {String.fromCharCode(65 + i)} · {info.name}
            </span>
            <div className="v5-elev-photo" style={{ aspectRatio: String(info.ar) }}>
              <img src={info.src} alt="" />
              <span className="v5-elev-dim" style={{ left: `${info.slot.x0 * 100}%`, right: `${(1 - info.slot.x1) * 100}%` }}>
                <i />
                <b>216 mm</b>
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

const ROUTES = [
  {
    icon: Smartphone,
    code: 'R1',
    t: 'Phone app, over Bluetooth',
    b: 'Switch on the printer, open the Seznik A4 app, tap Connect and pick it. The app sets the page width for your model.',
    tags: ['Android', 'Works offline'],
  },
  {
    icon: Laptop,
    code: 'R2',
    t: 'Website, direct print',
    b: 'In Chrome or Edge on a computer, open the Printer page and connect over Bluetooth, or over a serial port for classic Bluetooth or USB. Nothing to install.',
    tags: ['Chrome', 'Edge', 'Bluetooth', 'USB / serial'],
  },
  {
    icon: Cloud,
    code: 'R3',
    t: 'From anywhere, via your phone',
    b: 'On the website or another phone, tap Send to phone. The app on the phone connected to the printer receives the job and prints it.',
    tags: ['Plus', 'Print queue'],
  },
];

export function Printers({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  const reduce = useReducedMotion();
  return (
    <>
      <section className="v5-hero v5-dark is-page">
        <div className="v5-wrap">
          <div className="v5-page-hero is-printers">
            <div>
              <motion.p className="v5-kicker" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }}>
                <span className="v5-dotlive" /> Drawing set · Printers
              </motion.p>
              <motion.h1 className="v5-h1 is-page" initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }}>
                Small printer. Real A4. <span className="is-accent">No ink.</span>
              </motion.h1>
              <motion.p className="v5-lead" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2, ease: EASE }}>
                Seznik printers use heat, not ink. The page comes out sharp and black, and there is never a cartridge to buy.
              </motion.p>
              <motion.div className="v5-actions" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
                <a href="/store?cat=printers" className="v5-btn">
                  Shop printers <ArrowRight size={18} aria-hidden />
                </a>
                <a href="#v5p-compare" className="v5-btn is-ghost">
                  Compare specs
                </a>
              </motion.div>
            </div>
            <div className="v5-sheet is-elev">
              <Ticks />
              <div className="v5-sheet-bar">
                <span>DWG A4-002/003</span>
                <span>Front elevations</span>
                <span>Not to scale</span>
              </div>
              <Elevation />
            </div>
          </div>
        </div>
      </section>

      <section className="v5-sec v5-paper" id="v5p-lite">
        <div className="v5-wrap">
          <SheetHead sheet="P01" label="Datasheet · A80 family" title={<>Seznik A4 Lite. <em>Charcoal, compact, full A4.</em></>} lead="Seznik’s A4 thermal printer for bills, documents, homework and designs." />
          <Reveal className="v5-sheet is-light">
            <Ticks />
            <div className="v5-sheet-bar">
              <span>DWG A4-002</span>
              <span>Seznik A4 Lite · front view</span>
              <span>Rev 26.12</span>
            </div>
            <XView model="a4-lite" callouts={LITE} feed={<FeedWorksheet />} label="Seznik A4 Lite printing a worksheet, with callouts" />
          </Reveal>
        </div>
      </section>

      <section className="v5-sec v5-dark" id="v5p-hd">
        <div className="v5-wrap">
          <SheetHead sheet="P02" label="Datasheet · TEJ / Y50 family" title={<>Seznik A4 HD. <em>The same pages, in white.</em></>} lead="Seznik’s A4 HD thermal printer, with the same full-width A4 pages and the same app." />
          <Reveal className="v5-sheet is-light">
            <Ticks />
            <div className="v5-sheet-bar">
              <span>DWG A4-003</span>
              <span>Seznik A4 HD · front view</span>
              <span>Rev 26.12</span>
            </div>
            <XView model="a4-hd" callouts={HD} feed={<FeedLetter />} feedDepth={1.1} box={{ left: 21, top: 8, width: 58 }} label="Seznik A4 HD printing a rent agreement, with callouts" />
          </Reveal>
        </div>
      </section>

      <section className="v5-sec v5-paper" id="v5p-compare">
        <div className="v5-wrap">
          <SheetHead sheet="P03" label="Specification table" title={<>Side by side. <em>Same app, same pages.</em></>} lead="These printer families connect to the Seznik A4 app and the web Studio. These are the only specs we state." />
          <Reveal className="v5-cmp-wrap is-light">
            <table className="v5-cmp is-specs">
              <thead>
                <tr>
                  <th scope="col">Family</th>
                  <th scope="col">Paper</th>
                  <th scope="col">Resolution</th>
                  <th scope="col">Connection</th>
                  <th scope="col">Finish</th>
                </tr>
              </thead>
              <tbody>
                {FAMILIES.map((f, i) => (
                  <motion.tr
                    key={f.name}
                    initial={reduce ? false : { opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: i * 0.1, ease: EASE }}>
                    <th scope="row" data-label="Family">
                      <b>{f.name}</b>
                      <small>{f.family}</small>
                    </th>
                    <td data-label="Paper">{f.paper}</td>
                    <td data-label="Resolution">{f.res}</td>
                    <td data-label="Connection">
                      <span className="v5-chip is-green">{f.link}</span>
                    </td>
                    <td data-label="Finish">{f.finish}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </Reveal>
          <div className="v5-split is-center v5-dots-row">
            <Reveal>
              <DotGrid />
            </Reveal>
            <Reveal delay={0.1}>
              <span className="v5-spec-code">DETAIL B · 1 mm² at 40:1</span>
              <h3 className="v5-h3">8 × 8 dots in every square millimetre.</h3>
              <p className="v5-muted">
                Each dot is one tiny heater in the print head. The head spans the page with over 1,600 of them, and the right ones fire for every line as the
                paper moves past. Together they draw sharp text and clean lines.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="v5-sec v5-dark" id="v5p-who">
        <div className="v5-wrap">
          <SheetHead sheet="P04" label="Who each is for" title={<>Pick by where it lives. <em>Both print the same.</em></>} lead="Print quality, paper and the app are the same. Choose the family and the finish that suit your counter, desk or bag." />
          <div className="v5-duo is-flat">
            {[
              {
                name: 'A4 Lite',
                tone: 'is-lite',
                for: ['Shop counters and billing desks', 'Students and homework in a school bag', 'Field work, where there is no plug point', 'Anyone who wants a dark, low-key finish'],
              },
              {
                name: 'A4 HD',
                tone: 'is-hd',
                for: ['Offices, clinics and front desks', 'Agreements, letters, receipts and slips', 'Homes with kids’ worksheets and charts', 'Anyone who prefers a clean white finish'],
              },
            ].map((p, i) => (
              <Reveal key={p.name} className={`v5-who ${p.tone}`} delay={i * 0.1}>
                <Ticks />
                <b className="v5-h3">{p.name}</b>
                <ul className="v5-ticklist">
                  {p.for.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="v5-sec v5-paper" id="v5p-connect">
        <div className="v5-wrap">
          <SheetHead sheet="P05" label="Connection" title={<>Three ways to <em>reach the printer.</em></>} lead="Every route ends at the same print head. Pick the one that matches the device in your hand." />
          <Stagger className="v5-routes" gap={0.12}>
            {ROUTES.map((r) => (
              <Item key={r.code} className="v5-route">
                <Ticks />
                <div className="v5-route-wire" aria-hidden>
                  <span className="v5-route-node">
                    <r.icon size={22} strokeWidth={1.6} />
                  </span>
                  <svg viewBox="0 0 120 20" preserveAspectRatio="none">
                    <Draw d="M0 10H120" className="v5-route-line" duration={0.8} delay={0.3} />
                  </svg>
                  <span className="v5-route-node is-end">A4</span>
                </div>
                <span className="v5-spec-code">{r.code}</span>
                <b>{r.t}</b>
                <p>{r.b}</p>
                <div className="v5-route-tags">
                  {r.tags.map((t) => (
                    <span key={t} className="v5-chip">
                      {t}
                    </span>
                  ))}
                </div>
              </Item>
            ))}
          </Stagger>
          <Reveal className="v5-callnote is-light">
            <Bluetooth size={20} aria-hidden />
            <p>
              <b>Note 2.</b> Other browsers can still print through the print dialog: every tool has Print… and Save PDF for any printer the computer already
              uses. iPhone browsers cannot reach Bluetooth printers; make the page there and send it to an Android phone with the app.{' '}
              <a href="/printer">Connect a printer</a>
            </p>
          </Reveal>
        </div>
      </section>

      <section className="v5-sec v5-dark" id="v5p-paper">
        <div className="v5-wrap">
          <SheetHead sheet="P06" label="Consumables" title={<>Paper is the only <em>thing you refill.</em></>} lead="Thermal paper only. The heat from the printer turns the coating black." />
          <div className="v5-duo is-flat">
            <Reveal className="v5-mode is-dark">
              <Ticks />
              <span className="v5-spec-code">C1</span>
              <b>Thermal A4 sheets</b>
              <p>Everyday sheets, long-life paper for records, fan-fold stacks, sticker sheets and tattoo stencil paper.</p>
              <a href="/store?cat=paper" className="v5-link">
                Shop A4 paper <ArrowRight size={16} aria-hidden />
              </a>
            </Reveal>
            <Reveal className="v5-mode is-dark" delay={0.1}>
              <Ticks />
              <span className="v5-spec-code">C2</span>
              <b>Rolls and labels</b>
              <p>57 mm and 80 mm billing rolls for receipt printers, and label rolls for label printers.</p>
              <a href="/store?cat=rolls" className="v5-link">
                Shop rolls <ArrowRight size={16} aria-hidden />
              </a>
            </Reveal>
          </div>
          <Stagger className="v5-grid4 is-tips">
            {[
              { icon: Gauge, t: 'Print looks light?', b: 'Turn up the darkness before printing. Photos and stencils want it higher than text.' },
              { icon: RotateCcw, t: 'Page came out blank?', b: 'Thermal paper prints only on its coated side. Flip the sheet and try again.' },
              { icon: Flame, t: 'Keep away from heat', b: 'Heat can darken thermal paper. Store pages in a file.' },
              { icon: SunDim, t: 'Out of direct sun', b: 'Strong light can fade prints over time.' },
            ].map((t) => (
              <Item key={t.t} className="v5-spec">
                <t.icon size={22} strokeWidth={1.6} aria-hidden />
                <b>{t.t}</b>
                <p>{t.b}</p>
              </Item>
            ))}
          </Stagger>
          <Reveal className="v5-actions is-center">
            <button type="button" className="v5-btn is-ghost" onClick={() => onNavigate('features')}>
              See what it prints <ArrowRight size={18} aria-hidden />
            </button>
          </Reveal>
        </div>
      </section>

      <Cta title="Get a printer that never needs ink." lead="Add it to your cart and send the order to us on WhatsApp." primary={{ href: '/store?cat=printers', label: 'Shop printers' }} />
    </>
  );
}
