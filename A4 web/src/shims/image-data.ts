/**
 * Web stand-in for the phone app's src/lib/printables/image-data.ts, which reads files with Expo.
 * vite.config.ts and tsconfig.json point `@/lib/printables/image-data` here, so the shared photo
 * layouts (id-photos, collage) run unchanged. Keep mm and PHOTO_PAGE_CSS identical to the original.
 */

export type PickedPhoto = { uri: string; width: number; height: number; mimeType?: string };

export function mimeFor(uri: string, mimeType?: string) {
  if (mimeType) return mimeType;
  const match = /^data:([^;,]+)/.exec(uri);
  if (match) return match[1];
  if (/\.png$/i.test(uri)) return 'image/png';
  if (/\.webp$/i.test(uri)) return 'image/webp';
  return 'image/jpeg';
}

/** On the web, photos are already data: URIs (see ~/lib/print fileToDataUri). */
export async function toDataUri(uri: string) {
  if (uri.startsWith('data:')) return uri;
  const blob = await (await fetch(uri)).blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Trims numbers for SVG/CSS so the markup stays short. */
export function mm(value: number) {
  return Math.round(value * 100) / 100;
}

/** CSS shared by the photo layouts: 8 mm page margins and exact-size SVG tiles. */
export const PHOTO_PAGE_CSS = `
  @page { size: A4; margin: 8mm; }
  body { padding: 0; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { position: relative; width: 194mm; margin: 0 auto; overflow: hidden; }
  .page > svg, .page > div { position: absolute; display: block; }
  svg { overflow: hidden; }
`;
