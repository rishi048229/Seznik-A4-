import { LABEL_PAPER } from '@/lib/paper-features';
import { KIDS_TOOLS, STUDY_TOOLS } from '@/lib/tools/registry';
import {
  Images as Albums,
  Baby,
  BookOpen,
  Briefcase,
  Car,
  CreditCard,
  FileCheck,
  FileLock,
  FileText,
  Grid3x3,
  Heart,
  Home,
  IdCard,
  KeyRound,
  Mail,
  MailOpen,
  Maximize2,
  NotebookPen,
  Palette,
  QrCode,
  Receipt,
  Ribbon,
  School,
  Star,
  Store,
  Tag,
  User,
  Wallet,
  type LucideIcon,
} from '~/components/icons/glyph';

export type Tone = 'mint' | 'peach' | 'lilac' | 'sun' | 'sky';

export type Tool = { key: string; label: string; icon: LucideIcon; path: string; tag?: 'New' };

export type ToolSection = { title: string; caption: string; tone: Tone; tools: Tool[] };

/** Home is grouped the same way as the phone app's home screen. */
export const TOOL_SECTIONS: ToolSection[] = [
  {
    title: 'Print',
    caption: 'Files, photos, posters',
    tone: 'mint',
    tools: [
      { key: 'print', label: 'PDF & photos', icon: FileText, path: '/print' },
      { key: 'poster', label: 'Big poster', icon: Maximize2, path: '/poster' },
      { key: 'collage', label: 'Collage', icon: Albums, path: '/collage' },
      ...(LABEL_PAPER ? [{ key: 'labels', label: 'Labels', icon: Tag, path: '/labels' }] : []),
      { key: 'canvas', label: 'Canvas design', icon: Palette, path: '/canvas', tag: 'New' },
      { key: 'notes', label: 'Notes & QR', icon: QrCode, path: '/notes' },
    ],
  },
  {
    title: 'Business',
    caption: 'Bills, shop, office',
    tone: 'peach',
    tools: [
      { key: 'bills', label: 'GST bills', icon: Receipt, path: '/bills' },
      { key: 'shop', label: 'Shop kit', icon: Store, path: '/shop-kit' },
      { key: 'card', label: 'Visiting card', icon: CreditCard, path: '/office/visiting-card', tag: 'New' },
      { key: 'rent', label: 'Rent receipt', icon: Home, path: '/office/rent-receipt' },
      { key: 'salary', label: 'Salary slip', icon: Wallet, path: '/office/salary-slip' },
      { key: 'cert', label: 'Certificate', icon: Ribbon, path: '/office/certificate' },
    ],
  },
  {
    title: 'Personal',
    caption: 'Life’s paperwork',
    tone: 'lilac',
    tools: [
      { key: 'biodata', label: 'Marriage biodata', icon: Heart, path: '/biodata', tag: 'New' },
      { key: 'resume', label: 'Resume', icon: User, path: '/resume', tag: 'New' },
      { key: 'cards', label: 'Cards & invites', icon: MailOpen, path: '/cards', tag: 'New' },
      { key: 'id', label: 'ID & passport', icon: IdCard, path: '/id-photos' },
    ],
  },
  {
    title: 'Agreements & letters',
    caption: 'Legal formats, ready to sign',
    tone: 'sun',
    tools: [
      { key: 'rent-agreement', label: 'Rent agreement', icon: KeyRound, path: '/agreements/rent-agreement', tag: 'New' },
      { key: 'affidavit', label: 'Affidavit', icon: FileLock, path: '/agreements/general-affidavit' },
      { key: 'noc', label: 'NOC', icon: FileCheck, path: '/agreements/noc-landlord' },
      { key: 'vehicle', label: 'Vehicle sale', icon: Car, path: '/agreements/vehicle-sale' },
      { key: 'leave', label: 'Leave letter', icon: Mail, path: '/agreements/leave-application' },
      { key: 'all-agreements', label: 'All formats', icon: Briefcase, path: '/agreements' },
    ],
  },
  {
    title: 'Kids & study',
    caption: 'School and play',
    tone: 'sky',
    tools: [
      { key: 'stickers', label: 'Name stickers', icon: Star, path: '/kids/stickers' },
      { key: 'charts', label: 'Charts', icon: School, path: '/kids/charts' },
      { key: 'colour', label: 'Colouring', icon: Palette, path: '/kids/colouring' },
      { key: 'paper', label: 'Ruled & graph', icon: NotebookPen, path: '/paper' },
      { key: 'worksheets', label: 'Kids corner', icon: Baby, path: '/kids' },
      { key: 'study-hub', label: 'Study sheets', icon: School, path: '/study' },
      { key: 'study', label: 'Homework PDF', icon: BookOpen, path: '/print' },
      { key: 'grid', label: 'Graph paper', icon: Grid3x3, path: '/paper?type=grid-5mm' },
    ],
  },
];

/**
 * Real count of ready-made tools: every distinct Studio page, plus the Kids and Study sheets the two hubs
 * open (counted from the same list the app uses, leaving out the hub entries that just link to other pages).
 */
export const HUB_TOOL_COUNT = [...KIDS_TOOLS, ...STUDY_TOOLS].filter((tool) => !tool.href).length;
const HUB_PATHS = new Set(['/kids', '/study']);
export const TOOL_COUNT =
  new Set(TOOL_SECTIONS.flatMap((section) => section.tools.map((tool) => tool.path.split('?')[0])).filter((path) => !HUB_PATHS.has(path))).size +
  HUB_TOOL_COUNT;
