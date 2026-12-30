/** Home page building blocks: section heads, the thermal-paper note, plans, FAQ and small chips. */
import { Check, ChevronDown, Crown, Info } from '~/components/icons/glyph';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import { FREE_LIMITS, PLUS_LIMITS } from '@/lib/convert/usage';
import { EASE, Reveal, Stagger, StaggerItem } from '~/components/motion';

import { FAQ, FREE, PLUS } from './content';
import { useOpenLetters } from './scene';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/** Eyebrow + title + lead. Wrap accent words of the title in <em> (brand green). */
export function Head({ eyebrow, title, lead, align = 'left', className }: { eyebrow: string; title: ReactNode; lead?: ReactNode; align?: 'left' | 'center'; className?: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useOpenLetters(heading);
  return (
    <Reveal className={`hm-head ${align === 'center' ? 'is-center' : ''} ${className ?? ''}`} y={18}>
      <span className="eyebrow">{eyebrow}</span>
      <h2 ref={heading} className="hm-h2">
        {title}
      </h2>
      {lead ? <p className="hm-lead">{lead}</p> : null}
    </Reveal>
  );
}

export function Checks({ items }: { items: ReactNode[] }) {
  return (
    <Stagger as="div" className="hm-checks" gap={0.06}>
      {items.map((item, i) => (
        <StaggerItem key={i} className="hm-check">
          <Check size={16} aria-hidden /> <span>{item}</span>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

export function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="hm-more">
      {children} <span aria-hidden>→</span>
    </Link>
  );
}

/** Honest note: thermal prints fade; a photocopy for records. Same message as the print-time notice. */
export function FadeNote() {
  return (
    <Reveal className="hm-note" y={16}>
      <StoryBox className="hm-note-icon">
        <Info size={18} />
      </StoryBox>
      <div>
        <b>Good to know about thermal paper</b>
        <p>
          Thermal prints can fade over time, faster with heat, sunlight and plastic sleeves, so they are not permanent records. For affidavits, agreements,
          certificates and anything you must keep, make a <strong>photocopy</strong>.
        </p>
        <Link to="/store?cat=a4" className="hm-note-link">
          See Seznik A4 paper →
        </Link>
      </div>
      <div className="hm-note-fade" aria-hidden>
        <span>Thermal print</span>
        <i className="a" />
        <i className="b" />
        <i className="c" />
        <span>Photocopy</span>
        <i className="a" />
        <i className="a" />
        <i className="a" />
      </div>
    </Reveal>
  );
}

export function Plans() {
  return (
    <Stagger className="hm-plans" gap={0.12}>
      <StaggerItem className="hm-plan">
        <div className="hm-plan-top">
          <b>Free</b>
          <span className="hm-price">₹0</span>
          <small>One free account for the phone and the website</small>
        </div>
        <ul>
          {FREE.map((x) => (
            <li key={x}>
              <Check size={16} aria-hidden /> {x}
            </li>
          ))}
          <li>
            <Check size={16} aria-hidden /> {FREE_LIMITS.convert} conversions and {FREE_LIMITS.pdf_save} PDF saves a day
          </li>
        </ul>
        <Link className="btn btn-ghost btn-lg" to="/studio">
          Open the Studio, free
        </Link>
      </StaggerItem>
      <StaggerItem className="hm-plan is-plus">
        <span className="hm-plan-ribbon">
          <Crown size={13} /> For daily work
        </span>
        <div className="hm-plan-top">
          <b>Seznik Plus</b>
          <span className="hm-price">Price soon</span>
          <small>High limits, premium templates and sync</small>
        </div>
        <ul>
          {PLUS.map((x) => (
            <li key={x}>
              <Check size={16} aria-hidden /> {x}
            </li>
          ))}
          <li>
            <Check size={16} aria-hidden /> {PLUS_LIMITS.convert} conversions and {PLUS_LIMITS.pdf_save} PDF saves a day
          </li>
        </ul>
        <Link className="btn btn-light btn-lg" to="/auth/sign-up">
          Create an account
        </Link>
      </StaggerItem>
    </Stagger>
  );
}

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  return (
    <div className="hm-faq">
      {FAQ.map((f, i) => (
        <Reveal key={f.q} delay={i * 0.04} y={14} className={`hm-faq-item ${open === i ? 'is-open' : ''}`}>
          <button type="button" aria-expanded={open === i} aria-controls={`hm-faq-${i}`} onClick={() => setOpen(open === i ? null : i)}>
            <span>{f.q}</span>
            <ChevronDown size={18} aria-hidden />
          </button>
          <AnimatePresence initial={false}>
            {open === i ? (
              <motion.div
                key="a"
                id={`hm-faq-${i}`}
                className="hm-faq-a"
                initial={reduce ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={{ duration: 0.35, ease: EASE }}>
                <p>{f.a}</p>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </Reveal>
      ))}
    </div>
  );
}
