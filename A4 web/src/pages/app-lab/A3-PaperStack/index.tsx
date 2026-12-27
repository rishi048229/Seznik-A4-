/**
 * A3 · Paper Stack. Your pages are real A4 sheets in a stack: swipe through them, flick one up into the printer
 * slot to print, pull new pages from a paper drawer. Warm off-white desk, paper texture, paper-cut icons that act
 * out their tool and change with state.
 */
import { MotionConfig } from 'motion/react';

import type { AppVariantMeta, AppVariantProps } from '../types';
import { Cabinet } from './Cabinet';
import { HomeIndicator, StatusBar } from './chrome';
import { Home } from './Home';
import { Me } from './Me';
import { Print } from './Print';
import { Tool } from './Tool';
import './a3.css';

export const meta: AppVariantMeta = {
  id: 'a3',
  name: 'Paper Stack',
  idea: 'Your pages are real A4 sheets in a stack. Swipe to browse, flick one up into the printer slot to print, pull new pages from the paper drawer.',
};

export default function PaperStack({ page, onNavigate }: AppVariantProps) {
  let screen;
  if (page === 'create') screen = <Cabinet nav={onNavigate} />;
  else if (page === 'tool') screen = <Tool nav={onNavigate} />;
  else if (page === 'print') screen = <Print nav={onNavigate} />;
  else if (page === 'me') screen = <Me nav={onNavigate} />;
  else screen = <Home nav={onNavigate} />;
  return (
    <MotionConfig reducedMotion="user">
      <div className="ap-a3">
        <StatusBar />
        {screen}
        <HomeIndicator />
      </div>
    </MotionConfig>
  );
}
