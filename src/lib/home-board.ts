/** What the dashboards count and suggest: the phone's Home and the website's Studio read the same rules. */

import type { StoryName } from '@/components/icons/story';

import { MAKE_GROUPS } from './create-menu';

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

/**
 * The green card on Home. Nobody sees a maths sheet because we thought of one: it offers a tool the person really uses,
 * and until they have a habit, something useful they have not tried. Kept per phone or browser.
 */
type Tool = { title: string; hint: string; icon: StoryName; web: string; app: string };
export type HomeCard = { label: string; title: string; hint: string; icon: StoryName; href: string };
/** For each tool, by its link: the days (local midnights) it was opened on, newest first. */
export type Visits = Record<string, number[]>;

const both = (path: string) => ({ web: path, app: path });

/** Worded for a regular: a fresh sheet of the thing they print often. */
const REGULARS: Tool[] = [
  { title: 'A new maze', hint: 'Different every time, with the way out', icon: 'maze', ...both('/kids/maze') },
  { title: 'Ten minutes of maths', hint: 'Fresh sums, answers on their own page', icon: 'calculator', ...both('/study/maths') },
  { title: 'Plan your week', hint: 'A timetable to fill and pin up', icon: 'calendar', ...both('/study/timetable') },
  { title: 'Hide some words', hint: 'Your own words in a letter grid', icon: 'puzzle', ...both('/kids/word-search') },
  { title: 'Colour a photo', hint: 'Any photo becomes outlines', icon: 'palette', ...both('/kids/colouring') },
  { title: 'Practise letters', hint: 'A to Z, print or cursive', icon: 'textIcon', ...both('/kids/abc-tracing') },
  { title: 'Cards to remember', hint: 'Cut-out flashcards for any subject', icon: 'cards', ...both('/study/flashcards') },
  { title: 'Make a new bill', hint: 'Your shop details are already filled in', icon: 'bill', ...both('/bills') },
  { title: 'Scan another paper', hint: 'Your camera makes a straight PDF', icon: 'scan', ...both('/scan') },
  ...MAKE_GROUPS.flatMap((group) =>
    group.items.flatMap((item) => (item.web && item.app && !item.web.includes('?') ? [{ title: item.label, hint: 'Open it again', icon: item.icon, web: item.web, app: item.app }] : [])),
  ),
];

/** For someone without a habit yet: one a day, and never one they have already opened. */
const STARTERS: Tool[] = [
  { title: 'ID photos at home', hint: 'Passport size, several on one page', icon: 'idPhoto', ...both('/id-photos') },
  { title: 'Scan a paper', hint: 'Your camera makes a straight PDF', icon: 'scan', ...both('/scan') },
  { title: 'Make a GST bill', hint: 'Add the items, the tax is worked out', icon: 'bill', ...both('/bills') },
  { title: 'Sign a PDF', hint: 'Draw your signature and place it', icon: 'signature', web: '/pdf/edit', app: '/pdf-tools/edit' },
  { title: 'Write an agreement', hint: 'Rent, NOC or affidavit, ready to fill', icon: 'legal', ...both('/agreements') },
  { title: 'Use a template', hint: 'Change the words, keep the design', icon: 'templates', ...both('/templates') },
  { title: 'Print a big poster', hint: 'One picture over many A4 sheets', icon: 'poster', ...both('/poster') },
];

const DAY = 86_400_000;
/** Opened on this many different days of the last seven: a habit. */
const HABIT_DAYS = 3;
const KEEP_DAYS = 8;
const TOOL_PATHS = new Set([...REGULARS, ...STARTERS].flatMap((tool) => [tool.web, tool.app]));

/** The visits with this page added. The same object when nothing changed, so nothing is saved or drawn again. */
export function noteVisit(visits: Visits, path: string, now = Date.now()): Visits {
  const clean = path.replace(/[?#].*$/, '');
  const today = midnight(now);
  if (!TOOL_PATHS.has(clean) || visits[clean]?.[0] === today) return visits;
  return { ...visits, [clean]: [today, ...(visits[clean] ?? [])].slice(0, KEEP_DAYS) };
}

/** Saved visits, or none when what was saved is damaged. */
export function readVisits(value: unknown): Visits {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, number[]] => Array.isArray(entry[1]) && entry[1].every((day) => typeof day === 'number')));
}

export function homeCard(visits: Visits, where: 'web' | 'app', now = Date.now()): HomeCard {
  const today = midnight(now);
  // Half a day of room, for clocks that change.
  const since = today - 6.5 * DAY;
  const days = (tool: Tool) => (visits[tool[where]] ?? []).filter((day) => day >= since && day <= today).length;
  let habit: Tool | null = null;
  for (const tool of REGULARS) {
    const n = days(tool);
    if (n < HABIT_DAYS) continue;
    const best = habit ? days(habit) : 0;
    // A section page is opened on the way to its tools, so the tool wins a tie.
    if (n > best || (habit && n === best && tool[where].split('/').length > habit[where].split('/').length)) habit = tool;
  }
  if (habit) return { label: 'You use this often', title: habit.title, hint: habit.hint, icon: habit.icon, href: habit[where] };
  const fresh = STARTERS.filter((tool) => !visits[tool[where]]?.length);
  const list = fresh.length ? fresh : STARTERS;
  const pick = list[Math.floor(today / DAY + 1) % list.length];
  return { label: 'Try this', title: pick.title, hint: pick.hint, icon: pick.icon, href: pick[where] };
}
