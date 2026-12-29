import { ArrowRight } from '~/components/icons/glyph';
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { EASE, Magnetic, Reveal, SplitWords } from '~/components/motion';

/** Top block of every site page: eyebrow, word-by-word title, lead, then anything else (buttons, a graphic). */
export function PageHero({ eyebrow, title, accent, lead, children }: {
  eyebrow: string;
  title: string;
  accent?: string[];
  lead: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="page-hero">
      <div className="container">
        <Reveal y={12}>
          <span className="eyebrow">{eyebrow}</span>
        </Reveal>
        <SplitWords as="h1" text={title} className="h-hero" accent={accent} immediate delay={0.1} />
        <Reveal delay={0.3} y={16}>
          <p className="lead">{lead}</p>
        </Reveal>
        {children}
      </div>
    </section>
  );
}

export type CtaAction = { to: string; label: string; external?: boolean };

function ActionLink({ action, className, arrow }: { action: CtaAction; className: string; arrow?: boolean }) {
  const content = (
    <>
      {action.label}
      {arrow ? <ArrowRight size={18} className="arrow" aria-hidden /> : null}
    </>
  );
  return action.external ? (
    <a href={action.to} className={className} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  ) : (
    <Link to={action.to} className={className}>
      {content}
    </Link>
  );
}

/** The green call-to-action block that closes every page. */
export function CtaBand({ title, lead, primary, secondary }: { title: string; lead: ReactNode; primary: CtaAction; secondary?: CtaAction }) {
  return (
    <section className="band band-tight">
      <div className="container">
        <Reveal scale={0.96} y={20}>
          <div className="cta-band">
            <SplitWords text={title} className="h-section" />
            <p className="lead">{lead}</p>
            <div className="site-actions">
              <Magnetic>
                <ActionLink action={primary} className="btn btn-light btn-lg" arrow />
              </Magnetic>
              {secondary ? <ActionLink action={secondary} className="btn btn-outline-light btn-lg" /> : null}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** A tick or a cross that draws itself in when it scrolls into view. */
export function DrawnMark({ ok, label }: { ok: boolean; label: string }) {
  const reduce = useReducedMotion();
  const draw = {
    initial: reduce ? false : { pathLength: 0 },
    whileInView: { pathLength: 1 },
    viewport: { once: true, amount: 0.8 },
    transition: { duration: 0.5, ease: EASE, delay: 0.15 },
  } as const;
  return (
    <span className={`site-mark ${ok ? 'is-yes' : 'is-no'}`} role="img" aria-label={label}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
        {ok ? (
          <motion.path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" {...draw} />
        ) : (
          <>
            <motion.path d="M7 7l10 10" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" {...draw} />
            <motion.path d="M17 7L7 17" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" {...draw} />
          </>
        )}
      </svg>
    </span>
  );
}
