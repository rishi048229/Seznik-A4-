import { MotionConfig } from 'motion/react';
import { useState } from 'react';

import type { StudioVariantMeta, StudioVariantProps } from '../types';
import { Bills } from './Bills';
import { Create } from './Create';
import { Home } from './Home';
import { Me } from './Me';
import { Shell } from './shell';
import './s6.css';

export const meta: StudioVariantMeta = {
  id: 's6',
  name: 'Dark Pro',
  idea: 'A calm charcoal editor: tool rail, A4 canvas in the middle and an inspector for customer, items, GST and print settings.',
};

export default function Variant({ page, onNavigate }: StudioVariantProps) {
  const [crumb, setCrumb] = useState<string | undefined>();
  return (
    <MotionConfig reducedMotion="user">
      <Shell page={page} onNavigate={onNavigate} crumb={page === 'bills' ? crumb : undefined}>
        {page === 'home' ? <Home onNavigate={onNavigate} /> : null}
        {page === 'create' ? <Create onNavigate={onNavigate} /> : null}
        {page === 'bills' ? <Bills onNavigate={onNavigate} onCrumb={setCrumb} /> : null}
        {page === 'me' ? <Me onNavigate={onNavigate} /> : null}
      </Shell>
    </MotionConfig>
  );
}
