/**
 * B6 "Smart Desk": like Microsoft 365 or the Google app. A greeting with a one-line status summary, a search
 * and ask field that sticks under the status bar, "Needs you" smart cards, tools, templates for your
 * profession, recent pages, your AI connection, the cloud meter and the paper note.
 */
import { MotionConfig } from 'motion/react';

import type { LabProps } from '../types';
import { Home } from './Home';
import { Create, Jobs, Me, Tattoos } from './Pages';
import './b6.css';

export default function SmartDesk({ page, onNavigate }: LabProps) {
  return (
    <MotionConfig reducedMotion="user">
      {page === 'home' && <Home page="home" onNavigate={onNavigate} />}
      {page === 'create' && <Create onNavigate={onNavigate} />}
      {page === 'tattoos' && <Tattoos onNavigate={onNavigate} />}
      {page === 'jobs' && <Jobs onNavigate={onNavigate} />}
      {page === 'me' && <Me onNavigate={onNavigate} />}
    </MotionConfig>
  );
}
