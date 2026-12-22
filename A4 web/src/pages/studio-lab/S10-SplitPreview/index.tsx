import { MotionConfig } from 'motion/react';
import { useState } from 'react';

import type { StudioVariantMeta, StudioVariantProps } from '../types';
import { Bills } from './Bills';
import { Create } from './Create';
import { Home } from './Home';
import { Me } from './Me';
import { Shell, type PrintDoc } from './Shell';
import './s10.css';

export const meta: StudioVariantMeta = {
  id: 's10',
  name: 'Split Preview',
  idea: 'Every screen pairs the form with a large live A4 page, and a print bar with printer, copies, Print, PDF and Send to phone is always there.',
};

export default function Variant({ page, onNavigate }: StudioVariantProps) {
  const [doc, setDoc] = useState<PrintDoc>({ title: 'Tax invoice ST/26-27/148', pages: 1 });
  return (
    <MotionConfig reducedMotion="user">
      <div className="st-s10">
        <Shell page={page} onNavigate={onNavigate} doc={doc}>
          {page === 'home' ? (
            <Home onNavigate={onNavigate} setDoc={setDoc} />
          ) : page === 'create' ? (
            <Create onNavigate={onNavigate} setDoc={setDoc} />
          ) : page === 'bills' ? (
            <Bills setDoc={setDoc} />
          ) : (
            <Me setDoc={setDoc} />
          )}
        </Shell>
      </div>
    </MotionConfig>
  );
}
