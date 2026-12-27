/**
 * B4 "Workspace": like Notion, Slack and Google Drive. A compact pro top bar with a desk switcher (Legal, Study,
 * Kids, Office), search and avatar; Recent, Pinned and Inbox segments; quick actions; then a dense, tidy file list
 * with A4 thumbnails and status pills, a slim printer bar and a cloud storage meter. Built for offices and advocates.
 */
import { MotionConfig } from 'motion/react';

import { Dock } from '../shared/Dock';
import type { LabProps } from '../types';
import { CreatePage, JobsPage, MePage, TattoosPage } from './Pages';
import { Workspace } from './Workspace';
import './b4.css';

export default function WorkspaceDesign({ page, onNavigate }: LabProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="b4">
        {page === 'home' && <Workspace onNavigate={onNavigate} />}
        {page === 'create' && <CreatePage onNavigate={onNavigate} />}
        {page === 'tattoos' && <TattoosPage onNavigate={onNavigate} />}
        {page === 'jobs' && <JobsPage onNavigate={onNavigate} />}
        {page === 'me' && <MePage onNavigate={onNavigate} />}
        <Dock page={page} onNavigate={onNavigate} />
      </div>
    </MotionConfig>
  );
}
