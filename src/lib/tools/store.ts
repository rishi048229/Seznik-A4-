import AsyncStorage from '@/lib/sync/synced-storage';

import type { ToolGroup } from '@/lib/tools/registry';
import type { Values } from '@/lib/printables/sheet';

const VALUES_KEY = 'a4.tool.v1.';
const RECENT_KEY = 'a4.tools.recent.v1.';
const MAX_RECENT = 8;

/** The options a person last used for a tool, so it opens as they left it. */
export async function loadToolValues(id: string): Promise<Values | null> {
  try {
    const raw = await AsyncStorage.getItem(VALUES_KEY + id);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Values) : null;
  } catch {
    return null;
  }
}

export async function saveToolValues(id: string, values: Values) {
  // The seed is never kept: every visit starts with new problems.
  const { seed: _seed, ...rest } = values;
  void _seed;
  try {
    await AsyncStorage.setItem(VALUES_KEY + id, JSON.stringify(rest));
  } catch {
    // Storage full or unavailable: the tool still works, it just forgets.
  }
}

export async function loadRecentTools(group: ToolGroup): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENT_KEY + group);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Puts a tool at the front of the "Recently used" row. */
export async function noteToolUsed(group: ToolGroup, id: string) {
  const current = await loadRecentTools(group);
  const next = [id, ...current.filter((x) => x !== id)].slice(0, MAX_RECENT);
  try {
    await AsyncStorage.setItem(RECENT_KEY + group, JSON.stringify(next));
  } catch {
    // Not important enough to fail a print.
  }
}
