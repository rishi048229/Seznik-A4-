import { useMemo } from 'react';

import {
  EMPTY_STUDIO_DATA,
  parseStudioData,
  removeSession,
  upsertSession,
  TATTOO_STUDIO_KEY,
  type StudioData,
  type StudioProfile,
  type TattooSession,
} from '@/lib/tattoos/studio';
import { createStore } from '~/lib/store';

/**
 * The tattoo studio's profile and client sessions in this browser, under the same key and JSON shape as
 * the phone app (src/lib/tattoos/studio.ts), so cloud sync carries them both ways (lib/sync/webData.ts).
 */
const store = createStore<StudioData>(TATTOO_STUDIO_KEY, EMPTY_STUDIO_DATA);

export function useStudio(): StudioData {
  const raw = store.use();
  return useMemo(() => parseStudioData(JSON.stringify(raw)), [raw]);
}

export const getStudio = () => parseStudioData(JSON.stringify(store.get()));

export function saveStudioProfile(profile: StudioProfile) {
  store.set((current) => ({ ...parseStudioData(JSON.stringify(current)), studio: profile }));
}

export function saveSession(session: TattooSession) {
  store.set((current) => upsertSession(parseStudioData(JSON.stringify(current)), session));
}

export function deleteSession(id: string) {
  store.set((current) => removeSession(parseStudioData(JSON.stringify(current)), id));
}
