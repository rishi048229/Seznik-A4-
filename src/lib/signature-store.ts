import AsyncStorage from '@/lib/sync/synced-storage';

/** The person's own signature, drawn once and used by Scan & sign and the PDF editor. */
const SIGNATURE_KEY = 'a4.print.signature.v1';

/** A saved signature is a list of SVG path strings; anything else (a damaged synced value) is ignored. */
export async function loadSignature(): Promise<string[]> {
  try {
    const parsed: unknown = JSON.parse((await AsyncStorage.getItem(SIGNATURE_KEY)) ?? '[]');
    return Array.isArray(parsed) && parsed.every((s) => typeof s === 'string') ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export async function saveSignature(strokes: string[]) {
  await AsyncStorage.setItem(SIGNATURE_KEY, JSON.stringify(strokes));
}
