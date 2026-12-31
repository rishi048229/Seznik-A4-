/**
 * Hero: "I work in…" switcher beside live devices (HeroStage). Each desk's own pages run on the phone and the
 * laptop, and come out of the Seznik printer without a stop.
 */
import { ArrowRight, Battery, Bluetooth, Check, Ruler, ScanLine, Smartphone, NoInk } from '~/components/icons/glyph';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { EASE } from '~/components/motion';

import { PERSONAS, type Persona } from './content';
import { HERO_PAGES, pageSrc, type HeroDesk } from './hero-pages';
import { HeroStage } from './HeroStage';
import { kitNow, useScene } from './scene';
import { useNarrow } from './engine';

/** The hero shows office, court, field, study and shop work. Kids pages keep their own sections. */
const DESKS = PERSONAS.filter((p): p is Persona & { id: HeroDesk } => p.id !== 'kids');
/** Seconds on one desk before the next (the timer line in hero-stage.css takes as long). */
const DESK_SECONDS = 12;

const TRUST = [
  { icon: NoInk, label: 'No ink or toner, ever' },
  { icon: Ruler, label: 'True A4, 216 mm wide' },
  { icon: ScanLine, label: 'About 200 dpi, sharp text' },
  { icon: Battery, label: 'Battery powered' },
  { icon: Bluetooth, label: 'Phone app or Chrome on a computer' },
];

/** The title of one desk. Its letters open up each time the desk changes; the very first one is there at once. */
function Title({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const kit = kitNow();
    if (!kit || !ref.current) return;
    const el = ref.current;
    const context = kit.gsap.context(() => void kit.openLetters(el));
    return () => context.revert();
  }, []);
  return (
    <h1 ref={ref} className="hm-h1">
      {children}
    </h1>
  );
}

export function Hero() {
  const reduce = useReducedMotion();
  const narrow = useNarrow(900);
  const [active, setActive] = useState<HeroDesk>('gov');
  const [auto, setAuto] = useState(true);
  const persona = DESKS.find((p) => p.id === active) ?? DESKS[0];

  // Leaving the first screen: phone, laptop and printer part at their own speeds, and the faster the scroll, the faster it prints.
  const box = useRef<HTMLElement>(null);
  const pace = useRef(0);
  useScene(box, ({ gsap, ScrollTrigger }, el) => {
    const settle = gsap.quickTo(pace, 'current', { duration: 0.5, ease: 'power2.out' });
    const rest = () => void settle(0);
    ScrollTrigger.addEventListener('scrollEnd', rest);
    const scrollTrigger = { trigger: el, start: 'top top', end: 'bottom top', scrub: 0.3, onUpdate: (s: { getVelocity(): number }) => void settle(Math.min(4, Math.abs(s.getVelocity()) / 450)) };
    const out = gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger }).to('.hm-hero-copy', { yPercent: -8 }, 0);
    const parts = { laptop: { y: 150, rotationX: 14 }, printer: { y: -24 }, phone: { y: -90, rotation: 4 } };
    Object.entries(parts).forEach(([name, to]) => {
      const part = el.querySelector(`[data-depth="${name}"]`);
      if (part) out.to(part, to, 0);
    });
    return () => ScrollTrigger.removeEventListener('scrollEnd', rest);
  });

  // The next desk's pages are fetched while this one prints.
  useEffect(() => {
    const next = DESKS[(DESKS.findIndex((p) => p.id === active) + 1) % DESKS.length].id;
    const id = window.setTimeout(() => HERO_PAGES[next].forEach((p) => (new Image().src = pageSrc(p.id))), 2500);
    return () => window.clearTimeout(id);
  }, [active]);

  useEffect(() => {
    if (!auto || reduce) return;
    const id = window.setTimeout(() => {
      const i = DESKS.findIndex((p) => p.id === active);
      setActive(DESKS[(i + 1) % DESKS.length].id);
    }, DESK_SECONDS * 1000);
    return () => window.clearTimeout(id);
  }, [auto, active, reduce]);

  return (
    <section ref={box} className={`hm-hero hm-tone-${persona.tone}`}>
      <div className="hm-hero-bg" aria-hidden />
      <div className="container hm-hero-grid">
        <div className="hm-hero-copy">
          <motion.div className="hm-switch" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <span className="hm-switch-label" id="hm-switch-label">
              I work in
            </span>
            <div className="hm-switch-pills" role="tablist" aria-labelledby="hm-switch-label">
              {DESKS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={p.id === active}
                  className={`hm-tone-${p.tone} ${p.id === active ? 'on' : ''}`}
                  onClick={() => {
                    setAuto(false);
                    setActive(p.id);
                  }}>
                  {p.id === active ? <motion.span layoutId="hm-switch-bg" className="hm-switch-bg" transition={{ duration: 0.45, ease: EASE }} /> : null}
                  <p.icon size={15} aria-hidden />
                  <span>{p.label}</span>
                  {p.id === active && auto && !reduce ? <span key={active} className="hm-switch-timer" aria-hidden /> : null}
                </button>
              ))}
            </div>
          </motion.div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={persona.id}
              initial={reduce ? false : { opacity: 0, y: 14, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={reduce ? undefined : { opacity: 0, y: -10, filter: 'blur(4px)' }}
              transition={{ duration: 0.45, ease: EASE }}>
              <span className="hm-kicker">{persona.kicker}</span>
              <Title>
                {persona.title[0]} <em>{persona.title[1]}</em>
              </Title>
              <p className="hm-hero-lead">{persona.lead}</p>
              <ul className="hm-uses">
                {persona.uses.map((u, i) => (
                  <motion.li key={u} initial={reduce ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 + i * 0.06, duration: 0.4, ease: EASE }}>
                    <Check size={15} aria-hidden /> {u}
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>

          <div className="hm-ctas">
            <Link className="btn btn-primary btn-lg" to="/workspace">
              Open Workspace, free <ArrowRight size={18} className="arrow" />
            </Link>
            <Link className="btn btn-ghost btn-lg" to="/download">
              <Smartphone size={18} /> Get the app
            </Link>
          </div>
        </div>

        <div className="hm-hero-art">
          <HeroStage key={narrow ? 'narrow' : 'wide'} desk={persona.id} narrow={narrow} pace={pace} />
        </div>
      </div>

      <div className="container">
        <ul className="hm-trust">
          {TRUST.map(({ icon: Icon, label }, i) => (
            <motion.li key={label} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.06, duration: 0.5, ease: EASE }}>
              <Icon size={16} aria-hidden /> {label}
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
