/**
 * The app's REAL bottom navigation, unchanged: a frosted glass pill with Home, Tattoos, Jobs, Me
 * (labels always shown, the active tab in a white bubble) and a round glass + button beside it
 * that turns 135° and goes green when the create menu is open.
 * Copied from src/components/pill-tabs.tsx. Do not restyle it per design.
 */
import type { GlyphName } from './glyphs';
import { Icon } from './Icon';
import type { LabPage } from '../types';

const TABS: { id: LabPage; label: string; icon: GlyphName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'tattoos', label: 'Tattoos', icon: 'tattoo' },
  { id: 'jobs', label: 'Jobs', icon: 'jobs' },
  { id: 'me', label: 'Me', icon: 'me' },
];

interface Props {
  page: LabPage;
  onNavigate: (page: LabPage) => void;
  /** Dark screens: the glass turns dark like the app's dark mode. */
  dark?: boolean;
}

export function Dock({ page, onNavigate, dark }: Props) {
  const open = page === 'create';
  return (
    <div className={`lab2-dock${dark ? ' dark' : ''}`}>
      <div className="lab2-dock-row">
        <nav className="lab2-pill" role="tablist" aria-label="Main">
          {TABS.map((t) => {
            const on = page === t.id;
            return (
              <button key={t.id} role="tab" aria-selected={on} className={`lab2-tab${on ? ' on' : ''}`} onClick={() => onNavigate(t.id)}>
                <span className="lab2-bubble" />
                <span className="lab2-tab-in">
                  <Icon name={t.icon} size={24} active={on} color={on ? (dark ? '#E6EEEA' : '#141B18') : dark ? '#A0ACA6' : '#666D69'} soft={dark ? '#1E3A2B' : '#D9F1E3'} />
                  <span className="lab2-tab-label">{t.label}</span>
                </span>
              </button>
            );
          })}
        </nav>
        <button
          className={`lab2-plus${open ? ' open' : ''}`}
          aria-label={open ? 'Close the create menu' : 'Create something to print'}
          aria-expanded={open}
          onClick={() => onNavigate(open ? 'home' : 'create')}>
          <span className="lab2-plus-fill" />
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
    </div>
  );
}
