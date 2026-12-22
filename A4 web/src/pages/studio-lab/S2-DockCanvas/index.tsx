import { MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';

import type { StudioVariantMeta, StudioVariantProps } from '../types';
import { BillsPage } from './Bills';
import { CreatePage } from './Create';
import { HomePage } from './Home';
import { MePage } from './Me';
import { Shell } from './Shell';
import './s2.css';

export const meta: StudioVariantMeta = {
  id: 's2',
  name: 'Dock & Canvas',
  idea: 'Almost no chrome: a floating magnifying dock, glass panels over a calm gradient workspace, and on Bills the A4 page sits centred like a canvas with the editor floating beside it.',
};

type ThemeMode = 'light' | 'dark' | 'system';

export default function Variant({ page, onNavigate }: StudioVariantProps) {
  const [mode, setMode] = useState<ThemeMode>(() => (localStorage.getItem('s2.theme') as ThemeMode) || 'light');
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => setSystemDark(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => localStorage.setItem('s2.theme', mode), [mode]);
  const resolved = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  return (
    <MotionConfig reducedMotion="user">
      <div className="st-s2" data-theme={resolved}>
        <Shell page={page} onNavigate={onNavigate} canvas={page === 'bills'}>
          {page === 'home' ? <HomePage /> : null}
          {page === 'create' ? <CreatePage /> : null}
          {page === 'bills' ? <BillsPage /> : null}
          {page === 'me' ? <MePage theme={mode} setTheme={setMode} /> : null}
        </Shell>
      </div>
    </MotionConfig>
  );
}
