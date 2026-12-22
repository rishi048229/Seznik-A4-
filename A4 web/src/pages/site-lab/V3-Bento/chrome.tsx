import { ArrowUpRight, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { useState, type ReactNode } from 'react';

import type { SitePage } from '../types';
import { APP_HREF } from './content';

const LINKS: { id: SitePage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'printers', label: 'Printers' },
];

export function Logo() {
  return (
    <span className="b-logo">
      <span className="b-logo-mark" aria-hidden>
        A4
      </span>
      <span className="b-logo-word">Seznik</span>
    </span>
  );
}

export function Nav({ page, onNavigate }: { page: SitePage; onNavigate: (p: SitePage) => void }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  const reduce = useReducedMotion();
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 24));
  const go = (p: SitePage) => {
    setOpen(false);
    onNavigate(p);
  };
  return (
    <>
      <motion.header
        className={`b-nav ${scrolled ? 'is-scrolled' : ''}`}
        initial={reduce ? false : { y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
        <button type="button" className="b-nav-logo" onClick={() => go('home')} aria-label="Seznik A4 home">
          <Logo />
        </button>
        <nav className="b-nav-links" aria-label="Main">
          {LINKS.map((l) => (
            <button key={l.id} type="button" className={page === l.id ? 'on' : ''} aria-current={page === l.id ? 'page' : undefined} onClick={() => go(l.id)}>
              {page === l.id ? <motion.span layoutId="v3-nav-pill" className="b-nav-pill" transition={{ type: 'spring', stiffness: 380, damping: 30 }} /> : null}
              <span>{l.label}</span>
            </button>
          ))}
          <a href={page === 'home' ? '#plans' : '#cta'}>Pricing</a>
        </nav>
        <div className="b-nav-cta">
          <a href="/login" className="b-nav-sign">
            Sign in
          </a>
          <a href={APP_HREF} className="b-btn b-btn-dark b-btn-sm">
            Get the app
          </a>
          <button type="button" className="b-nav-menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </motion.header>
      <AnimatePresence>
        {open ? (
          <motion.div className="b-sheet" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}>
            {LINKS.map((l) => (
              <button key={l.id} type="button" className={page === l.id ? 'on' : ''} onClick={() => go(l.id)}>
                {l.label}
              </button>
            ))}
            <a href="/studio">Open Studio</a>
            <a href="/login">Sign in</a>
            <a href={APP_HREF} className="b-btn b-btn-green">
              Get the app
            </a>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function FootCol({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="b-foot-col">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function Footer({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <footer className="b-foot">
      <div className="b-wrap">
        <div className="b-foot-card">
          <div className="b-foot-top">
            <div className="b-foot-brand">
              <Logo />
              <p>Palm-size thermal printers that print real A4 with no ink, and the app and website that make every page.</p>
              <span className="b-foot-made">Made in India · for shops, students and homes</span>
            </div>
            <FootCol title="Product">
              <button type="button" onClick={() => onNavigate('features')}>
                Features
              </button>
              <button type="button" onClick={() => onNavigate('printers')}>
                Printers
              </button>
              <a href="/studio">Open Studio</a>
              <a href="/store">Shop</a>
            </FootCol>
            <FootCol title="Get started">
              <a href="/download">Download the app</a>
              <a href="/login">Sign in</a>
              <a href="/printer">Connect a printer</a>
              <a href="/how-it-works">How it works</a>
            </FootCol>
            <FootCol title="Company">
              <a href="/about">About</a>
              <a href="/support">Support</a>
              <a href="/privacy">Privacy</a>
              <a href="/terms">Terms</a>
            </FootCol>
          </div>
          <div className="b-foot-giant" aria-hidden>
            Seznik A4
          </div>
          <div className="b-foot-base">
            <span>© {new Date().getFullYear()} Seznik. Printing is free, forever.</span>
            <a href="/studio">
              Open the Studio <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
