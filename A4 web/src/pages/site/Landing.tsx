import { ArrowRight, Bluetooth, BookOpen, FileDown, FileText, Flame, Hand, Heart, IdCard, Maximize2, Receipt, Scale, Store, Tag, Zap, BatteryFull, GraduationCap, Briefcase, Home as HomeIcon, Package, type LucideIcon } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { PAPER_TYPES } from '@/lib/printables/paper';
import { STORE_PRODUCTS } from '@/constants/store';
import { Counter, Magnetic, Marquee, Reveal, SectionHead, SplitWords, Stagger, StaggerItem, TiltCard } from '~/components/motion';
import { DocPage, type DocKind } from '~/components/scenes/DocArt';
import { PrinterScene } from '~/components/scenes/PrinterScene';
import { ConnectScene, PickScene } from '~/components/scenes/StepScenes';
import { ThermalDots } from '~/components/scenes/ThermalDots';
import { StoreArt } from '~/pages/store/StoreArt';
import { TOOL_COUNT, TOOL_SECTIONS } from '~/tools';
import '~/components/scenes/scenes.css';
import './landing.css';


const PRINTABLES: { label: string; icon: LucideIcon }[] = [
  { label: 'GST bills', icon: Receipt },
  { label: 'Resumes', icon: FileText },
  { label: 'Rent agreements', icon: Scale },
  { label: 'Shipping labels', icon: Package },
  { label: 'Big posters', icon: Maximize2 },
  { label: 'Kids worksheets', icon: BookOpen },
  { label: 'Passport photos', icon: IdCard },
  { label: 'Marriage biodata', icon: Heart },
  { label: 'Price tags', icon: Tag },
  { label: 'Shop signs', icon: Store },
  { label: 'PDFs from WhatsApp', icon: FileDown },
];

/** Same points as the phone app's "no ink" screen (src/constants/use-cases.ts NO_INK_BENEFITS). */
const NO_INK: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Flame, title: 'No ink or toner, ever', body: 'Heat draws on thermal paper, so there are no cartridges to buy or dry out.' },
  { icon: Hand, title: 'Palm-size', body: 'Small enough for a bag, a drawer or a shop counter.' },
  { icon: BatteryFull, title: 'Runs on battery', body: 'Print where there is no plug point.' },
  { icon: Bluetooth, title: 'Bluetooth', body: 'Pairs with your phone or computer. No cables, no Wi-Fi setup.' },
];

const AUDIENCES: { title: string; body: string; icon: LucideIcon; tone: string; to: string; doc: DocKind }[] = [
  { title: 'Shops & small business', body: 'GST bills, price tags, shop signs and a UPI QR standee for the counter.', icon: Store, tone: 'peach', to: '/bills', doc: 'invoice' },
  { title: 'Students', body: 'Notes and assignments from WhatsApp, printed right before class.', icon: GraduationCap, tone: 'sky', to: '/print', doc: 'worksheet' },
  { title: 'Online sellers', body: 'Shipping labels and address stickers, straight from your phone.', icon: Package, tone: 'sun', to: '/labels', doc: 'label' },
  { title: 'Offices & landlords', body: 'Rent agreements, receipts, salary slips and certificates in minutes.', icon: Briefcase, tone: 'lilac', to: '/agreements', doc: 'agreement' },
  { title: 'Job seekers', body: 'A clean resume and a marriage biodata, ready to share or print.', icon: FileText, tone: 'mint', to: '/resume', doc: 'resume' },
  { title: 'Tattoo artists', body: 'Thermal stencils at your station. Mirrored and true to size, in the phone app.', icon: Zap, tone: 'peach', to: '/download', doc: 'stencil' },
  { title: 'Home & kids', body: 'Colouring pages, charts, stickers and ruled paper for homework.', icon: HomeIcon, tone: 'mint', to: '/kids', doc: 'worksheet' },
];

export function Landing() {
  return (
    <>
      <Hero />
      <section className="band-tight lp-marquee" aria-label="Things you can print">
        <Marquee speed={48}>
          {PRINTABLES.map((p) => (
            <span key={p.label} className="lp-mq-item">
              <p.icon size={18} /> {p.label}
            </span>
          ))}
        </Marquee>
        <Marquee speed={56} reverse>
          {[...PRINTABLES].reverse().map((p) => (
            <span key={p.label} className="lp-mq-item ghost">
              {p.label}
            </span>
          ))}
        </Marquee>
      </section>
      <NoInk />
      <FeatureBento />
      <Steps />
      <Audiences />
      <Stats />
      <PrintersTeaser />
      <section className="band">
        <div className="container">
          <Reveal>
            <div className="cta-band">
              <SplitWords text="Your next page is one tap away." className="h-section" />
              <p className="lead">Open the Studio in your browser, or connect a Seznik printer and print straight from this site.</p>
              <div className="lp-cta-row">
                <Magnetic>
                  <Link to="/studio" className="btn btn-light btn-lg">
                    Open Studio <ArrowRight size={18} className="arrow" />
                  </Link>
                </Magnetic>
                <Link to="/printer" className="btn btn-outline-light btn-lg">
                  Connect a printer
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

function Hero() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const sceneY = useTransform(scrollY, [0, 700], [0, 120]);
  const textY = useTransform(scrollY, [0, 700], [0, -60]);
  return (
    <section className="lp-hero">
      <div className="lp-hero-bg" aria-hidden>
        <span className="blob" style={{ width: 520, height: 520, left: '-10%', top: '-20%', background: 'var(--mint-strong)' }} />
        <span className="blob" style={{ width: 420, height: 420, right: '-6%', top: '30%', background: 'var(--peach-soft)' }} />
      </div>
      <div className="container lp-hero-grid">
        <motion.div className="lp-hero-copy" style={reduce ? undefined : { y: textY }}>
          <motion.span className="eyebrow" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            Seznik A4 · printer + Studio
          </motion.span>
          <SplitWords as="h1" text="Print anything on A4. No ink, ever." className="h-hero" accent={['ink', 'ever']} immediate delay={0.1} />
          <motion.p className="lead" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.55 }}>
            A palm-size thermal printer and {TOOL_COUNT} ready-made tools: bills, agreements, resumes, posters, labels and more. Make the page here, then
            print it on your Seznik over Bluetooth or save it as a PDF.
          </motion.p>
          <motion.div className="lp-cta-row" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.7 }}>
            <Magnetic>
              <Link to="/studio" className="btn btn-primary btn-lg">
                Open Studio <ArrowRight size={18} className="arrow" />
              </Link>
            </Magnetic>
            <Link to="/printers" className="btn btn-ghost btn-lg">
              See the printers
            </Link>
          </motion.div>
          <motion.ul className="lp-hero-points" initial={reduce ? false : 'hidden'} animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.9 } } }}>
            {['Free to use', 'Works on phone & computer', 'Print direct from Chrome & Edge on a computer'].map((t) => (
              <motion.li key={t} variants={{ hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0 } }}>
                <span className="tick">✓</span> {t}
              </motion.li>
            ))}
          </motion.ul>
        </motion.div>
        <motion.div
          className="lp-hero-scene"
          style={reduce ? undefined : { y: sceneY }}
          initial={reduce ? false : { opacity: 0, scale: 0.92, rotate: -2 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 1, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}>
          <PrinterScene />
        </motion.div>
      </div>
    </section>
  );
}

function NoInk() {
  return (
    <section className="band band-dark lp-noink">
      <div className="container lp-split">
        <div>
          <SectionHead align="left" eyebrow="How it prints" title="Heat does the printing. Nothing to refill." accent={['Heat']} lead="A row of tiny heaters in the print head warms special thermal paper, dot by dot. Where it warms, the paper turns black. That’s the whole trick." />
          <Stagger className="lp-noink-list" gap={0.1}>
            {NO_INK.map((b) => (
              <StaggerItem key={b.title} className="lp-noink-item">
                <span className="icon-badge tone-mint">
                  <b.icon size={22} />
                </span>
                <div>
                  <h3>{b.title}</h3>
                  <p>{b.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
        <Reveal scale={0.94} y={40}>
          <div className="thermal-sheet">
            <ThermalDots lines={['NO INK.', 'EVER.']} cols={72} />
          </div>
          <p className="caption lp-noink-cap">Each dot is one heater firing. The Seznik A4 Lite has 8 of them in every millimetre.</p>
        </Reveal>
      </div>
    </section>
  );
}

const PREVIEW_DOCS: DocKind[] = ['invoice', 'resume', 'agreement', 'worksheet'];

function LivePreviewCard() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setI((v) => (v + 1) % PREVIEW_DOCS.length), 2400);
    return () => window.clearInterval(t);
  }, [reduce]);
  return (
    <div className="lp-live">
      <div className="lp-live-form" aria-hidden>
        {[70, 92, 56, 84].map((w, k) => (
          <span key={k} className="lp-live-field">
            <motion.span
              className="lp-live-fill"
              key={`${i}-${k}`}
              initial={{ width: 0 }}
              animate={{ width: `${w}%` }}
              transition={{ duration: 0.6, delay: 0.15 * k, ease: 'easeOut' }}
            />
          </span>
        ))}
      </div>
      <motion.div key={i} className="lp-live-page" initial={reduce ? false : { opacity: 0, y: 16, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.5 }}>
        <DocPage kind={PREVIEW_DOCS[i]} />
      </motion.div>
    </div>
  );
}

function PosterTiles() {
  return (
    <div className="lp-tiles" aria-hidden>
      {Array.from({ length: 9 }, (_, k) => (
        <motion.span
          key={k}
          initial={{ opacity: 0, scale: 0.6 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: false, amount: 0.6 }}
          transition={{ delay: k * 0.07, type: 'spring', stiffness: 260, damping: 18 }}
        />
      ))}
    </div>
  );
}

function FeatureBento() {
  return (
    <section className="band">
      <div className="container">
        <SectionHead eyebrow="The Studio" title="Every page you need, already made." accent={['already', 'made.']} lead="Fill in a short form and watch the A4 page build itself. Print it, save a PDF, or keep it for next time." />
        <Stagger className="bento" gap={0.07}>
          <StaggerItem className="span-7 row-2">
            <TiltCard className="panel lp-bento-card" max={4}>
              <span className="chip chip-green">Live preview</span>
              <h3 className="h-card">Type on the left. See the page on the right.</h3>
              <p className="muted">Every tool shows the real A4 page as you fill it in, so what you see is what prints.</p>
              <LivePreviewCard />
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="span-5">
            <TiltCard className="panel lp-bento-card tone-card peach">
              <Receipt size={26} />
              <h3 className="h-card">GST bills that add themselves up</h3>
              <p className="muted">Items, tax, totals in words, your shop details saved for next time.</p>
              <Link to="/bills" className="lp-link">
                Make a bill <ArrowRight size={16} />
              </Link>
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="span-5">
            <TiltCard className="panel lp-bento-card tone-card sun">
              <Scale size={26} />
              <h3 className="h-card">
                <Counter to={AGREEMENT_DOCS.length} /> agreement and letter formats
              </h3>
              <p className="muted">Rent agreements, affidavits, sale deeds and letters, ready to sign.</p>
              <Link to="/agreements" className="lp-link">
                Browse formats <ArrowRight size={16} />
              </Link>
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="span-4">
            <TiltCard className="panel lp-bento-card">
              <PosterTiles />
              <h3 className="h-card">Posters bigger than A4</h3>
              <p className="muted">Split a photo across many sheets with glue strips, then stick them up.</p>
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="span-4">
            <TiltCard className="panel lp-bento-card tone-card sky">
              <BookOpen size={26} />
              <h3 className="h-card">
                <Counter to={PAPER_TYPES.length} /> kinds of practice paper
              </h3>
              <p className="muted">Ruled, graph, handwriting, planners and maths sheets for school.</p>
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="span-4">
            <TiltCard className="panel lp-bento-card tone-card lilac">
              <FileDown size={26} />
              <h3 className="h-card">No printer nearby? Save a PDF.</h3>
              <p className="muted">Every page also saves as a PDF to share on WhatsApp or print anywhere.</p>
            </TiltCard>
          </StaggerItem>
        </Stagger>
        <Reveal className="lp-center">
          <Link to="/features" className="btn btn-ghost btn-lg">
            See all {TOOL_COUNT} tools <ArrowRight size={18} className="arrow" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

function Steps() {
  const steps = [
    { n: '01', title: 'Connect', body: 'Pair the printer once in your Bluetooth settings, then tap Connect in Chrome or Edge, or in the phone app.', scene: <ConnectScene /> },
    { n: '02', title: 'Pick a page', body: 'Choose a tool, fill a short form, or drop in your own PDF or photo.', scene: <PickScene /> },
    { n: '03', title: 'Print', body: 'Tap Print. The page comes out in seconds, no ink needed.', scene: <PrinterScene compact docs={['invoice', 'resume', 'label']} /> },
  ];
  return (
    <section className="band band-alt">
      <div className="container">
        <SectionHead eyebrow="How it works" title="Three taps from idea to paper." accent={['paper.']} />
        <Stagger className="grid-3" gap={0.12}>
          {steps.map((s) => (
            <StaggerItem key={s.n} className="panel lp-step">
              <div className="lp-step-scene">{s.scene}</div>
              <span className="lp-step-n">{s.n}</span>
              <h3 className="h-card">{s.title}</h3>
              <p className="muted">{s.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal className="lp-center">
          <Link to="/how-it-works" className="btn btn-ghost btn-lg">
            The full story <ArrowRight size={18} className="arrow" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

/** Pinned section: scrolling down slides the audience cards sideways. */
function Audiences() {
  const wrap = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);

  useLayoutEffect(() => {
    const measure = () => {
      if (!track.current) return;
      setDistance(Math.max(0, track.current.scrollWidth - window.innerWidth + 48));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  return (
    <section ref={wrap} className={`lp-aud ${reduce ? 'static' : ''}`} style={reduce ? undefined : { height: `calc(100vh + ${distance}px)` }}>
      <div className="lp-aud-sticky">
        <div className="container">
          <SectionHead align="left" eyebrow="Made for" title="Whatever you do, it prints for you." accent={['prints']} />
        </div>
        <motion.div ref={track} className="lp-aud-track" style={reduce ? undefined : { x }}>
          {AUDIENCES.map((a) => (
            <Link key={a.title} to={a.to} className={`lp-aud-card tone-card ${a.tone}`}>
              <span className="icon-badge lp-aud-icon">
                <a.icon size={24} />
              </span>
              <h3 className="h-card">{a.title}</h3>
              <p>{a.body}</p>
              <div className="lp-aud-page">
                <DocPage kind={a.doc} />
              </div>
              <span className="lp-link">
                Try it <ArrowRight size={16} />
              </span>
            </Link>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function Stats() {
  return (
    <section className="band-tight">
      <div className="container">
        <Stagger className="grid-4 lp-stats" gap={0.1}>
          <StaggerItem className="stat">
            <span className="stat-value gradient-text">
              <Counter to={TOOL_COUNT} />
            </span>
            <span className="stat-label">ready-made tools in the Studio</span>
          </StaggerItem>
          <StaggerItem className="stat">
            <span className="stat-value gradient-text">
              <Counter to={AGREEMENT_DOCS.length} />
            </span>
            <span className="stat-label">agreement and letter formats</span>
          </StaggerItem>
          <StaggerItem className="stat">
            <span className="stat-value gradient-text">
              <Counter to={PAPER_TYPES.length} />
            </span>
            <span className="stat-label">kinds of ruled, graph and planner paper</span>
          </StaggerItem>
          <StaggerItem className="stat">
            <span className="stat-value gradient-text">
              <Counter to={0} from={9} />
            </span>
            <span className="stat-label">ink cartridges, ever</span>
          </StaggerItem>
        </Stagger>
      </div>
    </section>
  );
}

function PrintersTeaser() {
  const printers = STORE_PRODUCTS.filter((p) => p.category === 'printers');
  return (
    <section className="band band-alt">
      <div className="container">
        <SectionHead eyebrow="The printers" title="Small enough for a bag. Ready for A4." accent={['A4.']} lead="Pick the one that fits your work. Each pairs with the app and this website." />
        <Stagger className="grid-3" gap={0.1}>
          {printers.map((p) => {
            const option = p.options[0];
            return (
              <StaggerItem key={p.id}>
                <TiltCard className="panel lp-printer">
                  {p.badge ? <span className="chip chip-green lp-printer-badge">{p.badge}</span> : null}
                  <motion.div className="lp-printer-art" animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
                    <StoreArt kind={p.art} size={150} />
                  </motion.div>
                  <h3 className="h-card">{p.name}</h3>
                  <p className="muted">{p.tagline}</p>
                  <div className="lp-price">
                    <b>₹{option.price.toLocaleString('en-IN')}</b>
                    {option.mrp ? <s>₹{option.mrp.toLocaleString('en-IN')}</s> : null}
                  </div>
                  <Link to={`/store/${p.id}`} className="btn btn-primary btn-block">
                    View printer
                  </Link>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
        <Reveal className="lp-center">
          <Link to="/printers" className="btn btn-ghost btn-lg">
            Compare printers <ArrowRight size={18} className="arrow" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
