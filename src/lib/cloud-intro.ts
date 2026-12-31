import type { CloudFile, FileKind } from '@/lib/cloud-files';

/** What the Free plan sees in Cloud files: the real folders, locked, with example files. Shared by phone and website. */
const EXAMPLES: Record<FileKind, string[]> = {
  photo: ['Shop front.jpg', 'Family.jpg'],
  pdf: ['Notice.pdf', 'Fee receipt.pdf', 'Form 16.pdf'],
  word: ['Letter.docx', 'Application.docx'],
  excel: ['Accounts.xlsx', 'Attendance.xlsx'],
  slides: ['Science class.pptx', 'Meeting.pptx'],
  other: ['Notes.txt', 'Address list.csv'],
};
export const EXAMPLE_FILES = Object.fromEntries(
  Object.entries(EXAMPLES).map(([kind, names]) => [kind, names.map((name): CloudFile => ({ id: `example-${name}`, name, type: '', size: 0, addedAt: 0, updatedAt: 0, ref: '' }))]),
) as Record<FileKind, CloudFile[]>;

/** How long a tapped folder shows its papers before it closes again. */
export const PEEK_MS = 1500;
/** The padlock, on a 24 grid. The shackle drops into the body. */
export const PADLOCK = { shackle: 'M7.6 11.5V7.9a4.4 4.4 0 0 1 8.8 0v3.6', lift: 3.4 } as const;
