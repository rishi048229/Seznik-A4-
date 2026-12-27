import { Asset } from 'expo-asset';
import { ImageFormat, Skia } from '@shopify/react-native-skia';
import { File } from 'expo-file-system';

import { openPreview } from '@/lib/open-preview';
import { downscaleForPrint, PRINT_MAX_PX, toDataUri } from '@/lib/printables/image-data';
import { officialMetaOf } from '@/lib/printer/thermal-notice';

import { DEFAULT_EXPORT, designHtml, fontsUsed, imageUris, type ExportAssets, type ExportOptions } from './html';
import type { Doc } from './types';

/** Switzer ships with the app; the other fonts are the phone's own, named in CSS. */
const SWITZER: { weight: number; module: number }[] = [
  { weight: 400, module: require('../../../assets/fonts/Switzer-Regular.ttf') },
  { weight: 700, module: require('../../../assets/fonts/Switzer-Bold.ttf') },
];

async function localFile(module: number) {
  const asset = Asset.fromModule(module);
  if (!asset.localUri) await asset.downloadAsync();
  return asset.localUri ?? asset.uri;
}

function mimeOf(uri: string) {
  const lower = uri.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

/** Longest side a photo keeps in the print file: 1664 dots across A4 never need more. */
const MAX_PHOTO_PX = PRINT_MAX_PX;

/**
 * The photo as a data URI small enough to print: large camera photos are shrunk (and flattened to
 * JPEG, or PNG when they have transparency) so the print file stays a few hundred KB, not tens of MB.
 */
async function photoData(uri: string) {
  if (uri.startsWith('data:')) return uri;
  // First choice: expo-image-manipulator downsamples while decoding (1700 px, JPEG 0.85), so a camera
  // photo is never held in memory at full size. Older installs without the module use Skia below.
  const scaled = await downscaleForPrint(uri, mimeOf(uri), MAX_PHOTO_PX).catch(() => null);
  if (scaled) return `data:${scaled.mimeType};base64,${scaled.base64}`;
  try {
    const data = await Skia.Data.fromURI(uri);
    const image = Skia.Image.MakeImageFromEncoded(data);
    if (image) {
      const longest = Math.max(image.width(), image.height());
      const scale = Math.min(1, MAX_PHOTO_PX / longest);
      const hasAlpha = uri.toLowerCase().endsWith('.png');
      if (scale < 1 || !hasAlpha) {
        const w = Math.max(1, Math.round(image.width() * scale));
        const h = Math.max(1, Math.round(image.height() * scale));
        const surface = Skia.Surface.MakeOffscreen(w, h);
        if (surface) {
          const canvas = surface.getCanvas();
          if (!hasAlpha) canvas.clear(Skia.Color('#ffffff'));
          canvas.drawImageRect(image, { x: 0, y: 0, width: image.width(), height: image.height() }, { x: 0, y: 0, width: w, height: h }, Skia.Paint());
          surface.flush();
          const base64 = surface.makeImageSnapshot().encodeToBase64(hasAlpha ? ImageFormat.PNG : ImageFormat.JPEG, 85);
          if (base64) return `data:${hasAlpha ? 'image/png' : 'image/jpeg'};base64,${base64}`;
        }
      }
    }
  } catch {
    // Falls back to the original bytes below.
  }
  return toDataUri(uri, mimeOf(uri), MAX_PHOTO_PX);
}

export type ExportProblem = { uri: string };

export async function collectAssets(doc: Doc, problems?: ExportProblem[]): Promise<ExportAssets> {
  const images: Record<string, string> = {};
  for (const uri of imageUris(doc)) {
    try {
      images[uri] = await photoData(uri);
    } catch {
      // A photo that can no longer be read is left out, and reported, rather than stopping the print.
      problems?.push({ uri });
    }
  }
  let fontCss = '';
  const { keys, bold } = fontsUsed(doc);
  if (keys.has('switzer')) {
    for (const face of SWITZER) {
      if (face.weight === 700 && !bold.has('switzer')) continue;
      try {
        const data = await new File(await localFile(face.module)).base64();
        fontCss += `@font-face{font-family:'Switzer';font-weight:${face.weight};src:url(data:font/ttf;base64,${data}) format('truetype');}`;
      } catch {
        // Falls back to the system sans.
      }
    }
  }
  return { images, fontCss };
}

export async function designToHtml(doc: Doc, options: ExportOptions = DEFAULT_EXPORT, problems?: ExportProblem[]) {
  return designHtml(doc, await collectAssets(doc, problems), options);
}

/** Past this the print engine runs out of memory and prints nothing. */
const MAX_HTML_CHARS = 14_000_000;

/** Opens the print preview, which has the printer, copies and page options. Throws a readable error. */
export async function printDesign(doc: Doc, options: ExportOptions) {
  const problems: ExportProblem[] = [];
  const html = await designToHtml(doc, options, problems);
  if (problems.length) {
    throw new Error(`${problems.length === 1 ? 'A photo' : `${problems.length} photos`} in this design cannot be read any more. Replace ${problems.length === 1 ? 'it' : 'them'} and print again.`);
  }
  if (html.length > MAX_HTML_CHARS) {
    throw new Error('This design has too many large photos to print in one go. Remove a few photos or print fewer pages at a time.');
  }
  const photos = imageUris(doc).length > 0;
  openPreview(
    {
      title: doc.name || 'Design',
      kind: 'canvas',
      html,
      // Photos and soft colours need dithering: a hard black/white cut would turn them into blobs or nothing.
      ...(photos ? { preset: { content: 'photo' as const } } : {}),
      // Government / Advocate / Police templates (audience tags) or `official` designs get the thermal-paper notice.
      officialMeta: officialMetaOf(doc),
    },
    html.length < 1_500_000
  );
}
