/**
 * The PDF & Convert tools, listed once for the website hub (/pdf) and the phone hub (/pdf-tools).
 * `web` / `app` say where each one exists.
 */

export type ConvertToolId =
  | 'edit'
  | 'images'
  | 'word'
  | 'markdown'
  | 'text'
  | 'sheet'
  | 'html'
  | 'pdf-images'
  | 'merge'
  | 'split'
  | 'organize'
  | 'compress'
  | 'numbers'
  | 'watermark';

export type ConvertTool = {
  id: ConvertToolId;
  title: string;
  caption: string;
  group: 'edit' | 'to-pdf' | 'from-pdf' | 'pages';
  /** File types for pickers (web accept / document picker MIME types). */
  accept: string;
  mimeTypes: string[];
  web: boolean;
  app: boolean;
  multiple?: boolean;
  /** Tag shown on the tile. */
  tag?: string;
};

export const PDF_MIME = ['application/pdf'];
export const DOCX_MIME = ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
export const SHEET_MIME = [
  'text/csv',
  'text/comma-separated-values',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.oasis.opendocument.spreadsheet',
];

export const CONVERT_TOOLS: ConvertTool[] = [
  { id: 'edit', title: 'Edit PDF', caption: 'Text, sign, draw, highlight, white-out, fill forms', group: 'edit', accept: '.pdf,application/pdf', mimeTypes: PDF_MIME, web: true, app: true, tag: 'New' },
  { id: 'images', title: 'Images to PDF', caption: 'JPG, PNG, WebP photos on A4 pages', group: 'to-pdf', accept: 'image/*', mimeTypes: ['image/*'], web: true, app: true, multiple: true },
  { id: 'word', title: 'Word to PDF', caption: '.docx letters, forms and notes', group: 'to-pdf', accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document', mimeTypes: DOCX_MIME, web: true, app: true },
  { id: 'markdown', title: 'Markdown to PDF', caption: 'Notes with headings, tables and code', group: 'to-pdf', accept: '.md,.markdown,text/markdown,text/plain', mimeTypes: ['text/markdown', 'text/plain', 'text/x-markdown', 'application/octet-stream'], web: true, app: true },
  { id: 'text', title: 'Text to PDF', caption: 'Plain .txt files or typed text', group: 'to-pdf', accept: '.txt,.log,text/plain', mimeTypes: ['text/plain'], web: true, app: true },
  { id: 'sheet', title: 'Excel / CSV to PDF', caption: 'Sheets as tidy tables that fit the page', group: 'to-pdf', accept: '.csv,.xlsx,.xls,.ods,text/csv', mimeTypes: SHEET_MIME, web: true, app: true },
  { id: 'html', title: 'HTML to PDF', caption: 'Web pages and HTML files', group: 'to-pdf', accept: '.html,.htm,text/html', mimeTypes: ['text/html'], web: true, app: true },
  { id: 'pdf-images', title: 'PDF to images', caption: 'Every page as a PNG or JPG', group: 'from-pdf', accept: '.pdf,application/pdf', mimeTypes: PDF_MIME, web: true, app: false },
  { id: 'merge', title: 'Merge PDFs', caption: 'Join files into one, in your order', group: 'pages', accept: '.pdf,application/pdf', mimeTypes: PDF_MIME, web: true, app: true, multiple: true },
  { id: 'split', title: 'Split / extract', caption: 'Pick pages or cut into parts', group: 'pages', accept: '.pdf,application/pdf', mimeTypes: PDF_MIME, web: true, app: true },
  { id: 'organize', title: 'Organise pages', caption: 'Reorder, rotate, delete, add blank', group: 'pages', accept: '.pdf,application/pdf', mimeTypes: PDF_MIME, web: true, app: true },
  { id: 'compress', title: 'Compress PDF', caption: 'Smaller file for WhatsApp and email', group: 'pages', accept: '.pdf,application/pdf', mimeTypes: PDF_MIME, web: true, app: false },
  { id: 'numbers', title: 'Page numbers', caption: '1, 2, 3… or Page 1 of 9', group: 'pages', accept: '.pdf,application/pdf', mimeTypes: PDF_MIME, web: true, app: true },
  { id: 'watermark', title: 'Watermark', caption: 'COPY, CONFIDENTIAL or your text', group: 'pages', accept: '.pdf,application/pdf', mimeTypes: PDF_MIME, web: true, app: true },
];

export const TOOL_GROUPS: { id: ConvertTool['group']; title: string; caption: string }[] = [
  { id: 'edit', title: 'Edit', caption: 'Change a PDF you already have' },
  { id: 'to-pdf', title: 'Convert to PDF', caption: 'Files in, a clean A4 PDF out' },
  { id: 'pages', title: 'Page tools', caption: 'Merge, split, organise and stamp' },
  { id: 'from-pdf', title: 'From PDF', caption: 'Take pages out as pictures' },
];

export const toolById = (id: string) => CONVERT_TOOLS.find((t) => t.id === id);
