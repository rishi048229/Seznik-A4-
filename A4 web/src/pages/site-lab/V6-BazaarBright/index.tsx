/**
 * V6 "Bazaar Bright": the Seznik site told for Indian shop owners. Saffron, cream and deep green, a toran
 * under the nav, small Hindi and English accents, and the story of one day at Sharma General Store.
 */
import { Download, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

import { SITE_PAGES, type SitePage, type VariantMeta, type VariantProps } from '../types';
import { Features } from './features';
import { Home } from './home';
import { Hi, Marigold, Toran } from './kit';
import { Printers } from './printers';
import './v6.css';

export const meta: VariantMeta = {
  id: 'v6',
  name: 'Bazaar Bright',
  idea: 'Warm and local for Indian shop owners: saffron, cream and deep green, Hindi and English side by side, a toran nav and the story of a day at Sharma General Store, with GST and ₹ up front.',
};

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="v6-logo" onClick={onClick} aria-label="Seznik A4 home">
      <span className="v6-logo-mark" aria-hidden>
        <Marigold size={34} spin={false} />
        <b>A4</b>
      </span>
      <span className="v6-logo-word">
        Seznik <em>A4</em>
      </span>
    </button>
  );
}

function Nav({ page, onNavigate }: VariantProps) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const go = (p: SitePage) => {
    setOpen(false);
    onNavigate(p);
  };
  return (
    <header className="v6-nav">
      <div className="v6-wrap v6-nav-in">
        <Logo onClick={() => go('home')} />
        <nav className="v6-nav-links" aria-label="Main">
          {SITE_PAGES.map((p) => (
            <button key={p.id} type="button" className={page === p.id ? 'is-on' : undefined} aria-current={page === p.id ? 'page' : undefined} onClick={() => go(p.id)}>
              {p.label}
            </button>
          ))}
          <a href="/how-it-works">How it works</a>
        </nav>
        <div className="v6-nav-end">
          <a href="/studio" className="v6-nav-studio">
            Open Studio
          </a>
          <a href="/download" className="v6-btn is-sm">
            <Download size={16} aria-hidden /> <span>Get the app</span>
          </a>
          <button type="button" className="v6-nav-menu" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      <Toran />
      <AnimatePresence>
        {open ? (
          <motion.nav
            className="v6-drawer"
            aria-label="Menu"
            initial={reduce ? false : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}>
            {SITE_PAGES.map((p) => (
              <button key={p.id} type="button" className={page === p.id ? 'is-on' : undefined} onClick={() => go(p.id)}>
                {p.label}
              </button>
            ))}
            <a href="/how-it-works">How it works</a>
            <a href="/studio">Open Studio</a>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function Footer({ onNavigate }: VariantProps) {
  const cols: { h: string; links: { label: string; to?: string; page?: SitePage }[] }[] = [
    {
      h: 'Product',
      links: [
        { label: 'Features', page: 'features' },
        { label: 'Printers', page: 'printers' },
        { label: 'How it works', to: '/how-it-works' },
        { label: 'Download', to: '/download' },
      ],
    },
    {
      h: 'For your shop',
      links: [
        { label: 'GST bills', to: '/bills' },
        { label: 'Shop kit', to: '/shop-kit' },
        { label: 'Labels', to: '/labels' },
        { label: 'Canvas', to: '/canvas' },
      ],
    },
    {
      h: 'Seznik',
      links: [
        { label: 'Shop printers', to: '/store?cat=printers' },
        { label: 'Support', to: '/support' },
        { label: 'Privacy', to: '/privacy' },
        { label: 'Terms', to: '/terms' },
      ],
    },
  ];
  return (
    <footer className="v6-footer">
      <div className="v6-wrap">
        <div className="v6-footer-top">
          <div className="v6-footer-brand">
            <Logo onClick={() => onNavigate('home')} />
            <p>Thermal A4 printers, a phone app and a website that print bills, documents and designs without ink.</p>
            <p className="v6-footer-hi">
              <Hi>भारत की दुकानों के लिए बना।</Hi>
              <span>Made for India’s shops.</span>
            </p>
          </div>
          {cols.map((c) => (
            <div key={c.h} className="v6-footer-col">
              <b>{c.h}</b>
              <ul>
                {c.links.map((l) => (
                  <li key={l.label}>
                    {l.page ? (
                      <button type="button" onClick={() => onNavigate(l.page as SitePage)}>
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
        <div className="v6-footer-bottom">
          <span>© 2026 Seznik</span>
          <span>No ink. No toner. Just heat and paper.</span>
        </div>
      </div>
      <div className="v6-footer-word" aria-hidden>
        Seznik A4
      </div>
    </footer>
  );
}

export default function Variant({ page, onNavigate }: VariantProps) {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page]);
  return (
    <div className="sl-v6">
      <a className="v6-skip" href="#v6-main">
        Skip to content
      </a>
      <Nav page={page} onNavigate={onNavigate} />
      <main id="v6-main">
        {page === 'home' ? <Home onNavigate={onNavigate} /> : page === 'features' ? <Features onNavigate={onNavigate} /> : <Printers onNavigate={onNavigate} />}
      </main>
      <Footer page={page} onNavigate={onNavigate} />
    </div>
  );
}
