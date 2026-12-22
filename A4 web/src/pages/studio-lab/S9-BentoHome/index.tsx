import { MotionConfig } from 'motion/react';

import type { StudioVariantMeta, StudioVariantProps } from '../types';
import { Bills } from './Bills';
import { Create } from './Create';
import { Home } from './Home';
import { Me } from './Me';
import { Shell } from './Shell';
import './s9.css';

export const meta: StudioVariantMeta = {
  id: 's9',
  name: 'Bento Home',
  idea: 'A bento dashboard of live tiles: printer with a paper feed, sync, a quick bill, today’s sales, recent prints, kids, study and the assistant.',
};

export default function Variant({ page, onNavigate }: StudioVariantProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="st-s9">
        <Shell page={page} onNavigate={onNavigate}>
          {page === 'home' ? <Home onNavigate={onNavigate} /> : page === 'create' ? <Create onNavigate={onNavigate} /> : page === 'bills' ? <Bills /> : <Me />}
        </Shell>
      </div>
    </MotionConfig>
  );
}
