/**
 * V7 · Scrollytelling. The Home page is one story told by scrolling: a pinned stage with a phone, a
 * laptop and the A4 Lite follows one GST bill from a shop in Pune to paper, then the AI assistant
 * writes the next bill from a chat message. Light and airy, Seznik green, big numbered chapters and a
 * progress rail. Features and Printers keep the chapter language.
 */
import Lenis from 'lenis';
import { MotionConfig, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';

import type { VariantMeta, VariantProps } from '../types';
import { Features } from './Features';
import { Home } from './Home';
import { Footer, Nav } from './parts';
import { Printers } from './Printers';
import './v7.css';

export const meta: VariantMeta = {
  id: 'v7',
  name: 'Scrollytelling',
  idea: 'Home is one scroll-driven story: a pinned phone, laptop and A4 Lite follow a GST bill from Pune to Mumbai to paper, then an AI writes the next one.',
};

export default function Variant({ page, onNavigate }: VariantProps) {
  const reduce = useReducedMotion();
  const lenis = useRef<Lenis | null>(null);

  useEffect(() => {
    if (reduce) return;
    const instance = new Lenis({ duration: 1.05, smoothWheel: true, autoRaf: true, anchors: { offset: -72 } });
    lenis.current = instance;
    return () => {
      instance.destroy();
      lenis.current = null;
    };
  }, [reduce]);

  useEffect(() => {
    if (lenis.current) lenis.current.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, [page]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="sl-v7" data-page={page}>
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
