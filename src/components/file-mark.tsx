import { StoryIcon } from '@/components/story-icon';
import { fileGlyph } from '@/lib/convert/file-glyph';

/** A file in a list, with its kind (PDF, WORD, EXCEL…) written on it. */
export function FileMark({ mimeType, title, size = 40 }: { mimeType?: string; title?: string; size?: number }) {
  return <StoryIcon name={fileGlyph(title, mimeType)} size={size} />;
}
