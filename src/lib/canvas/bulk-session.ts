import type { Doc } from './types';

/**
 * The design on its way from the editor to the "Fill from a list" page. It may hold changes that are not saved
 * yet, so the page gets the design itself, not its id. Memory only.
 */
let current: Doc | null = null;

export function setBulkDoc(doc: Doc) {
  current = doc;
}

export function getBulkDoc(): Doc | null {
  return current;
}
