import type { AppIconName } from '@/components/app-icon';
import type { PrintKind } from '@/lib/printer/types';

export function kindIcon(kind: PrintKind): AppIconName {
  switch (kind) {
    case 'image':
      return 'image';
    case 'web':
      return 'globe';
    case 'tattoo':
      return 'sparkles';
    case 'invoice':
      return 'receipt';
    case 'label':
      return 'pricetag';
    case 'template':
      return 'grid';
    case 'canvas':
      return 'color-wand';
    default:
      return 'document-text';
  }
}

export function fileBadge(kind: PrintKind, mimeType?: string, title?: string): 'PDF' | 'IMG' | 'DOC' | null {
  const mime = (mimeType ?? '').toLowerCase();
  const name = (title ?? '').toLowerCase();
  if (mime.includes('pdf') || name.endsWith('.pdf')) return 'PDF';
  if (kind === 'image' || mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|heic|bmp)$/.test(name)) {
    return 'IMG';
  }
  if (
    kind === 'document' ||
    mime.includes('word') ||
    mime.includes('sheet') ||
    mime.includes('excel') ||
    mime.includes('presentation') ||
    mime.startsWith('text/') ||
    /\.(docx?|xlsx?|pptx?|txt|rtf|csv)$/.test(name)
  ) {
    return 'DOC';
  }
  return null;
}

export function fileIcon(kind: PrintKind, mimeType?: string, title?: string): AppIconName {
  const badge = fileBadge(kind, mimeType, title);
  if (badge === 'PDF') return 'reader';
  if (badge === 'IMG') return 'image';
  if (badge === 'DOC') return 'document-text';
  return kindIcon(kind);
}

export function kindLabel(kind: PrintKind) {
  switch (kind) {
    case 'image':
      return 'Image';
    case 'web':
      return 'Webpage';
    case 'tattoo':
      return 'Tattoo';
    case 'invoice':
      return 'Invoice';
    case 'label':
      return 'Label';
    case 'template':
      return 'Template';
    case 'canvas':
      return 'Image & text';
    default:
      return 'Document';
  }
}
