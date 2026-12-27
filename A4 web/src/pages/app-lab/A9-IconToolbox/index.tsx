/**
 * A9 · Icon Toolbox. Big self-explaining icons in a toolbox grid: each icon acts out what its tool does
 * (the stamp lands, pages slide together, the scan sweeps, letters trace themselves, a Word file flips into a PDF).
 * Light and bright with the Seznik pastels; categories are colourful chips; big touch targets for everyone.
 *
 * Tabs: Toolbox (home) · All tools · Print · Me.
 * Debug: ?pp=choose|connecting|ready|printing|done on print freezes a state (screenshots).
 */
import { MotionConfig, motion } from 'motion/react';

import type { AppPage, AppVariantMeta, AppVariantProps } from '../types';
import { INK } from './icons';
import { CreateScreen } from './screen-create';
import { HomeScreen } from './screen-home';
import { MeScreen } from './screen-me';
import { PrintScreen } from './screen-print';
import { ToolScreen } from './screen-tool';

import './a9.css';
import './paper.css';

export const meta: AppVariantMeta = {
  id: 'a9',
  name: 'Icon Toolbox',
  idea: 'Big self-explaining icons in a toolbox grid. Each icon acts out its tool: the stamp lands, pages merge, the scan sweeps, letters trace themselves.',
};

export default function IconToolbox({ page, onNavigate }: AppVariantProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="ap-a9" data-page={page}>
        <div className="a9-blobs" aria-hidden>
          <i />
          <i />
          <i />
        </div>
        <StatusBar />
        <main className="a9-main">
          {page === 'home' ? <HomeScreen onNavigate={onNavigate} /> : null}
          {page === 'create' ? <CreateScreen onNavigate={onNavigate} /> : null}
          {page === 'tool' ? <ToolScreen onNavigate={onNavigate} /> : null}
          {page === 'print' ? <PrintScreen onNavigate={onNavigate} /> : null}
          {page === 'me' ? <MeScreen onNavigate={onNavigate} /> : null}
        </main>
        {page === 'tool' ? null : <TabBar page={page} onNavigate={onNavigate} />}
        <div className="a9-homebar" aria-hidden>
          <i />
        </div>
      </div>
    </MotionConfig>
  );
}

function StatusBar() {
  return (
    <div className="a9-status" aria-hidden>
      <b>9:41</b>
      <span>
        <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor">
          <rect x="0" y="7" width="3" height="4" rx="0.8" />
          <rect x="4.6" y="5" width="3" height="6" rx="0.8" />
          <rect x="9.2" y="2.6" width="3" height="8.4" rx="0.8" />
          <rect x="13.8" y="0" width="3" height="11" rx="0.8" />
        </svg>
        <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.3 10.3 0 0 0 8 .4 10.3 10.3 0 0 0 .8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.7 6.7 0 0 0 8 4a6.7 6.7 0 0 0-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3zM8 11l2.2-2.4a3.1 3.1 0 0 0-4.4 0z" />
        </svg>
        <i className="a9-status-batt">
          <i />
        </i>
      </span>
    </div>
  );
}

const TABS: { id: AppPage; label: string; bg: string }[] = [
  { id: 'home', label: 'Toolbox', bg: '#d9f1e3' },
  { id: 'create', label: 'All tools', bg: '#ece6ff' },
  { id: 'print', label: 'Print', bg: '#dff0ff' },
  { id: 'me', label: 'Me', bg: '#ffe2d9' },
];

/** Tab icons act out their tab when it becomes active: the toolbox lid opens, the grid pops, paper feeds, the person waves. */
function TabIcon({ id, on }: { id: AppPage; on: boolean }) {
  const s = { width: 26, height: 26, viewBox: '0 0 32 32', fill: 'none', stroke: INK, strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  if (id === 'home')
    return (
      <svg {...s}>
        <rect x="4" y="13" width="24" height="14" rx="3" fill={on ? '#00b451' : '#fff'} />
        <motion.path d="M4 13l3-5h18l3 5" fill={on ? '#7fdcaa' : '#fff'} initial={false} animate={{ rotate: on ? -14 : 0, y: on ? -2 : 0 }} transition={{ type: 'spring', stiffness: 300, damping: 12 }} style={{ originX: 0, originY: 1 }} />
        <path d="M13 18h6" />
      </svg>
    );
  if (id === 'create')
    return (
      <svg {...s}>
        {[0, 1, 2, 3].map((i) => (
          <motion.rect key={i} x={5 + (i % 2) * 12} y={5 + Math.floor(i / 2) * 12} width="10" height="10" rx="3" fill={on ? ['#ffb7a4', '#9cc8f2', '#ffc83d', '#7fdcaa'][i] : '#fff'} initial={false} animate={{ scale: on ? [1, 1.2, 1] : 1 }} transition={{ delay: i * 0.08, duration: 0.4 }} />
        ))}
      </svg>
    );
  if (id === 'print')
    return (
      <svg {...s}>
        <motion.rect x="10" y="14" width="12" height="12" rx="1" fill="#fff" initial={false} animate={{ y: on ? 6 : 0 }} transition={{ duration: 0.6 }} />
        <rect x="3" y="9" width="26" height="11" rx="4" fill={on ? '#9cc8f2' : '#fff'} />
        <path d="M9 16h14" />
      </svg>
    );
  return (
    <svg {...s}>
      <circle cx="16" cy="11" r="5" fill={on ? '#ffb7a4' : '#fff'} />
      <path d="M6 27c1.5-5 5.5-7.5 10-7.5s8.5 2.5 10 7.5" fill={on ? '#ffb7a4' : '#fff'} />
      {on ? <motion.path d="M25 5l2-2M27 8h3" initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} /> : null}
    </svg>
  );
}

function TabBar({ page, onNavigate }: { page: AppPage; onNavigate: (p: AppPage) => void }) {
  return (
    <nav className="a9-tabs" aria-label="Main">
      {TABS.map((t) => {
        const on = page === t.id;
        return (
          <motion.button key={t.id} type="button" className={on ? 'on' : ''} onClick={() => onNavigate(t.id)} whileTap={{ scale: 0.9 }} aria-current={on ? 'page' : undefined}>
            {on ? <motion.i layoutId="a9-tab-pill" className="a9-tab-pill" style={{ background: t.bg }} transition={{ type: 'spring', stiffness: 400, damping: 30 }} /> : null}
            <TabIcon id={t.id} on={on} />
            <span>{t.label}</span>
          </motion.button>
        );
      })}
    </nav>
  );
}
