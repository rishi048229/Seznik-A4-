import { ArrowUpRight, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { useEffect, useState } from 'react';

import type { SitePage, VariantMeta, VariantProps } from '../types';
import { FeaturesPage } from './Features';
import { HomePage } from './Home';
import { EASE } from './parts';
import { PrintersPage } from './Printers';
import './v10.css';

export const meta: VariantMeta = {
  id: 'v10',
  name: 'Connected Network',
  idea: 'Cloud and AI first: a live map of India with print jobs flying Delhi → Pune → Bengaluru, devices as nodes in a network, and your own AI plugged into Seznik.',
};

const LINKS: { id: SitePage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'printers', label: 'Printers' },
];

export type Nav = (page: SitePage) => void;

export default function Variant({ page, onNavigate }: VariantProps) {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 24));

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenu(false);
  }, [page]);

  const go = (p: SitePage) => {
    setMenu(false);
    onNavigate(p);
  };

  return (
    <div className="sl-v10">
      <header className={`v10-nav ${scrolled ? 'is-scrolled' : ''}`}>
        <motion.div className="v10-wrap v10-nav-in" initial={reduce ? false : { opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
          <button type="button" className="v10-logo" onClick={() => go('home')} aria-label="Seznik A4 home">
            <span className="v10-logo-mark" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <span>
              Seznik <b>A4</b>
            </span>
          </button>
          <nav className="v10-links" aria-label="Main">
            {LINKS.map((link) => (
              <button key={link.id} type="button" className={page === link.id ? 'on' : ''} aria-current={page === link.id ? 'page' : undefined} onClick={() => go(link.id)}>
                {link.label}
                {page === link.id ? <motion.span layoutId="v10-nav-line" className="v10-nav-line" transition={{ duration: 0.5, ease: EASE }} /> : null}
              </button>
            ))}
            <a href="/studio">Studio</a>
          </nav>
          <div className="v10-nav-right">
            <span className="v10-status" aria-hidden>
              <i /> network online
            </span>
            <a href="/login" className="v10-nav-login">
              Sign in
            </a>
            <a href="/download" className="v10-btn v10-btn-primary v10-btn-sm">
              Get the app <ArrowUpRight size={16} />
            </a>
            <button type="button" className="v10-burger" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}>
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </motion.div>
        <AnimatePresence>
          {menu ? (
            <motion.div
              className="v10-sheet"
              initial={reduce ? false : { opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: EASE }}>
              {LINKS.map((link) => (
                <button key={link.id} type="button" className={page === link.id ? 'on' : ''} onClick={() => go(link.id)}>
                  {link.label}
                </button>
              ))}
              <a href="/studio">Studio</a>
              <a href="/login">Sign in</a>
              <a href="/download" className="v10-btn v10-btn-primary">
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

      <footer className="v10-footer">
        <div className="v10-wrap">
          <div className="v10-footer-top">
            <div className="v10-footer-brand">
              <span className="v10-logo">
                <span className="v10-logo-mark" aria-hidden>
                  <i />
                  <i />
                  <i />
                </span>
                <span>
                  Seznik <b>A4</b>
                </span>
              </span>
              <p>Portable A4 thermal printers, a phone app and a website, joined by your Seznik account. Made in India.</p>
            </div>
            <div className="v10-footer-cols">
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
                <h3>Network</h3>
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
          <div className="v10-footer-base">
            <span>© Seznik</span>
            <span className="v10-mono">
              <i className="v10-dot" aria-hidden /> phone · website · printer · your AI
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
