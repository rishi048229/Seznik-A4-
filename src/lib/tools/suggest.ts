import AsyncStorage from '@react-native-async-storage/async-storage';

export { suggest } from './suggest-core';

/**
 * Which tools this person opens, kept on this phone only: it decides what "Suggested for you" shows first.
 * Kept by link, so Home, search and every section page share it.
 */
const KEY = 'a4.tools.used.v1';
const MAX = 40;

const memory = { used: [] as string[], loading: null as Promise<string[]> | null };

export const usedTools = () => memory.used;

export function loadUsedTools(): Promise<string[]> {
  memory.loading ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      const saved = raw ? (JSON.parse(raw) as unknown) : [];
      const list = Array.isArray(saved) ? saved.filter((x): x is string => typeof x === 'string') : [];
      // Anything opened before the list was read stays in front.
      memory.used = [...memory.used, ...list.filter((x) => !memory.used.includes(x))].slice(0, MAX);
      return memory.used;
    })
    .catch(() => memory.used);
  return memory.loading.then(() => memory.used);
}

export function noteOpened(href: string) {
  memory.used = [href, ...memory.used.filter((x) => x !== href)].slice(0, MAX);
  void loadUsedTools().then((list) => AsyncStorage.setItem(KEY, JSON.stringify(list))).catch(() => undefined);
}
