import { ArrowRight, Bluetooth, Cloud, CloudOff, RefreshCw, Send, Cpu, FileText, Flame, Gauge, Printer, RotateCcw, Sun, Thermometer } from '~/components/icons/glyph';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';

import { Magnetic, Reveal, SectionHead, SplitWords, Stagger, StaggerItem, TiltCard } from '~/components/motion';
import { AnywhereScene } from '~/components/scenes/AnywhereScene';
import { PrinterScene } from '~/components/scenes/PrinterScene';
import { ConnectScene, PickScene } from '~/components/scenes/StepScenes';
import { ThermalDots } from '~/components/scenes/ThermalDots';
import '~/components/scenes/scenes.css';
import './landing.css';
import './how.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

const STEPS = [
  {
    title: 'Turn on and connect',
    body: 'Switch on your Seznik printer. In the phone app, tap Connect and pick it. On a computer, pair it once in Bluetooth settings, then tap Connect in Chrome or Edge on this website.',
  },
  {
    title: 'Make or pick a page',
    body: 'Fill in a ready-made tool like a GST bill or a resume, or drop in your own PDF or photo. The A4 preview shows exactly what will print.',
  },
  {
    title: 'Tap Print',
    body: 'The page is turned into fine black dots and sent over Bluetooth. The printer heats them onto the paper and the sheet slides out. No ink anywhere.',
  },
];

export function HowItWorks() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <Reveal y={12}>
            <span className="eyebrow">How it works</span>
          </Reveal>
          <SplitWords as="h1" text="From your screen to paper in seconds." className="h-hero" accent={['paper']} immediate />
          <Reveal delay={0.4} y={16}>
            <p className="lead">No cartridges, no drivers, no cables. Here’s what happens between your tap and the page in your hand.</p>
          </Reveal>
        </div>
      </section>
      <PinnedSteps />
      <ThermalScience />
      <Pipeline />
      <CloudAndAnywhere />
      <Tips />
      <section className="band">
        <div className="container">
          <Reveal>
            <div className="cta-band">
              <SplitWords text="See it for yourself." className="h-section" />
              <p className="lead">Make a page in the Workspace and print it on your Seznik, or save it as a PDF.</p>
              <div className="lp-cta-row">
                <Magnetic>
                  <Link to="/workspace" className="btn btn-light btn-lg">
                    Open Workspace <ArrowRight size={18} className="arrow" />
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

/** Tall section; the stage stays pinned while scrolling walks through the three steps. */
function PinnedSteps() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const fill = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  useMotionValueEvent(scrollYProgress, 'change', (v) => setStep(Math.min(STEPS.length - 1, Math.floor(v * STEPS.length * 0.999))));

  if (reduce) {
    return (
      <section ref={ref} className="band">
        <div className="container hw-static">
          {STEPS.map((s, i) => (
            <div key={s.title} className="panel hw-static-step">
              <div className="hw-stage-inner">{i === 0 ? <ConnectScene /> : i === 1 ? <PickScene /> : <PrinterScene compact />}</div>
              <span className="lp-step-n">0{i + 1}</span>
              <h2 className="h-card">{s.title}</h2>
              <p className="muted">{s.body}</p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className="hw-pin" style={{ height: `${STEPS.length * 90 + 40}vh` }}>
      <div className="hw-sticky">
        <div className="container hw-grid">
          <div className="hw-steps">
            <div className="hw-rail" aria-hidden>
              <motion.span style={{ height: fill }} />
            </div>
            {STEPS.map((s, i) => (
              <motion.div key={s.title} className={`hw-step ${i === step ? 'active' : ''}`} animate={{ opacity: i === step ? 1 : 0.35 }} transition={{ duration: 0.35 }}>
                <span className="hw-step-n">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h2 className="hw-step-title">{s.title}</h2>
                  <AnimatePresence initial={false}>
                    {i === step ? (
                      <motion.p className="muted" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35 }}>
                        {s.body}
                      </motion.p>
                    ) : null}
                  </AnimatePresence>
                </div>
              </motion.div>
            ))}
          </div>
          <div className="hw-stage">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                className="hw-stage-inner"
                initial={{ opacity: 0, scale: 0.9, rotate: -3, filter: 'blur(8px)' }}
                animate={{ opacity: 1, scale: 1, rotate: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 1.05, rotate: 3, filter: 'blur(8px)' }}
                transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
                {step === 0 ? <ConnectScene /> : step === 1 ? <PickScene /> : <PrinterScene compact docs={['invoice', 'agreement', 'worksheet']} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function ThermalScience() {
  const parts = [
    { icon: Thermometer, title: 'A row of tiny heaters', body: 'The print head spans the page with a line of heating dots. The A4 Lite packs 8 in every millimetre, over 1,600 across the sheet.' },
    { icon: Flame, title: 'Paper that darkens with heat', body: 'Thermal paper has a coating that turns black where it is warmed. That coating does the job ink would.' },
    { icon: RotateCcw, title: 'Line after line', body: 'A small motor pulls the paper past the head. For every line, the right dots fire, and the page builds up from the top.' },
  ];
  return (
    <section className="band band-dark">
      <div className="container">
        <SectionHead eyebrow="The science" title="Heat in, black dots out." accent={['Heat']} lead="Thermal printing has been in shop receipts for decades. Seznik brings it to full A4 pages you can carry anywhere." />
        <Reveal scale={0.95} y={40}>
          <div className="thermal-sheet hw-dots">
            <ThermalDots lines={['HEAT', '= INK']} cols={96} />
          </div>
        </Reveal>
        <Stagger className="grid-3 hw-parts" gap={0.12}>
          {parts.map((p) => (
            <StaggerItem key={p.title} className="panel hw-part">
              <StoryBox className="icon-badge hw-part-icon">
                <p.icon size={22} />
              </StoryBox>
              <h3 className="h-card">{p.title}</h3>
              <p className="muted">{p.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

const NODES = [
  { icon: FileText, title: 'Your page', body: 'A bill, a resume or your own PDF, laid out on A4.' },
  { icon: Cpu, title: 'Turned into dots', body: 'Drawn at the printer’s own resolution, in pure black and white.' },
  { icon: Bluetooth, title: 'Sent over Bluetooth', body: 'Straight from your phone or browser. No Wi-Fi or drivers.' },
  { icon: Printer, title: 'Heated onto paper', body: 'Line by line, until the full sheet slides out.' },
];

/** Four stops joined by a line that draws itself as you scroll, with a dot riding along it. */
function Pipeline() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 45%'] });
  const draw = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const dotX = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  return (
    <section className="band">
      <div className="container">
        <SectionHead eyebrow="Behind the tap" title="What happens when you press Print." accent={['Print.']} />
        <div ref={ref} className="hw-pipe">
          <svg className="hw-pipe-line" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden>
            <path d="M0 20 H1000" stroke="var(--border)" strokeWidth="4" fill="none" strokeDasharray="2 10" strokeLinecap="round" />
            <motion.path d="M0 20 H1000" stroke="var(--green)" strokeWidth="4" fill="none" strokeLinecap="round" style={reduce ? undefined : { pathLength: draw }} />
          </svg>
          {!reduce ? (
            <div className="hw-pipe-track" aria-hidden>
              <motion.span className="hw-pipe-dot" style={{ left: dotX }} />
            </div>
          ) : null}
          <Stagger className="hw-pipe-nodes" gap={0.15}>
            {NODES.map((n, i) => (
              <StaggerItem key={n.title} className="hw-node">
                <motion.span className="hw-node-icon" whileHover={{ scale: 1.12, rotate: -6 }}>
                  <n.icon size={26} />
                </motion.span>
                <span className="hw-node-n">0{i + 1}</span>
                <h3>{n.title}</h3>
                <p className="muted">{n.body}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  );
}

function Tips() {
  const tips = [
    { icon: Gauge, title: 'Print looks light?', body: 'Turn up the darkness (density) before printing. Photos and stencils usually want it higher than text.' },
    { icon: RotateCcw, title: 'Page came out blank?', body: 'Thermal paper only prints on its coated side. Flip the sheet over and try again.' },
    { icon: Sun, title: 'Keep prints out of heat and sun', body: 'Heat and strong light can darken or fade thermal paper. Store important pages in a file, away from both.' },
  ];
  return (
    <section className="band band-alt">
      <div className="container">
        <SectionHead eyebrow="Good to know" title="Tips for crisp prints." accent={['crisp']} />
        <Stagger className="grid-3" gap={0.1}>
          {tips.map((t) => (
            <StaggerItem key={t.title}>
              <TiltCard className="panel hw-tip">
                <StoryBox start className="icon-badge tone-mint">
                  <t.icon size={22} />
                </StoryBox>
                <h3 className="h-card">{t.title}</h3>
                <p className="muted">{t.body}</p>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal className="lp-center">
          <Link to="/support" className="btn btn-ghost btn-lg">
            More help <ArrowRight size={18} className="arrow" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

const CLOUD_STEPS = [
  { icon: Cloud, title: 'One account, both places', body: 'The free account you make on the phone also opens the website, and the other way round. Sync and printing from anywhere are part of Seznik Professional.' },
  { icon: RefreshCw, title: 'Changes sync live', body: 'Bills, documents, Canvas designs, photos, settings and recent prints sync between your phone and the website while they are open, usually within moments.' },
  { icon: Send, title: 'Send a page to your phone', body: 'On the website, tap Send to phone. The Seznik A4 app on your phone receives the print job and prints it on the printer it is connected to.' },
  { icon: CloudOff, title: 'Free stays on the device', body: 'On Starter nothing you make is uploaded: the phone and each browser show only their own work. It keeps working without internet.' },
];

/** Cloud sync and print-from-anywhere, with the same scene as the landing hero. */
function CloudAndAnywhere() {
  return (
    <section className="band band-alt" id="cloud">
      <div className="container lp-split">
        <div>
          <SectionHead
            align="left"
            eyebrow="Cloud and print from anywhere"
            title="Make it on one screen. Print it from your phone."
            accent={['anywhere', 'phone.']}
            lead="Your phone is the bridge to the printer. The cloud carries your pages to it."
          />
          <Stagger className="lp-noink-list" gap={0.1}>
            {CLOUD_STEPS.map((step) => (
              <StaggerItem key={step.title} className="lp-noink-item">
                <StoryBox start className="icon-badge tone-mint">
                  <step.icon size={22} />
                </StoryBox>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
        <Reveal scale={0.95} y={30}>
          <AnywhereScene />
        </Reveal>
      </div>
    </section>
  );
}
