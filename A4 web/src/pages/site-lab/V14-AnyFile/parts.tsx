/** V14 "Any File → Paper": shared pieces (reveals, headings, nav, footer, templates carousel, personas, plans, paper note). */
import { ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Crown, Eye, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { EASE, VIEW } from '../a4kit/core';
import { PAPER_NOTE, PERSONAS, PLANS } from '../a4kit/content';
import { DOC_LABEL, Doc, type DocKind } from '../a4kit/docs';
import type { SitePage } from '../types';

export type Go = (p: SitePage) => void;

export function Reveal({ children, className, style, delay = 0, y = 26 }: { children: ReactNode; className?: string; style?: CSSProperties; delay?: number; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} style={style} initial={reduce ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={VIEW} transition={{ duration: 0.8, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

export function Stagger({ children, className, gap = 0.07, style }: { children: ReactNode; className?: string; gap?: number; style?: CSSProperties }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} style={style} initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}>
      {children}
    </motion.div>
  );
}

export function Item({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <motion.div className={className} style={style} variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }}>
      {children}
    </motion.div>
  );
}

export function Head({ kicker, title, lead, center, tone }: { kicker: string; title: ReactNode; lead?: ReactNode; center?: boolean; tone?: 'blue' | 'violet' | 'orange' | 'teal' | 'green' }) {
  return (
    <div className={`v14-head ${center ? 'center' : ''}`}>
      <Reveal y={12}>
        <span className={`v14-kicker t-${tone ?? 'green'}`}>{kicker}</span>
      </Reveal>
      <Reveal delay={0.05}>
        <h2 className="v14-h2">{title}</h2>
      </Reveal>
      {lead ? (
        <Reveal delay={0.1}>
          <p className="v14-lead">{lead}</p>
        </Reveal>
      ) : null}
    </div>
  );
}

const LINKS: { id: SitePage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'printers', label: 'Printers' },
];

export function Logo() {
  return (
    <span className="v14-logo">
      <span className="v14-logo-mark" aria-hidden>
        <i />
      </span>
      Seznik <b>A4</b>
    </span>
  );
}

export function Nav({ page, go }: { page: SitePage; go: Go }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const nav = (p: SitePage) => {
    setOpen(false);
    go(p);
  };
  return (
    <header className={`v14-nav ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="v14-wrap v14-nav-in">
        <button type="button" className="v14-logo-btn" onClick={() => nav('home')} aria-label="Seznik A4 home">
          <Logo />
        </button>
        <nav className="v14-links" aria-label="Main">
          {LINKS.map((l) => (
            <button key={l.id} type="button" className={page === l.id ? 'on' : ''} aria-current={page === l.id ? 'page' : undefined} onClick={() => nav(l.id)}>
              {l.label}
            </button>
          ))}
          <a href="/studio">Studio</a>
        </nav>
        <div className="v14-nav-r">
          <a href="/login" className="v14-nav-login">
            Sign in
          </a>
          <a href="/studio" className="v14-btn v14-btn-dark v14-btn-sm">
            Open Studio <ArrowUpRight size={15} aria-hidden />
          </a>
          <button type="button" className="v14-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.div className="v14-sheet" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: EASE }}>
            {LINKS.map((l) => (
              <button key={l.id} type="button" className={page === l.id ? 'on' : ''} onClick={() => nav(l.id)}>
                {l.label}
              </button>
            ))}
            <a href="/studio">Studio</a>
            <a href="/login">Sign in</a>
            <a href="/download" className="v14-btn v14-btn-green">
              Get the app
            </a>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

export function Footer({ go }: { go: Go }) {
  return (
    <footer className="v14-footer">
      <div className="v14-wrap">
        <div className="v14-footer-top">
          <div>
            <Logo />
            <p>Converters, a PDF editor and Canvas on your phone and the web, and a portable A4 printer that needs no ink. Made in India.</p>
          </div>
          <div className="v14-footer-cols">
            <div>
              <h3>Product</h3>
              <button type="button" onClick={() => go('home')}>
                Home
              </button>
              <button type="button" onClick={() => go('features')}>
                Features
              </button>
              <button type="button" onClick={() => go('printers')}>
                Printers
              </button>
            </div>
            <div>
              <h3>Use it</h3>
              <a href="/studio">Studio</a>
              <a href="/download">Phone app</a>
              <a href="/printer">Connect a printer</a>
              <a href="/mcp.md">MCP setup</a>
            </div>
            <div>
              <h3>Company</h3>
              <a href="/support">Support</a>
              <a href="/about">About</a>
              <a href="/privacy">Privacy</a>
              <a href="/terms">Terms</a>
            </div>
          </div>
        </div>
        <div className="v14-footer-base">
          <span>© Seznik</span>
          <span>Any file → paper</span>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ templates carousel + preview */

export const CAROUSEL: { kind: DocKind; cat: string; plus?: boolean }[] = [
  { kind: 'certificate', cat: 'School', plus: true },
  { kind: 'worksheet', cat: 'Kids' },
  { kind: 'resume', cat: 'Personal', plus: true },
  { kind: 'affidavit', cat: 'Legal', plus: true },
  { kind: 'study', cat: 'Study' },
  { kind: 'stencil', cat: 'Tattoo', plus: true },
  { kind: 'biodata', cat: 'Personal', plus: true },
  { kind: 'notice', cat: 'Office' },
  { kind: 'poster', cat: 'Events', plus: true },
  { kind: 'labels', cat: 'Kids' },
  { kind: 'idphotos', cat: 'Personal' },
  { kind: 'agreement', cat: 'Legal' },
  { kind: 'tables', cat: 'Kids' },
];

export function PreviewModal({ kind, plus, onClose }: { kind: DocKind | null; plus?: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!kind) return;
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [kind, onClose]);
  return (
    <AnimatePresence>
      {kind ? (
        <motion.div className="v14-modal" role="dialog" aria-modal="true" aria-label={`${DOC_LABEL[kind]} preview`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div className="v14-modal-card" initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, scale: 0.97 }} transition={{ duration: 0.4, ease: EASE }} onClick={(e) => e.stopPropagation()}>
            <div className="v14-modal-page">
              <Doc kind={kind} />
            </div>
            <div className="v14-modal-side">
              {plus ? (
                <span className="v14-plus">
                  <Crown size={13} aria-hidden /> Plus template
                </span>
              ) : (
                <span className="v14-free">Free template</span>
              )}
              <h3>{DOC_LABEL[kind]}</h3>
              <p>A4, ready to edit. Change every word on Canvas, then print or save a PDF. This is how it prints: black on white, sharp at 8 dots per mm.</p>
              <a href="/studio" className="v14-btn v14-btn-green">
                Use this template <ArrowRight size={16} aria-hidden />
              </a>
              <button type="button" className="v14-modal-x" onClick={onClose} aria-label="Close preview">
                <X size={18} />
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function TemplateCarousel() {
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<{ kind: DocKind; plus?: boolean } | null>(null);
  const scroll = (dir: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.8, 720), behavior: 'smooth' });
  };
  return (
    <div className="v14-carousel">
      <div className="v14-carousel-bar">
        <div className="v14-carousel-legend">
          <span className="v14-plus">
            <Crown size={13} aria-hidden /> Plus
          </span>
          <span>Premium templates come with Plus. The rest are free.</span>
        </div>
        <div className="v14-carousel-arrows">
          <button type="button" onClick={() => scroll(-1)} aria-label="Previous templates">
            <ChevronLeft size={18} />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label="Next templates">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <Reveal y={30}>
      <div className="v14-carousel-track" ref={track} tabIndex={0} aria-label="Templates">
        {CAROUSEL.map((c, i) => (
          <figure key={`${c.kind}${i}`} className="v14-tcard">
            <div className="v14-tcard-page">
              <Doc kind={c.kind} />
              {c.plus ? (
                <span className="v14-plus v14-plus-abs">
                  <Crown size={12} aria-hidden /> Plus
                </span>
              ) : null}
              <button type="button" className="v14-tcard-prev" onClick={() => setOpen(c)}>
                <Eye size={15} aria-hidden /> Preview
              </button>
            </div>
            <figcaption>
              <b>{DOC_LABEL[c.kind]}</b>
              <small>{c.cat}</small>
            </figcaption>
          </figure>
        ))}
      </div>
      </Reveal>
      <PreviewModal kind={open?.kind ?? null} plus={open?.plus} onClose={() => setOpen(null)} />
    </div>
  );
}

/* ------------------------------------------------------------------ personas */

export function PersonaGrid({ limit }: { limit?: number }) {
  const list = limit ? PERSONAS.slice(0, limit) : PERSONAS;
  return (
    <Stagger className="v14-personas">
      {list.map((p, i) => (
        <Item key={p.id} className={`v14-persona c${i % 5}`}>
          <div className="v14-persona-top">
            <span className="v14-persona-ic">
              <p.icon size={20} aria-hidden />
            </span>
            <h3>{p.who}</h3>
          </div>
          <p>{p.line}</p>
          <ul>
            {p.tasks.map((t) => (
              <li key={t.label}>
                <Check size={14} aria-hidden /> {t.label}
              </li>
            ))}
          </ul>
          <div className="v14-persona-doc" aria-hidden>
            <Doc kind={p.doc} />
          </div>
        </Item>
      ))}
    </Stagger>
  );
}

/* ------------------------------------------------------------------ plans + paper */

export function Plans() {
  return (
    <div className="v14-plans">
      <Reveal className="v14-plan">
        <span className="v14-plan-name">{PLANS.free.name}</span>
        <p className="v14-plan-price">{PLANS.free.price}</p>
        <small>{PLANS.free.note}</small>
        <ul>
          {PLANS.free.points.map((x) => (
            <li key={x}>
              <Check size={15} aria-hidden /> {x}
            </li>
          ))}
        </ul>
        <a href="/login" className="v14-btn v14-btn-ghost">
          Start free
        </a>
      </Reveal>
      <Reveal className="v14-plan plus" delay={0.08}>
        <span className="v14-plan-name">
          <Crown size={16} aria-hidden /> {PLANS.plus.name}
        </span>
        <p className="v14-plan-price">{PLANS.plus.price}</p>
        <small>{PLANS.plus.note}</small>
        <ul>
          {PLANS.plus.points.map((x) => (
            <li key={x}>
              <Check size={15} aria-hidden /> {x}
            </li>
          ))}
        </ul>
        <a href="/login" className="v14-btn v14-btn-green">
          Tell me when it’s ready
        </a>
      </Reveal>
    </div>
  );
}

export function PaperNote({ compact }: { compact?: boolean }) {
  return (
    <Reveal className={`v14-paper ${compact ? 'compact' : ''}`}>
      <div className="v14-paper-art" aria-hidden>
        <span className="fresh">
          <Doc kind="notice" />
        </span>
        <span className="faded">
          <Doc kind="notice" />
        </span>
      </div>
      <div>
        <span className="v14-kicker t-orange">Honest note about paper</span>
        <h3>{PAPER_NOTE.title}</h3>
        <p>{PAPER_NOTE.body}</p>
        <a href="/store?cat=paper" className="v14-link">
          See long-life paper <ArrowRight size={15} aria-hidden />
        </a>
      </div>
    </Reveal>
  );
}

export function Cta({ go }: { go: Go }) {
  return (
    <section className="v14-cta">
      <div className="v14-wrap">
        <Reveal className="v14-cta-in">
          <h2>
            Drop a file. <span>Get paper.</span>
          </h2>
          <p>Free to start, on your phone or in the browser. Add an A4 printer whenever you’re ready.</p>
          <div className="v14-cta-btns">
            <a href="/studio" className="v14-btn v14-btn-green v14-btn-lg">
              Open the Studio <ArrowRight size={18} aria-hidden />
            </a>
            <button type="button" className="v14-btn v14-btn-ghost-light v14-btn-lg" onClick={() => go('printers')}>
              See the printers
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
