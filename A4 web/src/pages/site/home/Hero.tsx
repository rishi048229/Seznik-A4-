/**
 * Hero: "I work in…" switcher. Each persona plays a live loop of the website Studio (or the phone app on
 * narrow screens) making their page, and the Seznik printer feeding it out.
 */
import { ArrowRight, Battery, Bluetooth, Check, Ruler, ScanLine, Smartphone, NoInk } from '~/components/icons/glyph';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { EASE } from '~/components/motion';

import { PERSONAS, type Persona, type PersonaId } from './content';
import { Fit } from './docs';
import { ph, useNarrow, useSceneClock } from './engine';
import { AppFlow, Browser, Phone, PrinterFeed, StudioFlow, fillFor } from './screens';

const BRAND = 'var(--green-ink)';

function HeroStage({ persona, narrow }: { persona: Persona; narrow: boolean }) {
  const { ref, t } = useSceneClock(8, 0.86);
  const fill = persona.flow.mode === 'template' ? fillFor(persona.flow.doc, persona.flow.fields) : {};
  const paper = ph(t, 0.68, 0.99);
  return (
    <div ref={ref} className="hm-stage">
      {narrow ? (
        <Fit w={400} h={590}>
          <div className="hm-stage-in">
            <div className="hm-stage-phone">
              <Phone>
                <AppFlow flow={persona.flow} t={t} accent={BRAND} />
              </Phone>
            </div>
            <PrinterFeed className="hm-stage-printer-n" p={paper} kind={persona.flow.doc} fill={fill} busy={t > 0.68} />
          </div>
        </Fit>
      ) : (
        <Fit w={720} h={690}>
          <div className="hm-stage-in">
            <div className="hm-stage-browser">
              <Browser>
                <StudioFlow flow={persona.flow} t={t} accent={BRAND} />
              </Browser>
            </div>
            <PrinterFeed className="hm-stage-printer" p={paper} kind={persona.flow.doc} fill={fill} busy={t > 0.68} />
          </div>
        </Fit>
      )}
    </div>
  );
}

const TRUST = [
  { icon: NoInk, label: 'No ink or toner, ever' },
  { icon: Ruler, label: 'True A4, 216 mm wide' },
  { icon: ScanLine, label: 'About 200 dpi, sharp text' },
  { icon: Battery, label: 'Battery powered' },
  { icon: Bluetooth, label: 'Phone app or Chrome on a computer' },
];

export function Hero() {
  const reduce = useReducedMotion();
  const narrow = useNarrow(900);
  const [active, setActive] = useState<PersonaId>('gov');
  const [auto, setAuto] = useState(true);
  const persona = PERSONAS.find((p) => p.id === active) ?? PERSONAS[0];

  useEffect(() => {
    if (!auto || reduce) return;
    const id = window.setTimeout(() => {
      const i = PERSONAS.findIndex((p) => p.id === active);
      setActive(PERSONAS[(i + 1) % PERSONAS.length].id);
    }, 8000);
    return () => window.clearTimeout(id);
  }, [auto, active, reduce]);

  return (
    <section className={`hm-hero hm-tone-${persona.tone}`}>
      <div className="hm-hero-bg" aria-hidden />
      <div className="container hm-hero-grid">
        <div className="hm-hero-copy">
          <motion.div className="hm-switch" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <span className="hm-switch-label" id="hm-switch-label">
              I work in
            </span>
            <div className="hm-switch-pills" role="tablist" aria-labelledby="hm-switch-label">
              {PERSONAS.map((p) => (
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
              <h1 className="hm-h1">
                {persona.title[0]} <em>{persona.title[1]}</em>
              </h1>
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
            <Link className="btn btn-primary btn-lg" to="/studio">
              Open the Studio, free <ArrowRight size={18} className="arrow" />
            </Link>
            <Link className="btn btn-ghost btn-lg" to="/download">
              <Smartphone size={18} /> Get the app
            </Link>
          </div>
        </div>

        <div className="hm-hero-art">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={persona.id}
              initial={reduce ? false : { opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, scale: 0.99, y: -6 }}
              transition={{ duration: 0.45, ease: EASE }}>
              <HeroStage persona={persona} narrow={narrow} />
            </motion.div>
          </AnimatePresence>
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
