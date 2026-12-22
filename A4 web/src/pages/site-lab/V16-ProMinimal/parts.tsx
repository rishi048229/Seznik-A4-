/** V16 "Pro Minimal": reveal helpers, the glass nav, footer, plans, paper line, CTA. */
import { AlertTriangle, ChevronRight, Check, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';

import { PAPER_NOTE, PLANS } from '../a4kit/content';
import { EASE } from '../a4kit/core';
import type { SitePage } from '../types';

export type Go = (p: SitePage) => void;

/**
 * Becomes true once the element has reached 85% of the viewport height, or has been scrolled past.
 * A scroll check rather than an IntersectionObserver alone, so a fast scroll can never leave content hidden.
 */
export function useSeen<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen) return;
    let raf = 0;
    const check = () => {
      raf = 0;
      const el = ref.current;
      if (el && el.getBoundingClientRect().top < window.innerHeight * 0.85) setSeen(true);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      cancelAnimationFrame(raf);
    };
  }, [seen]);
  return [ref, seen];
}

export function Reveal({ children, className, style, delay = 0, y = 30 }: { children: ReactNode; className?: string; style?: CSSProperties; delay?: number; y?: number }) {
  const reduce = useReducedMotion();
  const [ref, seen] = useSeen<HTMLDivElement>();
  return (
    <motion.div ref={ref} className={className} style={style} initial={reduce ? false : { opacity: 0, y }} animate={seen || reduce ? { opacity: 1, y: 0 } : undefined} transition={{ duration: 1.1, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

export function Head({ eyebrow, title, lead, center, className = '' }: { eyebrow?: string; title: ReactNode; lead?: ReactNode; center?: boolean; className?: string }) {
  return (
    <div className={`v16-head ${center ? 'center' : ''} ${className}`}>
      {eyebrow ? (
        <Reveal y={12}>
          <span className="v16-eyebrow">{eyebrow}</span>
        </Reveal>
      ) : null}
      <Reveal delay={0.04}>
        <h2 className="v16-h2">{title}</h2>
      </Reveal>
      {lead ? (
        <Reveal delay={0.08}>
          <p className="v16-lead">{lead}</p>
        </Reveal>
      ) : null}
    </div>
  );
}

export function More({ children, onClick, href }: { children: ReactNode; onClick?: () => void; href?: string }) {
  if (href)
    return (
      <a href={href} className="v16-more">
        {children} <ChevronRight size={17} aria-hidden />
      </a>
    );
  return (
    <button type="button" className="v16-more" onClick={onClick}>
      {children} <ChevronRight size={17} aria-hidden />
    </button>
  );
}

const LINKS: { id: SitePage; label: string }[] = [
  { id: 'home', label: 'Overview' },
  { id: 'features', label: 'Features' },
  { id: 'printers', label: 'Printers' },
];

export function Nav({ page, go, dark }: { page: SitePage; go: Go; dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const nav = (p: SitePage) => {
    setOpen(false);
    go(p);
  };
  return (
    <header className={`v16-nav ${dark ? 'is-dark' : ''}`}>
      <div className="v16-wrap v16-nav-in">
        <button type="button" className="v16-logo" onClick={() => nav('home')} aria-label="Seznik A4 home">
          <i aria-hidden />
          Seznik
        </button>
        <nav className="v16-links" aria-label="Main">
          {LINKS.map((l) => (
            <button key={l.id} type="button" className={page === l.id ? 'is-on' : ''} aria-current={page === l.id ? 'page' : undefined} onClick={() => nav(l.id)}>
              {l.label}
            </button>
          ))}
          <a href="/studio">Studio</a>
          <a href="/support">Support</a>
        </nav>
        <div className="v16-nav-r">
          <a href="/login">Sign in</a>
          <a href="/store?cat=printers" className="v16-nav-cta">
            Buy
          </a>
          <button type="button" className="v16-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.div className="v16-sheet" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE }}>
            {LINKS.map((l) => (
              <button key={l.id} type="button" onClick={() => nav(l.id)}>
                {l.label}
              </button>
            ))}
            <a href="/studio">Studio</a>
            <a href="/login">Sign in</a>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

export function Footer({ go }: { go: Go }) {
  return (
    <footer className="v16-footer">
      <div className="v16-wrap">
        <div className="v16-footer-top">
          <div className="v16-footer-col">
            <b>Explore</b>
            <button type="button" onClick={() => go('home')}>
              Overview
            </button>
            <button type="button" onClick={() => go('features')}>
              Features
            </button>
            <button type="button" onClick={() => go('printers')}>
              Printers
            </button>
          </div>
          <div className="v16-footer-col">
            <b>Use</b>
            <a href="/studio">Studio</a>
            <a href="/download">Phone app</a>
            <a href="/printer">Connect a printer</a>
            <a href="/mcp.md">MCP setup</a>
          </div>
          <div className="v16-footer-col">
            <b>Shop</b>
            <a href="/store?cat=printers">Printers</a>
            <a href="/store?cat=paper">A4 paper</a>
          </div>
          <div className="v16-footer-col">
            <b>Seznik</b>
            <a href="/support">Support</a>
            <a href="/about">About</a>
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
          </div>
        </div>
        <p className="v16-footer-note">{PAPER_NOTE.short} Plus pricing will be announced soon. © Seznik. Made in India.</p>
      </div>
    </footer>
  );
}

export function Plans() {
  return (
    <div className="v16-plans">
      {(['free', 'plus'] as const).map((k, i) => {
        const p = PLANS[k];
        return (
          <Reveal key={k} delay={i * 0.08} className={`v16-plan ${k === 'plus' ? 'is-plus' : ''}`}>
            <span className="v16-plan-k">{p.name}</span>
            <p className="v16-plan-price">{p.price}</p>
            <span className="v16-plan-note">{p.note}</span>
            <ul className="v16-plan-list">
              {p.points.map((x) => (
                <li key={x}>
                  <Check size={16} aria-hidden /> {x}
                </li>
              ))}
            </ul>
            <a href="/login" className="v16-btn v16-btn-ink">
              {k === 'free' ? 'Start free' : 'Notify me'}
            </a>
          </Reveal>
        );
      })}
    </div>
  );
}

export function PaperLine() {
  return (
    <Reveal className="v16-paper">
      <AlertTriangle size={22} aria-hidden />
      <div>
        <p>
          <b>{PAPER_NOTE.title}</b> {PAPER_NOTE.body}
        </p>
        <p>
          Government office, court or police record? Use Seznik long-life paper. <a href="/store?cat=paper">Long-life paper ›</a>
        </p>
      </div>
    </Reveal>
  );
}

export function Cta({ go }: { go: Go }) {
  return (
    <section className="v16-cta v16-dark">
      <div className="v16-wrap">
        <Reveal>
          <h2 className="v16-h1">
            Print anything.
            <br />
            <span className="g">Anywhere.</span>
          </h2>
        </Reveal>
        <Reveal delay={0.08} className="v16-ctas">
          <a href="/studio" className="v16-btn v16-btn-g">
            Open the Studio
          </a>
          <More onClick={() => go('printers')}>Meet the printers</More>
        </Reveal>
      </div>
    </section>
  );
}
