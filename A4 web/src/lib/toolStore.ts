import { createStore } from '~/lib/store';

import type { Values } from '@/lib/printables/sheet';
import type { ToolGroup } from '@/lib/tools/registry';

/**
 * What the Kids and Study tools remember: the options last used for each tool, and the "Recently used"
 * row of each hub. Everything goes through createStore (the same helper as the cart and jobs list), so
 * when sync arrives it can hook in here instead of into every page.
 */

const valuesStore = createStore<Record<string, Values>>('a4.tool.v1', {});
const recentStore = createStore<Record<ToolGroup, string[]>>('a4.tools.recent.v1', { kids: [], study: [] });
const MAX_RECENT = 8;

/** The options a person last used for a tool (without the random seed: each visit shows new problems). */
export function loadToolValues(id: string): Values | null {
  const saved = valuesStore.get()[id];
  return saved && typeof saved === 'object' ? saved : null;
}

export function saveToolValues(id: string, values: Values) {
  const { seed: _seed, ...rest } = values;
  void _seed;
  valuesStore.set((all) => ({ ...all, [id]: rest }));
}

export function useRecentTools(group: ToolGroup): string[] {
  const all = recentStore.use();
  const list = all[group];
  return Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string') : [];
}

/** Puts a tool at the front of the hub's "Recently used" row. */
export function noteToolUsed(group: ToolGroup, id: string) {
  recentStore.set((all) => {
    const current = Array.isArray(all[group]) ? all[group] : [];
    return { ...all, [group]: [id, ...current.filter((x) => x !== id)].slice(0, MAX_RECENT) };
  });
}
