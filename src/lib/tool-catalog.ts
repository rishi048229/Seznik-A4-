/**
 * Every tool in the app, in one list: Home's sections, the search screen and "All tools" read it.
 * PDF & convert tools come from lib/convert/tools (search adds them separately).
 */
import type { AppIconName } from '@/components/app-icon';
import { LABEL_PAPER } from '@/lib/paper-features';
import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { KIDS_TOOLS, STUDY_TOOLS, type ToolDef } from '@/lib/tools/registry';

export type ToolGroup = 'Make' | 'Legal & government' | 'Study' | 'Kids' | 'Office' | 'Print & scan' | 'Personal' | 'Shop' | 'Fun';

export type CatalogTool = {
  key: string;
  label: string;
  icon: AppIconName;
  href: string;
  group: ToolGroup;
  /** Extra words for search. */
  tags?: string;
  tag?: 'New';
};

export const TOOL_GROUP_ORDER: ToolGroup[] = ['Make', 'Legal & government', 'Study', 'Kids', 'Office', 'Print & scan', 'Personal', 'Shop', 'Fun'];

export const CATALOG: CatalogTool[] = [
  // Make
  { key: 'canvas', label: 'Canvas', icon: 'color-palette', href: '/canvas', group: 'Make', tags: 'design page poster text shapes qr templates' },
  { key: 'pdf-edit', label: 'Edit & sign PDF', icon: 'docPen', href: '/pdf-tools/edit', group: 'Make', tags: 'pdf editor fill sign annotate' },
  { key: 'pdf-all', label: 'PDF & convert', icon: 'filePdf', href: '/pdf-tools', group: 'Make', tags: 'word image markdown excel merge compress unlock convert' },
  { key: 'cloud-files', label: 'Cloud files', icon: 'cloud', href: '/files', group: 'Make', tags: 'my files storage drive documents photos upload save', tag: 'New' },
  { key: 'templates', label: 'Templates', icon: 'grid', href: '/templates', group: 'Make', tags: 'ready pages formats' },
  { key: 'extract', label: 'Extract text', icon: 'extractText', href: '/extract', group: 'Make', tags: 'ocr photo to text copy' },
  { key: 'notes', label: 'Notes & QR', icon: 'notebookPen', href: '/create', group: 'Make', tags: 'note list qr code barcode text' },
  { key: 'poster', label: 'Big poster', icon: 'poster', href: '/poster', group: 'Make', tags: 'tile banner large' },

  // Legal & government
  { key: 'agreements', label: 'All legal formats', icon: 'albums', href: '/agreements', group: 'Legal & government', tags: 'agreement affidavit legal' },
  { key: 'affidavit', label: 'Affidavit', icon: 'docSign', href: '/agreements/general-affidavit', group: 'Legal & government', tags: 'court notary oath' },
  { key: 'rent-agreement', label: 'Rent agreement', icon: 'key', href: '/agreements/rent-agreement', group: 'Legal & government', tags: 'lease tenant landlord' },
  { key: 'noc', label: 'NOC', icon: 'docCheck', href: '/agreements/noc-landlord', group: 'Legal & government', tags: 'no objection certificate' },
  { key: 'vehicle', label: 'Vehicle sale', icon: 'car', href: '/agreements/vehicle-sale', group: 'Legal & government', tags: 'bike car sale deed' },
  { key: 'loan', label: 'Loan / pro-note', icon: 'cash', href: '/agreements/loan-agreement', group: 'Legal & government', tags: 'promissory' },
  { key: 'receipt', label: 'Money receipt', icon: 'docRupee', href: '/agreements/money-receipt', group: 'Legal & government', tags: 'payment' },
  { key: 'leave', label: 'Leave letter', icon: 'mail', href: '/agreements/leave-application', group: 'Legal & government', tags: 'application letter' },

  // Study
  { key: 'study', label: 'Study hub', icon: 'school', href: '/study', group: 'Study', tags: 'school exam notes' },
  { key: 'maths', label: 'Maths sheets', icon: 'calculator', href: '/study/maths', group: 'Study', tags: 'worksheet arithmetic' },
  { key: 'removeWriting', label: 'Remove handwriting', icon: 'eraser', href: '/remove-handwriting', group: 'Study', tags: 'worksheet erase answers homework rub out clean pen pencil', tag: 'New' },
  { key: 'paper', label: 'Ruled & graph paper', icon: 'reader', href: '/paper', group: 'Study', tags: 'lined grid notebook calendar' },
  { key: 'qpaper', label: 'Question paper', icon: 'docHelp', href: '/study/question-paper', group: 'Study', tags: 'exam test teacher' },
  { key: 'omr', label: 'OMR sheet', icon: 'bubbles', href: '/study/omr', group: 'Study', tags: 'answer sheet bubble' },
  { key: 'timetable', label: 'Timetable', icon: 'calendarClock', href: '/study/timetable', group: 'Study', tags: 'schedule class' },
  { key: 'flash', label: 'Flashcards', icon: 'flashcards', href: '/study/flashcards', group: 'Study', tags: 'cards revise' },
  { key: 'periodic', label: 'Periodic table', icon: 'nuclear', href: '/study/periodic', group: 'Study', tags: 'chemistry elements' },

  // Kids
  { key: 'kids', label: 'Kids corner', icon: 'happy', href: '/kids', group: 'Kids', tags: 'children play learn' },
  { key: 'trace', label: 'Tracing', icon: 'penLine', href: '/kids/abc-tracing', group: 'Kids', tags: 'abc letters handwriting' },
  { key: 'maze', label: 'Mazes', icon: 'maze', href: '/kids/maze', group: 'Kids', tags: 'puzzle' },
  { key: 'wordsearch', label: 'Word search', icon: 'search', href: '/kids/word-search', group: 'Kids', tags: 'puzzle words' },
  { key: 'colour', label: 'Colouring', icon: 'color-palette', href: '/kids/colouring', group: 'Kids', tags: 'drawing color' },
  { key: 'stickers', label: 'Stickers', icon: 'star', href: '/kids/stickers', group: 'Kids', tags: 'labels fun' },
  { key: 'chores', label: 'Reward chart', icon: 'trophy', href: '/kids/chores', group: 'Kids', tags: 'chart habit' },
  { key: 'kcert', label: 'Kids award', icon: 'medal', href: '/kids/kids-certificate', group: 'Kids', tags: 'certificate' },

  // Office
  { key: 'office', label: 'Office forms', icon: 'briefcase', href: '/office', group: 'Office', tags: 'forms letters' },
  { key: 'cert', label: 'Certificate', icon: 'ribbon', href: '/office/certificate', group: 'Office', tags: 'award merit' },
  { key: 'card', label: 'Visiting card', icon: 'visitingCard', href: '/office/visiting-card', group: 'Office', tags: 'business card' },
  { key: 'rent', label: 'Rent receipt', icon: 'rent', href: '/office/rent-receipt', group: 'Office', tags: 'hra' },
  { key: 'salary', label: 'Salary slip', icon: 'docRupee', href: '/office/salary-slip', group: 'Office', tags: 'payslip' },
  { key: 'resume', label: 'Resume', icon: 'docType', href: '/resume', group: 'Office', tags: 'cv job' },
  { key: 'map', label: 'Site plans', icon: 'map', href: '/construction', group: 'Office', tags: 'construction plan drawing' },

  // Print & scan
  { key: 'scan', label: 'Scan & sign', icon: 'scan', href: '/scan', group: 'Print & scan', tags: 'camera document pdf' },
  { key: 'whatsapp', label: 'From WhatsApp', icon: 'logo-whatsapp', href: '/share', group: 'Print & scan', tags: 'share file' },
  { key: 'web', label: 'Webpage', icon: 'globe', href: '/browser', group: 'Print & scan', tags: 'website link url' },
  { key: 'collage', label: 'Photo collage', icon: 'collage', href: '/collage', group: 'Print & scan', tags: 'photos grid' },
  { key: 'id', label: 'ID & passport photos', icon: 'idPhoto', href: '/id-photos', group: 'Print & scan', tags: 'passport photo aadhaar pan card copy' },
  { key: 'exam-photo', label: 'Exam form photo & signature', icon: 'signature', href: '/exam-photo', group: 'Print & scan', tags: 'resize photo signature kb pixels jpeg ssc upsc neet jee ibps rrb gate pan job form upload' },
  ...(LABEL_PAPER ? [{ key: 'label', label: 'Labels', icon: 'pricetag' as const, href: '/labels', group: 'Print & scan' as const, tags: 'sticker a80 sizes' }] : []),

  // Personal
  { key: 'biodata', label: 'Marriage biodata', icon: 'heartCare', href: '/biodata', group: 'Personal', tags: 'marriage profile wedding shaadi' },
  { key: 'cards', label: 'Cards & invites', icon: 'mail-open', href: '/cards', group: 'Personal', tags: 'invitation greeting wedding birthday invite' },

  // Shop
  { key: 'bills', label: 'GST bills', icon: 'receipt', href: '/bills', group: 'Shop', tags: 'invoice gst bill' },
  { key: 'shop', label: 'Shop kit', icon: 'storefront', href: '/shop', group: 'Shop', tags: 'price tags offers' },

  // Fun
  { key: 'tattoo', label: 'Tattoo studio', icon: 'tattoo', href: '/tattoos', group: 'Fun', tags: 'stencil flash temporary consent aftercare client' },
];

const inside = (tool: ToolDef): CatalogTool => ({
  key: `${tool.group}-${tool.id}`,
  label: tool.title,
  icon: tool.icon,
  href: tool.href ?? `/${tool.group}/${tool.id}`,
  group: tool.group === 'kids' ? 'Kids' : 'Study',
  tags: `${tool.hint} ${tool.keywords ?? ''}`,
});

/** What search looks through: the list above plus every tool that lives inside a hub. */
export const SEARCH_CATALOG: CatalogTool[] = (() => {
  const extra: CatalogTool[] = [
    { key: 'price-tags', label: 'Price tags', icon: 'pricetags', href: '/shop/price-tags', group: 'Shop', tags: 'mrp barcode shelf discount label' },
    { key: 'offer', label: 'Offer poster', icon: 'megaphone', href: '/shop/signs?mode=offer', group: 'Shop', tags: 'sale discount off' },
    { key: 'signs', label: 'Shop signs', icon: 'storefront', href: '/shop/signs', group: 'Shop', tags: 'open closed no credit parking hindi' },
    { key: 'upi', label: 'UPI pay standee', icon: 'qr-code', href: '/shop/upi', group: 'Shop', tags: 'qr code payment gpay phonepe paytm' },
    { key: 'calibrate', label: 'Calibrate paper', icon: 'print', href: '/calibrate', group: 'Print & scan', tags: 'calibrate calibration ruler test page true size printer' },
    ...KIDS_TOOLS.map(inside),
    ...STUDY_TOOLS.map(inside),
    ...AGREEMENT_DOCS.map((doc): CatalogTool => ({ key: `doc-${doc.id}`, label: doc.title, icon: doc.icon, href: `/agreements/${doc.id}`, group: 'Legal & government', tags: doc.hint })),
  ];
  const seen = new Set(CATALOG.map((tool) => tool.href));
  return [...CATALOG, ...extra.filter((tool) => !seen.has(tool.href) && seen.add(tool.href))];
})();

export function searchCatalog(query: string, list: CatalogTool[] = SEARCH_CATALOG): CatalogTool[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list
    .map((tool) => {
      const label = tool.label.toLowerCase();
      const hay = `${label} ${tool.group} ${tool.tags ?? ''}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return null;
      return { tool, score: label.startsWith(words[0]) ? 0 : label.includes(words[0]) ? 1 : 2 };
    })
    .filter((hit): hit is { tool: CatalogTool; score: number } => hit !== null)
    .sort((a, b) => a.score - b.score)
    .map((hit) => hit.tool);
}
