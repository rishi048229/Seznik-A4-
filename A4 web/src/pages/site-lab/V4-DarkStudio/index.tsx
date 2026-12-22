import './v4.css';

import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';

import type { VariantMeta, VariantProps } from '../types';
import { Footer, Nav } from './chrome';
import Features from './Features';
import Home from './Home';
import Printers from './Printers';

export const meta: VariantMeta = {
  id: 'v4',
  name: 'Dark Studio',
  idea: 'Cinematic night mode: the A4 Lite lit like a hero product with spotlight, beams and reflections, glass cards, glowing green type and a sticky scroll story for sync and print from anywhere.',
};

export default function Variant({ page, onNavigate }: VariantProps) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  return (
    <MotionConfig reducedMotion="user">
      <div className="sl-v4">
        <Nav page={page} onNavigate={onNavigate} />
        <main>
          {page === 'home' ? <Home onNavigate={onNavigate} /> : null}
          {page === 'features' ? <Features /> : null}
          {page === 'printers' ? <Printers /> : null}
        </main>
        <Footer onNavigate={onNavigate} />
      </div>
    </MotionConfig>
  );
}
