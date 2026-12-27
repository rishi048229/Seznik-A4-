/**
 * A8 · Inbox & Timeline. One chronological feed of everything: pages sent from the website or your AI, drafts,
 * scheduled and finished prints, sync. A composer at the top makes new pages; the library is searchable; print is
 * a live job queue. Dark, crisp and information-rich, with status-dot icons whose badges show state.
 */
import { MotionConfig } from 'motion/react';

import type { AppVariantMeta, AppVariantProps } from '../types';
import { HomeIndicator, StatusBar } from './chrome';
import { Feed } from './Feed';
import { Library } from './Library';
import { Me } from './Me';
import { Queue } from './Queue';
import { Tool } from './Tool';
import './page.css';
import './a8.css';

export const meta: AppVariantMeta = {
  id: 'a8',
  name: 'Inbox & Timeline',
  idea: 'A timeline of everything: pages sent from the website or your AI, drafts, prints and sync. Make new pages from the composer; print is a live queue.',
};

export default function InboxTimeline({ page, onNavigate }: AppVariantProps) {
  let screen;
  if (page === 'create') screen = <Library nav={onNavigate} />;
  else if (page === 'tool') screen = <Tool nav={onNavigate} />;
  else if (page === 'print') screen = <Queue nav={onNavigate} />;
  else if (page === 'me') screen = <Me nav={onNavigate} />;
  else screen = <Feed nav={onNavigate} />;
  return (
    <MotionConfig reducedMotion="user">
      <div className="ap-a8">
        <StatusBar />
        {screen}
        <HomeIndicator />
      </div>
    </MotionConfig>
  );
}
