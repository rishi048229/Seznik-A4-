import Lenis from 'lenis';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { useEffect, useState } from 'react';

import type { SitePage, VariantMeta, VariantProps } from '../types';
import { LINKS } from './content';
import { FeaturesPage } from './Features';
import { HomePage } from './Home';
import { PrintersPage } from './Printers';
import './v1.css';

export const meta: VariantMeta = {
  id: 'v1',
  name: 'Paper Editorial',
  idea: 'A print magazine about printing: big serif headlines, and every section is an A4 sheet with margins, crop marks and a folio that turns up onto the stack as you scroll.',
};

const NAV: { id: SitePage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'printers', label: 'Printers' },
];

/** Smooth, slightly weighted scrolling, like turning pages. Off when the user asks for less motion. */
function useLenis(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const lenis = new Lenis({ lerp: 0.11, anchors: { offset: -80 } });
    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, [enabled]);
}

function Masthead({ page, onNavigate }: VariantProps) {
  const [open, setOpen] = useState(false);
  const go = (id: SitePage) => {
    setOpen(false);
    onNavigate(id);
  };
  return (
    <header className="v1-mast">
      <div className="v1-mast-in">
        <button type="button" className="v1-logo" onClick={() => go('home')} aria-label="Seznik A4, home">
          <span className="v1-logo-mark" aria-hidden>
            A4
          </span>
          <span className="v1-logo-word">Seznik</span>
          <span className="v1-logo-sub">The print journal</span>
        </button>
        <nav className="v1-mast-nav" aria-label="Main">
          {NAV.map((item) => (
            <button key={item.id} type="button" className={page === item.id ? 'on' : ''} aria-current={page === item.id ? 'page' : undefined} onClick={() => go(item.id)}>
              {item.label}
            </button>
          ))}
          <a href={page === 'home' ? '#v1-plans' : LINKS.download}>{page === 'home' ? 'Pricing' : 'Download'}</a>
        </nav>
        <div className="v1-mast-act">
          <a className="v1-mast-signin" href={LINKS.signIn}>
            Sign in
          </a>
          <a className="v1-btn v1-btn-ink v1-btn-sm" href={LINKS.studio}>
            Open Studio
          </a>
          <button type="button" className="v1-mast-menu" aria-expanded={open} aria-controls="v1-menu" onClick={() => setOpen((v) => !v)}>
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.div
            id="v1-menu"
            className="v1-menu"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}>
            {NAV.map((item, i) => (
              <button key={item.id} type="button" className={page === item.id ? 'on' : ''} onClick={() => go(item.id)}>
                <span>{String(i + 1).padStart(2, '0')}</span>
                {item.label}
              </button>
            ))}
            <a href={LINKS.download}>
              <span>04</span>Download
            </a>
            <a href={LINKS.signIn}>
              <span>05</span>Sign in
            </a>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function Colophon({ onNavigate }: { onNavigate: (page: SitePage) => void }) {
  const cols: { title: string; links: { label: string; href?: string; page?: SitePage }[] }[] = [
    {
      title: 'Product',
      links: [
        { label: 'Home', page: 'home' },
        { label: 'Features', page: 'features' },
        { label: 'Printers', page: 'printers' },
        { label: 'Open Studio', href: LINKS.studio },
        { label: 'AI assistant', href: LINKS.assistant },
      ],
    },
    {
      title: 'Get started',
      links: [
        { label: 'Download the app', href: LINKS.download },
        { label: 'Connect a printer', href: LINKS.printer },
        { label: 'Shop printers and paper', href: LINKS.store },
        { label: 'Sign in', href: LINKS.signIn },
      ],
    },
    {
      title: 'Help',
      links: [
        { label: 'How it works', href: '/how-it-works' },
        { label: 'Support', href: '/support' },
        { label: 'About', href: '/about' },
        { label: 'Privacy', href: '/privacy' },
        { label: 'Terms', href: '/terms' },
      ],
    },
  ];
  return (
    <footer className="v1-colophon">
      <div className="v1-colophon-in">
        <div className="v1-colophon-brand">
          <p className="v1-colophon-word">Seznik A4</p>
          <p>Portable thermal A4 printers, a phone app and a website. Bills, documents, worksheets and designs. No ink, ever.</p>
        </div>
        {cols.map((col) => (
          <div key={col.title} className="v1-colophon-col">
            <p className="v1-colophon-head">{col.title}</p>
            <ul>
              {col.links.map((link) => (
                <li key={link.label}>
                  {link.page ? (
                    <button type="button" onClick={() => onNavigate(link.page!)}>
                      {link.label}
                    </button>
                  ) : (
                    <a href={link.href}>{link.label}</a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="v1-colophon-base">
        <span>© 2026 Seznik. Made in India.</span>
        <span>Colophon: set in a book serif and Switzer, printed at 8 dots per millimetre.</span>
      </div>
    </footer>
  );
}

function Progress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  return <motion.div className="v1-progress" style={{ scaleX }} aria-hidden />;
}

export default function Variant({ page, onNavigate }: VariantProps) {
  const reduce = useReducedMotion();
  useLenis(!reduce);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  return (
    <div className="sl-v1">
      <Progress />
      <Masthead page={page} onNavigate={onNavigate} />
      <main>
        {page === 'home' ? <HomePage onNavigate={onNavigate} /> : null}
        {page === 'features' ? <FeaturesPage onNavigate={onNavigate} /> : null}
        {page === 'printers' ? <PrintersPage onNavigate={onNavigate} /> : null}
      </main>
      <Colophon onNavigate={onNavigate} />
    </div>
  );
}
