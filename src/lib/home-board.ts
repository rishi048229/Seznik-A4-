/** What the dashboards count and suggest: the phone's Home and the website's Studio read the same rules. */

export type WeekDay = { key: string; letter: string; name: string; count: number; today: boolean };

const midnight = (at: number) => new Date(at).setHours(0, 0, 0, 0);

/** The last seven days, today last, with how many different things were printed on each. */
export function weekOf(times: number[], now = Date.now()): WeekDay[] {
  const counts = new Map<number, number>();
  for (const at of times) counts.set(midnight(at), (counts.get(midnight(at)) ?? 0) + 1);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - i));
    const name = i === 6 ? 'Today' : day.toLocaleDateString('en-IN', { weekday: 'long' });
    return { key: String(day.getTime()), letter: day.toLocaleDateString('en-IN', { weekday: 'narrow' }), name, count: counts.get(day.getTime()) ?? 0, today: i === 6 };
  });
}

export const printsText = (n: number) => (n === 0 ? 'Nothing printed' : `${n} ${n === 1 ? 'print' : 'prints'}`);

/** One small thing to print each day. `icon` is a story icon name; the links are the same on phone and website. */
const DAILY = [
  { title: 'A maze for today', hint: 'New every time, with the way out', icon: 'maze', href: '/kids/maze' },
  { title: 'Ten minutes of maths', hint: 'Fresh sums, answers on their own page', icon: 'calculator', href: '/study/maths' },
  { title: 'Plan your week', hint: 'A timetable to fill and pin up', icon: 'calendarClock', href: '/study/timetable' },
  { title: 'Hide some words', hint: 'Your own words in a letter grid', icon: 'search', href: '/kids/word-search' },
  { title: 'Colour a photo', hint: 'Any photo becomes outlines', icon: 'color-palette', href: '/kids/colouring' },
  { title: 'Practise letters', hint: 'A to Z, print or cursive', icon: 'penLine', href: '/kids/abc-tracing' },
  { title: 'Cards to remember', hint: 'Cut-out flashcards for any subject', icon: 'flashcards', href: '/study/flashcards' },
] as const;

export const dailySheet = (now = Date.now()) => DAILY[Math.floor(midnight(now) / 86_400_000 + 1) % DAILY.length];
