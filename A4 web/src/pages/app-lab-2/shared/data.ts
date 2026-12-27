/**
 * Realistic sample content for round-2 designs (same everywhere so designs compare fairly).
 * Audience: government offices, advocates, police, students, kids and teachers, sometimes shopkeepers.
 * Bills are NOT the headline. Most used: Canvas, PDF editor, converters, templates.
 */
import type { GlyphName } from './glyphs';
import type { PageKind, PrinterModel } from './parts';

export const USER = { first: 'Ananya', full: 'Ananya Rao', initials: 'AR', plan: 'Free' as 'Free' | 'Plus', role: 'Advocate' };

export const PRINTER = {
  connected: true,
  model: 'lite' as PrinterModel,
  name: 'A4 Lite',
  btName: 'Seznik_A4lite_2041',
  battery: 78,
  paper: 'Thermal A4 roll',
  sheetsLeft: 46,
};

export const CLOUD = { synced: true, usedMb: 38, totalMb: 200, lastSync: '2 min ago' };

/** Pages waiting in the print inbox (sent from the website or a connected AI). */
export const INBOX = [
  { id: 'i1', title: 'Rent agreement, 3 pages', from: 'Website', when: '10:12', kind: 'affidavit' as PageKind },
  { id: 'i2', title: 'Class 7 maths worksheet', from: 'Claude', when: '09:40', kind: 'worksheet' as PageKind },
];

export const RECENTS: { id: string; title: string; meta: string; kind: PageKind; tool: string }[] = [
  { id: 'r1', title: 'Affidavit, name change', meta: 'Edited 12 min ago · 2 pages', kind: 'affidavit', tool: 'Legal' },
  { id: 'r2', title: 'Notice to tenant', meta: 'Yesterday · 1 page', kind: 'notice', tool: 'Legal' },
  { id: 'r3', title: 'Worksheet: fractions', meta: 'Mon · 4 pages', kind: 'worksheet', tool: 'Study' },
  { id: 'r4', title: 'CV, Ananya Rao', meta: 'Last week · 1 page', kind: 'resume', tool: 'Office' },
];

/** The tools people use most, in order. */
export const TOP_TOOLS: { id: string; label: string; hint: string; icon: GlyphName; tint: string }[] = [
  { id: 'canvas', label: 'Canvas', hint: 'Design any page', icon: 'layers', tint: '#D9F1E3' },
  { id: 'pdf', label: 'PDF editor', hint: 'Edit, sign, fill', icon: 'document', tint: '#E4ECFF' },
  { id: 'convert', label: 'Convert', hint: 'Word, image, MD → PDF', icon: 'upload', tint: '#FFE2D9' },
  { id: 'scan', label: 'Scan', hint: 'Paper to clean PDF', icon: 'scan', tint: '#FFF2C6' },
  { id: 'templates', label: 'Templates', hint: '300+ ready pages', icon: 'grid', tint: '#EDE4FF' },
  { id: 'labels', label: 'Labels', hint: 'A80 label sizes', icon: 'label', tint: '#E1F5F2' },
  { id: 'photo', label: 'Photos', hint: 'ID photos, collage', icon: 'photo', tint: '#FDE7F1' },
  { id: 'text', label: 'Extract text', hint: 'OCR from photos', icon: 'text', tint: '#ECF0EE' },
];

/** Sections of the app (spaces). */
export const SPACES: { id: string; label: string; blurb: string; count: number; kind: PageKind; color: string }[] = [
  { id: 'legal', label: 'Legal & government', blurb: 'Affidavits, notices, agreements, applications', count: 64, kind: 'affidavit', color: '#0B7A3B' },
  { id: 'study', label: 'Study', blurb: 'Worksheets, notes, timetables, question papers', count: 82, kind: 'worksheet', color: '#3D6BE0' },
  { id: 'kids', label: 'Kids', blurb: 'Colouring, tracing, flash cards, stories', count: 58, kind: 'colouring', color: '#E2683C' },
  { id: 'office', label: 'Office', blurb: 'Letters, CVs, certificates, ID cards', count: 47, kind: 'letter', color: '#6B4FD8' },
];

export const CONVERTERS = ['Word → PDF', 'Image → PDF', 'Markdown → PDF', 'Excel → PDF', 'PDF → Image', 'Merge PDF', 'Compress', 'Unlock PDF'];

export const TEMPLATES: { id: string; title: string; space: string; kind: PageKind; premium?: boolean }[] = [
  { id: 't1', title: 'General affidavit', space: 'Legal', kind: 'affidavit' },
  { id: 't2', title: 'Legal notice', space: 'Legal', kind: 'notice', premium: true },
  { id: 't3', title: 'Merit certificate', space: 'Office', kind: 'certificate', premium: true },
  { id: 't4', title: 'Fractions worksheet', space: 'Study', kind: 'worksheet' },
  { id: 't5', title: 'Modern CV', space: 'Office', kind: 'resume', premium: true },
  { id: 't6', title: 'Animal colouring', space: 'Kids', kind: 'colouring' },
];

export const TATTOOS: { id: string; title: string; style: string; kind: PageKind }[] = [
  { id: 'k1', title: 'Lotus line', style: 'Fine line', kind: 'stencil' },
  { id: 'k2', title: 'Mandala sun', style: 'Mandala', kind: 'stencil' },
  { id: 'k3', title: 'Script name', style: 'Lettering', kind: 'stencil' },
  { id: 'k4', title: 'Feather', style: 'Fine line', kind: 'stencil' },
];

export const JOBS: { id: string; title: string; status: 'printing' | 'done' | 'failed' | 'draft' | 'inbox'; when: string; pages: number; kind: PageKind; from?: string }[] = [
  { id: 'j1', title: 'Rent agreement', status: 'inbox', when: '10:12', pages: 3, kind: 'affidavit', from: 'Website' },
  { id: 'j2', title: 'Class 7 worksheet', status: 'inbox', when: '09:40', pages: 2, kind: 'worksheet', from: 'Claude' },
  { id: 'j3', title: 'Affidavit, name change', status: 'printing', when: 'Now', pages: 2, kind: 'affidavit' },
  { id: 'j4', title: 'Notice to tenant', status: 'done', when: 'Yesterday', pages: 1, kind: 'notice' },
  { id: 'j5', title: 'CV, Ananya Rao', status: 'draft', when: 'Last week', pages: 1, kind: 'resume' },
  { id: 'j6', title: 'Shop labels 50 × 30', status: 'failed', when: 'Mon', pages: 1, kind: 'labels' },
];

/** What the round + button offers. */
export const CREATE_ACTIONS: { id: string; label: string; hint: string; icon: GlyphName }[] = [
  { id: 'blank', label: 'Blank A4 canvas', hint: 'Text, shapes, photos, QR', icon: 'layers' },
  { id: 'template', label: 'From a template', hint: '300+ pages', icon: 'grid' },
  { id: 'pdf', label: 'Open a PDF', hint: 'Edit, sign, print', icon: 'document' },
  { id: 'scan', label: 'Scan paper', hint: 'Camera to PDF', icon: 'scan' },
  { id: 'photo', label: 'Print photos', hint: 'Fit to A4', icon: 'photo' },
  { id: 'convert', label: 'Convert a file', hint: 'Word, image, MD', icon: 'upload' },
];

/** Thermal paper reminder shown with government / legal pages. */
export const THERMAL_NOTE = 'Thermal paper can fade over time. For records you must keep, use Seznik long-life paper.';
