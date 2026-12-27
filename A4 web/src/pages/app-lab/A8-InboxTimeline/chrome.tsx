/** Status bar, tab bar, headers and small shared pieces for Inbox & Timeline. */
import { motion } from 'motion/react';
import type { ReactNode } from 'react';

import type { AppPage } from '../types';
import { Glyph, StateBadge, type Badge, type GlyphName } from './icons';
import { A4Page, type PageKind } from './pages';

export function StatusBar() {
  return (
    <div className="a8-status" aria-hidden>
      <span>10:44</span>
      <span className="a8-status-r">
        <svg width="18" height="12" viewBox="0 0 18 12">
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 4.6} y={9 - i * 3} width="3.2" height={3 + i * 3} rx="1" fill="currentColor" />
          ))}
        </svg>
        <span className="a8-status-net">5G</span>
        <span className="a8-status-bat">
          <i style={{ width: '76%' }} />
        </span>
      </span>
    </div>
  );
}

export function HomeIndicator() {
  return <div className="a8-homeind" aria-hidden />;
}

const TABS: { id: AppPage; label: string; glyph: GlyphName }[] = [
  { id: 'home', label: 'Feed', glyph: 'feed' },
  { id: 'create', label: 'Library', glyph: 'library' },
  { id: 'print', label: 'Queue', glyph: 'queue' },
  { id: 'me', label: 'Me', glyph: 'me' },
];

export function TabBar({ page, nav, badges = {} }: { page: AppPage; nav: (p: AppPage) => void; badges?: Partial<Record<AppPage, Badge>> }) {
  const at = page === 'tool' ? 'create' : page;
  return (
    <nav className="a8-tabs" aria-label="Main">
      {TABS.map((t) => {
        const on = at === t.id;
        return (
          <motion.button key={t.id} className={`a8-tab${on ? ' on' : ''}`} onClick={() => nav(t.id)} whileTap={{ scale: 0.9 }} aria-current={on ? 'page' : undefined}>
            {on && <motion.span layoutId="a8-tab-line" className="a8-tab-line" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="a8-tab-ic">
              <Glyph name={t.glyph} size={22} active={on && t.id === 'print'} />
              <StateBadge state={badges[t.id] ?? null} size={12} />
            </span>
            <span>{t.label}</span>
          </motion.button>
        );
      })}
    </nav>
  );
}

export function Header({ title, kicker, right, onBack }: { title: string; kicker?: ReactNode; right?: ReactNode; onBack?: () => void }) {
  return (
    <header className="a8-head">
      {onBack && (
        <motion.button className="a8-iconbtn" onClick={onBack} whileTap={{ scale: 0.88 }} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.button>
      )}
      <div className="a8-head-t">
        {kicker && <small>{kicker}</small>}
        <h1>{title}</h1>
      </div>
      {right}
    </header>
  );
}

export function SourceTag({ source }: { source: string }) {
  const ai = ['Claude', 'ChatGPT', 'Gemini', 'Cursor'].includes(source);
  return (
    <span className={`a8-src${ai ? ' ai' : source === 'Website' ? ' web' : ''}`}>
      {ai ? 'From ' : source === 'Website' ? 'From the ' : ''}
      <b>{source === 'Website' ? 'website' : source}</b>
      {ai && <em>via MCP</em>}
    </span>
  );
}

export function Thumb({ kind, w = 44 }: { kind: PageKind; w?: number }) {
  return (
    <span className="a8-thumb">
      <A4Page kind={kind} width={w} />
    </span>
  );
}
