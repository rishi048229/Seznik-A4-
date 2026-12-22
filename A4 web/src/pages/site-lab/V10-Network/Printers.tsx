import { ArrowRight, Bluetooth, Cloud, Flame, Laptop, Printer, ShoppingBag, Smartphone, SunDim, Usb, type LucideIcon } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import type { Nav } from './index';
import { FAMILIES } from './data';
import { EASE, Head, Item, Reveal, Stagger } from './parts';

const MODELS = [
  {
    model: 'a4-lite',
    name: 'A4 Lite',
    fam: 'A80 family',
    finish: 'Graphite',
    who: 'For the busy, on-the-go setup: a shop counter, a school bag, a delivery round.',
    best: ['GST bills at the counter', 'Homework the night before', 'Shipping labels'],
  },
  {
    model: 'a4-hd',
    name: 'A4 HD',
    fam: 'TEJ / Y50 family',
    finish: 'White',
    who: 'For a desk that stays put: home office, clinic, reception or a study table.',
    best: ['Agreements and letters', 'Study sheets and notes', 'Resumes and biodata'],
  },
];

export function PrintersPage({ go }: { go: Nav }) {
  return (
    <>
      <PrHero />
      <HeadToHead />
      <DataSheet />
      <Topology />
      <Dots />
      <Paper />
      <section className="v10-sec v10-final">
        <div className="v10-wrap">
          <Reveal className="v10-final-card is-simple" y={40}>
            <div className="v10-final-copy">
              <span className="v10-kicker">
                <i aria-hidden /> order on WhatsApp
              </span>
              <h2 className="v10-h2">Get a printer that never needs ink.</h2>
              <p className="v10-lead">Add it to your cart and send the order to us on WhatsApp.</p>
              <div className="v10-cta-row">
                <a href="/store?cat=printers" className="v10-btn v10-btn-primary v10-btn-lg">
                  <ShoppingBag size={18} /> Shop printers
                </a>
                <button type="button" className="v10-btn v10-btn-ghost v10-btn-lg" onClick={() => go('features')}>
                  See what it prints <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

function PrHero() {
  const reduce = useReducedMotion();
  return (
    <section className="v10-page-hero v10-pr-hero">
      <span className="v10-glow g1" aria-hidden />
      <span className="v10-glow g2" aria-hidden />
      <div className="v10-wrap">
        <div className="v10-pr-hero-copy">
          <motion.span className="v10-kicker" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <i aria-hidden /> Printers
          </motion.span>
          <motion.h1
            className="v10-h1 v10-h1-page"
            initial={reduce ? false : { opacity: 0, y: 30, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 1, delay: 0.1, ease: EASE }}>
            Small printer. Real A4. <span className="v10-grad-text">No ink.</span>
          </motion.h1>
          <motion.p className="v10-lead" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3, ease: EASE }}>
            Seznik printers use heat, not ink. The page comes out sharp and black, and there is never a cartridge to buy. Both connect to the phone app and to the
            website.
          </motion.p>
        </div>
        <div className="v10-stage">
          <span className="v10-stage-floor" aria-hidden />
          {MODELS.map((m, i) => (
            <motion.figure
              key={m.model}
              className={`v10-stage-item s${i}`}
              initial={reduce ? false : { opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.1, delay: 0.35 + i * 0.18, ease: EASE }}>
              <motion.img
                src={`/printers/${m.model}.webp`}
                alt={`Seznik ${m.name}`}
                animate={reduce ? undefined : { y: [0, -10, 0] }}
                transition={{ duration: 5 + i, repeat: Infinity, ease: 'easeInOut' }}
              />
              <figcaption>
                <span className="v10-mono">
                  <i /> {m.fam}
                </span>
                <b>Seznik {m.name}</b>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function HeadToHead() {
  return (
    <section className="v10-sec">
      <div className="v10-wrap">
        <Head
          align="center"
          kicker="Head to head"
          title={
            <>
              Same pages. <span className="v10-grad-text">Pick where it lives.</span>
            </>
          }
          lead="Both print full-width A4 from the phone app and from Chrome or Edge on a computer. The app tells them apart by their Bluetooth name."
        />
        <Stagger className="v10-h2h" gap={0.12}>
          {MODELS.map((m) => (
            <Item key={m.model} className="v10-h2h-card">
              <div className="v10-h2h-photo">
                <img src={`/printers/${m.model}.webp`} alt={`Seznik ${m.name}`} />
              </div>
              <h3>Seznik {m.name}</h3>
              <p className="v10-h2h-who">{m.who}</p>
              <dl className="v10-readout v10-mono">
                <div>
                  <dt>finish</dt>
                  <dd>{m.finish}</dd>
                </div>
                <div>
                  <dt>family</dt>
                  <dd>{m.fam}</dd>
                </div>
                <div>
                  <dt>paper</dt>
                  <dd>216 mm thermal, A4</dd>
                </div>
                <div>
                  <dt>resolution</dt>
                  <dd>8 dots/mm ≈ 200 dpi</dd>
                </div>
                <div>
                  <dt>link</dt>
                  <dd>Bluetooth · app + Chrome/Edge</dd>
                </div>
              </dl>
              <div className="v10-h2h-best">
                <span className="v10-mono">good for</span>
                {m.best.map((b) => (
                  <span key={b} className="v10-chip">
                    {b}
                  </span>
                ))}
              </div>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function DataSheet() {
  const reduce = useReducedMotion();
  return (
    <section className="v10-sec v10-sheet-sec">
      <div className="v10-wrap v10-compare-wrap">
        <Head kicker="Data sheet" title="Printers the app works with." lead="These printer families connect to the Seznik A4 app and the web Studio." />
        <Reveal className="v10-matrix v10-specs">
          <div className="v10-matrix-row head">
            <span className="v10-mono">family</span>
            <span className="v10-mono">paper</span>
            <span className="v10-mono">resolution</span>
            <span className="v10-mono">link</span>
          </div>
          {FAMILIES.map((f, i) => (
            <motion.div
              key={f.name}
              className="v10-matrix-row"
              initial={reduce ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: i * 0.08, ease: EASE }}>
              <span data-label="family">
                <b>{f.name}</b>
                <small className="v10-mono">{f.family}</small>
              </span>
              <span data-label="paper">{f.paper}</span>
              <span data-label="resolution">{f.resolution}</span>
              <span data-label="link">
                <em className="v10-chip">
                  <Bluetooth size={13} /> {f.link}
                </em>
              </span>
            </motion.div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

const LANES: { tag: string; t: string; b: string; nodes: { icon: LucideIcon; l: string }[]; links: string[] }[] = [
  {
    tag: 'route 01',
    t: 'Phone app',
    b: 'Switch on the printer, open the Seznik A4 app, tap Connect and pick it. Works offline.',
    nodes: [
      { icon: Smartphone, l: 'Seznik A4 app' },
      { icon: Printer, l: 'A4 Lite / A4 HD' },
    ],
    links: ['Bluetooth'],
  },
  {
    tag: 'route 02',
    t: 'Website, direct',
    b: 'In Chrome or Edge on a computer, pair the printer once and connect from the Printer page. Bluetooth, or a USB serial port. Nothing to install.',
    nodes: [
      { icon: Laptop, l: 'Chrome / Edge' },
      { icon: Printer, l: 'A4 Lite / A4 HD' },
    ],
    links: ['Bluetooth or USB'],
  },
  {
    tag: 'route 03 · Plus',
    t: 'From anywhere',
    b: 'Send a page from the website or another phone. It goes through your Seznik account to the phone connected to the printer.',
    nodes: [
      { icon: Laptop, l: 'Website or phone' },
      { icon: Cloud, l: 'Seznik account' },
      { icon: Smartphone, l: 'Your phone' },
      { icon: Printer, l: 'Printer' },
    ],
    links: ['Send to phone', 'Queue', 'Bluetooth'],
  },
];

function Topology() {
  return (
    <section className="v10-sec v10-topo" id="connect">
      <span className="v10-glow g3" aria-hidden />
      <div className="v10-wrap">
        <Head
          kicker="Connection"
          title={
            <>
              Three routes to <span className="v10-grad-text">the paper.</span>
            </>
          }
          lead="Pair once. Print from the phone app, straight from the website, or from anywhere through your account."
        />
        <div className="v10-lanes">
          {LANES.map((lane, li) => (
            <Reveal key={lane.t} className="v10-lane" delay={li * 0.08}>
              <div className="v10-lane-text">
                <span className="v10-mono v10-layer-tag">{lane.tag}</span>
                <h3>{lane.t}</h3>
                <p>{lane.b}</p>
              </div>
              <div className="v10-lane-path">
                {lane.nodes.map((n, ni) => (
                  <div key={n.l + ni} className="v10-lane-seg">
                    <span className="v10-lane-node">
                      <n.icon size={20} />
                      <small>{n.l}</small>
                    </span>
                    {ni < lane.links.length ? (
                      <span className="v10-lane-link">
                        <i aria-hidden />
                        <em className="v10-mono">
                          {lane.links[ni] === 'Bluetooth' ? <Bluetooth size={11} /> : lane.links[ni].includes('USB') ? <Usb size={11} /> : null} {lane.links[ni]}
                        </em>
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="v10-center">
          <a href="/printer" className="v10-btn v10-btn-primary v10-btn-lg">
            <Bluetooth size={18} /> Connect a printer
          </a>
        </Reveal>
      </div>
    </section>
  );
}

// 8 x 8 bitmap of the letter A: each '#' is one heater firing.
const GLYPH_A = ['..####..', '.##..##.', '##....##', '##....##', '########', '##....##', '##....##', '##....##'];

function Dots() {
  const reduce = useReducedMotion();
  return (
    <section className="v10-sec">
      <div className="v10-wrap v10-split">
        <div>
          <Head
            kicker="How it prints"
            title={
              <>
                Heat does the printing. <span className="v10-grad-text">Nothing to refill.</span>
              </>
            }
            lead="A row of tiny heaters in the print head warms special thermal paper, dot by dot. Where it warms, the paper turns black. That’s the whole trick."
          />
          <Stagger className="v10-points" gap={0.08}>
            {[
              ['8 heaters in every millimetre', 'About 200 dpi: sharp text and clean lines on full A4.'],
              ['Runs on battery', 'Palm-size, so it prints where there is no plug point.'],
              ['No cartridges, ever', 'Thermal paper is the only thing you refill.'],
            ].map(([t, b]) => (
              <Item key={t} className="v10-point">
                <span className="v10-point-icon">
                  <Flame size={18} />
                </span>
                <div>
                  <h3>{t}</h3>
                  <p>{b}</p>
                </div>
              </Item>
            ))}
          </Stagger>
        </div>
        <Reveal className="v10-heat" y={40}>
          <div className="v10-heat-grid">
            {Array.from({ length: 64 }, (_, k) => {
              const row = Math.floor(k / 8);
              const col = k % 8;
              const on = GLYPH_A[row][col] === '#';
              return (
                <motion.i
                  key={k}
                  className={on ? 'on' : undefined}
                  initial={reduce || !on ? false : { opacity: 0.1, scale: 0.5 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: 0.2 + row * 0.12 + col * 0.02, ease: EASE }}
                />
              );
            })}
          </div>
          <p className="v10-mono">
            8 × 8 dots in 1 mm² · <b>each dot is one heater firing</b>
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function Paper() {
  return (
    <section className="v10-sec">
      <div className="v10-wrap">
        <Head align="center" kicker="Paper" title="What paper it uses." lead="Thermal paper only. The heat turns the coating black, so the paper is the only thing you refill." />
        <Stagger className="v10-data-grid" gap={0.1}>
          <Item className="v10-data-card">
            <span className="v10-paper-art" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <h3>Thermal A4 sheets</h3>
            <p>Everyday sheets, long-life paper for records, fan-fold stacks, sticker sheets and tattoo stencil paper.</p>
            <a href="/store?cat=paper" className="v10-link">
              Shop A4 paper <ArrowRight size={14} />
            </a>
          </Item>
          <Item className="v10-data-card">
            <span className="v10-paper-art roll" aria-hidden>
              <i />
              <i />
            </span>
            <h3>Rolls and labels</h3>
            <p>57 mm and 80 mm billing rolls for receipt printers, and label rolls for label printers.</p>
            <a href="/store?cat=rolls" className="v10-link">
              Shop rolls <ArrowRight size={14} />
            </a>
          </Item>
        </Stagger>
        <Stagger className="v10-tips" gap={0.08}>
          <Item className="v10-tip">
            <Flame size={16} /> Keep printed pages away from heat.
          </Item>
          <Item className="v10-tip">
            <SunDim size={16} /> Store them out of direct sun so they don’t fade.
          </Item>
        </Stagger>
      </div>
    </section>
  );
}
