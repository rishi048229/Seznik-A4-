import * as g from '@/components/icons/glyphs';
import { fileGlyph } from '@/lib/convert/file-glyph';
import { StoryIcon } from '~/components/icons/story/StoryIcon';

/** A file in a list, with its kind (PDF, WORD, EXCEL…) written on it. */
export function FileIcon({ name, type, size = 40 }: { name: string; type?: string; size?: number }) {
  return <StoryIcon source={g[fileGlyph(name, type)]} size={size} />;
}
