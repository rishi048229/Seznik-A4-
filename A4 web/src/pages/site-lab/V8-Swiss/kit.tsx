/**
 * V8 building blocks: kinetic type (mask reveals, scroll drift, scale), marquees, the strict section
 * header, nav, footer, plans, FAQ and the CTA. Everything renders its final state if an animation
 * never runs (reduced motion, or a static capture).
 */
import { animate, motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';

import type { SitePage } from '../types';
import { FAQ, FOOTER_COLS, FREE_POINTS, PLUS_POINTS } from './content';

export const EASE = [0.77, 0, 0.18, 1] as const;
export const SOFT = [0.16, 1, 0.3, 1] as const;
export const VIEW = { once: true, amount: 0.2 } as const;

/* ------------------------------------------------------------ kinetic type */

/** `*word*` in a line becomes a highlighted word (green block on white, green type on black). */
export function marks(line: string): ReactNode {
  return line
    .split(/(\*[^*]+\*)/)
    .filter(Boolean)
    .map((part, i) => (part.startsWith('*') ? <em key={i} className="v8-hl">{part.slice(1, -1)}</em> : <Fragment key={i}>{part}</Fragment>));
}

const TAGS = { h1: motion.h1, h2: motion.h2, h3: motion.h3, p: motion.p, div: motion.div };

/** Lines slide up out of a mask, one after another. */
export function Mask({
  lines,
  as = 'h2',
  className,
  delay = 0,
  immediate = false,
}: {
  lines: string[];
  as?: keyof typeof TAGS;
  className?: string;
  delay?: number;
  immediate?: boolean;
}) {
  const reduce = useReducedMotion();
  const Tag = TAGS[as];
  const trigger = immediate ? { animate: 'show' } : { whileInView: 'show', viewport: VIEW };
  return (
    <Tag className={`v8-mask ${className ?? ''}`} initial={reduce ? false : 'hidden'} {...trigger}>
      {lines.map((line, i) => (
        <span className="v8-mask-line" key={i}>
          <motion.span
            className="v8-mask-in"
            variants={{
              hidden: { y: '112%', rotate: 2 },
              show: { y: '0%', rotate: 0, transition: { duration: 1.05, delay: delay + i * 0.1, ease: EASE } },
            }}>
            {marks(line)}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/** A block that drifts sideways while it crosses the screen. */
export function Drift({ children, from = -8, className }: { children: ReactNode; from?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useTransform(scrollYProgress, [0, 1], [`${from}%`, `${-from}%`]);
  return (
    <div ref={ref} className={className}>
      <motion.div style={reduce ? undefined : { x }}>{children}</motion.div>
    </div>
  );
}

/** Grows from small to full size as it scrolls into the middle of the screen. */
export function Grow({ children, className, from = 0.55 }: { children: ReactNode; className?: string; from?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const scale = useTransform(scrollYProgress, [0, 1], [from, 1]);
  return (
    <div ref={ref} className={className}>
      <motion.div style={reduce ? undefined : { scale }} className="v8-grow-in">
        {children}
      </motion.div>
    </div>
  );
}

/** Fade and lift a block into place. */
export function Rise({ children, className, delay = 0, y = 36, as = 'div' }: { children: ReactNode; className?: string; delay?: number; y?: number; as?: 'div' | 'p' | 'li' }) {
  const reduce = useReducedMotion();
  const Tag = as === 'p' ? motion.p : as === 'li' ? motion.li : motion.div;
  return (
    <Tag className={className} initial={reduce ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={VIEW} transition={{ duration: 0.9, delay, ease: SOFT }}>
      {children}
    </Tag>
  );
}

export const stagger = (gap = 0.08, delay = 0) => ({ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } });
export const up = {
  hidden: { opacity: 0, y: 40 },
  show: { opacity: 1, y: 0, transition: { duration: 0.85, ease: SOFT } },
};
export const wipe = {
  hidden: { clipPath: 'inset(0 100% 0 0)' },
  show: { clipPath: 'inset(0 0% 0 0)', transition: { duration: 1, ease: EASE } },
};

/** A number that counts up when it comes into view. */
export function Count({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(to);
  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(0, to, { duration: 1.4, ease: SOFT, onUpdate: (v) => setValue(Math.round(v)) });
    return () => controls.stop();
  }, [inView, reduce, to]);
  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  );
}

/* ---------------------------------------------------------------- marquee */

export function Marquee({ items, reverse = false, tone = 'white', speed = 48 }: { items: string[]; reverse?: boolean; tone?: 'white' | 'black' | 'green'; speed?: number }) {
  return (
    <div className={`v8-marquee v8-t-${tone} ${reverse ? 'rev' : ''}`} role="list" aria-label={items.join(', ')}>
      <Drift from={reverse ? 5 : -5}>
        <div className="v8-marquee-track" style={{ animationDuration: `${speed}s` }}>
          {[0, 1].map((copy) => (
            <div className="v8-marquee-set" key={copy} aria-hidden>
              {items.map((item, i) => (
                <span key={`${copy}-${i}`} className={i % 2 ? 'o' : undefined}>
                  {item}
                  <i />
                </span>
              ))}
            </div>
          ))}
        </div>
      </Drift>
    </div>
  );
}

/* --------------------------------------------------------- section header */

export function SecHead({ n, label, lines, lead, side }: { n: string; label: string; lines: string[]; lead?: ReactNode; side?: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <header className="v8-sh">
      <motion.div className="v8-sh-meta" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.08)}>
        <motion.span className="v8-sh-n" variants={up}>
          {n}
        </motion.span>
        <motion.span className="v8-sh-label" variants={up}>
          {label}
        </motion.span>
        <motion.span className="v8-sh-rule" variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 1.2, ease: EASE } } }} />
        <motion.span className="v8-sh-side" variants={up}>
          {side ?? 'Seznik A4'}
        </motion.span>
      </motion.div>
      <Mask lines={lines} className="v8-h2" />
      {lead ? (
        <Rise as="p" className="v8-lead v8-sh-lead" delay={0.15}>
          {lead}
        </Rise>
      ) : null}
    </header>
  );
}

/* -------------------------------------------------------------- buttons */

export function Arrow() {
  return (
    <svg className="v8-arrow" viewBox="0 0 20 20" width="18" height="18" aria-hidden>
      <path d="M3 10h13M11 4.5 16.5 10 11 15.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
    </svg>
  );
}

export function Btn({ href, onClick, children, kind = 'black' }: { href?: string; onClick?: () => void; children: ReactNode; kind?: 'black' | 'white' | 'green' | 'line' | 'line-w' }) {
  const cls = `v8-btn v8-btn-${kind}`;
  if (onClick)
    return (
      <button type="button" className={cls} onClick={onClick}>
        <span>{children}</span>
        <Arrow />
      </button>
    );
  return (
    <a href={href} className={cls}>
      <span>{children}</span>
      <Arrow />
    </a>
  );
}

/* ------------------------------------------------------------------ logo */

export function Logo() {
  return (
    <span className="v8-logo">
      <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden>
        <rect width="28" height="28" fill="currentColor" />
        <rect x="7" y="6" width="14" height="3" fill="var(--paper)" />
        <rect x="7" y="12" width="14" height="2" fill="var(--paper)" />
        <rect x="7" y="16" width="9" height="2" fill="var(--paper)" />
        <rect x="17" y="18" width="11" height="10" fill="var(--g)" />
      </svg>
      <b>Seznik</b>
      <span>A4</span>
    </span>
  );
}

/* ------------------------------------------------------------------- nav */

const NAV: { id: SitePage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'printers', label: 'Printers' },
];

export function Nav({ page, onNavigate }: { page: SitePage; onNavigate: (p: SitePage) => void }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const go = (p: SitePage) => {
    setOpen(false);
    onNavigate(p);
  };
  return (
    <>
      <header className={`v8-nav ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="v8-wrap v8-nav-in">
          <button type="button" className="v8-nav-logo" onClick={() => go('home')} aria-label="Seznik A4 home">
            <Logo />
          </button>
          <nav className="v8-nav-links" aria-label="Main">
            {NAV.map((item, i) => (
              <button key={item.id} type="button" className={page === item.id ? 'is-on' : undefined} aria-current={page === item.id ? 'page' : undefined} onClick={() => go(item.id)}>
                <sup>0{i + 1}</sup>
                {item.label}
              </button>
            ))}
            <a href="/how-it-works">
              <sup>04</sup>How it works
            </a>
            <a href="/store">
              <sup>05</sup>Shop
            </a>
          </nav>
          <div className="v8-nav-end">
            <a href="/login" className="v8-nav-sign">
              Sign in
            </a>
            <a href="/download" className="v8-nav-cta">
              Get the app
            </a>
            <button type="button" className="v8-burger" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((v) => !v)}>
              {open ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>
      </header>
      {open ? (
        <motion.div className="v8-sheet" initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} transition={{ duration: 0.6, ease: EASE }}>
          <nav aria-label="Menu">
            {NAV.map((item, i) => (
              <button key={item.id} type="button" onClick={() => go(item.id)} className={page === item.id ? 'is-on' : undefined}>
                <sup>0{i + 1}</sup>
                {item.label}
              </button>
            ))}
            <a href="/how-it-works">
              <sup>04</sup>How it works
            </a>
            <a href="/store">
              <sup>05</sup>Shop
            </a>
          </nav>
          <div className="v8-sheet-end">
            <Btn href="/download" kind="green">
              Get the app
            </Btn>
            <Btn href="/studio" kind="line-w">
              Open Studio
            </Btn>
            <a href="/login" className="v8-sheet-sign">
              Sign in
            </a>
          </div>
        </motion.div>
      ) : null}
    </>
  );
}

/* ----------------------------------------------------------------- plans */

export function Plans() {
  const reduce = useReducedMotion();
  return (
    <motion.div className="v8-plans" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.15)}>
      <motion.article className="v8-plan" variants={up}>
        <header>
          <span className="v8-plan-name">Free</span>
          <span className="v8-plan-price">₹0</span>
        </header>
        <p>For everyone with a Seznik printer. No account needed.</p>
        <ol>
          {FREE_POINTS.map((p, i) => (
            <li key={p}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              {p}
            </li>
          ))}
        </ol>
        <Btn href="/download" kind="line-w">
          Get the app
        </Btn>
      </motion.article>
      <motion.article className="v8-plan plus" variants={up}>
        <header>
          <span className="v8-plan-name">
            Plus <em>Coming soon</em>
          </span>
          <span className="v8-plan-price">Price soon</span>
        </header>
        <p>For shops and people who work on more than one device, or with their own AI.</p>
        <ol>
          {PLUS_POINTS.map((p, i) => (
            <li key={p}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              {p}
            </li>
          ))}
        </ol>
        <Btn href="/auth/sign-up" kind="black">
          Create an account
        </Btn>
      </motion.article>
    </motion.div>
  );
}

/* ------------------------------------------------------------------- faq */

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  return (
    <motion.div className="v8-faq" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.05)}>
      {FAQ.map((item, i) => {
        const isOpen = open === i;
        return (
          <motion.div key={item.q} className={`v8-faq-item ${isOpen ? 'is-open' : ''}`} variants={up}>
            <button type="button" aria-expanded={isOpen} aria-controls={`v8-faq-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
              <span className="n">{String(i + 1).padStart(2, '0')}</span>
              <span className="q">{item.q}</span>
              <span className="pm" aria-hidden />
            </button>
            <div className="v8-faq-a" id={`v8-faq-${i}`} role="region" aria-hidden={!isOpen}>
              <div>
                <p>{item.a}</p>
              </div>
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

/* ------------------------------------------------------------------- cta */

type CtaLink = { href: string; label: string };

export function Cta({
  n,
  lines,
  lead,
  links = [
    { href: '/download', label: 'Get the app' },
    { href: '/studio', label: 'Open Studio' },
  ],
}: {
  n: string;
  lines: string[];
  lead: string;
  links?: [CtaLink, CtaLink];
}) {
  return (
    <section className="v8-sec v8-green v8-cta" id="v8-get">
      <div className="v8-wrap">
        <div className="v8-sh-meta v8-cta-meta">
          <span className="v8-sh-n">{n}</span>
          <span className="v8-sh-label">Get started</span>
          <span className="v8-sh-rule" />
          <span className="v8-sh-side">Free app · No account needed</span>
        </div>
        <Grow className="v8-cta-grow" from={0.74}>
          <Mask lines={lines} className="v8-cta-title" />
        </Grow>
        <div className="v8-cta-row">
          <Rise as="p" className="v8-cta-lead">
            {lead}
          </Rise>
          <Rise className="v8-row" delay={0.1}>
            <Btn href={links[0].href} kind="black">
              {links[0].label}
            </Btn>
            <Btn href={links[1].href} kind="line">
              {links[1].label}
            </Btn>
          </Rise>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- footer */

export function Footer({ onNavigate, n }: { onNavigate: (p: SitePage) => void; n: string }) {
  return (
    <footer className="v8-footer v8-black">
      <div className="v8-wrap">
        <div className="v8-sh-meta">
          <span className="v8-sh-n">{n}</span>
          <span className="v8-sh-label">Index</span>
          <span className="v8-sh-rule" />
          <span className="v8-sh-side">Made in India</span>
        </div>
        <div className="v8-footer-grid">
          <div className="v8-footer-brand">
            <Logo />
            <p>A palm-size thermal printer that prints true A4 with no ink, and a phone app and website to make what you print.</p>
          </div>
          {FOOTER_COLS.map((col) => (
            <div key={col.title} className="v8-footer-col">
              <h4>{col.title}</h4>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.page ? (
                      <button type="button" onClick={() => onNavigate(l.page!)}>
                        {l.label}
                      </button>
                    ) : (
                      <a href={l.to}>{l.label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <Drift from={-4} className="v8-footer-word">
        <span aria-hidden>Seznik A4</span>
      </Drift>
      <div className="v8-wrap v8-footer-base">
        <span>© 2026 Seznik. Made in India.</span>
        <span>Printing is free. The cloud is optional.</span>
      </div>
    </footer>
  );
}
