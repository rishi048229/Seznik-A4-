/**
 * V5 "Blueprint": the Seznik site as a set of engineering drawings. Navy sheets and paper-blue sheets
 * alternate, every section has a sheet number, leader-line callouts point at the real printer photos,
 * and lines draw themselves in as you scroll.
 */
import { Download } from 'lucide-react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { useEffect, useState } from 'react';

import { SITE_PAGES, type VariantMeta, type VariantProps } from '../types';
import { Features } from './features';
import { Home } from './home';
import { Printers } from './printers';
import './v5.css';

export const meta: VariantMeta = {
  id: 'v5',
  name: 'Blueprint',
  idea: 'The site as an engineering drawing set: blueprint grids, self-drawing leader lines and exploded callouts around the real printer photos, spec tables and sheet numbers.',
};

function Nav({ page, onNavigate }: VariantProps) {
  const { scrollYProgress, scrollY } = useScroll();
  const reduce = useReducedMotion();
  const [y, setY] = useState(0);
  useMotionValueEvent(scrollY, 'change', (v) => setY(Math.round(v / 3.78)));
  return (
    <header className="v5-nav">
      <motion.span className="v5-nav-progress" style={reduce ? { scaleX: 0 } : { scaleX: scrollYProgress }} aria-hidden />
      <div className="v5-wrap v5-nav-in">
        <button type="button" className="v5-logo" onClick={() => onNavigate('home')} aria-label="Seznik A4 home">
          <span className="v5-logo-mark" aria-hidden>
            A4
          </span>
          <span className="v5-logo-word">
            Seznik <b>A4</b>
          </span>
        </button>
        <nav className="v5-nav-links" aria-label="Main">
          {SITE_PAGES.map((p) => (
            <button key={p.id} type="button" className={page === p.id ? 'is-on' : undefined} aria-current={page === p.id ? 'page' : undefined} onClick={() => onNavigate(p.id)}>
              {p.label}
            </button>
          ))}
          <a href="/how-it-works">How it works</a>
        </nav>
        <span className="v5-nav-coord" aria-hidden>
          Y {String(y).padStart(5, '0')} mm
        </span>
        <a href="/studio" className="v5-btn is-ghost is-sm v5-nav-studio">
          Open Studio
        </a>
        <a href="/download" className="v5-btn is-sm">
          <Download size={16} aria-hidden /> <span>Get the app</span>
        </a>
      </div>
    </header>
  );
}

function Footer({ page, onNavigate }: VariantProps) {
  const sheet = { home: '1', features: '2', printers: '3' }[page];
  const cols: { h: string; links: { label: string; to?: string; page?: 'home' | 'features' | 'printers' }[] }[] = [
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
      h: 'Studio',
      links: [
        { label: 'Open Studio', to: '/studio' },
        { label: 'GST bills', to: '/bills' },
        { label: 'Canvas', to: '/canvas' },
        { label: 'Labels', to: '/labels' },
      ],
    },
    {
      h: 'Seznik',
      links: [
        { label: 'Shop printers', to: '/store' },
        { label: 'Support', to: '/support' },
        { label: 'Privacy', to: '/privacy' },
        { label: 'Terms', to: '/terms' },
      ],
    },
  ];
  return (
    <footer className="v5-footer">
      <div className="v5-wrap">
        <div className="v5-tb">
          <div className="v5-tb-brand">
            <span className="v5-logo-mark is-lg" aria-hidden>
              A4
            </span>
            <p>
              <b>Seznik A4.</b> Thermal A4 printers, a phone app and a website that print bills, documents and designs without ink.
            </p>
          </div>
          {cols.map((c) => (
            <div key={c.h} className="v5-tb-col">
              <span className="v5-tb-h">{c.h}</span>
              <ul>
                {c.links.map((l) => (
                  <li key={l.label}>
                    {l.page ? (
                      <button type="button" onClick={() => onNavigate(l.page!)}>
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
          <dl className="v5-tb-meta">
            <div>
              <dt>Drawn by</dt>
              <dd>Seznik</dd>
            </div>
            <div>
              <dt>Scale</dt>
              <dd>1:1 · A4</dd>
            </div>
            <div>
              <dt>Sheet</dt>
              <dd>{sheet} of 3</dd>
            </div>
            <div>
              <dt>Rev</dt>
              <dd>© 2026</dd>
            </div>
          </dl>
        </div>
      </div>
    </footer>
  );
}

export default function Variant({ page, onNavigate }: VariantProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [page]);
  return (
    <div className="sl-v5">
      <Nav page={page} onNavigate={onNavigate} />
      <main>
        {page === 'home' ? <Home onNavigate={onNavigate} /> : null}
        {page === 'features' ? <Features onNavigate={onNavigate} /> : null}
        {page === 'printers' ? <Printers onNavigate={onNavigate} /> : null}
      </main>
      <Footer page={page} onNavigate={onNavigate} />
    </div>
  );
}
