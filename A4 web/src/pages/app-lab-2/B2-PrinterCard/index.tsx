/**
 * B2 "Printer Card": a banking-app style home (Revolut, Google Wallet). A wallet header with avatar, greeting,
 * search and an inbox bell; one rich deep-green brand card that holds your printer (swipe for the cloud card);
 * four round actions; then grouped, hairline sections. The real dock sits on every screen, unchanged.
 */
import { MotionConfig } from 'motion/react';

import type { LabProps } from '../types';
import { Dock } from '../shared/Dock';
import { Home } from './Home';
import { CreateSheet, Jobs, Me, Tattoos } from './Pages';
import './b2.css';

export default function PrinterCard({ page, onNavigate }: LabProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="b2">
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
