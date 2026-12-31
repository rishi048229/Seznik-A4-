/**
 * The PDF & Convert tools, listed once for the website hub (/pdf) and the phone hub (/pdf-tools).
 * `web` / `app` say where each one exists.
 */

export type ConvertToolId =
  // edit & sign
  | 'edit'
  | 'sign'
  | 'redact'
  | 'numbers'
  | 'watermark'
  | 'header-footer'
  | 'metadata'
  // to PDF
  | 'images'
  | 'scan'
  | 'word'
  | 'pptx'
  | 'sheet'
  | 'odt'
  | 'rtf'
  | 'epub'
  | 'markdown'
  | 'text'
  | 'html'
  | 'svg'
  // from PDF
  | 'pdf-word'
  | 'pdf-pptx'
  | 'pdf-text'
  | 'pdf-images'
  | 'extract-images'
  | 'ocr'
  // pages
  | 'merge'
  | 'split'
  | 'organize'
  | 'rotate'
  | 'delete'
  | 'crop'
  // print-ready
  | 'fit-a4'
  | 'n-up'
  | 'booklet'
  | 'grayscale'
  | 'compress'
  // fix & protect
  | 'flatten'
  | 'repair'
  | 'protect'
  | 'unlock'
  | 'compare';

export type ConvertGroup = 'edit' | 'to-pdf' | 'from-pdf' | 'pages' | 'print' | 'secure';

export type ConvertTool = {
  id: ConvertToolId;
  title: string;
  caption: string;
  group: ConvertGroup;
  /** File types for pickers (web accept / document picker MIME types). */
  accept: string;
  mimeTypes: string[];
  web: boolean;
  app: boolean;
  multiple?: boolean;
  /** Tag shown on the tile. */
  tag?: string;
  /** Extra words for the hub's search box. */
  keywords?: string;
};

export const PDF_MIME = ['application/pdf'];
export const DOCX_MIME = ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
export const PPTX_MIME = ['application/vnd.openxmlformats-officedocument.presentationml.presentation'];
export const SHEET_MIME = [
  'text/csv',
  'text/comma-separated-values',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.oasis.opendocument.spreadsheet',
];

const PDF_ACCEPT = '.pdf,application/pdf';
const pdfIn = { accept: PDF_ACCEPT, mimeTypes: PDF_MIME };

export const CONVERT_TOOLS: ConvertTool[] = [
  // Edit & sign
  { id: 'edit', title: 'Edit PDF', caption: 'Change the words, add text, sign, white-out, fill forms', group: 'edit', ...pdfIn, web: true, app: true, keywords: 'fill form type annotate' },
  { id: 'sign', title: 'Sign PDF', caption: 'Draw your signature and place it on the page', group: 'edit', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'signature esign autograph' },
  { id: 'redact', title: 'Redact PDF', caption: 'Black out private details so they are really gone', group: 'edit', ...pdfIn, web: true, app: false, tag: 'New', keywords: 'black out hide remove aadhaar pan private censor' },
  { id: 'numbers', title: 'Page numbers', caption: '1, 2, 3… or Page 1 of 9', group: 'edit', ...pdfIn, web: true, app: true, keywords: 'number pages count' },
  { id: 'watermark', title: 'Watermark', caption: 'COPY, CONFIDENTIAL or your text', group: 'edit', ...pdfIn, web: true, app: true, keywords: 'stamp copy confidential draft' },
  { id: 'header-footer', title: 'Header & footer', caption: 'Name, date and page on every page', group: 'edit', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'header footer top bottom date title' },
  { id: 'metadata', title: 'Edit PDF details', caption: 'Title, author, subject and keywords', group: 'edit', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'metadata properties title author info' },

  // Convert to PDF
  { id: 'images', title: 'Images to PDF', caption: 'JPG, PNG, WebP photos on A4 pages', group: 'to-pdf', accept: 'image/*', mimeTypes: ['image/*'], web: true, app: true, multiple: true, keywords: 'jpg jpeg png photo picture webp' },
  { id: 'scan', title: 'Scan to PDF', caption: 'Photograph paper pages into a clean PDF', group: 'to-pdf', accept: 'image/*', mimeTypes: ['image/*'], web: true, app: true, multiple: true, tag: 'New', keywords: 'camera scanner document photo' },
  { id: 'word', title: 'Word to PDF', caption: '.docx letters, forms and notes', group: 'to-pdf', accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document', mimeTypes: DOCX_MIME, web: true, app: true, keywords: 'docx doc microsoft' },
  { id: 'pptx', title: 'PowerPoint to PDF', caption: 'Slides with their text and pictures', group: 'to-pdf', accept: '.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation', mimeTypes: PPTX_MIME, web: true, app: true, tag: 'New', keywords: 'ppt pptx slides presentation powerpoint' },
  { id: 'sheet', title: 'Excel / CSV to PDF', caption: 'Your sheets as they look in Excel, on A4', group: 'to-pdf', accept: '.csv,.xlsx,.xls,.ods,text/csv', mimeTypes: SHEET_MIME, web: true, app: true, keywords: 'excel xlsx xls csv ods spreadsheet table' },
  { id: 'odt', title: 'OpenDocument to PDF', caption: 'LibreOffice and Google Docs .odt files', group: 'to-pdf', accept: '.odt,application/vnd.oasis.opendocument.text', mimeTypes: ['application/vnd.oasis.opendocument.text', 'application/octet-stream'], web: true, app: true, tag: 'New', keywords: 'odt libreoffice openoffice writer' },
  { id: 'rtf', title: 'RTF to PDF', caption: 'Rich text files from WordPad and old editors', group: 'to-pdf', accept: '.rtf,application/rtf,text/rtf', mimeTypes: ['application/rtf', 'text/rtf', 'application/octet-stream'], web: true, app: true, tag: 'New', keywords: 'rtf wordpad rich text' },
  { id: 'epub', title: 'EPUB to PDF', caption: 'E-books as A4 pages to print and read', group: 'to-pdf', accept: '.epub,application/epub+zip', mimeTypes: ['application/epub+zip', 'application/octet-stream'], web: true, app: true, tag: 'New', keywords: 'ebook book epub' },
  { id: 'markdown', title: 'Markdown to PDF', caption: 'Notes with headings, tables and code', group: 'to-pdf', accept: '.md,.markdown,text/markdown,text/plain', mimeTypes: ['text/markdown', 'text/plain', 'text/x-markdown', 'application/octet-stream'], web: true, app: true, keywords: 'md notes' },
  { id: 'text', title: 'Text to PDF', caption: 'Plain .txt files or typed text', group: 'to-pdf', accept: '.txt,.log,text/plain', mimeTypes: ['text/plain'], web: true, app: true, keywords: 'txt plain notepad' },
  { id: 'html', title: 'HTML to PDF', caption: 'Web pages and HTML files', group: 'to-pdf', accept: '.html,.htm,text/html', mimeTypes: ['text/html'], web: true, app: true, keywords: 'web page htm' },
  { id: 'svg', title: 'SVG to PDF', caption: 'Logos, diagrams and drawings on A4', group: 'to-pdf', accept: '.svg,image/svg+xml', mimeTypes: ['image/svg+xml', 'application/octet-stream'], web: true, app: true, tag: 'New', keywords: 'svg vector logo drawing' },

  // From PDF
  { id: 'pdf-word', title: 'PDF to Word', caption: 'Editable .docx with headings, lists and tables', group: 'from-pdf', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'docx word editable convert' },
  { id: 'pdf-pptx', title: 'PDF to PowerPoint', caption: 'Every page as a slide', group: 'from-pdf', ...pdfIn, web: true, app: false, tag: 'New', keywords: 'pptx ppt slides presentation' },
  { id: 'pdf-text', title: 'PDF to text', caption: 'All the words as a .txt file', group: 'from-pdf', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'txt text copy extract words' },
  { id: 'pdf-images', title: 'PDF to images', caption: 'Every page as a PNG or JPG', group: 'from-pdf', ...pdfIn, web: true, app: false, keywords: 'jpg png picture page image' },
  { id: 'extract-images', title: 'Extract images', caption: 'Photos stored inside a PDF, at full size', group: 'from-pdf', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'pictures photos images save get' },
  { id: 'ocr', title: 'OCR PDF', caption: 'Make scanned pages searchable and copyable', group: 'from-pdf', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'ocr scan searchable recognise text hindi' },

  // Pages
  { id: 'merge', title: 'Merge PDFs', caption: 'Join files into one, in your order', group: 'pages', ...pdfIn, web: true, app: true, multiple: true, keywords: 'join combine' },
  { id: 'split', title: 'Split / extract', caption: 'Pick pages or cut into parts', group: 'pages', ...pdfIn, web: true, app: true, keywords: 'cut separate extract pages' },
  { id: 'organize', title: 'Organise pages', caption: 'Reorder, rotate, delete, add blank', group: 'pages', ...pdfIn, web: true, app: true, keywords: 'reorder sort arrange move' },
  { id: 'rotate', title: 'Rotate PDF', caption: 'Turn all pages or just the sideways ones', group: 'pages', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'turn rotate landscape portrait' },
  { id: 'delete', title: 'Delete pages', caption: 'Remove blank or unwanted pages', group: 'pages', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'remove delete pages' },
  { id: 'crop', title: 'Crop PDF', caption: 'Trim margins and white borders', group: 'pages', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'trim margin border cut' },

  // Print-ready
  { id: 'fit-a4', title: 'Resize to A4', caption: 'Letter, Legal and odd sizes fitted onto A4', group: 'print', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'a4 resize scale letter legal fit page size' },
  { id: 'n-up', title: '2 or 4 pages per sheet', caption: 'Save paper: several pages on one A4', group: 'print', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'n-up nup multiple pages per sheet handout save paper' },
  { id: 'booklet', title: 'Booklet', caption: 'Fold-in-half A5 booklet on A4 sheets', group: 'print', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'booklet fold a5 imposition' },
  { id: 'grayscale', title: 'Darken for thermal', caption: 'Black and white, bolder text, faint scans fixed', group: 'print', ...pdfIn, web: true, app: false, tag: 'New', keywords: 'grayscale black white darken thermal bold contrast' },
  { id: 'compress', title: 'Compress PDF', caption: 'Smaller file for WhatsApp and email', group: 'print', ...pdfIn, web: true, app: false, keywords: 'reduce size smaller shrink' },

  // Fix & protect
  { id: 'protect', title: 'Protect PDF', caption: 'Add a password to open the file', group: 'secure', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'password lock encrypt secure aadhaar salary slip' },
  { id: 'unlock', title: 'Unlock PDF', caption: 'Remove a password you know', group: 'secure', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'password remove decrypt unlock bank statement aadhaar e-aadhaar salary slip' },
  { id: 'flatten', title: 'Flatten PDF', caption: 'Lock filled forms so they print as typed', group: 'secure', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'flatten form fields lock' },
  { id: 'repair', title: 'Repair PDF', caption: 'Fix files that will not open or print', group: 'secure', ...pdfIn, web: true, app: true, tag: 'New', keywords: 'repair fix broken damaged corrupt' },
  { id: 'compare', title: 'Compare PDFs', caption: 'See what changed between two versions', group: 'secure', ...pdfIn, web: true, app: false, multiple: true, tag: 'New', keywords: 'compare diff difference changes versions' },
];

export const TOOL_GROUPS: { id: ConvertGroup; title: string; caption: string }[] = [
  { id: 'edit', title: 'Edit & sign', caption: 'Change a PDF you already have' },
  { id: 'to-pdf', title: 'Convert to PDF', caption: 'Files in, a clean A4 PDF out' },
  { id: 'from-pdf', title: 'Convert from PDF', caption: 'Word, slides, text and pictures out of a PDF' },
  { id: 'pages', title: 'Pages', caption: 'Merge, split, turn, delete and crop' },
  { id: 'print', title: 'Print-ready A4', caption: 'Made for your Seznik A4 printer' },
  { id: 'secure', title: 'Fix & protect', caption: 'Passwords, forms, broken files and changes' },
];

/** "Turn my … into": what a person has in hand, and the tools that take it. `sample` picks the file icon. */
export type ConvertSource = { id: string; label: string; sample: string; ext: string[]; tools: ConvertToolId[] };
export const CONVERT_SOURCES: ConvertSource[] = [
  { id: 'pdf', label: 'PDF', sample: 'a.pdf', ext: ['pdf'], tools: ['pdf-word', 'pdf-images', 'pdf-pptx', 'pdf-text', 'extract-images', 'ocr'] },
  { id: 'word', label: 'Word', sample: 'a.docx', ext: ['docx', 'doc', 'odt', 'rtf'], tools: ['word', 'odt', 'rtf'] },
  { id: 'excel', label: 'Excel', sample: 'a.xlsx', ext: ['xlsx', 'xls', 'csv', 'ods'], tools: ['sheet'] },
  { id: 'slides', label: 'PowerPoint', sample: 'a.pptx', ext: ['pptx', 'ppt'], tools: ['pptx'] },
  { id: 'photo', label: 'Photo', sample: 'a.jpg', ext: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'svg'], tools: ['images', 'scan', 'svg'] },
  { id: 'text', label: 'Text', sample: 'a.txt', ext: ['txt', 'log', 'md', 'markdown'], tools: ['text', 'markdown'] },
  { id: 'web', label: 'Web page', sample: 'a.html', ext: ['html', 'htm'], tools: ['html'] },
  { id: 'book', label: 'E-book', sample: 'a.epub', ext: ['epub'], tools: ['epub'] },
];

export const toolById = (id: string) => CONVERT_TOOLS.find((t) => t.id === id);

/** Search across title, caption and keywords; every word must match somewhere. */
export function searchTools(tools: ConvertTool[], query: string): ConvertTool[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return tools;
  return tools
    .map((tool) => {
      const title = tool.title.toLowerCase();
      const hay = `${title} ${tool.caption} ${tool.keywords ?? ''} ${tool.id}`.toLowerCase();
      if (!words.every((word) => hay.includes(word))) return null;
      return { tool, score: title.startsWith(words[0]) ? 0 : title.includes(words[0]) ? 1 : 2 };
    })
    .filter((hit): hit is { tool: ConvertTool; score: number } => hit !== null)
    .sort((a, b) => a.score - b.score)
    .map((hit) => hit.tool);
}
