import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { noteVisit, readVisits, type Visits } from '@/lib/home-board';

/** On which days each tool was opened, for the green card on Home. Stays on this phone. */
const KEY = 'a4.tools.days.v1';

let visits: Visits = {};
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function load() {
  loading ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (!raw) return;
      visits = readVisits(JSON.parse(raw));
      listeners.forEach((listener) => listener());
    })
    .catch(() => undefined);
  return loading;
}

export async function notePage(path: string) {
  await load();
  const next = noteVisit(visits, path);
  if (next === visits) return;
  visits = next;
  listeners.forEach((listener) => listener());
  await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  void load();
  return () => {
    listeners.delete(listener);
  };
}

export const useVisits = () => useSyncExternalStore(subscribe, () => visits, () => visits);
