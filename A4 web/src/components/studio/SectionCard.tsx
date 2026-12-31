import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { liveIconFor } from '~/components/icons/live';
import { EASE } from '~/components/motion';
import { templateById, templatePreviewDoc } from '@/lib/canvas/templates';
import { DocPage } from '~/components/scenes/DocArt';
import { PageView } from '~/pages/canvas/PageView';
import type { SectionLead, StudioSection } from '~/studio/data';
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

const LEAD_W = 112;
const LEAD_WIDE_W = 142;

/** The page a section starts with, drawn for real. */
function Lead({ lead }: { lead: SectionLead }) {
  const template = 'template' in lead.art ? templateById(lead.art.template) : undefined;
  const doc = template ? templatePreviewDoc(template) : undefined;
  const wide = !!doc && doc.w > doc.h;
  return (
    <Link to={lead.to} className={`section-lead${wide ? ' is-wide' : ''}`}>
      <span className="section-lead-art" aria-hidden>
        <span className="section-lead-sheet">{doc ? <PageView doc={doc} width={wide ? LEAD_WIDE_W : LEAD_W} lazy /> : 'doc' in lead.art ? <DocPage kind={lead.art.doc} /> : null}</span>
      </span>
      <span className="section-lead-text">
        <b>{lead.title}</b>
        <small>{lead.text}</small>
      </span>
    </Link>
  );
}

/** A titled group: the page people start with, then its other tools as icons, four to a row. */
export function SectionCard({ section, delay = 0 }: { section: StudioSection; delay?: number }) {
  return (
    <Rise delay={delay} className="section-card-wrap">
      <section className={`section-card tone-set-${section.tone}`} aria-label={section.title}>
        <header className="section-card-head">
          <i className="section-dot" aria-hidden />
          <h2>{section.title}</h2>
          <span className="caption">{section.caption}</span>
        </header>
        <div className="section-card-body">
        <Lead lead={section.lead} />
        <div className="section-card-grid">
          {section.items.filter((item) => item.to !== section.lead.to).map((item) => {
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
