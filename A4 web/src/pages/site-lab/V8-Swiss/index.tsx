/**
 * V8 · Swiss Kinetic. A strict International-style grid: huge black Switzer type, black / white /
 * Seznik green only, hard-edged blocks and numbered sections 01–12. The type moves: lines slide up
 * out of masks, words drift sideways and grow with the scroll, and marquee rows list what you can
 * print.
 */
import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';

import type { VariantMeta, VariantProps } from '../types';
import { Features } from './Features';
import { Home } from './Home';
import { Footer, Nav } from './kit';
import { Printers } from './Printers';
import './v8.css';

export const meta: VariantMeta = {
  id: 'v8',
  name: 'Swiss Kinetic',
  idea: 'A strict Swiss grid in black, white and Seznik green: giant numbered sections 01–12, kinetic type that masks, drifts and scales on scroll, and marquees of everything you can print.',
};

export default function Variant({ page, onNavigate }: VariantProps) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="sl-v8" data-page={page}>
        <Nav page={page} onNavigate={onNavigate} />
        <main>
          {page === 'home' ? <Home onNavigate={onNavigate} /> : null}
          {page === 'features' ? <Features /> : null}
          {page === 'printers' ? <Printers /> : null}
        </main>
        <Footer onNavigate={onNavigate} n={page === 'home' ? '12' : page === 'features' ? '14' : '08'} />
      </div>
    </MotionConfig>
  );
}
