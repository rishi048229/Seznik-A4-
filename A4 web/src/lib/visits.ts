import { noteVisit, readVisits, type Visits } from '@/lib/home-board';
import { createStore } from '~/lib/store';

/** On which days each tool was opened, for the green card on Home. Stays in this browser. */
const store = createStore<Visits>('a4.tools.days.v1', {});

export const getVisits = () => readVisits(store.get());

export function notePage(path: string) {
  const before = getVisits();
  const next = noteVisit(before, path);
  if (next !== before) store.set(next);
}
