import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router';

import { PLAN_GUIDE, PLAN_NEEDS } from '@/lib/plan-guide';
import { Check, Plus } from '~/components/icons/glyph';

/** Tick what you need and it says which plan has it, and why. */
export function PlanFinder() {
  const [picked, setPicked] = useState<readonly string[]>(['print']);
  const needs = PLAN_NEEDS.filter((n) => picked.includes(n.id));
  const paid = needs.filter((n) => n.pro);
  const why = PLAN_GUIDE.filter((c) => paid.some((n) => n.chapter === c.id));
  const plan = paid.length ? 'Professional' : 'Starter';
  return (
    <div className="pf">
      <h2>What do you need?</h2>
      <div className="pf-needs">
        {PLAN_NEEDS.map((n) => {
          const on = picked.includes(n.id);
          return (
            <button key={n.id} type="button" aria-pressed={on} onClick={() => setPicked(on ? picked.filter((id) => id !== n.id) : [...picked, n.id])}>
              {on ? <Check size={17} aria-hidden /> : <Plus size={17} aria-hidden />} {n.label}
            </button>
          );
        })}
      </div>
      <div className={`pf-answer ${paid.length ? 'is-pro' : ''}`} aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={needs.length ? plan : 'none'} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
            {needs.length ? (
              <>
                <span>Your plan is</span>
                <b>{plan}</b>
                {paid.length ? (
                  <p>
                    Because of{' '}
                    {why.map((c, i) => (
                      <span key={c.id}>
                        {i ? (i === why.length - 1 ? ' and ' : ', ') : ''}
                        <Link to={`#${c.id}`} replace>
                          {c.tab}
                        </Link>
                      </span>
                    ))}
                    .
                  </p>
                ) : (
                  <p>It is free and stays free. You do not need to pay for this.</p>
                )}
              </>
            ) : (
              <p>Tick at least one thing and the plan shows here.</p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
