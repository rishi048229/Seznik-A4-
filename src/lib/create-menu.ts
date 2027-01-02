import type { StoryName } from '@/components/icons/story';
import { LABEL_PAPER } from '@/lib/paper-features';

/** `web` and `app` are where it opens; `do` is an app action that opens a picker instead of a page. */
export type MakeItem = { label: string; icon: StoryName; web?: string; app?: string; do?: 'document' | 'photo'; words?: string };
export type MakeGroup = { id: string; title: string; items: MakeItem[] };

/** What the + menu offers, in the app and on the website: one short list for each kind of work. */
export const MAKE_GROUPS: readonly MakeGroup[] = [
  {
    id: 'print',
    title: 'Print',
    items: [
      { label: 'Print a file', icon: 'print', web: '/print', do: 'document', words: 'pdf docs word excel' },
      { label: 'Photo', icon: 'image', web: '/print?photo=1', do: 'photo', words: 'picture gallery' },
      { label: 'ID photos', icon: 'idPhoto', web: '/id-photos', app: '/id-photos', words: 'passport aadhaar card copy' },
      { label: 'Exam form photo', icon: 'signature', web: '/exam-photo', app: '/exam-photo', words: 'photo signature resize kb pixels ssc upsc neet jee ibps rrb gate pan job form' },
      { label: 'Scan & sign', icon: 'scan', web: '/scan', app: '/scan', words: 'camera' },
      { label: 'WhatsApp file', icon: 'chat', app: '/share', words: 'share' },
      { label: 'Collage', icon: 'collage', web: '/collage', app: '/collage', words: 'photos' },
      { label: 'Poster', icon: 'poster', web: '/poster', app: '/poster', words: 'big sheets' },
      ...(LABEL_PAPER ? [{ label: 'Labels', icon: 'label' as const, web: '/labels', app: '/labels', words: 'stickers' }] : []),
      { label: 'Site plans', icon: 'map', web: '/construction', app: '/construction', words: 'construction house map' },
      { label: 'Webpage', icon: 'globe', web: '/browser', app: '/browser', words: 'link url' },
    ],
  },
  {
    id: 'pdf',
    title: 'PDF & convert',
    items: [
      { label: 'Edit PDF', icon: 'edit', web: '/pdf/edit', app: '/pdf-tools/edit' },
      { label: 'Sign PDF', icon: 'signature', web: '/pdf/edit?tool=signature', app: '/pdf-tools/edit?tool=sign' },
      { label: 'Word to PDF', icon: 'docs', web: '/pdf/word', app: '/pdf-tools/word', words: 'docx' },
      { label: 'PDF to Word', icon: 'convert', web: '/pdf/pdf-word', app: '/pdf-tools/pdf-word', words: 'docx' },
      { label: 'Images to PDF', icon: 'images', web: '/pdf/images', app: '/pdf-tools/images', words: 'jpg png photo' },
      { label: 'Merge PDFs', icon: 'merge', web: '/pdf/merge', app: '/pdf-tools/merge', words: 'join combine' },
      { label: 'Smaller PDF', icon: 'compress', web: '/pdf/compress', app: '/pdf-tools/compress', words: 'compress size' },
      { label: 'Extract text', icon: 'extract', web: '/extract', app: '/extract', words: 'ocr' },
    ],
  },
  {
    id: 'work',
    title: 'Shop & office',
    items: [
      { label: 'GST bills', icon: 'bill', web: '/bills', app: '/bills', words: 'invoice' },
      { label: 'Price tags', icon: 'label', web: '/shop/price-tags', app: '/shop/price-tags' },
      { label: 'Shop signs', icon: 'store', web: '/shop/signs', app: '/shop/signs', words: 'board open closed' },
      { label: 'UPI QR', icon: 'qr', web: '/shop/upi', app: '/shop/upi', words: 'payment stand' },
      { label: 'Visiting card', icon: 'card', web: '/office/visiting-card', app: '/office/visiting-card', words: 'business' },
      { label: 'Rent receipt', icon: 'rent', web: '/office/rent-receipt', app: '/office/rent-receipt', words: 'hra' },
      { label: 'Salary slip', icon: 'salary', web: '/office/salary-slip', app: '/office/salary-slip', words: 'pay' },
      { label: 'Certificate', icon: 'certificate', web: '/office/certificate', app: '/office/certificate', words: 'award' },
    ],
  },
  {
    id: 'write',
    title: 'Design & write',
    items: [
      { label: 'Canvas', icon: 'canvas', web: '/canvas', app: '/canvas', words: 'design blank page' },
      { label: 'Templates', icon: 'templates', web: '/templates', app: '/templates' },
      { label: 'Agreements', icon: 'legal', web: '/agreements', app: '/agreements', words: 'rent affidavit noc letter' },
      { label: 'Resume', icon: 'user', web: '/resume', app: '/resume', words: 'cv job' },
      { label: 'Biodata', icon: 'heart', web: '/biodata', app: '/biodata', words: 'marriage' },
      { label: 'Cards & invites', icon: 'mail', web: '/cards', app: '/cards', words: 'birthday wedding puja' },
      { label: 'Notes & QR', icon: 'notebook', web: '/notes', app: '/create', words: 'text barcode' },
      { label: 'Tattoos', icon: 'tattoo', web: '/tattoos', app: '/tattoos', words: 'stencil flash' },
    ],
  },
  {
    id: 'learn',
    title: 'Study & kids',
    items: [
      { label: 'Study sheets', icon: 'study', web: '/study', app: '/study', words: 'worksheets maths' },
      { label: 'Remove handwriting', icon: 'eraser', web: '/remove-handwriting', app: '/remove-handwriting', words: 'worksheet erase answers homework rub out clean' },
      { label: 'Question paper', icon: 'clipboard', web: '/study/question-paper', app: '/study/question-paper', words: 'exam test' },
      { label: 'OMR sheet', icon: 'omr', web: '/study/omr', app: '/study/omr', words: 'bubble mcq' },
      { label: 'Timetable', icon: 'calendar', web: '/study/timetable', app: '/study/timetable', words: 'class schedule' },
      { label: 'Kids sheets', icon: 'kids', web: '/kids', app: '/kids' },
      { label: 'ABC tracing', icon: 'textIcon', web: '/kids/abc-tracing', app: '/kids/abc-tracing', words: 'alphabet letters hindi cursive' },
      { label: 'Colouring', icon: 'palette', web: '/kids/colouring', app: '/kids/colouring', words: 'photo outline' },
      { label: 'Ruled paper', icon: 'ruled', web: '/paper', app: '/paper', words: 'grid graph lines' },
    ],
  },
];
