import {
  ArrowRight,
  BatteryFull,
  Bluetooth,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  Cloud,
  CloudOff,
  Download,
  FileDown,
  FileText,
  Flame,
  GraduationCap,
  Hand,
  Heart,
  Home as HomeIcon,
  IdCard,
  Laptop,
  Lock,
  Maximize2,
  Package,
  PenTool,
  Printer,
  Receipt,
  RefreshCw,
  Scale,
  ScanText,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Tag,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, useInView } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { LABEL_PRESETS } from '@/lib/printables/labels';
import { PAPER_TYPES } from '@/lib/printables/paper';
import { KIDS_TOOLS, STUDY_TOOLS } from '@/lib/tools/registry';
import { Counter, Magnetic, Marquee, Reveal, SectionHead, SplitWords, Stagger, StaggerItem, TiltCard } from '~/components/motion';
import { PrinterPhoto, PRINTER_PHOTO_INFO, type PrinterPhotoModel } from '~/components/PrinterPhoto';
import { AnywhereScene } from '~/components/scenes/AnywhereScene';
import { DocPage, type DocKind } from '~/components/scenes/DocArt';
import { ThermalDots } from '~/components/scenes/ThermalDots';
import { ANDROID_APP_URL } from '~/site';
import { TOOL_COUNT } from '~/tools';
import '~/components/scenes/scenes.css';
import './landing.css';

const KIDS_COUNT = KIDS_TOOLS.filter((tool) => !tool.href).length;
const STUDY_COUNT = STUDY_TOOLS.filter((tool) => !tool.href).length;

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
  { label: 'Your own designs', icon: PenTool },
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
  { title: 'Students', body: 'Notes and assignments from WhatsApp, printed right before class.', icon: GraduationCap, tone: 'sky', to: '/study', doc: 'worksheet' },
  { title: 'Online sellers', body: 'Shipping labels and address stickers, straight from your phone.', icon: Package, tone: 'sun', to: '/labels', doc: 'label' },
  { title: 'Offices & landlords', body: 'Rent agreements, receipts, salary slips and certificates in minutes.', icon: Briefcase, tone: 'lilac', to: '/agreements', doc: 'agreement' },
  { title: 'Job seekers', body: 'A clean resume and a marriage biodata, ready to share or print.', icon: FileText, tone: 'mint', to: '/resume', doc: 'resume' },
  { title: 'Tattoo artists', body: 'Thermal stencils at your station. Mirrored and true to size, in the phone app.', icon: Zap, tone: 'peach', to: '/tattoos', doc: 'stencil' },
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
      <PrintAnywhere />
      <CloudSync />
      <ToolsGrid />
      <NoInk />
      <PrinterFamily />
      <Audiences />
      <Plans />
      <Faq />
      <section className="band">
        <div className="container">
          <Reveal>
            <div className="cta-band">
              <SplitWords text="Your next page is one tap away." className="h-section" />
              <p className="lead">Get the phone app to print on your Seznik, or open the Studio in your browser and send the page to your phone.</p>
              <div className="lp-cta-row">
                <Magnetic>
                  <Link to="/download" className="btn btn-light btn-lg">
                    <Download size={18} /> Get the app
                  </Link>
                </Magnetic>
                <Link to="/studio" className="btn btn-outline-light btn-lg">
                  Open Studio <ArrowRight size={18} className="arrow" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- Hero */

function Hero() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const sceneY = useTransform(scrollY, [0, 700], [0, 100]);
  const textY = useTransform(scrollY, [0, 700], [0, -50]);
  const appLink = ANDROID_APP_URL || '/download';
  return (
    <section className="lp-hero">
      <div className="lp-hero-bg" aria-hidden>
        <span className="blob" style={{ width: 520, height: 520, left: '-10%', top: '-20%', background: 'var(--mint-strong)' }} />
        <span className="blob" style={{ width: 420, height: 420, right: '-6%', top: '30%', background: 'var(--sky)' }} />
      </div>
      <div className="container lp-hero-grid">
        <motion.div className="lp-hero-copy" style={reduce ? undefined : { y: textY }}>
          <motion.span className="eyebrow" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            Seznik A4 · app, website and cloud
          </motion.span>
          <SplitWords as="h1" text="Print A4 from your phone. Or from anywhere." className="h-hero lp-hero-title" accent={['anywhere.']} immediate delay={0.1} />
          <motion.p className="lead" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.55 }}>
            A palm-size thermal printer, no ink, and {TOOL_COUNT} ready-made tools. Make a bill, resume or design on your phone or on this
            website, then send it to your phone and print it on your Seznik.
          </motion.p>
          <motion.div className="lp-cta-row" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.7 }}>
            <Magnetic>
              {ANDROID_APP_URL ? (
                <a href={appLink} className="btn btn-primary btn-lg">
                  <Download size={18} /> Download the app
                </a>
              ) : (
                <Link to="/download" className="btn btn-primary btn-lg">
                  <Download size={18} /> Download the app
                </Link>
              )}
            </Magnetic>
            <Link to="/studio" className="btn btn-ghost btn-lg">
              Open Studio <ArrowRight size={18} className="arrow" />
            </Link>
          </motion.div>
          <motion.ul className="lp-hero-points" initial={reduce ? false : 'hidden'} animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.9 } } }}>
            {['Printing is free', 'Works offline', 'Optional cloud sync'].map((t) => (
              <motion.li key={t} variants={{ hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0 } }}>
                <span className="tick">✓</span> {t}
              </motion.li>
            ))}
          </motion.ul>
        </motion.div>
        <motion.div
          className="lp-hero-scene"
          style={reduce ? undefined : { y: sceneY }}
          initial={reduce ? false : { opacity: 0, scale: 0.94, rotate: -1.5 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 1, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}>
          <AnywhereScene />
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Print from anywhere */

const ANYWHERE_STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Laptop, title: 'Make it anywhere', body: 'Fill a bill, a resume or a Canvas design on this website, on a computer or on another phone.' },
  { icon: Cloud, title: 'Send to your phone', body: 'Tap Send to phone. The page goes through your Seznik account to the phone signed in to it.' },
  { icon: Smartphone, title: 'Phone picks it up', body: 'The Seznik A4 app shows the print job and keeps it in a queue until it can print.' },
  { icon: Printer, title: 'Seznik prints it', body: 'The app prints the page on the printer it is connected to. No ink, true A4.' },
];

function PrintAnywhere() {
  const wrap = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start 80%', 'end 55%'] });
  const fill = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  return (
    <section className="band lp-anywhere" id="print-anywhere">
      <div className="container">
        <SectionHead
          eyebrow="New · Print from anywhere"
          title="Make it on the web. Print it at the shop."
          accent={['web.', 'shop.']}
          lead="Your phone is the bridge to the printer. Anything you make on the website, or on another phone signed in to your account, can be sent to it and printed."
        />
        <div ref={wrap} className="lp-flow">
          <div className="lp-flow-line" aria-hidden>
            <motion.span style={reduce ? { width: '100%' } : { width: fill }} />
          </div>
          <Stagger className="lp-flow-steps" gap={0.12}>
            {ANYWHERE_STEPS.map((step, i) => (
              <StaggerItem key={step.title} className="lp-flow-step">
                <span className="lp-flow-icon">
                  <step.icon size={26} />
                  <span className="lp-flow-n">{i + 1}</span>
                </span>
                <h3 className="h-card">{step.title}</h3>
                <p className="muted">{step.body}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
        <Reveal>
          <div className="lp-anywhere-note">
            <ShieldCheck size={20} aria-hidden />
            <p>
              <b>What you need:</b> Seznik Cloud (part of Plus) signed in on both, and the Seznik A4 app open on the phone that is connected to the
              printer. Jobs sent while the phone is away wait in its queue.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Cloud sync */

const SYNC_ITEMS: { title: string; kind: DocKind }[] = [
  { title: 'GST bill #104', kind: 'invoice' },
  { title: 'Resume, final', kind: 'resume' },
  { title: 'Shop labels', kind: 'label' },
  { title: 'Class 3 worksheet', kind: 'worksheet' },
];

function SyncDuo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduce = useReducedMotion();
  const [count, setCount] = useState(reduce ? SYNC_ITEMS.length : 1);
  const shown = reduce ? SYNC_ITEMS.length : count;

  useEffect(() => {
    if (reduce || !inView) return;
    const t = window.setTimeout(() => setCount((c) => (c >= SYNC_ITEMS.length ? 1 : c + 1)), count >= SYNC_ITEMS.length ? 2600 : 1500);
    return () => window.clearTimeout(t);
  }, [count, inView, reduce]);

  const list = (lag: boolean) => (
    <ul className="lp-sync-list">
      <AnimatePresence initial={false}>
        {SYNC_ITEMS.slice(0, shown).map((item) => (
          <motion.li
            key={item.title}
            layout={!reduce}
            initial={reduce ? false : { opacity: 0, x: lag ? 18 : -18, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 300, damping: 26, delay: lag ? 0.35 : 0 }}>
            <span className="lp-sync-thumb">
              <DocPage kind={item.kind} />
            </span>
            <span className="lp-sync-title">{item.title}</span>
            <Check size={14} className="lp-sync-ok" aria-hidden />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );

  return (
    <div ref={ref} className="lp-sync-duo" aria-hidden>
      <div className="lp-sync-web">
        <div className="lp-sync-head">
          <Laptop size={16} /> Website <span className="lp-live-pill">Live</span>
        </div>
        {list(false)}
      </div>
      <div className="lp-sync-mid">
        <motion.span className="lp-sync-orb" animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}>
          <RefreshCw size={22} />
        </motion.span>
      </div>
      <div className="lp-sync-phone">
        <div className="lp-sync-head">
          <Smartphone size={16} /> Phone <span className="lp-live-pill">Live</span>
        </div>
        {list(true)}
      </div>
    </div>
  );
}

const CLOUD_POINTS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: RefreshCw, title: 'Real-time sync', body: 'Save a bill on the phone and it shows up on the website moments later, and the other way round.' },
  { icon: Cloud, title: 'Backed up to your account', body: 'Documents, Canvas designs, photos, settings and recent prints are kept in your Seznik account.' },
  { icon: Lock, title: 'Your data, your control', body: 'See your signed-in devices, sign out everywhere, export everything or delete your account.' },
  { icon: CloudOff, title: 'Or stay offline', body: '"This phone only" mode keeps everything on the phone and sends nothing. Printing works the same.' },
];

function CloudSync() {
  return (
    <section className="band band-dark lp-cloud">
      <div className="container lp-split">
        <div>
          <SectionHead
            align="left"
            eyebrow="Seznik Cloud"
            title="Your pages follow you. Phone, website, both."
            accent={['follow', 'you.']}
            lead="Sign in only if you want to. With Seznik Plus, cloud sync keeps every phone and browser you use up to date, live."
          />
          <Stagger className="lp-cloud-points" gap={0.09}>
            {CLOUD_POINTS.map((point) => (
              <StaggerItem key={point.title} className="lp-noink-item">
                <span className="icon-badge tone-mint">
                  <point.icon size={22} />
                </span>
                <div>
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
          <Reveal>
            <div className="lp-cta-row lp-cloud-cta">
              <Link to="/auth/sign-up" className="btn btn-light">
                Create an account <ArrowRight size={16} className="arrow" />
              </Link>
              <Link to="/how-it-works#cloud" className="btn btn-outline-light">
                How sync works
              </Link>
            </div>
          </Reveal>
        </div>
        <Reveal scale={0.95} y={36}>
          <SyncDuo />
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Tools */

function CanvasMini() {
  const reduce = useReducedMotion();
  return (
    <div className="lp-canvas" aria-hidden>
      <div className="lp-canvas-page">
        <motion.span
          className="lp-cv el title"
          animate={reduce ? undefined : { x: [0, 14, 0], y: [0, 6, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
          Grand opening
          <i className="lp-cv-handles" />
        </motion.span>
        <motion.span className="lp-cv el photo" animate={reduce ? undefined : { rotate: [-4, 3, -4] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.span className="lp-cv el qr" animate={reduce ? undefined : { scale: [1, 1.08, 1] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 1 }}>
          {Array.from({ length: 16 }, (_, k) => (
            <b key={k} style={{ opacity: [1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1][k] }} />
          ))}
        </motion.span>
        <span className="lp-cv el bar">
          {Array.from({ length: 22 }, (_, k) => (
            <b key={k} style={{ width: [2, 1, 3, 1, 2][k % 5] }} />
          ))}
        </span>
        <span className="lp-cv el shape" />
      </div>
      <div className="lp-canvas-tray">
        {['T', '▢', '◯', '⌗', '★'].map((g, k) => (
          <motion.span key={g} animate={reduce ? undefined : { y: [0, -4, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: k * 0.25 }}>
            {g}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

function OcrMini() {
  const reduce = useReducedMotion();
  return (
    <div className="lp-ocr" aria-hidden>
      <div className="lp-ocr-photo">
        {[88, 70, 94, 60, 80].map((w, k) => (
          <span key={k} style={{ width: `${w}%` }} />
        ))}
        <motion.i className="lp-ocr-scan" animate={reduce ? undefined : { top: ['4%', '90%', '4%'] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }} />
      </div>
      <ArrowRight size={18} className="lp-ocr-arrow" />
      <div className="lp-ocr-text">
        <span>Invoice no. 104</span>
        <span>Total ₹1,250</span>
        <span className="hl">98765 43210</span>
      </div>
    </div>
  );
}

function ToolsGrid() {
  return (
    <section className="band">
      <div className="container">
        <SectionHead
          eyebrow="In the app and the Studio"
          title={`${TOOL_COUNT} tools. Or your own design.`}
          accent={['own', 'design.']}
          lead="Fill in a short form and watch the A4 page build itself, or start from a blank page in Canvas. Print it, save a PDF, or send it to your phone."
        />
        <Stagger className="bento lp-tools" gap={0.07}>
          <StaggerItem className="span-7 row-2">
            <TiltCard className="panel lp-bento-card" max={4}>
              <span className="chip chip-green">Canvas</span>
              <h3 className="h-card">Design anything on A4, labels or cards.</h3>
              <p className="muted">Drag in text, photos, shapes, QR codes and barcodes. Snap, rotate, undo, and print it true to size.</p>
              <CanvasMini />
              <Link to="/canvas" className="lp-link">
                Open Canvas <ArrowRight size={16} />
              </Link>
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="span-5">
            <TiltCard className="panel lp-bento-card tone-card peach">
              <Receipt size={26} />
              <h3 className="h-card">Business papers that fill themselves</h3>
              <p className="muted">
                GST bills, <Counter to={AGREEMENT_DOCS.length} /> agreement and letter formats, receipts, salary slips and certificates.
              </p>
              <Link to="/bills" className="lp-link">
                Make a bill <ArrowRight size={16} />
              </Link>
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="span-5">
            <TiltCard className="panel lp-bento-card">
              <span className="chip chip-green">
                <ScanText size={14} /> Text from photos
              </span>
              <h3 className="h-card">Photo of a page in, editable text out.</h3>
              <OcrMini />
              <Link to="/extract" className="lp-link">
                Extract text <ArrowRight size={16} />
              </Link>
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="span-4">
            <TiltCard className="panel lp-bento-card tone-card mint">
              <Sparkles size={26} />
              <h3 className="h-card">
                Kids corner · <Counter to={KIDS_COUNT} /> sheets
              </h3>
              <p className="muted">Tracing, puzzles, colouring, charts, crafts and routines.</p>
              <Link to="/kids" className="lp-link">
                For kids <ArrowRight size={16} />
              </Link>
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="span-4">
            <TiltCard className="panel lp-bento-card tone-card sky">
              <GraduationCap size={26} />
              <h3 className="h-card">
                Study · <Counter to={STUDY_COUNT} /> sheets
              </h3>
              <p className="muted">
                Worksheets, exam papers, planners and <Counter to={PAPER_TYPES.length} /> kinds of ruled and graph paper.
              </p>
              <Link to="/study" className="lp-link">
                For study <ArrowRight size={16} />
              </Link>
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="span-4">
            <TiltCard className="panel lp-bento-card tone-card sun">
              <Tag size={26} />
              <h3 className="h-card">
                Labels · <Counter to={LABEL_PRESETS.length} /> sizes
              </h3>
              <p className="muted">Sticker sheets, round labels, serial numbers and barcodes, on A4 or the label printer.</p>
              <Link to="/labels" className="lp-link">
                Make labels <ArrowRight size={16} />
              </Link>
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

/* ---------------------------------------------------------------- No ink */

function NoInk() {
  return (
    <section className="band band-alt lp-noink-light">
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
          <p className="caption lp-noink-cap">Each dot is one heater firing. Seznik A4 printers have 8 of them in every millimetre.</p>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Printers */

const FAMILY: { model: PrinterPhotoModel; tagline: string; points: string[] }[] = [
  {
    model: 'a4-lite',
    tagline: 'Seznik’s A4 thermal printer for bills, documents, homework and designs.',
    points: ['Full A4 width, 216 mm paper', '8 dots per mm (about 200 dpi)', 'Bluetooth to the app and computers'],
  },
  {
    model: 'a4-hd',
    tagline: 'Seznik’s A4 HD thermal printer, with the same full-width A4 pages.',
    points: ['Full A4 width, 216 mm paper', '8 dots per mm (about 200 dpi)', 'Bluetooth to the app and computers'],
  },
];

function PrinterFamily() {
  return (
    <section className="band lp-family">
      <div className="container">
        <SectionHead eyebrow="The printers" title="Two A4 printers. One app." accent={['One', 'app.']} lead="The app recognises your printer when it connects and sets the page width for it." />
        <Stagger className="lp-family-grid" gap={0.12}>
          {FAMILY.map((item, i) => {
            const info = PRINTER_PHOTO_INFO[item.model];
            return (
              <StaggerItem key={item.model}>
                <TiltCard className={`panel lp-family-card ${i === 1 ? 'dark' : ''}`} max={5}>
                  <div className="lp-family-art">
                    <PrinterPhoto model={item.model} float />
                  </div>
                  <span className="chip chip-green">{info.family}</span>
                  <h3 className="h-card">{info.name}</h3>
                  <p className="muted">{item.tagline}</p>
                  <ul className="lp-family-points">
                    {item.points.map((point) => (
                      <li key={point}>
                        <Check size={16} aria-hidden /> {point}
                      </li>
                    ))}
                  </ul>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
        <Reveal className="lp-center lp-family-cta">
          <Link to="/printers" className="btn btn-ghost btn-lg">
            Compare printers <ArrowRight size={18} className="arrow" />
          </Link>
          <Link to="/store" className="btn btn-primary btn-lg">
            Shop printers & paper
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Audiences */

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
    <section ref={wrap} className={`lp-aud band-alt ${reduce ? 'static' : ''}`} style={reduce ? undefined : { height: `calc(100vh + ${distance}px)` }}>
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

/* ---------------------------------------------------------------- Plans */

const FREE_POINTS = ['Every tool and template', 'Unlimited printing on your Seznik', 'Works fully offline on your phone', 'Save PDFs and share on WhatsApp'];
const PLUS_POINTS = ['Everything in Free', 'Cloud sync between phone and website', 'Print from anywhere to your phone', 'Backup of documents, designs and photos', 'More cloud storage'];

function Plans() {
  return (
    <section className="band">
      <div className="container">
        <SectionHead eyebrow="Plans" title="Printing is free. The cloud is optional." accent={['free.']} lead="Your printer never needs a subscription. Plus adds the cloud when you want your pages everywhere." />
        <Stagger className="lp-plans" gap={0.12}>
          <StaggerItem>
            <div className="panel lp-plan">
              <span className="lp-plan-name">Free</span>
              <span className="lp-plan-price">₹0</span>
              <p className="muted">For everyone with a Seznik printer.</p>
              <ul className="lp-family-points">
                {FREE_POINTS.map((point) => (
                  <li key={point}>
                    <Check size={16} aria-hidden /> {point}
                  </li>
                ))}
              </ul>
              <Link to="/download" className="btn btn-ghost btn-block">
                Get the app
              </Link>
            </div>
          </StaggerItem>
          <StaggerItem>
            <div className="panel lp-plan plus">
              <motion.span className="lp-plan-glow" aria-hidden animate={{ rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: 'linear' }} />
              <span className="lp-plan-name">
                Plus <span className="chip chip-peach">Coming soon</span>
              </span>
              <span className="lp-plan-price">Price soon</span>
              <p className="muted">For shops and people who work on more than one device.</p>
              <ul className="lp-family-points">
                {PLUS_POINTS.map((point) => (
                  <li key={point}>
                    <Check size={16} aria-hidden /> {point}
                  </li>
                ))}
              </ul>
              <Link to="/auth/sign-up" className="btn btn-primary btn-block">
                Create an account
              </Link>
            </div>
          </StaggerItem>
        </Stagger>
        <Reveal>
          <p className="caption lp-center lp-plan-foot">If a plan ends, your data stays yours: you can still open, export and print everything on your phone.</p>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- FAQ */

const FAQ: { q: string; a: string }[] = [
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper, so there is nothing to refill.' },
  { q: 'Do I have to sign in?', a: 'No. The app works fully on your phone without an account. Sign in only if you want cloud sync or printing from anywhere, which are part of Seznik Plus.' },
  {
    q: 'How does printing from anywhere work?',
    a: 'Make or open a page on the website (or on another phone signed in to your account) and tap Send to phone. Your phone with the Seznik A4 app receives the job and prints it on the printer it is connected to. The app needs to be open and connected to the printer; jobs wait in its queue until then.',
  },
  { q: 'Can I print straight from my computer?', a: 'Yes. In Chrome or Edge on a computer, pair the printer in Bluetooth settings and connect from the Printer page. Every tool also has Print… and Save PDF for any printer the computer already uses.' },
  { q: 'Does it work on iPhone?', a: 'iPhone browsers cannot reach Bluetooth printers. You can still make pages on the website and send them to an Android phone with the app, or save a PDF.' },
  { q: 'What happens to my data?', a: 'In "This phone only" mode nothing leaves your phone. With cloud sync, your pages are stored in your Seznik account; you can export everything or delete your account from the app or website.' },
  { q: 'Which printers work?', a: 'The Seznik A4 Lite and A4 HD print full A4 pages. Seznik label printers work for labels too. The app picks the right setup when it connects.' },
];

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  return (
    <section className="band band-alt">
      <div className="container lp-faq-wrap">
        <SectionHead eyebrow="Questions" title="Good to know." accent={['know.']} />
        <div className="lp-faq">
          {FAQ.map((item, i) => {
            const isOpen = open === i;
            return (
              <Reveal key={item.q} delay={i * 0.04} y={14}>
                <div className={`lp-faq-item ${isOpen ? 'open' : ''}`}>
                  <button type="button" className="lp-faq-q" aria-expanded={isOpen} aria-controls={`faq-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                    <span>{item.q}</span>
                    <ChevronDown size={20} className="lp-faq-chev" aria-hidden />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        id={`faq-${i}`}
                        className="lp-faq-a"
                        initial={reduce ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
                        <p>{item.a}</p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
