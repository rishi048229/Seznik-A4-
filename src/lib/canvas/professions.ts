/**
 * "I am a…": the canvas hub asks once and then shows that group's most useful templates first.
 * The groups are the templates' own `audience` tags. Pure: each platform keeps the choice itself.
 */
import { TEMPLATES, type Audience, type CanvasTemplate } from './templates';

export type Profession = { key: Audience; label: string; hint: string; emoji: string };

export const PROFESSIONS: Profession[] = [
  { key: 'government', label: 'Government office', hint: 'Notices, orders, registers, office letters', emoji: '🏛️' },
  { key: 'advocate', label: 'Advocate', hint: 'Affidavits, case index, court covers', emoji: '⚖️' },
  { key: 'police', label: 'Police', hint: 'Duty roster, notices, registers', emoji: '🚓' },
  { key: 'teacher', label: 'Teacher', hint: 'Attendance, certificates, timetables', emoji: '🧑‍🏫' },
  { key: 'student', label: 'Student', hint: 'Study plans, labels, project covers', emoji: '🎓' },
  { key: 'kids', label: 'Kids & parents', hint: 'Worksheets, charts, name labels', emoji: '🧒' },
  { key: 'shop', label: 'Shop / business', hint: 'Offers, price tags, UPI QR, labels', emoji: '🏪' },
  { key: 'everyday', label: 'Something else', hint: 'Invites, posters, cards', emoji: '✨' },
];

export const PROFESSION_KEY = 'a4.canvas.profession.v1';

export function professionByKey(key: string | null | undefined) {
  return PROFESSIONS.find((p) => p.key === key);
}

/**
 * The group's templates, the most useful first: ones made only for this group, then free before
 * Plus, then shared ones. `limit` keeps the row short.
 */
export function templatesFor(key: Audience, limit = 8): CanvasTemplate[] {
  const mine = TEMPLATES.filter((tpl) => tpl.audience.includes(key));
  const score = (tpl: CanvasTemplate) => (tpl.audience.length === 1 ? 0 : 2) + (tpl.premium ? 1 : 0);
  return mine
    .map((tpl, index) => ({ tpl, index }))
    .sort((a, b) => score(a.tpl) - score(b.tpl) || a.index - b.index)
    .slice(0, limit)
    .map((item) => item.tpl);
}
