/**
 * A2 "Ask & Make": the home screen is one big box, "What do you want to print?". Typing (or tapping a
 * suggestion) shows animated intent cards that open the right tool already filled. The library is organised
 * by what people want to do ("Prove something", "Agree on something", "Convert a file"), not by file type.
 * Light theme, rounded friendly duotone icons that act out their tool and change with state.
 */
import { MotionConfig } from 'motion/react';
import { useState } from 'react';

import type { AppVariantMeta, AppVariantProps } from '../types';
import { HomeBar, StatusBar, TabBar } from './chrome';
import { Home } from './Home';
import type { PrinterState } from './icons';
import { Library } from './Library';
import { Me } from './Me';
import { Print } from './Print';
import { Tool } from './Tool';
import './a2.css';

export const meta: AppVariantMeta = {
  id: 'a2',
  name: 'Ask & Make',
  idea: 'Home is one box: “What do you want to print?”. Type or tap a suggestion and animated cards open the right tool, already filled. The library is sorted by what you want to do.',
};

export default function AskMake({ page, onNavigate }: AppVariantProps) {
  const [printer, setPrinter] = useState<PrinterState>('ready');
  const full = page === 'tool';
  return (
    <MotionConfig reducedMotion="user">
      <div className={`ap-a2 a2-p-${page}`}>
        <StatusBar />
        <main className="a2-body">
          {page === 'home' ? <Home onNavigate={onNavigate} /> : null}
          {page === 'create' ? <Library onNavigate={onNavigate} /> : null}
          {page === 'tool' ? <Tool onNavigate={onNavigate} /> : null}
          {page === 'print' ? <Print onNavigate={onNavigate} onPrinter={setPrinter} /> : null}
          {page === 'me' ? <Me onNavigate={onNavigate} /> : null}
        </main>
        {full ? null : <TabBar page={page} onNavigate={onNavigate} printer={printer} />}
        <HomeBar />
      </div>
    </MotionConfig>
  );
}
