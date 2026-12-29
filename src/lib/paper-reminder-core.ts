/** "Remind me to buy paper", shared by the phone app (a notification) and the website (a note in the shop and on Home). */
export type ReminderPaper = 'rolls' | 'sheets';

export type PaperReminder = {
  on: boolean;
  paper: ReminderPaper;
  /** Days between two reminders. */
  every: number;
  /** When the next one is due (ms); 0 while off. */
  nextAt: number;
};

export const NO_REMINDER: PaperReminder = { on: false, paper: 'rolls', every: 30, nextAt: 0 };

export const REMINDER_EVERY: { days: number; label: string }[] = [
  { days: 14, label: '2 weeks' },
  { days: 30, label: '1 month' },
  { days: 60, label: '2 months' },
  { days: 90, label: '3 months' },
];

/** The shop product each paper stands for. */
export const REMINDER_PRODUCT: Record<ReminderPaper, string> = { rolls: 'a4-rolls', sheets: 'a4-sheets' };

/** Ten in the morning, that many days from `from`. */
export function dueIn(days: number, from: number): number {
  const day = new Date(from);
  day.setDate(day.getDate() + days);
  day.setHours(10, 0, 0, 0);
  return day.getTime();
}

export function isDue(reminder: PaperReminder, now: number) {
  return reminder.on && reminder.nextAt > 0 && reminder.nextAt <= now;
}

export function reminderLine(reminder: PaperReminder, now: number) {
  const what = reminder.paper === 'rolls' ? 'A4 rolls' : 'A4 sheets';
  if (!reminder.on) return 'Pick a time and we remind you before you run out.';
  if (isDue(reminder, now)) return `Time to check your ${what}.`;
  const date = new Date(reminder.nextAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
  return `${what}: next reminder on ${date}.`;
}

/** Reads a saved reminder; anything odd becomes "off". */
export function readReminder(raw: unknown): PaperReminder {
  const r = raw as Partial<PaperReminder> | null;
  if (!r || typeof r !== 'object') return NO_REMINDER;
  return {
    on: r.on === true && typeof r.nextAt === 'number' && r.nextAt > 0,
    paper: r.paper === 'sheets' ? 'sheets' : 'rolls',
    every: REMINDER_EVERY.some((item) => item.days === r.every) ? r.every! : 30,
    nextAt: typeof r.nextAt === 'number' ? r.nextAt : 0,
  };
}
