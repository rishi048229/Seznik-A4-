import { useState } from 'react';

import { findProduct } from '@/constants/store';
import { isDue, REMINDER_EVERY, REMINDER_PRODUCT, reminderLine, type ReminderPaper } from '@/lib/paper-reminder-core';
import { setPaperReminder, stopPaperReminder, usePaperReminder } from '~/lib/paper-reminder';

const PAPERS: { key: ReminderPaper; label: string }[] = [
  { key: 'rolls', label: 'A4 rolls' },
  { key: 'sheets', label: 'A4 sheets' },
];

export function Reminder({ start }: { start?: ReminderPaper }) {
  const reminder = usePaperReminder();
  const [now] = useState(() => Date.now());
  const [chosen, setChosen] = useState<ReminderPaper | null>(null);
  const paper = chosen ?? (reminder.on ? reminder.paper : (start ?? reminder.paper));
  return (
    <section className="shop-remind" aria-label="Paper reminder">
      <div>
        <h2>Never run out of paper</h2>
        <p aria-live="polite">{reminderLine(reminder, now)}</p>
      </div>
      {isDue(reminder, now) ? (
        <div className="shop-picks">
          <a className="is-on" href={findProduct(REMINDER_PRODUCT[reminder.paper])!.options[0].amazon} target="_blank" rel="noreferrer">
            Order on Amazon
          </a>
          <button type="button" onClick={() => setPaperReminder(reminder.paper, reminder.every)}>
            I have paper
          </button>
        </div>
      ) : null}
      <div className="shop-picks">
        {PAPERS.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={paper === item.key}
            onClick={() => {
              setChosen(item.key);
              if (reminder.on && reminder.paper !== item.key) setPaperReminder(item.key, reminder.every);
            }}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="shop-picks">
        {REMINDER_EVERY.map((item) => (
          <button key={item.days} type="button" aria-pressed={reminder.on && reminder.every === item.days} onClick={() => setPaperReminder(paper, item.days)}>
            {item.label}
          </button>
        ))}
      </div>
      <p className="caption">
        Shows here and on your Workspace home in this browser. The phone app can send it as a notification.
        {reminder.on ? (
          <button type="button" className="shop-off" onClick={stopPaperReminder}>
            Turn off
          </button>
        ) : null}
      </p>
    </section>
  );
}
