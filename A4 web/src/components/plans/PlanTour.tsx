import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import { PLUS_SCENES } from '@/lib/plus-scenes';
import { PLUS_TOUR } from '@/lib/plus-tour';
import { Bot, Cloud, Palette, Printer, RefreshCw, type LucideIcon } from '~/components/icons/glyph';
import { PlusScene } from '~/components/PlusScene';
import '~/pages/account/plus.css';

const ICONS: Record<string, LucideIcon> = { cloud_sync: Cloud, print_anywhere: Printer, high_limits: RefreshCw, premium_templates: Palette, connect_ai: Bot };

/** The five scenes. They play one after another once; choosing one stays on it. */
export function PlanTour() {
  const [at, setAt] = useState({ i: 0, auto: true });
  const [step, setStep] = useState(0);
  const now = PLUS_TOUR[at.i];
  const said = PLUS_SCENES[now.id].steps[step] ?? PLUS_SCENES[now.id].steps[0];
  const show = (i: number, auto: boolean) => {
    setStep(0);
    setAt({ i, auto });
  };
  return (
    <section className="glass-card pp-tour" aria-label="What Professional does">
      <div className="pp-tabs" role="tablist" aria-label="Parts of Professional">
        {PLUS_TOUR.map((f, i) => {
          const Icon = ICONS[f.id];
          return (
            <button key={f.id} type="button" role="tab" id={`pp-${f.id}`} aria-controls="pp-panel" aria-selected={i === at.i} onClick={() => show(i, false)}>
              {i === at.i ? <motion.i layoutId="pp-tab" transition={{ type: 'spring', stiffness: 420, damping: 36 }} /> : null}
              <Icon size={20} />
              <span>{f.tab}</span>
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id="pp-panel" aria-labelledby={`pp-${now.id}`}>
        <PlusScene key={now.id} id={now.id} onStep={setStep} onEnd={() => at.auto && at.i < PLUS_TOUR.length - 1 && show(at.i + 1, true)} />
        <div className="pp-said">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={said.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
              <h2>{said.title}</h2>
              <p>{said.text}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
