import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import AsyncStorage from '@/lib/sync/synced-storage';
import { DEFAULT_STENCIL_PRESET, stencilPreset, type StencilPaperPresetId } from '@/lib/tattoos/paper-presets';
import { EMPTY_STUDIO_DATA, parseStudioData, TATTOO_STUDIO_KEY, type StudioData } from '@/lib/tattoos/studio';

/**
 * The phone's copy of the tattoo studio records (studio details + client sessions). Saved through the
 * synced storage, so with cloud sync on they reach the website and the artist's other phones.
 */

export async function loadStudioData(): Promise<StudioData> {
  try {
    return parseStudioData(await AsyncStorage.getItem(TATTOO_STUDIO_KEY));
  } catch {
    return EMPTY_STUDIO_DATA;
  }
}

export async function saveStudioData(data: StudioData) {
  await AsyncStorage.setItem(TATTOO_STUDIO_KEY, JSON.stringify(data));
}

/** Studio data, reloaded each time the screen comes into view. `update` saves straight away. */
export function useStudioData() {
  const [data, setData] = useState<StudioData>(EMPTY_STUDIO_DATA);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadStudioData().then((next) => {
        if (!alive) return;
        setData(next);
        setLoaded(true);
      });
      return () => {
        alive = false;
      };
    }, [])
  );

  async function update(change: (current: StudioData) => StudioData) {
    const next = change(await loadStudioData());
    setData(next);
    await saveStudioData(next);
    return next;
  }

  return { data, loaded, update };
}

/* ---------- Stencil paper choices (heat preset and mirror), remembered across stencils ---------- */

/** Matches the synced print-settings keys (keymap: a4.print.settings.v1.<group>). */
const STENCIL_PREFS_KEY = 'a4.print.settings.v1.stencil';

export type StencilPrefs = { preset: StencilPaperPresetId; mirror: boolean };

const DEFAULT_PREFS: StencilPrefs = { preset: DEFAULT_STENCIL_PRESET, mirror: true };

export async function loadStencilPrefs(): Promise<StencilPrefs> {
  try {
    const raw = await AsyncStorage.getItem(STENCIL_PREFS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<StencilPrefs>) : {};
    return { preset: stencilPreset(parsed.preset).id, mirror: parsed.mirror !== false };
  } catch {
    return DEFAULT_PREFS;
  }
}

/** The artist's heat preset and mirror choice; changes are saved at once. */
export function useStencilPrefs() {
  const [prefs, setPrefs] = useState<StencilPrefs>(DEFAULT_PREFS);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadStencilPrefs().then((next) => {
        if (alive) setPrefs(next);
      });
      return () => {
        alive = false;
      };
    }, [])
  );
  function change(patch: Partial<StencilPrefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    void AsyncStorage.setItem(STENCIL_PREFS_KEY, JSON.stringify(next)).catch(() => undefined);
  }
  return {
    prefs,
    setPreset: (preset: StencilPaperPresetId) => change({ preset }),
    setMirror: (mirror: boolean) => change({ mirror }),
  };
}
