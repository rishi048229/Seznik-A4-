/**
 * Every tool in the app, in one list: Home's sections, the search screen and "All tools" read it.
 * PDF & convert tools come from lib/convert/tools (search adds them separately).
 */
import type { AppIconName } from '@/components/app-icon';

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
  { key: 'pdf-edit', label: 'Edit & sign PDF', icon: 'create', href: '/pdf-tools/edit', group: 'Make', tags: 'pdf editor fill sign annotate' },
  { key: 'pdf-all', label: 'PDF & convert', icon: 'document-text', href: '/pdf-tools', group: 'Make', tags: 'word image markdown excel merge compress unlock convert' },
  { key: 'templates', label: 'Templates', icon: 'grid', href: '/templates', group: 'Make', tags: 'ready pages formats' },
  { key: 'extract', label: 'Extract text', icon: 'text', href: '/extract', group: 'Make', tags: 'ocr photo to text copy' },
  { key: 'notes', label: 'Notes & QR', icon: 'qr-code', href: '/create', group: 'Make', tags: 'note list qr code text' },
  { key: 'poster', label: 'Big poster', icon: 'expand', href: '/poster', group: 'Make', tags: 'tile banner large' },

  // Legal & government
  { key: 'agreements', label: 'All legal formats', icon: 'albums', href: '/agreements', group: 'Legal & government', tags: 'agreement affidavit legal' },
  { key: 'affidavit', label: 'Affidavit', icon: 'document-lock', href: '/agreements/general-affidavit', group: 'Legal & government', tags: 'court notary oath' },
  { key: 'rent-agreement', label: 'Rent agreement', icon: 'key', href: '/agreements/rent-agreement', group: 'Legal & government', tags: 'lease tenant landlord' },
  { key: 'noc', label: 'NOC', icon: 'checkmark-done', href: '/agreements/noc-landlord', group: 'Legal & government', tags: 'no objection certificate' },
  { key: 'vehicle', label: 'Vehicle sale', icon: 'car', href: '/agreements/vehicle-sale', group: 'Legal & government', tags: 'bike car sale deed' },
  { key: 'loan', label: 'Loan / pro-note', icon: 'cash', href: '/agreements/loan-agreement', group: 'Legal & government', tags: 'promissory' },
  { key: 'receipt', label: 'Money receipt', icon: 'wallet', href: '/agreements/money-receipt', group: 'Legal & government', tags: 'payment' },
  { key: 'leave', label: 'Leave letter', icon: 'mail', href: '/agreements/leave-application', group: 'Legal & government', tags: 'application letter' },

  // Study
  { key: 'study', label: 'Study hub', icon: 'school', href: '/study', group: 'Study', tags: 'school exam notes' },
  { key: 'maths', label: 'Maths sheets', icon: 'calculator', href: '/study/maths', group: 'Study', tags: 'worksheet arithmetic' },
  { key: 'paper', label: 'Ruled & graph paper', icon: 'reader', href: '/paper', group: 'Study', tags: 'lined grid notebook' },
  { key: 'qpaper', label: 'Question paper', icon: 'help-circle', href: '/study/question-paper', group: 'Study', tags: 'exam test teacher' },
  { key: 'omr', label: 'OMR sheet', icon: 'radio-button-on', href: '/study/omr', group: 'Study', tags: 'answer sheet bubble' },
  { key: 'timetable', label: 'Timetable', icon: 'time', href: '/study/timetable', group: 'Study', tags: 'schedule class' },
  { key: 'flash', label: 'Flashcards', icon: 'copy', href: '/study/flashcards', group: 'Study', tags: 'cards revise' },
  { key: 'periodic', label: 'Periodic table', icon: 'nuclear', href: '/study/periodic', group: 'Study', tags: 'chemistry elements' },

  // Kids
  { key: 'kids', label: 'Kids corner', icon: 'happy', href: '/kids', group: 'Kids', tags: 'children play learn' },
  { key: 'trace', label: 'Tracing', icon: 'pencil', href: '/kids/abc-tracing', group: 'Kids', tags: 'abc letters handwriting' },
  { key: 'maze', label: 'Mazes', icon: 'navigate', href: '/kids/maze', group: 'Kids', tags: 'puzzle' },
  { key: 'wordsearch', label: 'Word search', icon: 'search', href: '/kids/word-search', group: 'Kids', tags: 'puzzle words' },
  { key: 'colour', label: 'Colouring', icon: 'color-palette', href: '/kids/colouring', group: 'Kids', tags: 'drawing color' },
  { key: 'stickers', label: 'Stickers', icon: 'star', href: '/kids/stickers', group: 'Kids', tags: 'labels fun' },
  { key: 'chores', label: 'Reward chart', icon: 'trophy', href: '/kids/chores', group: 'Kids', tags: 'chart habit' },
  { key: 'kcert', label: 'Kids award', icon: 'medal', href: '/kids/kids-certificate', group: 'Kids', tags: 'certificate' },

  // Office
  { key: 'office', label: 'Office forms', icon: 'briefcase', href: '/office', group: 'Office', tags: 'forms letters' },
  { key: 'cert', label: 'Certificate', icon: 'ribbon', href: '/office/certificate', group: 'Office', tags: 'award merit' },
  { key: 'card', label: 'Visiting card', icon: 'card', href: '/office/visiting-card', group: 'Office', tags: 'business card' },
  { key: 'rent', label: 'Rent receipt', icon: 'home', href: '/office/rent-receipt', group: 'Office', tags: 'hra' },
  { key: 'salary', label: 'Salary slip', icon: 'wallet', href: '/office/salary-slip', group: 'Office', tags: 'payslip' },
  { key: 'resume', label: 'Resume', icon: 'person', href: '/resume', group: 'Office', tags: 'cv job' },
  { key: 'map', label: 'Site plans', icon: 'map', href: '/construction', group: 'Office', tags: 'construction plan drawing' },

  // Print & scan
  { key: 'scan', label: 'Scan & sign', icon: 'scan', href: '/scan', group: 'Print & scan', tags: 'camera document pdf' },
  { key: 'whatsapp', label: 'From WhatsApp', icon: 'logo-whatsapp', href: '/share', group: 'Print & scan', tags: 'share file' },
  { key: 'web', label: 'Webpage', icon: 'globe', href: '/browser', group: 'Print & scan', tags: 'website link url' },
  { key: 'collage', label: 'Photo collage', icon: 'albums', href: '/collage', group: 'Print & scan', tags: 'photos grid' },
  { key: 'id', label: 'ID & passport photos', icon: 'id-card', href: '/id-photos', group: 'Print & scan', tags: 'passport photo' },
  { key: 'label', label: 'Labels', icon: 'pricetag', href: '/labels', group: 'Print & scan', tags: 'sticker a80 sizes' },
  { key: 'ai', label: 'Use with your AI', icon: 'sparkles', href: '/ai', group: 'Print & scan', tags: 'claude chatgpt gemini mcp' },

  // Personal
  { key: 'biodata', label: 'Marriage biodata', icon: 'heart', href: '/biodata', group: 'Personal', tags: 'marriage profile' },
  { key: 'cards', label: 'Cards & invites', icon: 'mail-open', href: '/cards', group: 'Personal', tags: 'invitation greeting' },

  // Shop
  { key: 'bills', label: 'GST bills', icon: 'receipt', href: '/bills', group: 'Shop', tags: 'invoice gst bill' },
  { key: 'shop', label: 'Shop kit', icon: 'storefront', href: '/shop', group: 'Shop', tags: 'price tags offers' },

  // Fun
  { key: 'tattoo', label: 'Tattoo studio', icon: 'sparkles', href: '/tattoos', group: 'Fun', tags: 'stencil flash temporary' },
];

export function searchCatalog(query: string, list: CatalogTool[] = CATALOG): CatalogTool[] {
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
