import { ArrowRight, Bluetooth, Check, Cloud, Flame, Gauge, Info, Laptop, RotateCcw, Smartphone, SunDim } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import type { SitePage } from '../types';
import { FeedBill, PrinterFeed } from './art';
import { FAMILIES } from './data';
import { Cta, PRINTER_CARDS } from './home';
import { EASE, Head, Hi, Item, Marigold, Reveal, Scribble, Stagger } from './kit';

function FeedLetter() {
  return (
    <div className="v6-fl">
      <b>RENT AGREEMENT</b>
      <Hi>किरायानामा</Hi>
      {[96, 88, 92, 70, 94, 84, 90, 60, 92, 86].map((w, i) => (
        <i key={i} style={{ width: `${w}%` }} />
      ))}
      <span className="v6-fl-sign">
        <em>Landlord</em>
        <em>Tenant</em>
      </span>
    </div>
  );
}

const DETAILS = [
  {
    kind: 'lite' as const,
    hi: 'चारकोल, कॉम्पैक्ट, पूरा A4',
    title: 'Seznik A4 Lite',
    lead: 'Seznik’s A4 thermal printer for bills, documents, homework and designs. Dark charcoal, small enough for the counter drawer.',
    facts: [
      ['Family', 'A80'],
      ['Paper', '216 mm thermal A4'],
      ['Sharpness', '8 dots/mm ≈ 200 dpi'],
      ['Connects', 'Bluetooth'],
      ['Power', 'Battery'],
      ['Finish', 'Charcoal'],
    ],
    feed: <FeedBill />,
  },
  {
    kind: 'hd' as const,
    hi: 'वही पन्ने, सफ़ेद रंग में',
    title: 'Seznik A4 HD',
    lead: 'Seznik’s A4 HD thermal printer, with the same full-width A4 pages and the same app. A clean white body for desks and front counters.',
    facts: [
      ['Family', 'TEJ / Y50'],
      ['Paper', '216 mm thermal A4'],
      ['Sharpness', '8 dots/mm ≈ 200 dpi'],
      ['Connects', 'Bluetooth'],
      ['Power', 'Battery'],
      ['Finish', 'White'],
    ],
    feed: <FeedLetter />,
  },
];

const ROUTES = [
  {
    icon: Smartphone,
    hi: 'फ़ोन से',
    t: 'Phone app, over Bluetooth',
    b: 'Switch on the printer, open the Seznik A4 app, tap Connect and pick it. The app sets the page width for your model.',
    tags: ['Android', 'Works offline'],
  },
  {
    icon: Laptop,
    hi: 'कंप्यूटर से',
    t: 'Website, direct print',
    b: 'In Chrome or Edge on a computer, open the Printer page and connect over Bluetooth, or over a serial port for classic Bluetooth or USB. Nothing to install.',
    tags: ['Chrome', 'Edge', 'Bluetooth', 'USB / serial'],
  },
  {
    icon: Cloud,
    hi: 'कहीं से भी',
    t: 'From anywhere, via your phone',
    b: 'On the website or another phone, tap Send to phone. The app on the phone connected to the printer receives the job and prints it.',
    tags: ['Plus', 'Print queue'],
  },
];

const TIPS = [
  { icon: Gauge, t: 'Print looks light?', b: 'Turn up the darkness before printing. Photos and stencils want it higher than text.' },
  { icon: RotateCcw, t: 'Page came out blank?', b: 'Thermal paper prints only on its coated side. Flip the sheet and try again.' },
  { icon: Flame, t: 'Keep away from heat', b: 'Heat can darken thermal paper. Store pages in a file.' },
  { icon: SunDim, t: 'Out of direct sun', b: 'Strong light can fade prints over time.' },
];

function Hero({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  const reduce = useReducedMotion();
  return (
    <section className="v6-phero is-printers">
      <Marigold className="v6-deco is-h1" size={110} />
      <Marigold className="v6-deco is-h2" size={60} tone="rani" />
      <div className="v6-wrap">
        <div className="v6-phero-center">
          <motion.span className="v6-hero-hi" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <Hi>स्याही की छुट्टी</Hi>
            <span>The printers</span>
          </motion.span>
          <motion.h1 className="v6-h1 is-page" initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1, ease: EASE }}>
            Small printer. Real A4. <Scribble delay={0.8}>No ink.</Scribble>
          </motion.h1>
          <motion.p className="v6-lead is-hero" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3, ease: EASE }}>
            Seznik printers use heat, not ink. The page comes out sharp and black, and there is never a cartridge to buy.
          </motion.p>
          <motion.div className="v6-actions is-center" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.45, ease: EASE }}>
            <a href="/store?cat=printers" className="v6-btn">
              Shop printers <ArrowRight size={18} aria-hidden />
            </a>
            <a href="#v6p-compare" className="v6-btn is-ghost">
              Compare
            </a>
          </motion.div>
        </div>
        <div className="v6-counterpair">
          {PRINTER_CARDS.map((c, i) => (
            <motion.div
              key={c.kind}
              className={`v6-cp is-${c.kind}`}
              initial={reduce ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 + i * 0.15, ease: EASE }}>
              <span className="v6-pricetag is-swing">
                <b>{c.name}</b>
                <small>{c.sub}</small>
              </span>
              <PrinterFeed kind={c.kind} onLoad show={0.42} delay={1.2 + i * 0.4}>
                {c.kind === 'lite' ? <FeedBill /> : <FeedLetter />}
              </PrinterFeed>
            </motion.div>
          ))}
          <span className="v6-counterpair-top" aria-hidden />
        </div>
        <div className="v6-actions is-center v6-hero-sub">
          <button type="button" className="v6-link" onClick={() => onNavigate('features')}>
            What can it print? See every feature <ArrowRight size={16} aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}

function Detail({ d, i }: { d: (typeof DETAILS)[number]; i: number }) {
  const card = PRINTER_CARDS.find((c) => c.kind === d.kind);
  return (
    <section className={`v6-band ${i ? 'is-cream2' : 'is-paper'} v6-detail${i ? ' is-flip' : ''}`} id={`v6p-${d.kind}`}>
      <div className="v6-wrap v6-detail-in">
        <Reveal className="v6-detail-art" x={i ? 40 : -40} y={0}>
          <PrinterFeed kind={d.kind} show={0.55}>
            {d.feed}
          </PrinterFeed>
        </Reveal>
        <div className="v6-detail-copy">
          <Head hi={d.hi} kicker={i ? 'Meet the HD' : 'Meet the Lite'} title={d.title} lead={d.lead} />
          <Stagger className="v6-facts-grid">
            {d.facts.map(([k, v]) => (
              <Item key={k} className="v6-fact">
                <small>{k}</small>
                <b>{v}</b>
              </Item>
            ))}
          </Stagger>
          {card ? (
            <Reveal>
              <b className="v6-small-h">Good for</b>
              <ul className="v6-ticks">
                {card.for.map((f) => (
                  <li key={f}>
                    <Check size={16} aria-hidden /> {f}
                  </li>
                ))}
              </ul>
            </Reveal>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function RateCard() {
  return (
    <section className="v6-band is-green v6-ratecard" id="v6p-compare">
      <div className="v6-jaali" aria-hidden />
      <div className="v6-wrap">
        <Head
          align="center"
          tone="dark"
          hi="आमने-सामने"
          kicker="Side by side"
          title={
            <>
              Same app. <Scribble tone="turmeric">Same pages.</Scribble>
            </>
          }
          lead="These printer families connect to the Seznik A4 app and the web Studio. These are the only specs we state."
        />
        <Reveal className="v6-table-wrap is-dark">
          <table className="v6-table is-specs">
            <thead>
              <tr>
                <th scope="col">Printer</th>
                <th scope="col">Paper</th>
                <th scope="col">Sharpness</th>
                <th scope="col">Connects</th>
                <th scope="col">Finish</th>
              </tr>
            </thead>
            <tbody>
              {FAMILIES.map((f) => (
                <tr key={f.name}>
                  <th scope="row">
                    <b>{f.name}</b>
                    <small>{f.family}</small>
                  </th>
                  <td data-label="Paper">{f.paper}</td>
                  <td data-label="Sharpness">{f.res}</td>
                  <td data-label="Connects">
                    <span className="v6-tag is-turmeric">
                      <Bluetooth size={12} aria-hidden /> {f.link}
                    </span>
                  </td>
                  <td data-label="Finish">{f.finish}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>
        <Heat />
      </div>
    </section>
  );
}

function Heat() {
  const reduce = useReducedMotion();
  return (
    <div className="v6-heat">
      <div className="v6-heat-grid" aria-hidden>
        {Array.from({ length: 64 }, (_, k) => (
          <motion.span
            key={k}
            initial={reduce ? false : { scale: 0.2, opacity: 0.25 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.2 + (Math.floor(k / 8) * 0.12 + (k % 8) * 0.03), duration: 0.3 }}
          />
        ))}
      </div>
      <Reveal className="v6-heat-copy" x={30} y={0}>
        <Hi className="v6-heat-hi">गर्मी से छपाई</Hi>
        <b className="v6-h3 is-big">8 dots in every millimetre, and not a drop of ink.</b>
        <p>Each dot is one tiny heater in the print head. The head spans the page with over 1,600 of them, and the right ones fire for every line as the paper moves past. The heat turns the coating on thermal paper black.</p>
      </Reveal>
    </div>
  );
}

function Connect() {
  return (
    <section className="v6-band is-cream v6-connect" id="v6p-connect">
      <div className="v6-wrap">
        <Head
          hi="तीन रास्ते"
          kicker="Connection"
          title={
            <>
              Three ways to <Scribble>reach the printer.</Scribble>
            </>
          }
          lead="Every route ends at the same print head. Pick the one that matches the device in your hand."
        />
        <Stagger className="v6-cards3 is-routes">
          {ROUTES.map((r, i) => (
            <Item key={r.t} className="v6-route-card">
              <span className="v6-route-num">{i + 1}</span>
              <span className="v6-card-ic is-big">
                <r.icon size={24} aria-hidden />
              </span>
              <Hi className="v6-route-hi">{r.hi}</Hi>
              <b className="v6-h3">{r.t}</b>
              <p>{r.b}</p>
              <span className="v6-route-tags">
                {r.tags.map((t) => (
                  <em key={t}>{t}</em>
                ))}
              </span>
            </Item>
          ))}
        </Stagger>
        <Reveal className="v6-note is-light">
          <Info size={20} aria-hidden />
          <p>
            Other browsers can still print through the print dialog: every tool has Print… and Save PDF for any printer the computer already uses. iPhone browsers cannot reach Bluetooth printers; make the page there and send it to an Android phone with the app.{' '}
            <a href="/printer">Connect a printer</a>
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function Paper() {
  return (
    <section className="v6-band is-saffron v6-paperband">
      <Marigold className="v6-deco is-a1" size={90} tone="turmeric" />
      <div className="v6-wrap">
        <Head
          hi="बस कागज़ भरिए"
          kicker="Paper and care"
          title={
            <>
              Paper is the only thing <Scribble tone="green">you refill.</Scribble>
            </>
          }
          lead="Thermal paper only. The heat from the printer turns the coating black."
        />
        <div className="v6-consum">
          <Reveal className="v6-consum-card">
            <span className="v6-roll" aria-hidden>
              <i />
            </span>
            <b className="v6-h3">Thermal A4 sheets</b>
            <p>Everyday sheets, long-life paper for records, fan-fold stacks, sticker sheets and tattoo stencil paper.</p>
            <a href="/store?cat=paper" className="v6-link">
              Shop A4 paper <ArrowRight size={16} aria-hidden />
            </a>
          </Reveal>
          <Reveal className="v6-consum-card" delay={0.1}>
            <span className="v6-roll is-roll" aria-hidden>
              <i />
            </span>
            <b className="v6-h3">Rolls and labels</b>
            <p>57 mm and 80 mm billing rolls for receipt printers, and label rolls for label printers.</p>
            <a href="/store?cat=rolls" className="v6-link">
              Shop rolls <ArrowRight size={16} aria-hidden />
            </a>
          </Reveal>
        </div>
        <Stagger className="v6-tips">
          {TIPS.map((t) => (
            <Item key={t.t} className="v6-tip">
              <t.icon size={22} aria-hidden />
              <b>{t.t}</b>
              <p>{t.b}</p>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

export function Printers({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <>
      <Hero onNavigate={onNavigate} />
      {DETAILS.map((d, i) => (
        <Detail key={d.kind} d={d} i={i} />
      ))}
      <RateCard />
      <Connect />
      <Paper />
      <Cta title="Get a printer that never needs ink." lead="Add it to your cart and send the order to us on WhatsApp." primary={{ label: 'Shop printers', href: '/store?cat=printers' }} />
    </>
  );
}
