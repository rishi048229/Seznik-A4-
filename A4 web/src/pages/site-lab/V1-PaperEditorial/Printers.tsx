import { motion, useReducedMotion } from 'motion/react';

import type { SitePage } from '../types';
import { CONNECT_WAYS, HEAD_FACTS, LABEL_FAMILY, LINKS, PAPER, PAPER_TIPS, PRINTERS, SPECS } from './content';
import { MiniDoc } from './docs';
import { BackCover } from './Home';
import { Arrow, EASE, Headline, Item, Kicker, PrinterFeed, Rise, Sheet, Stagger, Tick } from './parts';

function Opening() {
  const reduce = useReducedMotion();
  return (
    <section className="v1-cover-wrap">
      <div className="v1-cover v1-opening">
        <span className="v1-crop tl" aria-hidden />
        <span className="v1-crop tr" aria-hidden />
        <span className="v1-crop bl" aria-hidden />
        <span className="v1-crop br" aria-hidden />
        <div className="v1-nameplate">
          <span>The hardware issue</span>
          <span className="v1-nameplate-rule" aria-hidden />
          <span>A4 Lite and A4 HD</span>
        </div>
        <div className="v1-printers-hero">
          <div className="v1-printers-hero-copy">
            <Kicker n="Printers">Thermal · A4 · Bluetooth</Kicker>
            <Headline as="h1" immediate className="v1-display" text="Small printer. Real A4. No ink." accent={['No', 'ink.']} />
            <motion.p
              className="v1-dek"
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6, ease: EASE }}>
              Seznik printers use heat, not ink. The page comes out sharp and black, and there is never a cartridge to buy.
            </motion.p>
            <motion.div
              className="v1-cta-row"
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.75, ease: EASE }}>
              <a className="v1-btn v1-btn-ink" href={LINKS.storePrinters}>
                Shop printers
              </a>
              <a className="v1-btn v1-btn-line" href="#v1p-compare">
                Compare <Arrow />
              </a>
            </motion.div>
          </div>
          <div className="v1-printers-duo">
            <div className="v1-printers-duo-item">
              <PrinterFeed model="a4-lite" delay={0.6} show={0.5}>
                <MiniDoc kind="agreement" />
              </PrinterFeed>
              <p className="v1-caption">
                <b>Fig. 1</b> A4 Lite, dark
              </p>
            </div>
            <div className="v1-printers-duo-item">
              <PrinterFeed model="a4-hd" delay={1.1} show={0.5}>
                <MiniDoc kind="resume" />
              </PrinterFeed>
              <p className="v1-caption">
                <b>Fig. 2</b> A4 HD, white
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function CompareSpecs() {
  const reduce = useReducedMotion();
  return (
    <Sheet id="v1p-compare" folio={2} running="Side by side">
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="02">Side by side</Kicker>
          <Headline className="v1-h2" text="Same page. Two printers." accent={['Two']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">Both print full-width A4 from the app and from Chrome or Edge on a computer. The app tells them apart by their Bluetooth name.</p>
        </Rise>
      </div>
      <div className="v1-spec">
        <div className="v1-spec-head" aria-hidden>
          <span />
          {PRINTERS.map((p) => (
            <Rise key={p.id} className="v1-spec-photo">
              <img src={p.src} alt="" />
            </Rise>
          ))}
        </div>
        <table className="v1-table v1-spec-table">
          <thead>
            <tr>
              <th scope="col">
                <span className="v1-sr">Spec</span>
              </th>
              {PRINTERS.map((p) => (
                <th key={p.id} scope="col">
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SPECS.map((row, i) => (
              <motion.tr
                key={row.label}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}>
                <th scope="row">{row.label}</th>
                <td>{row.lite}</td>
                <td>{row.hd}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <Rise>
        <p className="v1-caption">
          Also works with Seznik {LABEL_FAMILY.name.replace("Label", "label")}: {LABEL_FAMILY.paper}, {LABEL_FAMILY.resolution}, {LABEL_FAMILY.link}.
        </p>
      </Rise>
    </Sheet>
  );
}

function WhoFor() {
  return (
    <Sheet id="v1p-who" folio={3} running="Which one" tone="cream" tilt={-1}>
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="03">Which one is yours</Kicker>
          <Headline className="v1-h2" text="Pick the one that suits your space." accent={['your', 'space.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">The page is the same on both. The difference is where the printer lives, and what you print most.</p>
        </Rise>
      </div>
      <div className="v1-spread">
        {PRINTERS.map((p, i) => (
          <Rise key={p.id} delay={i * 0.12} className={`v1-spread-page ${i ? 'dark' : ''}`}>
            <div className="v1-spread-photo">
              <motion.img src={p.src} alt={p.name} whileHover={{ y: -6, scale: 1.02 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }} />
            </div>
            <p className="v1-spread-family">
              {p.family} · {p.finish}
            </p>
            <h3 className="v1-h3">{p.short}</h3>
            <p>{p.tagline}</p>
            <p className="v1-index-head">Good for</p>
            <ul className="v1-ticks">
              {p.forWho.map((line) => (
                <li key={line}>
                  <Tick /> {line}
                </li>
              ))}
            </ul>
            <a className="v1-link" href={LINKS.storePrinters}>
              Buy the {p.short} <Arrow />
            </a>
          </Rise>
        ))}
      </div>
    </Sheet>
  );
}

function DotSquare() {
  const reduce = useReducedMotion();
  return (
    <figure className="v1-dots">
      <svg viewBox="0 0 120 120" role="img" aria-label="8 by 8 dots in one square millimetre">
        {Array.from({ length: 64 }, (_, i) => (
          <motion.circle
            key={i}
            cx={7.5 + (i % 8) * 15}
            cy={7.5 + Math.floor(i / 8) * 15}
            r={5}
            initial={reduce ? false : { scale: 0, opacity: 0.2 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: Math.floor(i / 8) * 0.12 + (i % 8) * 0.02 }}
          />
        ))}
      </svg>
      <figcaption>
        <b>8 × 8</b> dots in one square millimetre, about 200 dpi
      </figcaption>
    </figure>
  );
}

function HowItPrints() {
  return (
    <Sheet id="v1p-heat" folio={4} running="How it prints">
      <div className="v1-heat">
        <div>
          <Kicker n="04">The science</Kicker>
          <Headline className="v1-h2" text="Heat in, black dots out." accent={['Heat']} />
          <Rise delay={0.1}>
            <p className="v1-lead">Thermal printing has been in shop receipts for decades. Seznik brings it to full A4 pages you can carry anywhere.</p>
          </Rise>
          <Stagger as="ol" className="v1-numbered">
            {HEAD_FACTS.map((fact, i) => (
              <Item as="li" key={fact.title}>
                <span className="v1-numbered-n">{i + 1}</span>
                <div>
                  <h3>{fact.title}</h3>
                  <p>{fact.body}</p>
                </div>
              </Item>
            ))}
          </Stagger>
        </div>
        <Rise y={30} delay={0.1}>
          <DotSquare />
        </Rise>
      </div>
    </Sheet>
  );
}

function Connection({ onNavigate }: { onNavigate: (page: SitePage) => void }) {
  return (
    <Sheet id="v1p-connect" folio={5} running="Connection" tone="ink" tilt={-1}>
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="05">Connection</Kicker>
          <Headline className="v1-h2" text="Phone, browser, or from anywhere." accent={['anywhere.']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">No drivers and no Wi-Fi setup. Pair once, then print from the app, straight from the website, or send a page to your phone.</p>
        </Rise>
      </div>
      <Stagger className="v1-columns three v1-connect">
        {CONNECT_WAYS.map((way, i) => (
          <Item key={way.title} className="v1-col">
            <span className="v1-plus-n">{String(i + 1).padStart(2, '0')}</span>
            <p className="v1-plus-kicker">{way.tag}</p>
            <h3 className="v1-h3">{way.title}</h3>
            <p>{way.body}</p>
          </Item>
        ))}
      </Stagger>
      <Rise>
        <div className="v1-cta-row">
          <a className="v1-btn v1-btn-paper" href={LINKS.printer}>
            Connect a printer
          </a>
          <button type="button" className="v1-btn v1-btn-line-light" onClick={() => onNavigate('features')}>
            What it prints <Arrow />
          </button>
        </div>
      </Rise>
      <Rise>
        <p className="v1-caption">iPhone browsers cannot reach Bluetooth printers. Make the page on an iPhone and send it to an Android phone with the app, or save a PDF.</p>
      </Rise>
    </Sheet>
  );
}

function Paper() {
  return (
    <Sheet id="v1p-paper" folio={6} running="Paper">
      <div className="v1-split v1-split-head">
        <div>
          <Kicker n="06">Paper</Kicker>
          <Headline className="v1-h2" text="The only thing you refill." accent={['only']} />
        </div>
        <Rise delay={0.15}>
          <p className="v1-lead">Thermal paper only. The heat from the printer turns its coating black, so there is no ink, toner or ribbon.</p>
        </Rise>
      </div>
      <Stagger className="v1-columns two v1-paper">
        {PAPER.map((item, i) => (
          <Item key={item.title} className="v1-col">
            <div className="v1-paper-art" aria-hidden>
              {i === 0 ? (
                <>
                  <span />
                  <span />
                  <span />
                </>
              ) : (
                <i />
              )}
            </div>
            <h3 className="v1-h3">{item.title}</h3>
            <p>{item.body}</p>
            <a className="v1-link" href={item.href}>
              Shop {i ? 'rolls' : 'A4 paper'} <Arrow />
            </a>
          </Item>
        ))}
      </Stagger>
      <Stagger as="ul" className="v1-tips">
        {PAPER_TIPS.map((tip) => (
          <Item as="li" key={tip}>
            {tip}
          </Item>
        ))}
      </Stagger>
    </Sheet>
  );
}

export function PrintersPage({ onNavigate }: { onNavigate: (page: SitePage) => void }) {
  return (
    <>
      <Opening />
      <div className="v1-stack">
        <CompareSpecs />
        <WhoFor />
        <HowItPrints />
        <Connection onNavigate={onNavigate} />
        <Paper />
      </div>
      <BackCover
        title="Get a printer that never needs ink."
        accent={['never']}
        dek="Add it to your cart and send the order to us on WhatsApp."
        primary={{ label: 'Shop printers', href: LINKS.storePrinters }}
        secondary={{ label: 'See what it prints', onClick: () => onNavigate('features') }}
      />
    </>
  );
}
