/**
 * Files one screen passes to another in the link (`/extract?uri=…`). Links can also come from outside the app
 * (`a4app://extract?uri=file:///…` on any web page), so the receiving screen opens only what a screen of ours
 * handed over since the app started.
 */
const handed = new Set<string>();

/** The `uri` value for the link, remembered as ours. */
export function handOff(uri: string): string {
  handed.add(uri);
  return encodeURIComponent(uri);
}

/** The link's file when one of our own screens sent it, else undefined. */
export function handedOver(uri: string | undefined): string | undefined {
  return uri && handed.has(uri) ? uri : undefined;
}
