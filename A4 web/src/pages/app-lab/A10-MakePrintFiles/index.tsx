/**
 * A10 "Make · Print · Files": three worlds side by side under a morphing segmented control. Swipe and the
 * whole world moves sideways. Dark, calm, a strict 4-column grid, and line icons that act out their tool.
 *   home   -> Make world          create -> Make world, every section and tool laid out
 *   print  -> Print world with the job from the tool       tool -> address affidavit      me -> account
 */
import { MotionConfig } from 'motion/react';

import type { AppVariantMeta, AppVariantProps } from '../types';
import { StatusBar } from './parts';
import { World } from './World';
import { Tool } from './Tool';
import { Me } from './Me';
import './a10.css';

export const meta: AppVariantMeta = {
  id: 'a10',
  name: 'Make · Print · Files',
  idea: 'Three modes at the top, each its own world: make a page, print anything, find your files. Swipe between them.',
};

export default function MakePrintFiles({ page, onNavigate }: AppVariantProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="ap-a10">
        <StatusBar />
        {page === 'home' && <World key="home" initial={0} onNavigate={onNavigate} />}
        {page === 'create' && <World key="create" initial={0} index onNavigate={onNavigate} />}
        {page === 'print' && <World key="print" initial={1} job onNavigate={onNavigate} />}
        {page === 'tool' && <Tool onNavigate={onNavigate} />}
        {page === 'me' && <Me onNavigate={onNavigate} />}
        <div className="a10-homebar" aria-hidden />
      </div>
    </MotionConfig>
  );
}
