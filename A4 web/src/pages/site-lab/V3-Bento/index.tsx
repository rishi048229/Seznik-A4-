import { useEffect } from 'react';

import type { VariantMeta, VariantProps } from '../types';
import { Footer, Nav } from './chrome';
import { Features } from './Features';
import { Home } from './Home';
import { Printers } from './Printers';
import './v3.css';

export const meta: VariantMeta = {
  id: 'v3',
  name: 'Bento',
  idea: 'A clean, premium product site built from bento grids of rounded cards, each one a live mini-demo: a bill filling in, phone-laptop sync, paper feeding out, an AI chat making a bill.',
};

export default function Variant({ page, onNavigate }: VariantProps) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  return (
    <div className="sl-v3">
      <Nav page={page} onNavigate={onNavigate} />
      <main>
        {page === 'home' ? <Home onNavigate={onNavigate} /> : null}
        {page === 'features' ? <Features /> : null}
        {page === 'printers' ? <Printers /> : null}
      </main>
      <Footer onNavigate={onNavigate} />
    </div>
  );
}
