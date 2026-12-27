/**
 * B1 "Search First": like Canva and Adobe Express. A greeting header with the printer chip and avatar, then a
 * big search field and filter chips that pin to the top as you scroll. Home sections: Continue editing,
 * Print inbox, Top tools, Converters, Spaces, Templates and the thermal paper note.
 */
import { MotionConfig } from 'motion/react';

import { Dock } from '../shared/Dock';
import type { LabProps } from '../types';
import { Home } from './Home';
import { CreatePage, JobsPage, MePage, TattoosPage } from './Pages';
import './b1.css';

export default function SearchFirst({ page, onNavigate }: LabProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="b1">
        {page === 'home' && <Home onNavigate={onNavigate} />}
        {page === 'create' && <CreatePage onNavigate={onNavigate} />}
        {page === 'tattoos' && <TattoosPage onNavigate={onNavigate} />}
        {page === 'jobs' && <JobsPage onNavigate={onNavigate} />}
        {page === 'me' && <MePage onNavigate={onNavigate} />}
        <Dock page={page} onNavigate={onNavigate} />
      </div>
    </MotionConfig>
  );
}
