import { FLASH } from '@/constants/tattoos/flash';
import type { TattooDesign } from '@/constants/tattoos/types';
import type { CustomTattoo } from '@/lib/storage/custom-tattoos';

export function getTattooCatalog(): TattooDesign[] {
  return FLASH;
}

export function getTattooById(id: string): TattooDesign | undefined {
  return FLASH.find((item) => item.id === id);
}

export function customToDesign(item: CustomTattoo): TattooDesign {
  return { id: item.id, name: item.name, category: 'Yours', image: item.uri, custom: true };
}

/** Matches the name, category or the words the design was drawn from. */
export function matchesQuery(design: TattooDesign, query: string) {
  const words = query.trim().toLowerCase();
  if (!words) return true;
  const haystack = `${design.name} ${design.category} ${design.tags ?? ''}`.toLowerCase();
  return words.split(/\s+/).every((word) => haystack.includes(word));
}
