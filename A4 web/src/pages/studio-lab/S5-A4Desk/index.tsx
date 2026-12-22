import { MotionConfig } from 'motion/react';

import type { StudioVariantMeta, StudioVariantProps } from '../types';
import { Bills } from './Bills';
import { Create } from './Create';
import { Home } from './Home';
import { Me } from './Me';
import { Shell } from './shell';
import './s5.css';

export const meta: StudioVariantMeta = {
  id: 's5',
  name: 'A4 Desk',
  idea: 'Documents are real A4 sheets on a desk mat; drag one onto the printer tray to print. Tools live in a pen cup and a drawer.',
};

export default function Variant({ page, onNavigate }: StudioVariantProps) {
  return (
    <MotionConfig reducedMotion="user">
      <Shell page={page} onNavigate={onNavigate}>
        {page === 'home' ? <Home onNavigate={onNavigate} /> : null}
        {page === 'create' ? <Create onNavigate={onNavigate} /> : null}
        {page === 'bills' ? <Bills onNavigate={onNavigate} /> : null}
        {page === 'me' ? <Me onNavigate={onNavigate} /> : null}
      </Shell>
    </MotionConfig>
  );
}
