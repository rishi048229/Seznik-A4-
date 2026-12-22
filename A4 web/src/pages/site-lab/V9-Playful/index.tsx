import { Download, Menu, Printer, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { useEffect, useState } from 'react';

import type { SitePage, VariantMeta, VariantProps } from '../types';
import { BOUNCE } from './bits';
import { FeaturesPage } from './Features';
import { HomePage } from './Home';
import { PrintersPage } from './Printers';
import './v9.css';

export const meta: VariantMeta = {
  id: 'v9',
  name: 'Playful Pop',
  idea: 'A colourful family direction: sticker cards, bouncy springs, confetti and a wobbly printer mascot, leading with worksheets, stickers and labels while still selling billing.',
};

const LINKS: { id: SitePage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'printers', label: 'Printers' },
];

export type Nav = (page: SitePage) => void;

export default function Variant({ page, onNavigate }: VariantProps) {
  const [menu, setMenu] = useState(false);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 24 });

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenu(false);
  }, [page]);

  const go = (p: SitePage) => {
    setMenu(false);
    onNavigate(p);
  };

  return (
    <div className="sl-v9">
      <motion.div className="v9-progress" style={{ scaleX: reduce ? scrollYProgress : progress }} aria-hidden />
      <header className="v9-nav-wrap">
        <motion.nav
          className="v9-nav"
          aria-label="Main"
          initial={reduce ? false : { y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={BOUNCE}>
          <button type="button" className="v9-logo" onClick={() => go('home')} aria-label="Seznik A4 home">
            <span className="v9-logo-mark" aria-hidden>
              <Printer size={18} strokeWidth={2.6} />
            </span>
            <span>
              seznik<b>A4</b>
            </span>
          </button>
          <div className="v9-nav-links">
            {LINKS.map((link) => (
              <button key={link.id} type="button" className={page === link.id ? 'on' : ''} aria-current={page === link.id ? 'page' : undefined} onClick={() => go(link.id)}>
                {page === link.id ? <motion.span layoutId="v9-nav-pill" className="v9-nav-pill" transition={BOUNCE} /> : null}
                <span>{link.label}</span>
              </button>
            ))}
            <a href="/studio">Studio</a>
          </div>
          <div className="v9-nav-cta">
            <a href="/login" className="v9-nav-login">
              Sign in
            </a>
            <a href="/download" className="v9-btn v9-btn-sun v9-btn-sm">
              <Download size={16} strokeWidth={2.6} /> Get the app
            </a>
            <button type="button" className="v9-burger" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}>
              {menu ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </motion.nav>
        <AnimatePresence>
          {menu ? (
            <motion.div
              className="v9-sheet"
              initial={reduce ? false : { opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={BOUNCE}>
              {LINKS.map((link) => (
                <button key={link.id} type="button" className={page === link.id ? 'on' : ''} onClick={() => go(link.id)}>
                  {link.label}
                </button>
              ))}
              <a href="/studio">Open the Studio</a>
              <a href="/login">Sign in</a>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <main>
        {page === 'home' ? <HomePage go={go} /> : null}
        {page === 'features' ? <FeaturesPage go={go} /> : null}
        {page === 'printers' ? <PrintersPage go={go} /> : null}
      </main>

      <Footer go={go} />
    </div>
  );
}

function Footer({ go }: { go: Nav }) {
  return (
    <footer className="v9-footer">
      <div className="v9-wrap v9-footer-grid">
        <div className="v9-footer-brand">
          <span className="v9-logo v9-logo-light">
            <span className="v9-logo-mark" aria-hidden>
              <Printer size={18} strokeWidth={2.6} />
            </span>
            <span>
              seznik<b>A4</b>
            </span>
          </span>
          <p>Palm-size A4 thermal printers, a phone app and a website. Worksheets, stickers, bills and everything in between. No ink, ever.</p>
        </div>
        <div>
          <h3>Explore</h3>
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
          <h3>Make</h3>
          <a href="/kids">Kids corner</a>
          <a href="/study">Study sheets</a>
          <a href="/labels">Labels</a>
          <a href="/bills">GST bills</a>
          <a href="/canvas">Canvas</a>
        </div>
        <div>
          <h3>Seznik</h3>
          <a href="/download">Get the app</a>
          <a href="/studio">Open the Studio</a>
          <a href="/support">Support</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </div>
      </div>
      <div className="v9-wrap v9-footer-base">
        <span>© Seznik. Made in India for homes, schools and shops.</span>
        <span className="v9-footer-dots" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </span>
      </div>
    </footer>
  );
}
