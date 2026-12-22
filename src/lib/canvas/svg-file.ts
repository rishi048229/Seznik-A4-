/**
 * Phone: pick an .svg file and turn it into a clean, safe canvas element.
 * The file is read as text and sanitised (scripts, event handlers and outside links removed)
 * before anything draws it.
 */
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

import { makeSvg } from './factory';
import { importSvg, startSize, type ImportedSvg } from './svg';
import type { SvgEl } from './types';

export type PickedSvg = { el: SvgEl; name: string };

/** Opens the file picker and imports the file; null when the person cancels. Throws a readable error for a bad file. */
export async function pickSvgFile(): Promise<{ imported: ImportedSvg; name: string } | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: ['image/svg+xml', 'text/xml', 'application/xml', '*/*'], copyToCacheDirectory: true, multiple: false });
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  const name = (asset.name || 'Drawing.svg').replace(/\.svg$/i, '');
  if (asset.name && !/\.svg$/i.test(asset.name) && asset.mimeType && !/svg|xml/i.test(asset.mimeType)) {
    throw new Error('Pick an .svg file. For photos use Photos instead.');
  }
  if (asset.size && asset.size > 6_000_000) throw new Error('This SVG file is too big. Use one under 5 MB.');
  const text = await new File(asset.uri).text();
  return { imported: importSvg(text), name };
}

/** Picks a file and makes the canvas element, sized from the file (or `fallbackW` wide) and centred. */
export async function pickSvg(pageW: number, pageH: number, fallbackW = 80): Promise<PickedSvg | null> {
  const picked = await pickSvgFile();
  if (!picked) return null;
  const { imported, name } = picked;
  const size = startSize(imported, pageW, pageH, fallbackW);
  const el = makeSvg({ imported, name, w: size.w, h: size.h, x: (pageW - size.w) / 2, y: (pageH - size.h) / 2 });
  return { el, name };
}
