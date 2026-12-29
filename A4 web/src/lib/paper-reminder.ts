import { dueIn, NO_REMINDER, readReminder, type PaperReminder, type ReminderPaper } from '@/lib/paper-reminder-core';
import { createStore } from '~/lib/store';

/** The paper reminder on the website: kept in this browser, shown in the shop and on the Studio's first page. */
const store = createStore<PaperReminder>('a4.shop.reminder', NO_REMINDER);

export const usePaperReminder = () => readReminder(store.use());
export const setPaperReminder = (paper: ReminderPaper, every: number) => store.set({ on: true, paper, every, nextAt: dueIn(every, Date.now()) });
export const stopPaperReminder = () => store.set((was) => ({ ...was, on: false, nextAt: 0 }));
