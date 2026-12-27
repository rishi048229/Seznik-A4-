/**
 * A4 · Printer First. The printer is the home screen: a big live photo of your Seznik with paper, battery and
 * Bluetooth, the current job feeding out of it and the things you can print orbiting around it. Dark, hardware-like.
 *
 * Tabs: Printer (home) · Make (every section as pull-out drawers) · Print (the hero) · Me.
 * Debug: ?ps=off|connecting|ready|printing|done on home and ?pp=pick|connecting|ready|printing|done on print
 * freeze a state (for screenshots).
 */
import { MotionConfig, motion } from 'motion/react';

import type { AppPage, AppVariantMeta, AppVariantProps } from '../types';
import { InboxIcon, PrinterIcon } from './icons';
import { CreateScreen } from './screen-create';
import { HomeScreen } from './screen-home';
import { MeScreen } from './screen-me';
import { PrintScreen } from './screen-print';
import { ToolScreen } from './screen-tool';

import './a4.css';
import './paper.css';

export const meta: AppVariantMeta = {
  id: 'a4',
  name: 'Printer First',
  idea: 'The printer is the home screen: a live Seznik with paper, battery and Bluetooth, the job feeding out of it and things to print orbiting around it.',
};

export default function PrinterFirst({ page, onNavigate }: AppVariantProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="ap-a4" data-page={page}>
        <StatusBar />
        <main className="a4-main">
          {page === 'home' ? <HomeScreen onNavigate={onNavigate} /> : null}
          {page === 'create' ? <CreateScreen onNavigate={onNavigate} /> : null}
          {page === 'tool' ? <ToolScreen onNavigate={onNavigate} /> : null}
          {page === 'print' ? <PrintScreen onNavigate={onNavigate} /> : null}
          {page === 'me' ? <MeScreen onNavigate={onNavigate} /> : null}
        </main>
        {page === 'tool' || page === 'print' ? null : <Dock page={page} onNavigate={onNavigate} />}
        <div className="a4-homebar" aria-hidden>
          <i />
        </div>
      </div>
    </MotionConfig>
  );
}

function StatusBar() {
  return (
    <div className="a4-status" aria-hidden>
      <b>9:41</b>
      <span className="a4-status-r">
        <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor">
          <rect x="0" y="7" width="3" height="4" rx="0.8" />
          <rect x="4.6" y="5" width="3" height="6" rx="0.8" />
          <rect x="9.2" y="2.6" width="3" height="8.4" rx="0.8" />
          <rect x="13.8" y="0" width="3" height="11" rx="0.8" />
        </svg>
        <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.3 10.3 0 0 0 8 .4 10.3 10.3 0 0 0 .8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.7 6.7 0 0 0 8 4a6.7 6.7 0 0 0-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3zM8 11l2.2-2.4a3.1 3.1 0 0 0-4.4 0z" />
        </svg>
        <span className="a4-status-batt">
          <i />
        </span>
      </span>
    </div>
  );
}

const TABS: { id: AppPage; label: string }[] = [
  { id: 'home', label: 'Printer' },
  { id: 'create', label: 'Make' },
  { id: 'print', label: 'Print' },
  { id: 'me', label: 'Inbox' },
  { id: 'me', label: 'Me' },
];

function TabIcon({ id, on }: { id: AppPage; on: boolean }) {
  if (id === 'home') return <PrinterIcon state="ready" size={24} />;
  if (id === 'create')
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
        <rect x="3" y="4" width="18" height="5" rx="1.6" />
        <motion.rect x="3" y="11" width="18" height="5" rx="1.6" animate={on ? { x: [3, 5.5, 3] } : { x: 3 }} transition={{ duration: 1.2, repeat: on ? Infinity : 0, repeatDelay: 1.6 }} />
        <rect x="3" y="18" width="18" height="2.5" rx="1.2" />
        <path d="M10 6.5h4M10 13.5h4" />
      </svg>
    );
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20.5c1.4-4 4.2-5.6 7.5-5.6s6.1 1.6 7.5 5.6" />
      {on ? <motion.circle cx="18.5" cy="5" r="2.2" fill="#3ee08a" stroke="none" initial={{ scale: 0 }} animate={{ scale: 1 }} /> : null}
    </svg>
  );
}

function Dock({ page, onNavigate }: { page: AppPage; onNavigate: (p: AppPage) => void }) {
  return (
    <nav className="a4-dock" aria-label="Main">
      {TABS.map((t) =>
        t.label === 'Inbox' ? (
          <motion.button key="inbox" type="button" className="a4-dock-tab" onClick={() => onNavigate('me')} whileTap={{ scale: 0.88 }}>
            <InboxIcon count={3} size={24} />
            <span>Inbox</span>
          </motion.button>
        ) : t.id === 'print' ? (
          <motion.button key={t.id} type="button" className="a4-dock-print" onClick={() => onNavigate('print')} whileTap={{ scale: 0.9 }} aria-label="Print">
            <span className="a4-dock-print-ring" aria-hidden />
            <PrinterIcon state="ready" size={26} />
          </motion.button>
        ) : (
          <motion.button
            key={t.id}
            type="button"
            className={`a4-dock-tab${page === t.id ? ' on' : ''}`}
            onClick={() => onNavigate(t.id)}
            whileTap={{ scale: 0.88 }}
            aria-current={page === t.id ? 'page' : undefined}>
            <TabIcon id={t.id} on={page === t.id} />
            <span>{t.label}</span>
            {page === t.id ? <motion.i layoutId="a4-dock-led" className="a4-dock-led" /> : null}
          </motion.button>
        ),
      )}
    </nav>
  );
}
