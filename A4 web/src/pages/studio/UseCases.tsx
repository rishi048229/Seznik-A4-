import { CircleCheck, Printer } from '~/components/icons/glyph';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { EASE } from '~/components/motion';
import { Rise } from '~/components/studio/SectionCard';
import { PageHead } from '~/components/ui';
import { NO_INK_BENEFITS, USE_CASE_GROUPS, USE_CASES, type UseCase, type UseCaseGroup } from '~/studio/data';
import { StoryBox } from '~/components/icons/story/StoryIcon';

type Filter = 'all' | UseCaseGroup;

/**
 * The app's Use cases screen. A card opened from Home's "What people print" strip (?focus=id)
 * goes first and is highlighted, so it is on screen without scrolling.
 */
export function StudioUseCases() {
  const [params] = useSearchParams();
  const focused = USE_CASES.find((item) => item.id === params.get('focus'));
  const [filter, setFilter] = useState<Filter>('all');
  const reduce = useReducedMotion();
  const matching = USE_CASES.filter((item) => filter === 'all' || item.groups.includes(filter));
  const list = focused && matching.includes(focused) ? [focused, ...matching.filter((item) => item !== focused)] : matching;

  useEffect(() => {
    if (focused) setFilter('all');
  }, [focused]);

  return (
    <div className="studio-home">
      <PageHead eyebrow="Ideas" title="Use cases" />
      <Rise>
        <section className="uc-hero">
          <StoryBox onGreen className="uc-hero-badge">
            <Printer size={32} />
          </StoryBox>
          <h2 className="title" style={{ color: '#fff' }}>
            One printer, a hundred jobs
          </h2>
          <p>Stencils, bills, homework, site plans. See what people print, then tap to start.</p>
        </section>
      </Rise>
      <div className="chip-row" role="group" aria-label="Filter">
        {USE_CASE_GROUPS.map((group) => (
          <button key={group.key} type="button" className="chip-btn" aria-pressed={filter === group.key} onClick={() => setFilter(group.key)}>
            {group.label}
          </button>
        ))}
      </div>
      <motion.div layout={!reduce} className="uc-list">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((item, index) => (
            <motion.div
              key={item.id}
              layout={!reduce}
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.3, ease: EASE, delay: Math.min(index, 8) * 0.03 }}>
              <UseCaseCard item={item} highlighted={item === focused} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      <Rise>
        <section className="no-ink">
          <div>
            <p className="label peach-label">Why no ink</p>
            <h2 className="subheading">Thermal printing, made portable</h2>
          </div>
          {NO_INK_BENEFITS.map((benefit) => (
            <div key={benefit.title} className="no-ink-row">
              <StoryBox className="no-ink-icon">
                <benefit.icon size={19} />
              </StoryBox>
              <span>
                <b className="small">{benefit.title}</b>
                <br />
                <span className="caption">{benefit.body}</span>
              </span>
            </div>
          ))}
        </section>
      </Rise>
    </div>
  );
}

function UseCaseCard({ item, highlighted }: { item: UseCase; highlighted: boolean }) {
  return (
    <article className={`uc-card${highlighted ? ' is-focused' : ''}`} id={item.id}>
      <div className="uc-card-head">
        <StoryBox className={`usecase-icon tint-${item.tint}`}>
          <item.icon size={28} strokeWidth={1.9} />
        </StoryBox>
        <div>
          <p className="label">{item.who}</p>
          <h2 className="subheading">{item.title}</h2>
        </div>
      </div>
      {highlighted ? <span className="uc-picked">You tapped this one</span> : null}
      <p className="small muted">{item.pitch}</p>
      <ul className="uc-bullets">
        {item.bullets.map((bullet) => (
          <li key={bullet}>
            <CircleCheck size={18} />
            {bullet}
          </li>
        ))}
      </ul>
      <div className="uc-actions">
        {item.actions.map((action, index) => (
          <Link key={action.to} to={action.to} className={`btn ${index === 0 ? 'btn-primary' : 'btn-ghost'}`}>
            {action.label}
          </Link>
        ))}
      </div>
    </article>
  );
}
