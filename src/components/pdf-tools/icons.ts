import type { AppIconName } from '@/components/app-icon';
import type { ConvertToolId } from '@/lib/convert/tools';

/** Ionicons for the PDF & Convert tools on the phone. */
export const TOOL_ICONS: Record<ConvertToolId, AppIconName> = {
  edit: 'create',
  images: 'images',
  word: 'document-text',
  markdown: 'logo-markdown',
  text: 'reader',
  sheet: 'grid',
  html: 'code-slash',
  'pdf-images': 'image',
  merge: 'copy',
  split: 'cut',
  organize: 'layers',
  compress: 'contract',
  numbers: 'list',
  watermark: 'water',
};

