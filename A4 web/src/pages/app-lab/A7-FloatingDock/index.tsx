/**
 * A7 "Floating Dock": almost no chrome. A charcoal canvas where the A4 page is always the hero, controls float
 * over it, and a pill dock at the bottom holds a centre "+" that bursts into a radial create menu.
 * Sharp monoline glyphs that glow green while they work: the light tells you something is happening.
 */
import { MotionConfig } from 'motion/react';
import { useState } from 'react';

import type { AppVariantMeta, AppVariantProps } from '../types';
import { Dock, HomeBar, StatusBar } from './chrome';
import type { PrinterState } from './glyphs';
import { Home } from './Home';
import { Make } from './Make';
import { Me } from './Me';
import { Print } from './Print';
import { Tool } from './Tool';
import './a7.css';

export const meta: AppVariantMeta = {
  id: 'a7',
  name: 'Floating Dock',
  idea: 'Almost no chrome. The A4 page is always the star on a dark canvas, controls float over it, and the dock’s “+” bursts into a radial create menu.',
};

export default function FloatingDock({ page, onNavigate }: AppVariantProps) {
  const [printer, setPrinter] = useState<PrinterState>('ready');
  return (
    <MotionConfig reducedMotion="user">
      <div className={`ap-a7 a7-p-${page}`}>
        <StatusBar />
        <main className="a7-body">
          {page === 'home' ? <Home onNavigate={onNavigate} /> : null}
          {page === 'create' ? <Make onNavigate={onNavigate} /> : null}
          {page === 'tool' ? <Tool onNavigate={onNavigate} /> : null}
          {page === 'print' ? <Print onNavigate={onNavigate} onPrinter={setPrinter} /> : null}
          {page === 'me' ? <Me onNavigate={onNavigate} /> : null}
        </main>
        {page === 'tool' ? null : <Dock page={page} onNavigate={onNavigate} printer={printer} />}
        <HomeBar />
      </div>
    </MotionConfig>
  );
}
