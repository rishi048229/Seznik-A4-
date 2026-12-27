/**
 * B3 "Today": the App Store Today tab, for printing. A small date line over a large bold title, a blurred
 * compact bar on scroll, and editorial story cards with big artwork (affidavit story, printer, print from
 * anywhere, a worksheet collection, tools, Plus, a paper tip). Every tab shares the same large-title header.
 */
import { MotionConfig } from 'motion/react';

import type { LabProps } from '../types';
import { Home } from './Home';
import { Create, Jobs, Me, Tattoos } from './Pages';
import './b3.css';

export default function Today({ page, onNavigate }: LabProps) {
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
