import { ArrowUpRight, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { useState } from 'react';

import type { SitePage } from '../types';
import { APP_HREF } from './content';

const LINKS: { id: SitePage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'printers', label: 'Printers' },
];

export function Mark() {
  return (
    <span className="d-mark">
      <span className="d-mark-glyph" aria-hidden>
        <i />
      </span>
      <span className="d-mark-word">
        SEZNIK <b>A4</b>
      </span>
    </span>
  );
}

export function Nav({ page, onNavigate }: { page: SitePage; onNavigate: (p: SitePage) => void }) {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const reduce = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  useMotionValueEvent(scrollY, 'change', (v) => setSolid(v > 40));
  const go = (p: SitePage) => {
    setOpen(false);
    onNavigate(p);
  };
  return (
    <>
      <motion.header
        className={`d-nav ${solid ? 'solid' : ''}`}
        initial={reduce ? false : { opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}>
        <div className="d-nav-in">
          <button type="button" className="d-nav-brand" onClick={() => go('home')} aria-label="Seznik A4 home">
            <Mark />
          </button>
          <nav className="d-nav-links" aria-label="Main">
            {LINKS.map((l) => (
              <button key={l.id} type="button" className={page === l.id ? 'on' : ''} aria-current={page === l.id ? 'page' : undefined} onClick={() => go(l.id)}>
                {l.label}
              </button>
            ))}
            <a href={page === 'home' ? '#plans' : '#cta'}>Pricing</a>
            <a href="/studio">Studio</a>
          </nav>
          <div className="d-nav-right">
            <a href="/login" className="d-nav-sign">
              Sign in
            </a>
            <a href={APP_HREF} className="d-btn d-btn-glow d-btn-sm">
              Get the app
            </a>
            <button type="button" className="d-nav-menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        <motion.i className="d-nav-progress" style={{ scaleX: bar }} aria-hidden />
      </motion.header>
      <AnimatePresence>
        {open ? (
          <motion.div className="d-menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            {LINKS.map((l, i) => (
              <motion.button
                key={l.id}
                type="button"
                className={page === l.id ? 'on' : ''}
                onClick={() => go(l.id)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + i * 0.06 }}>
                {l.label}
              </motion.button>
            ))}
            <a href="/studio">Studio</a>
            <a href="/login">Sign in</a>
            <a href={APP_HREF} className="d-btn d-btn-glow">
              Get the app
            </a>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

export function Footer({ onNavigate }: { onNavigate: (p: SitePage) => void }) {
  return (
    <footer className="d-foot">
      <div className="d-foot-glow" aria-hidden />
      <div className="d-wrap">
        <div className="d-foot-top">
          <div className="d-foot-brand">
            <Mark />
            <p>Palm-size thermal printers that print real A4 with no ink. Plus the phone app and the website that make every page.</p>
          </div>
          <div className="d-foot-cols">
            <div>
              <h3>Product</h3>
              <button type="button" onClick={() => onNavigate('features')}>
                Features
              </button>
              <button type="button" onClick={() => onNavigate('printers')}>
                Printers
              </button>
              <a href="/studio">Studio</a>
              <a href="/store">Shop</a>
            </div>
            <div>
              <h3>Start</h3>
              <a href="/download">Download</a>
              <a href="/login">Sign in</a>
              <a href="/printer">Connect a printer</a>
              <a href="/how-it-works">How it works</a>
            </div>
            <div>
              <h3>Seznik</h3>
              <a href="/about">About</a>
              <a href="/support">Support</a>
              <a href="/privacy">Privacy</a>
              <a href="/terms">Terms</a>
            </div>
          </div>
        </div>
        <div className="d-foot-word" aria-hidden>
          SEZNIK
        </div>
        <div className="d-foot-base">
          <span>© {new Date().getFullYear()} Seznik · Made in India</span>
          <a href="/studio">
            Open the Studio <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </footer>
  );
}
