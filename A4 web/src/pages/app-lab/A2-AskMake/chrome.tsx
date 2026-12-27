import { motion } from 'motion/react';
import type { ReactNode } from 'react';

import type { AppPage } from '../types';
import { AskNavIcon, LibraryNavIcon, MeNavIcon, PrinterIcon, type PrinterState } from './icons';

export function StatusBar() {
  return (
    <div className="a2-status">
      <span>9:41</span>
      <span className="a2-status-r" aria-hidden="true">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M1.5 4.2a9.5 9.5 0 0 1 13 0M4 7a6 6 0 0 1 8 0" /><circle cx="8" cy="10" r="1.2" fill="currentColor" stroke="none" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x="0.5" y="0.5" width="23" height="12" rx="3.5" stroke="currentColor" opacity="0.4" /><rect x="2" y="2" width="17" height="9" rx="2" fill="currentColor" /><rect x="24.5" y="4.5" width="2" height="4" rx="1" fill="currentColor" opacity="0.4" /></svg>
      </span>
    </div>
  );
}

export function HomeBar() {
  return <div className="a2-homebar" aria-hidden="true" />;
}

const TABS: { id: AppPage; label: string }[] = [
  { id: 'home', label: 'Ask' },
  { id: 'create', label: 'Library' },
  { id: 'print', label: 'Print' },
  { id: 'me', label: 'Me' },
];

export function TabBar({ page, onNavigate, printer = 'ready' }: { page: AppPage; onNavigate: (p: AppPage) => void; printer?: PrinterState }) {
  return (
    <nav className="a2-tabs" aria-label="Main">
      {TABS.map((t) => {
        const on = t.id === page;
        let icon: ReactNode;
        if (t.id === 'home') icon = <AskNavIcon size={26} active={on} />;
        else if (t.id === 'create') icon = <LibraryNavIcon size={26} active={on} />;
        else if (t.id === 'print') icon = <PrinterIcon size={26} state={printer} />;
        else icon = <MeNavIcon size={26} active={on} />;
        return (
          <motion.button key={t.id} className={`a2-tab${on ? ' on' : ''}`} onClick={() => onNavigate(t.id)} whileTap={{ scale: 0.88 }} aria-current={on ? 'page' : undefined}>
            <span className="a2-tab-ico">
              {on ? <motion.span layoutId="a2-tab-pill" className="a2-tab-pill" transition={{ type: 'spring', stiffness: 500, damping: 34 }} /> : null}
              {icon}
            </span>
            <span className="a2-tab-label">{t.label}</span>
          </motion.button>
        );
      })}
    </nav>
  );
}
