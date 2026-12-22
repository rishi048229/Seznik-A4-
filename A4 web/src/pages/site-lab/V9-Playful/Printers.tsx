import { ArrowRight, Bluetooth, Check, Flame, Globe, Laptop, Send, ShoppingBag, Smartphone, SunDim, Usb } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import type { Nav } from './index';
import { BOUNCE, Confetti, Head, Pop, PopGroup, PopItem, Squiggle } from './bits';
import { FAMILIES } from './data';

const BITS = [
  { kind: 'star', x: '6%', y: '11%', c: 'var(--v9-sun)', s: 28, r: 0, d: 0.3 },
  { kind: 'dot', x: '92%', y: '16%', c: 'var(--v9-tomato)', s: 18, r: 0, d: 0.9 },
  { kind: 'wave', x: '86%', y: '88%', c: 'var(--v9-grape)', s: 26, r: 10, d: 0.6 },
  { kind: 'tri', x: '14%', y: '86%', c: 'var(--v9-sky)', s: 22, r: -12, d: 1.2 },
] as const;

const MODELS = [
  {
    model: 'a4-lite',
    name: 'A4 Lite',
    fam: 'A80 family',
    tone: 'tomato',
    finish: 'Graphite',
    who: 'For the busy ones: a shop counter, a school bag, a delivery bike.',
    uses: ['GST bills at the counter', 'Homework the night before', 'Shipping labels'],
  },
  {
    model: 'a4-hd',
    name: 'A4 HD',
    fam: 'TEJ / Y50 family',
    tone: 'grape',
    finish: 'White',
    who: 'For the tidy desk: home office, clinic, study table or reception.',
    uses: ['Agreements and letters', 'Study sheets and notes', 'Resumes and biodata'],
  },
];

export function PrintersPage({ go }: { go: Nav }) {
  return (
    <>
      <PrHero />
      <Twins />
      <Specs />
      <Dots />
      <Connect />
      <Paper />
      <section className="v9-sec v9-final">
        <div className="v9-wrap">
          <Pop className="v9-final-card is-simple" y={50}>
            <div className="v9-final-copy">
              <h2 className="v9-h2">Get a printer that never needs ink</h2>
              <p className="v9-lead">Add it to your cart and send the order to us on WhatsApp.</p>
              <div className="v9-cta-row">
                <a href="/store?cat=printers" className="v9-btn v9-btn-ink v9-btn-lg">
                  <ShoppingBag size={20} strokeWidth={2.6} /> Shop printers
                </a>
                <button type="button" className="v9-btn v9-btn-white v9-btn-lg" onClick={() => go('features')}>
                  See what it prints <ArrowRight size={20} strokeWidth={2.6} />
                </button>
              </div>
            </div>
          </Pop>
        </div>
      </section>
    </>
  );
}

function PrHero() {
  const reduce = useReducedMotion();
  return (
    <section className="v9-page-hero v9-pr-hero">
      <Confetti bits={[...BITS]} />
      <div className="v9-wrap">
        <motion.span className="v9-eyebrow t9-tomato" initial={reduce ? { rotate: -3 } : { opacity: 0, scale: 0.5, rotate: -14 }} animate={{ opacity: 1, scale: 1, rotate: -3 }} transition={BOUNCE}>
          Printers
        </motion.span>
        <motion.h1 className="v9-h1 v9-h1-page" initial={reduce ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ ...BOUNCE, delay: 0.1 }}>
          Small printer. Real A4. <span className="v9-under">No ink.<Squiggle /></span>
        </motion.h1>
        <motion.p className="v9-lead" initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...BOUNCE, delay: 0.25 }}>
          Seznik printers use heat, not ink. The page comes out sharp and black, and there is never a cartridge to buy.
        </motion.p>
        <div className="v9-pr-stage">
          {MODELS.map((m, i) => (
            <motion.div
              key={m.model}
              className={`v9-pr-hero-item t9-${m.tone}`}
              initial={reduce ? false : { opacity: 0, y: 140, rotate: i ? 12 : -12 }}
              animate={{ opacity: 1, y: 0, rotate: i ? 3 : -3 }}
              transition={{ ...BOUNCE, delay: 0.35 + i * 0.15 }}>
              <span className="v9-pr-pad" aria-hidden />
              <motion.img
                src={`/printers/${m.model}.webp`}
                alt={`Seznik ${m.name}`}
                animate={reduce ? undefined : { y: [0, -12, 0] }}
                transition={{ duration: 3 + i * 0.6, repeat: Infinity, ease: 'easeInOut' }}
              />
              <span className="v9-pr-name">{m.name}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Twins() {
  return (
    <section className="v9-sec">
      <div className="v9-wrap">
        <Head
          eyebrow="A4 Lite and A4 HD"
          title={
            <>
              Same pages. <span className="v9-mark t9-sun">Pick</span> your look.
            </>
          }
          lead="Both print full-width A4 from the phone app and from Chrome or Edge on a computer. The app tells them apart by their Bluetooth name."
          tone="sun"
        />
        <div className="v9-twin-grid">
          {MODELS.map((m, i) => (
            <Pop key={m.model} className={`v9-twin t9-${m.tone}`} tilt={i ? 1.2 : -1.2} delay={i * 0.08} hover>
              <div className="v9-twin-photo">
                <img src={`/printers/${m.model}.webp`} alt={`Seznik ${m.name}`} />
              </div>
              <div className="v9-twin-top">
                <h3>Seznik {m.name}</h3>
                <span className="v9-pill">{m.fam}</span>
              </div>
              <p className="v9-twin-who">{m.who}</p>
              <dl className="v9-twin-specs">
                <div>
                  <dt>Finish</dt>
                  <dd>{m.finish}</dd>
                </div>
                <div>
                  <dt>Paper</dt>
                  <dd>216 mm A4</dd>
                </div>
                <div>
                  <dt>Sharpness</dt>
                  <dd>8 dots/mm</dd>
                </div>
                <div>
                  <dt>Link</dt>
                  <dd>Bluetooth</dd>
                </div>
              </dl>
              <ul className="v9-twin-uses">
                {m.uses.map((u) => (
                  <li key={u}>
                    <Check size={16} strokeWidth={3} /> {u}
                  </li>
                ))}
              </ul>
            </Pop>
          ))}
        </div>
      </div>
    </section>
  );
}

function Specs() {
  const reduce = useReducedMotion();
  return (
    <section className="v9-sec v9-specs">
      <div className="v9-wrap">
        <Head eyebrow="Specs" title="Printers the app works with" lead="These printer families connect to the Seznik A4 app and the web Studio." tone="mint" />
        <Pop className="v9-table" tilt={0.5}>
          <div className="v9-table-row head">
            <span>Family</span>
            <span>Paper</span>
            <span>Resolution</span>
            <span>Connection</span>
          </div>
          {FAMILIES.map((f, i) => (
            <motion.div
              key={f.name}
              className="v9-table-row"
              initial={reduce ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ ...BOUNCE, delay: i * 0.08 }}>
              <span data-label="Family">
                <b>{f.name}</b>
                <small>{f.family}</small>
              </span>
              <span data-label="Paper">{f.paper}</span>
              <span data-label="Resolution">{f.resolution}</span>
              <span data-label="Connection">
                <i className="v9-pill">
                  <Bluetooth size={14} strokeWidth={2.6} /> {f.link}
                </i>
              </span>
            </motion.div>
          ))}
        </Pop>
      </div>
    </section>
  );
}

function Dots() {
  const reduce = useReducedMotion();
  return (
    <section className="v9-sec v9-dots">
      <div className="v9-wrap v9-split">
        <div>
          <Head
            align="left"
            eyebrow="How it prints"
            title={
              <>
                Heat does the printing. <span className="v9-mark t9-tomato">Nothing</span> to refill.
              </>
            }
            lead="A row of tiny heaters in the print head warms special thermal paper, dot by dot. Where it warms, the paper turns black. That’s the whole trick."
            tone="tomato"
          />
          <PopGroup className="v9-ticks" gap={0.07}>
            {['8 heaters in every millimetre, about 200 dpi', 'Sharp text and clean lines on full A4', 'Runs on battery, palm-size, no cables needed'].map((t) => (
              <PopItem key={t} className="v9-tick" hover={false}>
                <span className="v9-tick-dot">
                  <Check size={16} strokeWidth={3} />
                </span>
                {t}
              </PopItem>
            ))}
          </PopGroup>
        </div>
        <Pop className="v9-dotbox" tilt={-2} y={50}>
          <svg viewBox="0 0 160 160" role="img" aria-label="8 by 8 dots in one square millimetre">
            {Array.from({ length: 64 }, (_, k) => {
              const row = Math.floor(k / 8);
              const col = k % 8;
              return (
                <motion.circle
                  key={k}
                  cx={12 + col * 19.4}
                  cy={12 + row * 19.4}
                  r={7.2}
                  initial={reduce ? false : { scale: 0, opacity: 0 }}
                  whileInView={{ scale: 1, opacity: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ ...BOUNCE, delay: 0.2 + (row + col) * 0.04 }}
                  style={{ transformOrigin: `${12 + col * 19.4}px ${12 + row * 19.4}px` }}
                  fill={(row + col) % 5 === 0 ? 'var(--v9-tomato)' : 'var(--v9-ink)'}
                />
              );
            })}
          </svg>
          <p>
            <b>8 × 8</b> dots in 1 mm². Each dot is one heater firing.
          </p>
        </Pop>
      </div>
    </section>
  );
}

function Connect() {
  const reduce = useReducedMotion();
  return (
    <section className="v9-sec v9-connect">
      <div className="v9-wrap">
        <Head
          eyebrow="Connection"
          title={
            <>
              Three ways to <span className="v9-mark t9-sky">say hello</span>
            </>
          }
          lead="Pair once and print. Phone, computer or from anywhere through your account."
          tone="sky"
        />
        <Pop className="v9-pair" y={40}>
          <span className="v9-pair-dev">
            <Smartphone size={34} strokeWidth={2.2} />
          </span>
          <span className="v9-pair-waves" aria-hidden>
            {[0, 1, 2].map((k) => (
              <motion.i
                key={k}
                animate={reduce ? undefined : { scale: [0.6, 1.4], opacity: [0.9, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, delay: k * 0.6, ease: 'easeOut' }}
              />
            ))}
            <Bluetooth size={26} strokeWidth={2.6} />
          </span>
          <span className="v9-pair-printer">
            <img src="/printers/a4-lite.webp" alt="" />
          </span>
        </Pop>
        <PopGroup className="v9-conn-grid" gap={0.1}>
          <PopItem className="v9-conn t9-mint" tilt={-1.5}>
            <span className="v9-mini-icon">
              <Smartphone size={22} strokeWidth={2.4} />
            </span>
            <h3>Phone app</h3>
            <p>Switch on the printer, open the Seznik A4 app, tap Connect and pick it. Bluetooth, no Wi-Fi setup. Works offline.</p>
            <span className="v9-pill">
              <Bluetooth size={14} strokeWidth={2.6} /> Bluetooth
            </span>
          </PopItem>
          <PopItem className="v9-conn t9-butter" tilt={1.2}>
            <span className="v9-mini-icon">
              <Laptop size={22} strokeWidth={2.4} />
            </span>
            <h3>Website, direct</h3>
            <p>In Chrome or Edge, the web Studio talks to your printer directly over Bluetooth or a USB serial port. Nothing to install.</p>
            <span className="v9-pill">
              <Usb size={14} strokeWidth={2.6} /> Bluetooth or USB
            </span>
          </PopItem>
          <PopItem className="v9-conn t9-lilac" tilt={-1}>
            <span className="v9-mini-icon">
              <Send size={22} strokeWidth={2.4} />
            </span>
            <h3>From anywhere</h3>
            <p>With Plus, send a page from the website or another phone. The phone connected to your Seznik picks it up and prints.</p>
            <span className="v9-pill">
              <Globe size={14} strokeWidth={2.6} /> Seznik Cloud
            </span>
          </PopItem>
        </PopGroup>
        <Pop className="v9-center">
          <a href="/printer" className="v9-btn v9-btn-ink v9-btn-lg">
            <Bluetooth size={20} strokeWidth={2.6} /> Connect a printer
          </a>
        </Pop>
      </div>
    </section>
  );
}

function Paper() {
  return (
    <section className="v9-sec v9-paper-sec">
      <div className="v9-wrap">
        <Head eyebrow="Paper" title="What paper it uses" lead="Thermal paper only. The heat turns the coating black, so the paper is the only thing you refill." tone="pink" />
        <div className="v9-data-grid">
          <Pop className="v9-data-card t9-peach" tilt={-1.4} hover>
            <div className="v9-paper-art" aria-hidden>
              <i />
              <i />
              <i />
            </div>
            <h3>Thermal A4 sheets</h3>
            <p>Everyday sheets, long-life paper for records, fan-fold stacks, sticker sheets and tattoo stencil paper.</p>
            <a href="/store?cat=paper" className="v9-link">
              Shop A4 paper <ArrowRight size={18} strokeWidth={2.6} />
            </a>
          </Pop>
          <Pop className="v9-data-card t9-sky" tilt={1.4} delay={0.08} hover>
            <div className="v9-paper-art roll" aria-hidden>
              <i />
              <i />
            </div>
            <h3>Rolls and labels</h3>
            <p>57 mm and 80 mm billing rolls for receipt printers, and label rolls for label printers.</p>
            <a href="/store?cat=rolls" className="v9-link">
              Shop rolls <ArrowRight size={18} strokeWidth={2.6} />
            </a>
          </Pop>
        </div>
        <PopGroup className="v9-tips" gap={0.1}>
          <PopItem className="v9-tip" tilt={-1}>
            <Flame size={18} strokeWidth={2.6} /> Keep printed pages away from heat.
          </PopItem>
          <PopItem className="v9-tip" tilt={1}>
            <SunDim size={18} strokeWidth={2.6} /> Store them out of direct sun so they don’t fade.
          </PopItem>
        </PopGroup>
      </div>
    </section>
  );
}
