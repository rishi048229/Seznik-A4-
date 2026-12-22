import { ArrowRight, ArrowUpRight, BatteryFull, Bluetooth, Cloud, Flame, Globe, Hand, Printer, Smartphone, Usb } from 'lucide-react';
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { percentOff, rupees } from '@/constants/store';
import { CONNECT_WAYS, NO_INK, PRINTER_PRODUCTS, SPEC_ROWS } from './content';
import { Cta, Head, Mesh } from './Home';
import { DotMatrix, EASE, Glass, Kicker, Lines, LitPrinter, Page, Reveal, useWide } from './kit';

const CONNECT_ICONS = [Smartphone, Globe, Cloud, Printer];
const NO_INK_ICONS = [Flame, Hand, BatteryFull, Bluetooth];

/** The 8 × 8 square fires dot by dot while it is on screen. */
function FiringDots() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduce = useReducedMotion();
  const [lit, setLit] = useState(64);
  useEffect(() => {
    if (reduce || !inView) return;
    let n = 0;
    setLit(0);
    const t = window.setInterval(() => {
      n = n >= 64 + 24 ? 0 : n + 2;
      setLit(Math.min(64, n));
    }, 60);
    return () => window.clearInterval(t);
  }, [inView, reduce]);
  return (
    <div ref={ref} className="d-dots-wrap">
      <DotMatrix lit={lit} />
      <span className="d-dots-scale" aria-hidden>
        1 mm
      </span>
    </div>
  );
}

const WHO = [
  {
    model: 'a4-lite' as const,
    name: 'A4 Lite',
    family: 'A80 family',
    finish: 'Dark',
    line: 'Dark and slim. Made to live on a shop counter, in a drawer or in a bag.',
    for: ['Shop counters', 'Bills on the go', 'Online sellers', 'Students'],
  },
  {
    model: 'a4-hd' as const,
    name: 'A4 HD',
    family: 'TEJ / Y50 family',
    finish: 'White',
    line: 'White and roomy. Looks at home on a study table or an office desk.',
    for: ['Home & kids', 'Offices', 'Landlords', 'Tattoo stencils'],
  },
];

export default function Printers() {
  const reduce = useReducedMotion();
  const wide = useWide(760);
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const liteY = useTransform(scrollYProgress, [0, 1], [0, wide && !reduce ? 70 : 0]);
  const hdY = useTransform(scrollYProgress, [0, 1], [0, wide && !reduce ? 150 : 0]);
  return (
    <>
      <section ref={ref} className="d-phero">
        <Mesh variant="a" />
        <div className="d-beams" aria-hidden>
          <i />
          <i />
          <i />
        </div>
        <div className="d-spot" aria-hidden />
        <div className="d-wrap d-phero-in">
          <div className="d-phero-copy">
            <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
              <Kicker>Printers</Kicker>
            </motion.div>
            <Lines as="h1" lines={['Small printer.', 'Real A4.', 'No ink.']} glow={2} className="d-h1" />
            <Reveal delay={0.3} className="d-hero-lead">
              <p>Seznik printers use heat, not ink. The page comes out sharp and black, and there is never a cartridge to buy.</p>
            </Reveal>
            <Reveal delay={0.45} blur={false} className="d-hero-cta left">
              <a href="/store?cat=printers" className="d-btn d-btn-glow">
                Shop printers <ArrowRight size={17} />
              </a>
              <a href="#compare" className="d-btn d-btn-ghost">
                Compare
              </a>
            </Reveal>
          </div>
          <div className="d-phero-stage">
            <motion.div className="d-phero-lite" style={{ y: liteY }} initial={reduce ? false : { opacity: 0, x: -60, filter: 'brightness(0.2)' }} animate={{ opacity: 1, x: 0, filter: 'brightness(1)' }} transition={{ duration: 1.4, delay: 0.2, ease: EASE }}>
              <LitPrinter model="a4-lite" />
              <span className="d-ptag">A4 Lite</span>
            </motion.div>
            <motion.div className="d-phero-hd" style={{ y: hdY }} initial={reduce ? false : { opacity: 0, x: 60, filter: 'brightness(0.2)' }} animate={{ opacity: 1, x: 0, filter: 'brightness(1)' }} transition={{ duration: 1.4, delay: 0.4, ease: EASE }}>
              <LitPrinter model="a4-hd" />
              <span className="d-ptag">A4 HD</span>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="d-sec" id="compare">
        <div className="d-wrap">
          <Head kicker="01 · Compare" lines={['A4 Lite or A4 HD.', 'Same page, your pick.']} glow={1} lead="Both print full-width A4 pages from the app and from Chrome or Edge on a computer. The app tells them apart by their Bluetooth name." />
          <div className="d-who">
            {WHO.map((w, i) => (
              <Glass key={w.model} delay={i * 0.1} className={`d-who-card ${w.model}`}>
                <div className="d-who-art">
                  <LitPrinter model={w.model} />
                </div>
                <span className="d-tag">{w.family}</span>
                <h3>Seznik {w.name}</h3>
                <p>{w.line}</p>
                <small>Great for</small>
                <div className="d-chips">
                  {w.for.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </Glass>
            ))}
          </div>
          <Glass className="d-spec">
            <table>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr">Spec</span>
                  </th>
                  <th scope="col">A4 Lite</th>
                  <th scope="col">A4 HD</th>
                </tr>
              </thead>
              <tbody>
                {SPEC_ROWS.map((r, i) => (
                  <motion.tr key={r.label} initial={reduce ? false : { opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}>
                    <th scope="row">{r.label}</th>
                    <td>{r.lite}</td>
                    <td>{r.hd}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
            <p className="d-fine">Seznik label printers (TSPL, 100 mm labels, 8 dots/mm) work with the app for labels too.</p>
          </Glass>
        </div>
      </section>

      <section className="d-sec d-heat">
        <Mesh variant="c" />
        <div className="d-wrap d-split">
          <div>
            <Head kicker="02 · How it prints" lines={['Heat, not ink.', 'Dot by dot.']} glow={1} lead="A row of tiny heaters in the print head warms thermal paper. Where it warms, the paper turns black." />
            <Glass className="d-dots-card">
              <FiringDots />
              <p>
                <b>8 × 8</b> dots in every square millimetre, about 200 dpi. Each dot is one heater firing.
              </p>
            </Glass>
          </div>
          <div className="d-noink">
            {NO_INK.map((n, i) => {
              const Icon = NO_INK_ICONS[i];
              return (
                <Glass key={n.title} delay={i * 0.07} className="d-noink-card">
                  <Icon size={20} className="d-ico" />
                  <b>{n.title}</b>
                  <p>{n.body}</p>
                </Glass>
              );
            })}
          </div>
        </div>
      </section>

      <section className="d-sec" id="connect">
        <div className="d-wrap">
          <Head kicker="03 · Connection" lines={['Bluetooth to your phone.', 'Or straight from the browser.']} glow={1} lead="Print from the Android app, from Chrome or Edge on a computer, or from anywhere through your phone." />
          <div className="d-ways">
            {CONNECT_WAYS.map((w, i) => {
              const Icon = CONNECT_ICONS[i];
              return (
                <Glass key={w.title} delay={i * 0.07} className={`d-way ${i === 1 ? 'hot' : ''}`}>
                  <span className="d-way-ico">
                    <Icon size={20} />
                  </span>
                  <span className="d-tag sm">{w.tag}</span>
                  <b>{w.title}</b>
                  <p>{w.body}</p>
                </Glass>
              );
            })}
          </div>
          <div className="d-pair-row">
            <Glass className="d-pair">
              <div className="d-pair-win">
                <div className="d-pair-bar">
                  <span>
                    <i />
                    <i />
                    <i />
                  </span>
                  <b>seznik.in/printer</b>
                </div>
                <div className="d-pair-body">
                  <small>Printer</small>
                  <div className="d-pair-dev on">
                    <Bluetooth size={14} /> Seznik A4 Lite <em>Connected</em>
                  </div>
                  <div className="d-pair-dev">
                    <Usb size={14} /> USB serial port
                  </div>
                  <span className="d-btn d-btn-glow d-btn-sm">Print test page</span>
                </div>
              </div>
              <div className="d-pair-wave" aria-hidden>
                {[0, 1, 2].map((k) => (
                  <motion.i key={k} animate={reduce ? undefined : { opacity: [0.15, 1, 0.15], scale: [0.8, 1.1, 0.8] }} transition={{ duration: 1.4, repeat: Infinity, delay: k * 0.22 }} />
                ))}
              </div>
              <div className="d-pair-printer">
                <LitPrinter model="a4-lite" feed="labels" depth={2} reflect={false} />
              </div>
            </Glass>
            <Glass className="d-browsers" delay={0.08}>
              <h3>Which browser?</h3>
              <ul>
                <li>
                  <b>Chrome or Edge</b>
                  <span className="d-tag sm">Direct print</span>
                </li>
                <li>
                  <b>Other browsers</b>
                  <span className="d-tag sm dim">Print… / Save PDF</span>
                </li>
                <li>
                  <b>iPhone</b>
                  <span className="d-tag sm warm">Send to an Android phone</span>
                </li>
              </ul>
              <a href="/printer" className="d-btn d-btn-ghost d-btn-block">
                Connect a printer <ArrowRight size={16} />
              </a>
            </Glass>
          </div>
        </div>
      </section>

      <section className="d-sec d-lineup-sec">
        <div className="d-wrap">
          <Head center kicker="04 · The lineup" lines={['Pick your printer.']} glow={0} lead="All of them print over Bluetooth and never need ink." />
          <div className="d-lineup">
            {PRINTER_PRODUCTS.map((p, i) => {
              const option = p.options[0];
              const off = percentOff(option);
              return (
                <Glass key={p.id} delay={i * 0.08} className={`d-buy ${p.id === 'printer-a4' ? 'hero' : ''}`}>
                  {p.badge ? <span className="d-tag sm d-buy-badge">{p.badge}</span> : null}
                  <div className="d-buy-art" aria-hidden>
                    {p.id === 'printer-a4' ? <LitPrinter model="a4-lite" reflect={false} /> : <Page kind={p.id === 'printer-label' ? 'labels' : 'invoice'} />}
                  </div>
                  <h3>{p.name}</h3>
                  <p>{p.tagline}</p>
                  <div className="d-buy-price">
                    <b>{rupees(option.price)}</b>
                    {option.mrp && off > 0 ? (
                      <>
                        <s>{rupees(option.mrp)}</s>
                        <span className="d-tag sm">{off}% off</span>
                      </>
                    ) : null}
                  </div>
                  <small className="d-fine">{option.label}</small>
                  <a href={`/store/${p.id}`} className={`d-btn ${p.id === 'printer-a4' ? 'd-btn-glow' : 'd-btn-ghost'} d-btn-block`}>
                    Buy <ArrowRight size={16} />
                  </a>
                </Glass>
              );
            })}
          </div>
          <div className="d-paper-row">
            <Glass className="d-paper">
              <div className="d-paper-art">
                <Page kind="ruled" />
                <Page kind="labels" />
              </div>
              <div>
                <h3>Thermal A4 paper and sticker sheets</h3>
                <p>Everyday sheets, long-life paper for records, fan-fold stacks, sticker sheets and tattoo stencil paper.</p>
                <a href="/store?cat=paper" className="d-link">
                  Shop paper <ArrowUpRight size={15} />
                </a>
              </div>
            </Glass>
          </div>
        </div>
      </section>
      <Cta lines={['Heat. Paper.', 'Your page.']} />
    </>
  );
}
