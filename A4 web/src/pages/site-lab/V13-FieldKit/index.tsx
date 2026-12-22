import { ArrowRight, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { useEffect, useState } from 'react';

import type { SitePage, VariantMeta, VariantProps } from '../types';
import { FeaturesPage } from './Features';
import { HomePage } from './Home';
import { EASE } from './kit';
import { PrintersPage } from './Printers';
import './v13.css';

export const meta: VariantMeta = {
  id: 'v13',
  name: 'Field Kit',
  idea: 'The portable printer as a professional field tool: a tilting printer close-up, a field reel of police, court, camp and hostel jobs, a spec strip and a rugged charcoal look.',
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
    <div className="sl-v13">
      <header className={`v13-nav ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="v13-wrap v13-nav-in">
          <button type="button" className="v13-logo" onClick={() => go('home')} aria-label="Seznik A4 home">
            <span className="v13-logo-mark" aria-hidden />
            <span>
              Seznik <b>A4</b>
            </span>
          </button>
          <nav className="v13-links" aria-label="Main">
            {LINKS.map((l) => (
              <button key={l.id} type="button" className={page === l.id ? 'on' : ''} aria-current={page === l.id ? 'page' : undefined} onClick={() => go(l.id)}>
                {page === l.id ? <motion.span layoutId="v13-nav-pill" className="v13-nav-pill" transition={{ duration: 0.45, ease: EASE }} /> : null}
                {l.label}
              </button>
            ))}
            <a href="/studio">Studio</a>
          </nav>
          <div className="v13-nav-right">
            <a className="v13-nav-login" href="/login">
              Sign in
            </a>
            <a className="v13-btn v13-btn-signal v13-btn-sm" href="/studio">
              Open Studio <ArrowRight size={15} />
            </a>
            <button type="button" className="v13-burger" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}>
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {menu ? (
            <motion.div className="v13-menu" initial={reduce ? false : { opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: EASE }}>
              {LINKS.map((l) => (
                <button key={l.id} type="button" className={page === l.id ? 'on' : ''} onClick={() => go(l.id)}>
                  {l.label}
                </button>
              ))}
              <a href="/studio">Studio</a>
              <a href="/login">Sign in</a>
              <a className="v13-btn v13-btn-signal" href="/download">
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

      <footer className="v13-footer">
        <div className="v13-wrap">
          <div className="v13-footer-top">
            <div className="v13-footer-brand">
              <span className="v13-logo">
                <span className="v13-logo-mark" aria-hidden />
                <span>
                  Seznik <b>A4</b>
                </span>
              </span>
              <p>Portable A4 printers with no ink, a phone app and a website Studio for every desk.</p>
            </div>
            <div className="v13-footer-cols">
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
          <div className="v13-footer-base">
            <span>© Seznik</span>
            <span>Print the original. Wherever the work is.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
