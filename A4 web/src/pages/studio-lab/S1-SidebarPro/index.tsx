import { MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';

import type { StudioVariantMeta, StudioVariantProps } from '../types';
import { BillsPage } from './Bills';
import { CreatePage } from './Create';
import { HomePage } from './Home';
import { MePage } from './Me';
import { Shell } from './Shell';
import './s1.css';

export const meta: StudioVariantMeta = {
  id: 's1',
  name: 'Sidebar Pro',
  idea: 'A refined pro-tool shell: collapsible sidebar with pinned tools and spaces, a Ctrl K command palette, compact neutral greys with Seznik green and keyboard hints everywhere.',
};

type ThemeMode = 'light' | 'dark' | 'system';

function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(() => (localStorage.getItem('s1.theme') as ThemeMode) || 'light');
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => setSystemDark(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => localStorage.setItem('s1.theme', mode), [mode]);
  const resolved: 'light' | 'dark' = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;
  return { mode, setMode, resolved };
}

export default function Variant({ page, onNavigate }: StudioVariantProps) {
  const { mode, setMode, resolved } = useTheme();
  return (
    <MotionConfig reducedMotion="user">
      <div className="st-s1" data-theme={resolved}>
        <Shell page={page} onNavigate={onNavigate} flush={page === 'bills'} theme={resolved} onTheme={() => setMode(resolved === 'dark' ? 'light' : 'dark')}>
          {page === 'home' ? <HomePage /> : null}
          {page === 'create' ? <CreatePage /> : null}
          {page === 'bills' ? <BillsPage /> : null}
          {page === 'me' ? <MePage theme={mode} setTheme={setMode} /> : null}
        </Shell>
      </div>
    </MotionConfig>
  );
}
