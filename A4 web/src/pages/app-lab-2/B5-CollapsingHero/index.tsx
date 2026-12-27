/**
 * B5 "Collapsing Hero": an Apple Music style large header. A tall deep-green hero with a big title and a live
 * printer (an A4 sheet slowly feeds out) lifts under a slim pinned bar as you scroll, and the bar's row
 * crossfades to a compact title with a printer chip. Content sits on a light sheet overlapping the hero.
 * Every tab uses the same collapsing frame. The real dock sits on every screen, unchanged.
 */
import { MotionConfig } from 'motion/react';

import type { LabProps } from '../types';
import { Dock } from '../shared/Dock';
import { Home } from './Home';
import { CreateSheet, Jobs, Me, Tattoos } from './Pages';
import './b5.css';

export default function CollapsingHero({ page, onNavigate }: LabProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="b5">
        {page === 'home' && <Home onNavigate={onNavigate} />}
        {page === 'create' && <CreateSheet onNavigate={onNavigate} />}
        {page === 'tattoos' && <Tattoos onNavigate={onNavigate} />}
        {page === 'jobs' && <Jobs onNavigate={onNavigate} />}
        {page === 'me' && <Me onNavigate={onNavigate} />}
        <Dock page={page} onNavigate={onNavigate} />
      </div>
    </MotionConfig>
  );
}
