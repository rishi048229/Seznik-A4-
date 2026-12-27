/**
 * B4 content: the four desks (Legal, Study, Kids, Office), each with its own files, so switching desks changes
 * the list like switching a workspace in Notion or Slack. Built from shared/data so designs compare fairly.
 */
import { SPACES, TEMPLATES } from '../shared/data';
import type { PageKind } from '../shared/parts';

export type DeskId = 'legal' | 'study' | 'kids' | 'office';
export type FileStatus = 'synced' | 'printing' | 'draft' | 'failed' | 'inbox';
export type Group = 'Today' | 'Yesterday' | 'This week';

export interface DeskFile {
  id: string;
  title: string;
  kind: PageKind;
  group: Group;
  when: string;
  pages: number;
  status: FileStatus;
  pinned?: boolean;
  from?: string;
}

export interface Desk {
  id: DeskId;
  name: string;
  full: string;
  letter: string;
  color: string;
  templates: number;
  files: DeskFile[];
}

const space = (id: string) => SPACES.find((s) => s.id === id)!;

export const DESKS: Record<DeskId, Desk> = {
  legal: {
    id: 'legal',
    name: 'Legal desk',
    full: space('legal').label,
    letter: 'L',
    color: space('legal').color,
    templates: space('legal').count,
    files: [
      { id: 'l1', title: 'Affidavit, name change', kind: 'affidavit', group: 'Today', when: '12 min ago', pages: 2, status: 'printing', pinned: true },
      { id: 'l2', title: 'Rent agreement, 11 months', kind: 'affidavit', group: 'Today', when: '10:12', pages: 3, status: 'inbox', from: 'Website' },
      { id: 'l3', title: 'Notice to tenant', kind: 'notice', group: 'Yesterday', when: '18:40', pages: 1, status: 'synced', pinned: true },
      { id: 'l4', title: 'Vakalatnama, Sharma v. State', kind: 'letter', group: 'Yesterday', when: '11:05', pages: 1, status: 'draft' },
      { id: 'l5', title: 'Bail application, draft 2', kind: 'pdf', group: 'This week', when: 'Tue', pages: 4, status: 'synced' },
      { id: 'l6', title: 'RTI application, ward office', kind: 'letter', group: 'This week', when: 'Mon', pages: 1, status: 'synced', pinned: true },
    ],
  },
  study: {
    id: 'study',
    name: 'Study desk',
    full: space('study').label,
    letter: 'S',
    color: space('study').color,
    templates: space('study').count,
    files: [
      { id: 's1', title: 'Class 7 maths worksheet', kind: 'worksheet', group: 'Today', when: '09:40', pages: 2, status: 'inbox', from: 'Claude' },
      { id: 's2', title: 'Worksheet: fractions', kind: 'worksheet', group: 'Today', when: '08:15', pages: 4, status: 'synced', pinned: true },
      { id: 's3', title: 'Science notes, chapter 4', kind: 'pdf', group: 'Yesterday', when: '20:10', pages: 6, status: 'synced' },
      { id: 's4', title: 'Unit test, question paper', kind: 'notice', group: 'This week', when: 'Wed', pages: 2, status: 'draft' },
      { id: 's5', title: 'Term 2 timetable', kind: 'labels', group: 'This week', when: 'Mon', pages: 1, status: 'synced', pinned: true },
    ],
  },
  kids: {
    id: 'kids',
    name: 'Kids desk',
    full: space('kids').label,
    letter: 'K',
    color: space('kids').color,
    templates: space('kids').count,
    files: [
      { id: 'k1', title: 'Animal colouring pack', kind: 'colouring', group: 'Today', when: '08:50', pages: 5, status: 'synced', pinned: true },
      { id: 'k2', title: 'Tracing letters A to E', kind: 'worksheet', group: 'Yesterday', when: '17:30', pages: 3, status: 'synced' },
      { id: 'k3', title: 'Fruit flash cards', kind: 'photo', group: 'This week', when: 'Thu', pages: 2, status: 'draft' },
      { id: 'k4', title: 'Story: the clever crow', kind: 'letter', group: 'This week', when: 'Mon', pages: 4, status: 'synced' },
    ],
  },
  office: {
    id: 'office',
    name: 'Office desk',
    full: space('office').label,
    letter: 'O',
    color: space('office').color,
    templates: space('office').count,
    files: [
      { id: 'o1', title: 'CV, Ananya Rao', kind: 'resume', group: 'Today', when: '11:20', pages: 1, status: 'draft', pinned: true },
      { id: 'o2', title: 'Merit certificate, batch 4', kind: 'certificate', group: 'Yesterday', when: '16:00', pages: 12, status: 'synced' },
      { id: 'o3', title: 'Shop labels 50 × 30', kind: 'labels', group: 'This week', when: 'Mon', pages: 1, status: 'failed' },
      { id: 'o4', title: 'Leave letter, December', kind: 'letter', group: 'This week', when: 'Mon', pages: 1, status: 'synced' },
    ],
  },
};

export const DESK_ORDER: DeskId[] = ['legal', 'study', 'kids', 'office'];
export const GROUPS: Group[] = ['Today', 'Yesterday', 'This week'];

export const DESK_SPACE: Record<DeskId, string> = { legal: 'Legal', study: 'Study', kids: 'Kids', office: 'Office' };

type Tpl = (typeof TEMPLATES)[number];

/** Extra desk-specific templates so every desk shows its own (shared TEMPLATES has only six). */
const EXTRA: Record<DeskId, Tpl[]> = {
  legal: [
    { id: 'x1', title: 'Rent agreement', space: 'Legal', kind: 'affidavit' },
    { id: 'x2', title: 'Power of attorney', space: 'Legal', kind: 'letter', premium: true },
    { id: 'x3', title: 'RTI application', space: 'Legal', kind: 'letter' },
  ],
  study: [
    { id: 'x4', title: 'Unit test paper', space: 'Study', kind: 'notice', premium: true },
    { id: 'x5', title: 'Weekly timetable', space: 'Study', kind: 'labels' },
    { id: 'x6', title: 'Lined notes', space: 'Study', kind: 'pdf' },
  ],
  kids: [
    { id: 'x7', title: 'Tracing letters', space: 'Kids', kind: 'worksheet' },
    { id: 'x8', title: 'Flash cards', space: 'Kids', kind: 'photo', premium: true },
    { id: 'x9', title: 'Story sheet', space: 'Kids', kind: 'letter' },
  ],
  office: [
    { id: 'x10', title: 'Leave letter', space: 'Office', kind: 'letter' },
    { id: 'x11', title: 'ID cards, 8 up', space: 'Office', kind: 'labels', premium: true },
  ],
};

export const deskTemplates = (id: DeskId): Tpl[] => [...TEMPLATES.filter((t) => t.space === DESK_SPACE[id]), ...EXTRA[id]];

/** Cloud storage split, like a drive's storage bar. Sums to CLOUD.usedMb (38). */
export const STORAGE = [
  { label: 'Documents', mb: 24, color: '#0B7A3B' },
  { label: 'Scans', mb: 9, color: '#56C98A' },
  { label: 'Templates', mb: 5, color: '#FFB7A4' },
];
