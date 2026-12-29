import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { liveIconFor } from '~/components/icons/live';
import { EASE } from '~/components/motion';
import type { StudioSection } from '~/studio/data';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/** Fades and lifts a block in as it scrolls into view (once). Off when the person prefers less motion. */
export function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -40px 0px' }}
      transition={{ duration: 0.45, ease: EASE, delay }}>
      {children}
    </motion.div>
  );
}

/** A titled group of small round icons, four to a row on phones (the app's SectionGrid). */
export function SectionCard({ section, delay = 0 }: { section: StudioSection; delay?: number }) {
  return (
    <Rise delay={delay} className="section-card-wrap">
      <section className={`section-card tone-set-${section.tone}`} aria-label={section.title}>
        <header className="section-card-head">
          <i className="section-dot" aria-hidden />
          <h2>{section.title}</h2>
          <span className="caption">{section.caption}</span>
        </header>
        <div className="section-card-grid">
          {section.items.map((item) => {
            const Icon = liveIconFor(item);
            return (
              <Link key={item.key} to={item.to} className="round-tile">
                <StoryBox className="round-badge">
                  <Icon size={24} />
                  {item.tag ? <em className="round-tag">{item.tag}</em> : null}
                </StoryBox>
                <span className="round-label">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </Rise>
  );
}

/** Section heading with an optional link on the right ("See all", "Jobs"). */
export function SectionTitle({ title, action, to }: { title: string; action?: string; to?: string }) {
  return (
    <div className="studio-section-title">
      <h2 className="subheading">{title}</h2>
      {action && to ? (
        <Link to={to} className="see-all">
          {action} →
        </Link>
      ) : null}
    </div>
  );
}
