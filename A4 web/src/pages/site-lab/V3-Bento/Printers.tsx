import { ArrowRight, BatteryFull, Bluetooth, Cloud, Flame, Globe, Hand, Printer, Smartphone, Usb } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';

import { percentOff, rupees } from '@/constants/store';
import { CONNECT_WAYS, NO_INK, PRINTER_PRODUCTS, SPEC_ROWS } from './content';
import { CtaCard } from './Home';
import { Card, Doc, EASE, PrinterShot, SectionHead, useWide } from './kit';

const CONNECT_ICONS = [Smartphone, Globe, Cloud, Printer];

/** One square millimetre, zoomed: 8 × 8 heat dots fire row by row. */
function DotSquare() {
  const reduce = useReducedMotion();
  return (
    <div className="p-dots" aria-label="8 by 8 dots in one square millimetre" role="img">
      {Array.from({ length: 64 }, (_, i) => (
        <motion.i
          key={i}
          initial={reduce ? false : { scale: 0, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ delay: Math.floor(i / 8) * 0.09 + (i % 8) * 0.02, type: 'spring', stiffness: 400, damping: 18 }}
        />
      ))}
    </div>
  );
}

export function Printers() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const liteY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const hdY = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const wide = useWide();
  return (
    <>
      <section ref={ref} className="b-sec b-hero b-hero-sub">
        <div className="b-wrap b-grid">
          <motion.div className="b-card c-12 p-hero" initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }}>
            <div className="p-hero-copy">
              <span className="b-pill">Printers</span>
              <h1 className="b-h1">
                Small printer. Real A4. <span className="hl">No ink.</span>
              </h1>
              <p className="b-lead">Seznik printers use heat, not ink. The page comes out sharp and black, and there is never a cartridge to buy.</p>
              <div className="b-row">
                <a href="/store?cat=printers" className="b-btn b-btn-green b-btn-lg">
                  Shop printers <ArrowRight size={18} />
                </a>
                <a href="#compare" className="b-btn b-btn-ghost b-btn-lg">
                  Compare
                </a>
              </div>
            </div>
            <div className="p-hero-duo">
              <motion.div className="p-hero-lite" style={reduce || !wide ? undefined : { y: liteY }} initial={reduce ? false : { opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, delay: 0.2, ease: EASE }}>
                <PrinterShot model="a4-lite" />
                <span className="p-tag">A4 Lite</span>
              </motion.div>
              <motion.div className="p-hero-hd" style={reduce || !wide ? undefined : { y: hdY }} initial={reduce ? false : { opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, delay: 0.35, ease: EASE }}>
                <PrinterShot model="a4-hd" />
                <span className="p-tag">A4 HD</span>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="b-sec" id="compare">
        <div className="b-wrap">
          <SectionHead
            num="01"
            kicker="Compare"
            title={
              <>
                A4 Lite and A4 HD. <em>Same page, your pick.</em>
              </>
            }
            lead="Both print full-width A4 pages from the app and from Chrome or Edge on a computer. The app tells them apart by their Bluetooth name."
          />
          <div className="b-grid">
            <Card className="c-6 b-pcard dark tall">
              <div className="b-pcard-art">
                <PrinterShot model="a4-lite" />
              </div>
              <span className="b-chip">A80 family</span>
              <h3 className="b-h3 lg">Seznik A4 Lite</h3>
              <p>Dark and slim. Made to live on a shop counter, in a drawer or in a bag.</p>
              <div className="p-for">
                <small>Great for</small>
                <div className="b-tags-row">
                  {['Shop counters', 'Bills on the go', 'Online sellers', 'Students'].map((t) => (
                    <span key={t} className="b-chip">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </Card>
            <Card className="c-6 b-pcard tall" delay={0.08}>
              <div className="b-pcard-art">
                <PrinterShot model="a4-hd" />
              </div>
              <span className="b-chip">TEJ / Y50 family</span>
              <h3 className="b-h3 lg">Seznik A4 HD</h3>
              <p>White and roomy. Looks at home on a study table or an office desk.</p>
              <div className="p-for">
                <small>Great for</small>
                <div className="b-tags-row">
                  {['Home & kids', 'Offices', 'Landlords', 'Tattoo stencils'].map((t) => (
                    <span key={t} className="b-chip">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </Card>
            <Card className="c-12 p-spec" tilt={0}>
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
                    <motion.tr
                      key={r.label}
                      initial={reduce ? false : { opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}>
                      <th scope="row">{r.label}</th>
                      <td>{r.lite}</td>
                      <td>{r.hd}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
              <p className="b-fine">Seznik label printers (TSPL, 100 mm labels, 8 dots/mm) work with the app for labels too.</p>
            </Card>
          </div>
        </div>
      </section>

      <section className="b-sec b-sec-tint">
        <div className="b-wrap">
          <SectionHead
            num="02"
            kicker="How it prints"
            title={
              <>
                Heat does the printing. <em>Nothing to refill.</em>
              </>
            }
            lead="A row of tiny heaters in the print head warms thermal paper, dot by dot. Where it warms, the paper turns black."
          />
          <div className="b-grid">
            <Card className="c-5 p-dots-card">
              <DotSquare />
              <p className="b-muted">
                <b>8 × 8</b> dots in every square millimetre, about 200 dpi. Each dot is one heater firing.
              </p>
            </Card>
            <div className="c-7 b-grid b-grid-inner">
              {NO_INK.map((n, i) => (
                <Card key={n.title} className="c-6" delay={i * 0.06}>
                  <span className="b-ico">{[<Flame size={18} key="f" />, <Hand size={18} key="h" />, <BatteryFull size={18} key="b" />, <Bluetooth size={18} key="t" />][i]}</span>
                  <h3 className="b-h3">{n.title}</h3>
                  <p className="b-muted">{n.body}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="b-sec" id="connect">
        <div className="b-wrap">
          <SectionHead
            num="03"
            kicker="Connection"
            title={
              <>
                Bluetooth to your phone. <em>Or straight from the browser.</em>
              </>
            }
            lead="Print from the Android app, from Chrome or Edge on a computer, or from anywhere through your phone."
          />
          <div className="b-grid">
            {CONNECT_WAYS.map((w, i) => {
              const Icon = CONNECT_ICONS[i];
              return (
                <Card key={w.title} className={`c-3 p-way ${i === 1 ? 'mint' : ''}`} delay={i * 0.07}>
                  <span className="b-ico">
                    <Icon size={20} />
                  </span>
                  <span className="b-chip">{w.tag}</span>
                  <h3 className="b-h3">{w.title}</h3>
                  <p className="b-muted">{w.body}</p>
                </Card>
              );
            })}
            <Card className="c-7 p-pair" tilt={2}>
              <div className="p-pair-art" aria-hidden>
                <div className="p-pair-laptop">
                  <div className="p-pair-screen">
                    <b>Printer</b>
                    <span className="p-pair-row">
                      <Bluetooth size={13} /> Seznik A4 Lite <em>Connected</em>
                    </span>
                    <span className="p-pair-row dim">
                      <Usb size={13} /> USB serial port
                    </span>
                    <span className="b-btn b-btn-green b-btn-sm">Print test page</span>
                  </div>
                </div>
                <div className="p-pair-beam">
                  {[0, 1, 2].map((k) => (
                    <motion.i key={k} animate={reduce ? undefined : { opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.4, repeat: Infinity, delay: k * 0.25 }} />
                  ))}
                </div>
                <div className="p-pair-printer">
                  <PrinterShot model="a4-lite" feed="labels" depth={1.8} />
                </div>
              </div>
            </Card>
            <Card className="c-5 b-list-card" delay={0.08}>
              <h3 className="b-h3">Which browser?</h3>
              <div className="p-browsers">
                <div>
                  <b>Chrome or Edge</b>
                  <span className="b-chip b-chip-green">Direct print</span>
                </div>
                <div>
                  <b>Other browsers</b>
                  <span className="b-chip">Print… / Save PDF</span>
                </div>
                <div>
                  <b>iPhone</b>
                  <span className="b-chip b-chip-warm">Send to an Android phone</span>
                </div>
              </div>
              <a href="/printer" className="b-btn b-btn-dark">
                Connect a printer <ArrowRight size={16} />
              </a>
            </Card>
          </div>
        </div>
      </section>

      <section className="b-sec b-sec-tint">
        <div className="b-wrap">
          <SectionHead num="04" kicker="The lineup" title={<>Pick your printer.</>} lead="All of them print over Bluetooth and never need ink." />
          <div className="b-grid">
            {PRINTER_PRODUCTS.map((p, i) => {
              const option = p.options[0];
              const off = percentOff(option);
              return (
                <Card key={p.id} className="c-4 p-buy" delay={i * 0.07}>
                  {p.badge ? <span className="b-chip b-chip-warm p-badge">{p.badge}</span> : null}
                  <div className="p-buy-art" aria-hidden>
                    {p.id === 'printer-a4' ? <PrinterShot model="a4-lite" /> : <Doc kind={p.id === 'printer-label' ? 'labels' : 'invoice'} />}
                  </div>
                  <h3 className="b-h3">{p.name}</h3>
                  <p className="b-muted">{p.tagline}</p>
                  <div className="p-price">
                    <b>{rupees(option.price)}</b>
                    {option.mrp && off > 0 ? (
                      <>
                        <s>{rupees(option.mrp)}</s>
                        <span className="b-chip b-chip-green">{off}% off</span>
                      </>
                    ) : null}
                  </div>
                  <small className="b-fine">{option.label}</small>
                  <a href={`/store/${p.id}`} className="b-btn b-btn-dark b-btn-block">
                    Buy <ArrowRight size={16} />
                  </a>
                </Card>
              );
            })}
            <Card className="c-6 p-paper">
              <Doc kind="ruled" />
              <div>
                <h3 className="b-h3">Thermal A4 sheets</h3>
                <p className="b-muted">Everyday sheets, long-life paper for records, fan-fold stacks, sticker sheets and tattoo stencil paper.</p>
                <a href="/store?cat=paper" className="b-link">
                  Shop A4 paper <ArrowRight size={15} />
                </a>
              </div>
            </Card>
            <Card className="c-6 p-paper" delay={0.08}>
              <Doc kind="labels" />
              <div>
                <h3 className="b-h3">Rolls and labels</h3>
                <p className="b-muted">57 mm and 80 mm billing rolls for receipt printers, and label rolls for label printers.</p>
                <a href="/store?cat=rolls" className="b-link">
                  Shop rolls <ArrowRight size={15} />
                </a>
              </div>
            </Card>
          </div>
          <p className="b-fine b-center">Keep printed pages away from heat, and store them out of direct sun so they don’t fade.</p>
        </div>
      </section>

      <CtaCard title="Get a printer that never needs ink." lead="Add it to your cart and send the order to us on WhatsApp. Then get the app and print your first page." />
    </>
  );
}
