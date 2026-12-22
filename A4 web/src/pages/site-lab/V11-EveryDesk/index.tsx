import { ArrowRight, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { useEffect, useState } from 'react';

import type { SitePage, VariantMeta, VariantProps } from '../types';
import { FeaturesPage } from './Features';
import { HomePage } from './Home';
import { EASE } from './kit';
import { PrintersPage } from './Printers';
import './v11.css';

export const meta: VariantMeta = {
  id: 'v11',
  name: 'Every Desk',
  idea: 'Audience first: pick Government office, Advocate, Police, Student, Kids or Shop and the hero, the live app screen and the use cases re-theme for you.',
};

const LINKS: { id: SitePage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'printers', label: 'Printers' },
];

export default function Variant({ page, onNavigate }: VariantProps) {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 12));

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenu(false);
  }, [page]);

  const go = (p: SitePage) => {
    setMenu(false);
    onNavigate(p);
  };

  return (
    <div className="sl-v11">
      <header className={`v11-nav ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="v11-wrap v11-nav-in">
          <button type="button" className="v11-logo" onClick={() => go('home')} aria-label="Seznik A4 home">
            <span className="v11-logo-mark" aria-hidden />
            <span>
              Seznik <b>A4</b>
            </span>
          </button>
          <nav className="v11-links" aria-label="Main">
            {LINKS.map((l) => (
              <button key={l.id} type="button" className={page === l.id ? 'on' : ''} aria-current={page === l.id ? 'page' : undefined} onClick={() => go(l.id)}>
                {page === l.id ? <motion.span layoutId="v11-nav-pill" className="v11-nav-pill" transition={{ duration: 0.45, ease: EASE }} /> : null}
                {l.label}
              </button>
            ))}
            <a href="/studio">Studio</a>
          </nav>
          <div className="v11-nav-right">
            <a className="v11-nav-login" href="/login">
              Sign in
            </a>
            <a className="v11-btn v11-btn-primary v11-btn-sm" href="/studio">
              Open Studio <ArrowRight size={15} />
            </a>
            <button type="button" className="v11-burger" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}>
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {menu ? (
            <motion.div className="v11-menu" initial={reduce ? false : { opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: EASE }}>
              {LINKS.map((l) => (
                <button key={l.id} type="button" className={page === l.id ? 'on' : ''} onClick={() => go(l.id)}>
                  {l.label}
                </button>
              ))}
              <a href="/studio">Studio</a>
              <a href="/login">Sign in</a>
              <a className="v11-btn v11-btn-primary" href="/download">
                Get the app
              </a>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <main>
        {page === 'home' ? <HomePage go={go} /> : null}
        {page === 'features' ? <FeaturesPage go={go} /> : null}
        {page === 'printers' ? <PrintersPage go={go} /> : null}
      </main>

      <footer className="v11-footer">
        <div className="v11-wrap">
          <div className="v11-footer-top">
            <div className="v11-footer-brand">
              <span className="v11-logo">
                <span className="v11-logo-mark" aria-hidden />
                <span>
                  Seznik <b>A4</b>
                </span>
              </span>
              <p>Portable A4 printers with no ink, a phone app and a website Studio for every desk.</p>
            </div>
            <div className="v11-footer-cols">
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
                <a href="/how-it-works">How it works</a>
              </div>
              <div>
                <h3>Use it</h3>
                <a href="/studio">Studio</a>
                <a href="/download">Phone app</a>
                <a href="/printer">Connect a printer</a>
                <a href="/mcp.md">MCP setup guide</a>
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
          <div className="v11-footer-base">
            <span>© Seznik</span>
            <span>No ink. True A4. Prints wherever the work is.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
