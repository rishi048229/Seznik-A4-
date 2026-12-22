import { MotionConfig } from 'motion/react';

import type { StudioVariantMeta, StudioVariantProps } from '../types';
import { Bills } from './Bills';
import { Create } from './Create';
import { Home } from './Home';
import { Me } from './Me';
import { Shell } from './parts';
import './s8.css';

export const meta: StudioVariantMeta = {
  id: 's8',
  name: 'Ask First',
  idea: 'Every screen starts with “What do you want to print?”; results show tools, documents and an Assistant answer, and the Assistant sits beside the bill and edits it.',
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
