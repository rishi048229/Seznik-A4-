import { ArrowRight, Check, Flame, SunDim } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';

import { STORE_PRODUCTS, percentOff, rupees, type StoreProduct } from '@/constants/store';
import { EASE, Reveal, SectionHead, Stagger, StaggerItem, TiltCard } from '~/components/motion';
import { PrinterPhoto, PRINTER_PHOTO_INFO, type PrinterPhotoModel } from '~/components/PrinterPhoto';
import { PairingArt } from '~/pages/site/parts/Art';
import { CtaBand, PageHero } from '~/pages/site/parts/PageBits';
import { StoreArt } from '~/pages/store/StoreArt';

import './site-pages.css';

const PRINTERS = STORE_PRODUCTS.filter((item) => item.category === 'printers');

/** The printer families the app supports. These are the only specs the site states. */
const FAMILIES = [
  { name: 'A4 Lite (A80)', paper: '216 mm wide', dots: 8, resolution: '8 dots/mm ≈ 200 dpi', link: 'Bluetooth' },
  { name: 'A4 HD (TEJ / Y50)', paper: '216 mm wide', dots: 8, resolution: '8 dots/mm ≈ 200 dpi', link: 'Bluetooth' },
  { name: 'Label printers (TSPL)', paper: '100 mm labels', dots: 8, resolution: '8 dots/mm', link: 'Bluetooth' },
];

function PrinterCard({ product, index }: { product: StoreProduct; index: number }) {
  const option = product.options[0];
  const off = percentOff(option);
  return (
    <StaggerItem className="pr-card-wrap">
      <TiltCard className="panel pr-card">
        <div className="pr-art" style={{ animationDelay: `${index * -1.3}s` }}>
          <StoreArt kind={product.art} size={190} />
        </div>
        {product.badge ? <span className="chip chip-peach pr-badge">{product.badge}</span> : null}
        <div className="pr-card-body">
          <h3 className="h-card">{product.name}</h3>
          <p className="muted">{product.tagline}</p>
          <ul className="site-list">
            {product.points.map((point) => (
              <li key={point}>
                <Check size={16} aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="pr-buy">
          <div className="pr-price">
            <b className="tabular">{rupees(option.price)}</b>
            {option.mrp && off > 0 ? (
              <>
                <s className="tabular">{rupees(option.mrp)}</s>
                <span className="chip chip-green">{off}% off</span>
              </>
            ) : null}
            <small>{option.label}</small>
          </div>
          <Link to={`/store/${product.id}`} className="btn btn-primary">
            Buy <ArrowRight size={16} className="arrow" aria-hidden />
          </Link>
        </div>
      </TiltCard>
    </StaggerItem>
  );
}

/** One square millimetre, zoomed in: how many heat dots each family prints. */
function DotSquare({ dots, label }: { dots: number; label: string }) {
  const step = 120 / dots;
  return (
    <figure className="pr-dots">
      <svg viewBox="0 0 120 120" role="img" aria-label={`${dots} by ${dots} dots in one square millimetre`}>
        <rect x="0" y="0" width="120" height="120" rx="8" className="pr-dots-bg" />
        {Array.from({ length: dots }, (_, row) => (
          <g key={row} className="pr-dots-row" style={{ animationDelay: `${row * 0.08}s` }}>
            {Array.from({ length: dots }, (_, col) => (
              <circle key={col} cx={step * col + step / 2} cy={step * row + step / 2} r={step * 0.34} />
            ))}
          </g>
        ))}
      </svg>
      <figcaption>
        <b>{dots} × {dots}</b> dots in 1 mm² · {label}
      </figcaption>
    </figure>
  );
}

function SpecTable() {
  const reduce = useReducedMotion();
  return (
    <div className="panel pr-table">
      <table>
        <thead>
          <tr>
            <th scope="col">Family</th>
            <th scope="col">Paper</th>
            <th scope="col">Resolution</th>
            <th scope="col">Connection</th>
          </tr>
        </thead>
        <tbody>
          {FAMILIES.map((family, i) => (
            <motion.tr
              key={family.name}
              initial={reduce ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.5, delay: i * 0.08, ease: EASE }}>
              <th scope="row" data-label="Family">
                {family.name}
              </th>
              <td data-label="Paper">{family.paper}</td>
              <td data-label="Resolution">{family.resolution}</td>
              <td data-label="Connection">
                <span className="chip chip-green">{family.link}</span>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Printers() {
  return (
    <>
      <PageHero
        eyebrow="Printers"
        title="Small printer. Real A4. No ink."
        accent={['No', 'ink.']}
        lead="Seznik printers use heat, not ink. The page comes out sharp and black, and there is never a cartridge to buy.">
        <Reveal delay={0.35} y={24} className="pr-hero-art pr-hero-duo">
          <PrinterPhoto model="a4-lite" float />
          <PrinterPhoto model="a4-hd" float />
        </Reveal>
      </PageHero>

      <section className="band">
        <div className="container">
          <SectionHead
            eyebrow="A4 printers"
            title="A4 Lite and A4 HD"
            accent={['A4', 'HD']}
            lead="Both print full-width A4 pages from the app and from Chrome or Edge on a computer. The app tells them apart by their Bluetooth name."
          />
          <Stagger className="pr-family" gap={0.12}>
            {(['a4-lite', 'a4-hd'] as PrinterPhotoModel[]).map((model, i) => (
              <StaggerItem key={model}>
                <TiltCard className={`panel pr-family-card ${i === 1 ? 'dark' : ''}`} max={5}>
                  <div className="pr-family-art">
                    <PrinterPhoto model={model} float />
                  </div>
                  <span className="chip chip-green">{PRINTER_PHOTO_INFO[model].family}</span>
                  <h3 className="h-card">{PRINTER_PHOTO_INFO[model].name}</h3>
                  <ul className="site-list">
                    <li>
                      <Check size={16} aria-hidden /> 216 mm thermal paper, full A4 pages
                    </li>
                    <li>
                      <Check size={16} aria-hidden /> 8 dots per mm (about 200 dpi)
                    </li>
                    <li>
                      <Check size={16} aria-hidden /> Bluetooth: phone app and Chrome or Edge on a computer
                    </li>
                  </ul>
                </TiltCard>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="band band-alt">
        <div className="container">
          <SectionHead eyebrow="The lineup" title="Pick your printer" accent={['printer']} lead="All of them print over Bluetooth and never need ink." />
          <Stagger className="grid-3 pr-grid" gap={0.12}>
            {PRINTERS.map((product, i) => (
              <PrinterCard key={product.id} product={product} index={i} />
            ))}
          </Stagger>
        </div>
      </section>

      <section className="band">
        <div className="container">
          <SectionHead
            eyebrow="Specs"
            title="Printers the app works with"
            accent={['app']}
            lead="These printer families connect to the A4 Print app and the web Studio."
          />
          <Reveal>
            <SpecTable />
          </Reveal>
          <Stagger className="pr-dots-row-wrap" gap={0.15}>
            <StaggerItem>
              <DotSquare dots={8} label="8 dots in every mm ≈ 200 dpi" />
            </StaggerItem>
          </Stagger>
          <Reveal>
            <p className="caption pr-dots-note">Each dot is one tiny heater in the print head. Together they draw sharp text and clean lines.</p>
          </Reveal>
        </div>
      </section>

      <section className="band band-alt">
        <div className="container">
          <SectionHead
            eyebrow="Paper"
            title="What paper it uses"
            accent={['paper']}
            lead="Thermal paper only. The heat from the printer turns the coating black, so the paper is the only thing you refill."
          />
          <Stagger className="grid-2" gap={0.12}>
            <StaggerItem>
              <Link to="/store?cat=paper" className="panel panel-hover pr-paper">
                <StoreArt kind="sheets" size={120} />
                <div>
                  <h3 className="h-card">Thermal A4 sheets</h3>
                  <p className="muted">Everyday sheets, long-life paper for records, fan-fold stacks, sticker sheets and tattoo stencil paper.</p>
                  <span className="site-link pr-paper-go">
                    Shop A4 paper <ArrowRight size={16} aria-hidden />
                  </span>
                </div>
              </Link>
            </StaggerItem>
            <StaggerItem>
              <Link to="/store?cat=rolls" className="panel panel-hover pr-paper">
                <StoreArt kind="roll-pack" size={120} />
                <div>
                  <h3 className="h-card">Rolls and labels</h3>
                  <p className="muted">57 mm and 80 mm billing rolls for receipt printers, and label rolls for label printers.</p>
                  <span className="site-link pr-paper-go">
                    Shop rolls <ArrowRight size={16} aria-hidden />
                  </span>
                </div>
              </Link>
            </StaggerItem>
          </Stagger>
          <Stagger className="pr-tips" gap={0.1}>
            <StaggerItem className="pr-tip">
              <Flame size={18} aria-hidden /> Keep printed pages away from heat.
            </StaggerItem>
            <StaggerItem className="pr-tip">
              <SunDim size={18} aria-hidden /> Store them out of direct sun so they don’t fade.
            </StaggerItem>
          </Stagger>
        </div>
      </section>

      <section className="band">
        <div className="container site-two">
          <SectionHead
            align="left"
            eyebrow="New"
            title="Connect from your browser"
            accent={['browser']}
            lead="In Chrome or Edge, the web Studio can talk to your printer directly. Nothing to install."
          />
          <Reveal scale={0.94} y={0} className="pr-connect">
            <PairingArt device="laptop" />
            <Link to="/printer" className="btn btn-primary btn-lg">
              Connect a printer <ArrowRight size={18} className="arrow" aria-hidden />
            </Link>
          </Reveal>
        </div>
      </section>

      <CtaBand
        title="Get a printer that never needs ink"
        lead="Add it to your cart and send the order to us on WhatsApp."
        primary={{ to: '/store?cat=printers', label: 'Shop printers' }}
        secondary={{ to: '/features', label: 'See what it prints' }}
      />
    </>
  );
}
