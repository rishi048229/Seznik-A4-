import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, type HTMLMotionProps } from 'motion/react';
import { Fragment, useEffect, useState, type ReactNode } from 'react';

import type { SitePage } from '../types';
import { FAQ, FOOTER_COLS, FREE_POINTS, PLUS_POINTS } from './content';

export const EASE = [0.2, 0.8, 0.2, 1] as const;
export const VIEW = { once: true, amount: 0.2 } as const;

/* ---------------------------------------------------------------- viewport */

/**
 * Height of one story "screen", in px. Follows the window height, clamped, but ignores height-only
 * changes (mobile URL bars, full-page screenshot tools that grow the viewport). `tall` is true when
 * the viewport is much taller than that, as in a full-page capture: pinned scenes then render static.
 */
export function useScreen() {
  const read = () => (typeof window === 'undefined' ? 900 : Math.round(Math.min(1000, Math.max(600, window.innerHeight))));
  const [state, setState] = useState(() => ({ h: read(), w: typeof window === 'undefined' ? 1440 : window.innerWidth, tall: false }));
  useEffect(() => {
    const on = () => {
      setState((prev) => {
        const w = window.innerWidth;
        const h = w !== prev.w ? read() : prev.h;
        const tall = window.innerHeight > h * 1.8;
        return prev.h === h && prev.w === w && prev.tall === tall ? prev : { h, w, tall };
      });
    };
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return state;
}

/* ---------------------------------------------------------------- reveal */

export function Reveal({ children, delay = 0, y = 28, className, ...rest }: { children: ReactNode; delay?: number; y?: number; className?: string } & Omit<HTMLMotionProps<'div'>, 'children'>) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEW}
      transition={{ duration: 0.8, delay, ease: EASE }}
      {...rest}>
      {children}
    </motion.div>
  );
}

export const stagger = (gap = 0.08, delay = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});
export const rise = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

/** Words rise one by one. `accent` words are green. */
export function Words({ text, accent = [], as = 'h2', className, immediate = false, delay = 0 }: { text: string; accent?: string[]; as?: 'h1' | 'h2' | 'h3'; className?: string; immediate?: boolean; delay?: number }) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  const words = text.split(' ');
  const trigger = immediate ? { animate: 'show' } : { whileInView: 'show', viewport: VIEW };
  return (
    <Tag className={className} initial={reduce ? false : 'hidden'} {...trigger} variants={stagger(0.06, delay)} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="v7-word" aria-hidden>
            <motion.span
              className={accent.includes(w) ? 'v7-accent' : undefined}
              variants={{ hidden: { y: '105%', opacity: 0 }, show: { y: '0%', opacity: 1, transition: { duration: 0.75, ease: EASE } } }}>
              {w}
            </motion.span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Tag>
  );
}

/** Big numbered chapter heading. */
export function ChapterHead({ n, eyebrow, title, accent, lead, align = 'left', id }: { n: string; eyebrow: string; title: string; accent?: string[]; lead?: ReactNode; align?: 'left' | 'center'; id?: string }) {
  const reduce = useReducedMotion();
  return (
    <header className={`v7-chead ${align === 'center' ? 'center' : ''}`} id={id}>
      <motion.span
        className="v7-chead-n"
        initial={reduce ? false : { opacity: 0, x: -30 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={VIEW}
        transition={{ duration: 1, ease: EASE }}
        aria-hidden>
        {n}
      </motion.span>
      <div className="v7-chead-body">
        <Reveal y={12}>
          <span className="v7-eyebrow">
            <i /> Chapter {n} · {eyebrow}
          </span>
        </Reveal>
        <Words text={title} accent={accent} className="v7-h2" />
        {lead ? (
          <Reveal delay={0.15} y={16}>
            <p className="v7-lead">{lead}</p>
          </Reveal>
        ) : null}
      </div>
    </header>
  );
}

/* ---------------------------------------------------------------- nav */

const NAV: { label: string; page?: SitePage; to?: string }[] = [
  { label: 'Home', page: 'home' },
  { label: 'Features', page: 'features' },
  { label: 'Printers', page: 'printers' },
  { label: 'How it works', to: '/how-it-works' },
  { label: 'Shop', to: '/store' },
];

export function Logo() {
  return (
    <span className="v7-logo">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden>
        <rect x="1" y="1" width="30" height="30" rx="9" fill="#00b451" />
        <rect x="8" y="7" width="16" height="18" rx="2" fill="#fff" />
        <rect x="11" y="11" width="10" height="2" rx="1" fill="#00b451" />
        <rect x="11" y="15" width="7" height="2" rx="1" fill="#9fdcb9" />
        <rect x="11" y="19" width="9" height="2" rx="1" fill="#9fdcb9" />
      </svg>
      <b>Seznik</b>
      <span>A4</span>
    </span>
  );
}

export function Nav({ page, onNavigate }: { page: SitePage; onNavigate: (p: SitePage) => void }) {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 24));
  const go = (p: SitePage) => {
    setOpen(false);
    onNavigate(p);
  };
  return (
    <header className={`v7-nav ${scrolled ? 'scrolled' : ''} ${open ? 'open' : ''}`}>
      <div className="v7-nav-in">
        <button type="button" className="v7-nav-brand" onClick={() => go('home')} aria-label="Seznik A4 home">
          <Logo />
        </button>
        <nav className="v7-nav-links" aria-label="Main">
          {NAV.map((item) =>
            item.page ? (
              <button key={item.label} type="button" className={page === item.page ? 'on' : ''} aria-current={page === item.page ? 'page' : undefined} onClick={() => go(item.page!)}>
                {item.label}
              </button>
            ) : (
              <a key={item.label} href={item.to}>
                {item.label}
              </a>
            ),
          )}
        </nav>
        <div className="v7-nav-cta">
          <a href="/login" className="v7-nav-signin">
            Sign in
          </a>
          <a href="/download" className="v7-btn v7-btn-sm">
            Get the app
          </a>
          <button type="button" className="v7-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <span />
            <span />
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.nav className="v7-nav-sheet" aria-label="Menu" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
            {NAV.map((item) =>
              item.page ? (
                <button key={item.label} type="button" onClick={() => go(item.page!)} className={page === item.page ? 'on' : ''}>
                  {item.label}
                </button>
              ) : (
                <a key={item.label} href={item.to}>
                  {item.label}
                </a>
              ),
            )}
            <a href="/studio" className="v7-btn">
              Open Studio
            </a>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

/* ---------------------------------------------------------------- progress rail */

export type RailItem = { id: string; n: string; label: string };

export function ProgressRail({ items }: { items: RailItem[] }) {
  const { scrollYProgress } = useScroll();
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const [active, setActive] = useState(items[0]?.id ?? '');
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);
  const current = items.find((i) => i.id === active);
  return (
    <>
      <motion.div className="v7-topbar" style={{ scaleX: fill }} aria-hidden />
      <nav className="v7-rail" aria-label="Chapters">
        <div className="v7-rail-track">
          <motion.span style={{ scaleY: fill }} />
        </div>
        <ol>
          {items.map((item) => (
            <li key={item.id} className={item.id === active ? 'on' : ''}>
              <a href={`#${item.id}`} aria-current={item.id === active ? 'step' : undefined}>
                <span className="v7-rail-n">{item.n}</span>
                <span className="v7-rail-l">{item.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {current ? (
        <div className="v7-rail-now" aria-hidden>
          <span>{current.n}</span> {current.label}
        </div>
      ) : null}
    </>
  );
}

/* ---------------------------------------------------------------- plans */

function Tick() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden className="v7-tick">
      <circle cx="10" cy="10" r="10" />
      <path d="M6 10.5 L8.8 13 L14 7.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export { Tick };

export function Plans() {
  const reduce = useReducedMotion();
  return (
    <motion.div className="v7-plans" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.14)}>
      <motion.article className="v7-plan" variants={rise}>
        <span className="v7-plan-name">Free</span>
        <span className="v7-plan-price">₹0</span>
        <p>For everyone with a Seznik printer. No account needed.</p>
        <ul>
          {FREE_POINTS.map((p) => (
            <li key={p}>
              <Tick /> {p}
            </li>
          ))}
        </ul>
        <a href="/download" className="v7-btn v7-btn-ghost v7-btn-block">
          Get the app
        </a>
      </motion.article>
      <motion.article className="v7-plan plus" variants={rise}>
        <span className="v7-plan-name">
          Plus <em>Coming soon</em>
        </span>
        <span className="v7-plan-price">Price soon</span>
        <p>For shops and people who work on more than one device, or with their own AI.</p>
        <ul>
          {PLUS_POINTS.map((p) => (
            <li key={p}>
              <Tick /> {p}
            </li>
          ))}
        </ul>
        <a href="/auth/sign-up" className="v7-btn v7-btn-block">
          Create an account
        </a>
      </motion.article>
    </motion.div>
  );
}

/* ---------------------------------------------------------------- faq */

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  return (
    <div className="v7-faq">
      {FAQ.map((item, i) => {
        const isOpen = open === i;
        return (
          <Reveal key={item.q} delay={Math.min(i * 0.04, 0.3)} y={14} className={`v7-faq-item ${isOpen ? 'open' : ''}`}>
            <button type="button" aria-expanded={isOpen} aria-controls={`v7-faq-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
              <span>{item.q}</span>
              <i aria-hidden />
            </button>
            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  id={`v7-faq-${i}`}
                  className="v7-faq-a"
                  initial={reduce ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}>
                  <p>{item.a}</p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </Reveal>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- cta + footer */

type CtaLink = { href: string; label: string };
const CTA_LINKS: [CtaLink, CtaLink] = [
  { href: '/download', label: 'Download the app' },
  { href: '/studio', label: 'Open Studio →' },
];

export function Cta({ title, lead, accent, links = CTA_LINKS }: { title: string; lead: string; accent?: string[]; links?: [CtaLink, CtaLink] }) {
  return (
    <section className="v7-band v7-cta-wrap" id="v7-get">
      <div className="v7-wrap">
        <Reveal className="v7-cta" y={40}>
          <div className="v7-cta-rings" aria-hidden>
            <span />
            <span />
            <span />
          </div>
          <Words text={title} accent={accent} className="v7-h2 v7-cta-title" />
          <p>{lead}</p>
          <div className="v7-row">
            <a href={links[0].href} className="v7-btn v7-btn-light v7-btn-lg">
              {links[0].label}
            </a>
            <a href={links[1].href} className="v7-btn v7-btn-outline-light v7-btn-lg">
              {links[1].label}
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Footer({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <footer className="v7-footer">
      <div className="v7-wrap">
        <div className="v7-footer-top">
          <div className="v7-footer-brand">
            <Logo />
            <p>A palm-size thermal printer that prints true A4 with no ink, and a phone app and website to make what you print.</p>
          </div>
          {FOOTER_COLS.map((col) => (
            <div key={col.title} className="v7-footer-col">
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
        <div className="v7-footer-word" aria-hidden>
          Seznik A4
        </div>
        <div className="v7-footer-base">
          <span>© {new Date().getFullYear()} Seznik. Made in India.</span>
          <span>Printing is free. The cloud is optional.</span>
        </div>
      </div>
    </footer>
  );
}
