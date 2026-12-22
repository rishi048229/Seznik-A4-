import { MotionConfig } from 'motion/react';

import type { StudioVariantMeta, StudioVariantProps } from '../types';
import { Bills } from './Bills';
import { Create } from './Create';
import { Home } from './Home';
import { Me } from './Me';
import { Shell } from './parts';
import './s7.css';

export const meta: StudioVariantMeta = {
  id: 's7',
  name: 'Big Touch',
  idea: 'Large friendly cards, Hindi alongside English, a bottom tab bar everywhere, bottom sheets and a 3-step bill with a big live total.',
};

export default function Variant({ page, onNavigate }: StudioVariantProps) {
  return (
    <MotionConfig reducedMotion="user">
      <Shell page={page} onNavigate={onNavigate}>
        {page === 'home' ? <Home /> : page === 'create' ? <Create /> : page === 'bills' ? <Bills /> : <Me />}
      </Shell>
    </MotionConfig>
  );
}
