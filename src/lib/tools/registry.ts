import type { AppIconName } from '@/components/app-icon';
import {
  boardGameSheets,
  bingoSheets,
  dotToDotSheets,
  mazeSheets,
  wordGameSheets,
  wordSearchSheets,
} from '@/lib/printables/puzzles';
import {
  alphabetTracing,
  countingSheet,
  matchingSheet,
  nameTracing,
  numberTracing,
  oddOneOutSheet,
  patternSheet,
  shapesSheet,
} from '@/lib/printables/kids-learn';
import {
  choreChart,
  craftSheets,
  kidsCertificate,
  nameTags,
  partyKit,
  routineChart,
  starChart,
} from '@/lib/printables/kids-make';
import {
  englishGrammar,
  mathsFormulas,
  numberReference,
  periodicTable,
  romanNumerals,
  unitsChart,
} from '@/lib/printables/reference';
import type { Values } from '@/lib/printables/sheet';
import {
  answerSheet,
  assignmentTracker,
  attendanceSheet,
  chapterSummary,
  cornellNotes,
  dayPlanner,
  examCountdown,
  examDateSheet,
  flashcards,
  flowChart,
  formulaSheet,
  handwriting,
  labReport,
  mindMap,
  monthlyPlanner,
  omrSheet,
  projectCover,
  questionPaper,
  quizSheet,
  readingLog,
  revisionPlanner,
  syllabusTracker,
  timetable,
  vocabLog,
} from '@/lib/printables/study';
import {
  clockSheet,
  fractionSheet,
  mathsSheet,
  numberLines,
  numberSense,
  placeValueSheet,
  timesGrid,
  timesTables,
} from '@/lib/printables/worksheets';

/**
 * Every Kids and Study tool as data: its options (fields), its generator and where it lives in a hub.
 * One generic screen (components/tool-screen.tsx) turns any of them into a form with a live preview,
 * so adding a tool is one entry here plus a generator in lib/printables.
 */

export type Option = { value: string; label: string; hint?: string };

type Base = { key: string; label: string; when?: (v: Values) => boolean; note?: string };
export type Field =
  | (Base & { type: 'text'; default: string; placeholder?: string; multiline?: boolean })
  | (Base & { type: 'number'; default: number; min: number; max: number; step?: number; /** The largest value that still means something with the other options as they are. */ maxFor?: (v: Values) => number })
  | (Base & { type: 'choice'; default: string; options: Option[]; columns?: number })
  | (Base & { type: 'toggle'; default: boolean; hint?: string });

export type ToolGroup = 'kids' | 'study';

export type ToolDef = {
  id: string;
  group: ToolGroup;
  section: string;
  title: string;
  hint: string;
  icon: AppIconName;
  keywords?: string;
  /** Opens another screen instead of a form (the existing paper, colouring, stickers and charts screens). */
  href?: string;
  fields: Field[];
  /** True when the sheet has random problems: the screen offers "New problems". */
  random?: boolean | ((v: Values) => boolean);
  generate?: (v: Values) => string[];
  /** Title of the print job. */
  docTitle?: (v: Values) => string;
};

export type SectionDef = { id: string; title: string; hint: string; icon: AppIconName };

// ---------------------------------------------------------------------------
// Field helpers

const text = (key: string, label: string, def = '', o: Partial<Extract<Field, { type: 'text' }>> = {}): Field => ({ type: 'text', key, label, default: def, ...o });
const area = (key: string, label: string, def = '', o: Partial<Extract<Field, { type: 'text' }>> = {}): Field => ({ type: 'text', key, label, default: def, multiline: true, ...o });
const count = (key: string, label: string, def: number, min: number, max: number, o: Partial<Extract<Field, { type: 'number' }>> = {}): Field => ({ type: 'number', key, label, default: def, min, max, ...o });
const pick = (key: string, label: string, def: string, options: [string, string, string?][], o: Partial<Extract<Field, { type: 'choice' }>> = {}): Field => ({
  type: 'choice',
  key,
  label,
  default: def,
  options: options.map(([value, lab, hint]) => ({ value, label: lab, hint })),
  ...o,
});
const flag = (key: string, label: string, def: boolean, hint?: string, o: Partial<Base> = {}): Field => ({ type: 'toggle', key, label, default: def, hint, ...o });

/** Print letters, or the joined writing taught in Indian schools. */
const letterStyle = (when?: (v: Values) => boolean) => pick('style', 'Letter style', 'print', [['print', 'Print letters'], ['cursive', 'Cursive']], { when });
const NAME = flag('name', 'Name line', true, 'A line for the child’s name at the top');
const KEY = flag('key', 'Answer page', true, 'A last page with the answers');
const KEY_OFF = flag('key', 'Answer page', false, 'A last page with the answers');

/** An example exam date: `add` days after the Monday four weeks from now, so samples are never in the past. */
function examDay(add: number): string {
  const d = new Date();
  d.setDate(d.getDate() + 28 + ((8 - d.getDay()) % 7) + add);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function timetableFields(title: string): Field[] {
  return [
    text('title', 'Title', title),
    count('days', 'Days', 6, 5, 7),
    count('periods', 'Periods a day', 8, 4, 10),
    text('start', 'First period starts at', '8:00', { placeholder: '8:00' }),
    count('minutes', 'Minutes per period', 40, 25, 90, { step: 5 }),
    count('breakafter', 'Short break after period', 4, 0, 9, { note: '0 for no break', maxFor: (v) => Number(v.periods) - 1 }),
    count('lunchafter', 'Lunch after period', 0, 0, 9, { note: '0 for no lunch', maxFor: (v) => Number(v.periods) - 1 }),
  ];
}

// ---------------------------------------------------------------------------
// Sections

export const KIDS_SECTIONS: SectionDef[] = [
  { id: 'learn', title: 'Learn', hint: 'Letters, numbers, shapes', icon: 'school' },
  { id: 'play', title: 'Play', hint: 'Mazes, puzzles, games', icon: 'game-controller' },
  { id: 'create', title: 'Create', hint: 'Tags, certificates, party kit', icon: 'color-palette' },
  { id: 'routine', title: 'Routine', hint: 'Charts and timetables', icon: 'sunny' },
];

export const STUDY_SECTIONS: SectionDef[] = [
  { id: 'paper', title: 'Paper', hint: 'Ruled, graph, dot, music', icon: 'reader' },
  { id: 'worksheets', title: 'Worksheets', hint: 'Maths practice with answers', icon: 'calculator' },
  { id: 'languages', title: 'Languages', hint: 'Handwriting, spelling, flashcards', icon: 'language' },
  { id: 'exams', title: 'Exams', hint: 'Papers, OMR, date sheets', icon: 'clipboard' },
  { id: 'notes', title: 'Notes', hint: 'Mind maps, Cornell, covers', icon: 'create' },
  { id: 'planner', title: 'Planner', hint: 'Timetable, attendance, countdown', icon: 'calendar' },
  { id: 'reference', title: 'Reference', hint: 'Periodic table, formulas, units', icon: 'library' },
];

// ---------------------------------------------------------------------------
// Kids tools

const SHAPE_OPTIONS: [string, string][] = [['star', 'Star'], ['heart', 'Heart'], ['house', 'House'], ['fish', 'Fish'], ['rocket', 'Rocket'], ['tree', 'Tree'], ['cat', 'Cat'], ['all', 'All 7']];

export const KIDS_TOOLS: ToolDef[] = [
  // Learn
  {
    id: 'abc-tracing', group: 'kids', section: 'learn', title: 'Alphabet tracing', hint: 'A–Z, a–z, cursive, अ आ इ, क ख ग', icon: 'pencil', keywords: 'cursive joined letters abc hindi swar vyanjan trace write',
    fields: [
      pick('set', 'Letters', 'caps', [['caps', 'A–Z'], ['small', 'a–z'], ['both', 'Aa'], ['swar', 'स्वर'], ['vyanjan', 'व्यंजन']], { columns: 3 }),
      letterStyle((v) => v.set !== 'swar' && v.set !== 'vyanjan'),
      count('from', 'Start at', 1, 1, 36, { when: (v) => v.set !== 'swar' && v.set !== 'vyanjan', maxFor: () => 26, note: '1 is A, 26 is Z' }),
      count('to', 'End at', 26, 1, 36, { when: (v) => v.set !== 'swar' && v.set !== 'vyanjan', maxFor: () => 26 }),
      count('dashed', 'Dotted copies in each row', 4, 1, 5),
      pick('rowh', 'Row size', '21', [['17', 'Small'], ['21', 'Normal'], ['26', 'Big']]),
      NAME,
    ],
    generate: alphabetTracing, docTitle: () => 'Letter tracing',
  },
  {
    id: 'number-tracing', group: 'kids', section: 'learn', title: 'Number tracing', hint: 'Trace 0 to 100', icon: 'keypad', keywords: 'numbers 1 to 100 trace write count',
    fields: [count('from', 'From', 1, 0, 99), count('to', 'To', 20, 1, 100), count('dashed', 'Dotted copies in each row', 4, 1, 5), pick('rowh', 'Row size', '21', [['17', 'Small'], ['21', 'Normal'], ['26', 'Big']]), NAME],
    generate: numberTracing, docTitle: (v) => `Number tracing ${v.from}-${v.to}`,
  },
  {
    id: 'name-tracing', group: 'kids', section: 'learn', title: 'Trace my name', hint: 'Their own name, big and dotted', icon: 'penLine', keywords: 'name write practice cursive joined',
    fields: [text('text', 'Name', 'Aarav', { placeholder: 'Type the name' }), letterStyle((v) => !/[\u0900-\u097f]/.test(String(v.text ?? ''))), count('rows', 'Rows', 8, 2, 12)],
    generate: nameTracing, docTitle: (v) => `Trace ${v.text}`,
  },
  {
    id: 'shapes', group: 'kids', section: 'learn', title: 'Shapes to colour', hint: '12 shapes with their names', icon: 'shapes', keywords: 'shapes colour circle square triangle',
    fields: [pick('lang', 'Names in', 'both', [['english', 'English'], ['hindi', 'हिन्दी'], ['both', 'Both']]), flag('dashed', 'Dotted outline', false, 'Trace the shape first, then colour')],
    generate: shapesSheet, docTitle: () => 'Shapes',
  },
  {
    id: 'counting', group: 'kids', section: 'learn', title: 'Counting', hint: 'Count the pictures and write the number', icon: 'calculator', keywords: 'count objects numbers',
    random: true, fields: [count('max', 'Count up to', 10, 3, 20), NAME, KEY_OFF], generate: countingSheet, docTitle: () => 'Counting',
  },
  {
    id: 'matching', group: 'kids', section: 'learn', title: 'Matching', hint: 'Join letters, words, numbers and shapes', icon: 'git-compare', keywords: 'match join lines letters words',
    random: true,
    fields: [pick('mode', 'Match', 'letter-word', [['letter-word', 'A → Apple'], ['hindi-word', 'अ → अनार'], ['case', 'A → a'], ['number-dots', '3 → ●●●'], ['shape-name', 'Shape → name']], { columns: 2 }), count('sheets', 'Sheets', 1, 1, 3), NAME, KEY_OFF],
    generate: matchingSheet, docTitle: () => 'Matching',
  },
  {
    id: 'odd-one-out', group: 'kids', section: 'learn', title: 'Odd one out', hint: 'Circle the one that is different', icon: 'locate', keywords: 'different circle logic',
    random: true, fields: [pick('mode', 'What is different', 'shape', [['shape', 'The shape'], ['size', 'The size'], ['fill', 'The fill']]), NAME, KEY_OFF], generate: oddOneOutSheet, docTitle: () => 'Odd one out',
  },
  {
    id: 'patterns', group: 'kids', section: 'learn', title: 'Patterns', hint: 'What comes next?', icon: 'repeat', keywords: 'pattern sequence next',
    random: true, fields: [NAME, KEY_OFF], generate: patternSheet, docTitle: () => 'Patterns',
  },
  // Play
  {
    id: 'maze', group: 'kids', section: 'play', title: 'Mazes', hint: 'New maze every time, with the way', icon: 'maze', keywords: 'maze labyrinth puzzle path',
    random: true,
    fields: [pick('size', 'Size', 'medium', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard'], ['expert', 'Expert']], { columns: 2 }), count('sheets', 'Mazes', 1, 1, 4), text('title', 'Title', 'Find the way out!'), flag('key', 'Page with the way', true)],
    generate: mazeSheets, docTitle: () => 'Maze',
  },
  {
    id: 'word-search', group: 'kids', section: 'play', title: 'Word search', hint: 'Your own words in a letter grid', icon: 'search', keywords: 'word search puzzle letters find',
    random: true,
    fields: [
      area('words', 'Words (one per line, A to Z)', 'CAT\nDOG\nSUN\nMOON\nSTAR\nTREE\nFISH\nBIRD\nBOOK\nRAIN', { placeholder: 'One word on each line' }),
      count('grid', 'Grid size', 12, 8, 18),
      pick('level', 'Directions', 'medium', [['easy', 'Across and down'], ['medium', '+ diagonals'], ['hard', '+ backwards']], { columns: 1 }),
      text('title', 'Title', 'Word search'),
      flag('key', 'Answer page', true),
    ],
    generate: wordSearchSheets, docTitle: (v) => String(v.title || 'Word search'),
  },
  {
    id: 'dot-to-dot', group: 'kids', section: 'play', title: 'Dot to dot', hint: 'Join 1, 2, 3 … to see the picture', icon: 'joinPaths', keywords: 'dots connect draw numbers',
    fields: [pick('shape', 'Picture', 'star', SHAPE_OPTIONS, { columns: 4 }), count('dots', 'Dots', 30, 10, 80, { step: 5 })],
    generate: dotToDotSheets, docTitle: () => 'Dot to dot',
  },
  {
    id: 'bingo', group: 'kids', section: 'play', title: 'Bingo cards', hint: 'Numbers or your own words', icon: 'apps', keywords: 'bingo game cards party',
    random: true,
    fields: [
      pick('mode', 'Card has', 'numbers', [['numbers', 'Numbers'], ['words', 'Words']]),
      count('size', 'Grid', 5, 3, 5, { note: '5 means 5 × 5 with a free middle' }),
      count('pages', 'Pages (4 cards each)', 1, 1, 6),
      text('title', 'Title', 'BINGO'),
      area('words', 'Words (one per line)', 'cat\ndog\nsun\nmoon\nstar\ntree\nfish\nbird\nbook\nrain\ncake\nball\nkite\nshoe\nhat\nbus\negg\ncow\nowl\nbee\nfan\nbag\ncup\nbed', { when: (v) => v.mode === 'words' }),
      flag('caller', 'Caller sheet', true, 'A page to tick numbers as you call them', { when: (v) => v.mode === 'numbers' }),
    ],
    generate: bingoSheets, docTitle: () => 'Bingo',
  },
  {
    id: 'boards', group: 'kids', section: 'play', title: 'Game boards', hint: 'Tic-tac-toe, snakes & ladders, sea battle', icon: 'dice', keywords: 'games board tic tac toe snakes ladders battleship dots boxes',
    random: (v) => v.game === 'snakes',
    fields: [pick('game', 'Game', 'snakes', [['snakes', 'Snakes & ladders'], ['tictactoe', 'Tic-tac-toe'], ['dots', 'Dots & boxes'], ['battleship', 'Sea battle']], { columns: 2 })],
    generate: boardGameSheets, docTitle: () => 'Game board',
  },
  {
    id: 'word-games', group: 'kids', section: 'play', title: 'Word games', hint: 'Unscramble or fill the missing letters', icon: 'text', keywords: 'words scramble missing letters spelling game',
    random: true,
    fields: [pick('mode', 'Game', 'scramble', [['scramble', 'Unscramble'], ['missing', 'Missing letters']]), area('words', 'Words (one per line)', 'apple\nbanana\nmango\norange\ngrapes\nlemon\nguava\nberry\npapaya\ncherry'), NAME, KEY],
    generate: wordGameSheets, docTitle: () => 'Word game',
  },
  {
    id: 'crafts', group: 'kids', section: 'play', title: 'Paper crafts', hint: 'Crown, mask, bookmarks, dice', icon: 'cut', keywords: 'craft crown mask bookmark dice cube cut paste',
    fields: [
      pick('item', 'Make a', 'crown', [['crown', 'Crown'], ['mask', 'Mask'], ['bookmarks', 'Bookmarks'], ['dice', 'Dice']], { columns: 2 }),
      pick('style', 'Mask style', 'hero', [['hero', 'Hero'], ['cat', 'Cat'], ['bunny', 'Bunny']], { when: (v) => v.item === 'mask' }),
      text('text', 'Bookmark words', 'Happy Reading', { when: (v) => v.item === 'bookmarks' }),
      text('name', 'Name (optional)', '', { when: (v) => v.item === 'bookmarks' }),
    ],
    generate: craftSheets, docTitle: (v) => `Paper ${v.item}`,
  },
  // Create
  { id: 'colouring', group: 'kids', section: 'create', title: 'Photo to colouring page', hint: 'Any photo becomes outlines to colour', icon: 'color-palette', href: '/kids/colouring', fields: [], keywords: 'colouring photo outline' },
  { id: 'stickers', group: 'kids', section: 'create', title: 'Name stickers', hint: 'Book labels with name, class, subject', icon: 'pricetags', href: '/kids/stickers', fields: [], keywords: 'stickers book labels' },
  { id: 'charts', group: 'kids', section: 'create', title: 'Wall charts', hint: 'ABC, अ आ इ, 1 to 100, tables', icon: 'poster', href: '/kids/charts', fields: [], keywords: 'charts alphabet numbers tables' },
  { id: 'bday-cards', group: 'kids', section: 'create', title: 'Birthday cards', hint: 'Greeting cards with a photo', icon: 'mail-open', href: '/cards?occasion=birthday', fields: [], keywords: 'birthday card greeting' },
  {
    id: 'name-tags', group: 'kids', section: 'create', title: 'Name tags', hint: 'Hello tags and school badges', icon: 'visitingCard', keywords: 'name tag badge hello school',
    fields: [area('names', 'Names (one per line)', '', { placeholder: 'Leave empty for blank tags' }), pick('style', 'Style', 'hello', [['hello', 'Hello, my name is'], ['school', 'School badge']]), text('extra', 'Class or school', ''), pick('per', 'Tags per page', '8', [['6', '6'], ['8', '8'], ['10', '10']])],
    generate: nameTags, docTitle: () => 'Name tags',
  },
  {
    id: 'kids-certificate', group: 'kids', section: 'create', title: 'Certificates', hint: 'Star of the week, well done and more', icon: 'ribbon', keywords: 'certificate award reward prize',
    fields: [
      pick('award', 'Award', 'star', [['star', 'Star of the Week'], ['welldone', 'Well Done!'], ['achievement', 'Achievement'], ['behaviour', 'Good Behaviour'], ['reading', 'Reading Champion'], ['helper', 'Best Helper'], ['attendance', '100% Attendance'], ['sports', 'Sports Winner']], { columns: 2 }),
      text('name', 'Child’s name', ''),
      area('reason', 'Because', 'For working hard and being kind to everyone.'),
      text('school', 'School (optional)', ''),
      text('date', 'Date (optional)', ''),
    ],
    generate: kidsCertificate, docTitle: (v) => `Certificate ${v.name || ''}`.trim(),
  },
  {
    id: 'party-kit', group: 'kids', section: 'create', title: 'Birthday party kit', hint: 'Invitations, bunting and thank-you cards', icon: 'gift', keywords: 'birthday party invitation banner bunting thank you',
    fields: [
      pick('kind', 'Make', 'invite', [['invite', 'Invitation'], ['bunting', 'Bunting'], ['thanks', 'Thank-you cards']]),
      text('name', 'Birthday child', '', { when: (v) => v.kind === 'invite' }),
      text('age', 'Age', '', { when: (v) => v.kind === 'invite' }),
      text('date', 'Date', '', { when: (v) => v.kind === 'invite' }),
      text('time', 'Time', '', { when: (v) => v.kind === 'invite' }),
      text('venue', 'Place', '', { when: (v) => v.kind === 'invite' }),
      text('rsvp', 'RSVP phone', '', { when: (v) => v.kind === 'invite' }),
      pick('per', 'Invitations per page', '1', [['1', 'One big'], ['4', 'Four small']], { when: (v) => v.kind === 'invite' }),
      text('text', 'Bunting words', 'HAPPY BIRTHDAY', { when: (v) => v.kind === 'bunting' }),
    ],
    generate: partyKit, docTitle: (v) => (v.kind === 'bunting' ? 'Party bunting' : v.kind === 'thanks' ? 'Thank-you cards' : 'Party invitation'),
  },
  // Routine
  {
    id: 'routine', group: 'kids', section: 'routine', title: 'Daily routine', hint: 'Weekly ticks or a time-by-time day', icon: 'sunny', keywords: 'routine daily morning schedule',
    fields: [pick('mode', 'Chart', 'week', [['week', 'Week of ticks'], ['day', 'Day by time']]), text('title', 'Title', ''), area('tasks', 'Tasks (one per line, empty for the usual)', ''), NAME],
    generate: routineChart, docTitle: () => 'Daily routine',
  },
  {
    id: 'chores', group: 'kids', section: 'routine', title: 'Chore & reward chart', hint: 'Tick chores, earn stars, win a reward', icon: 'trophy', keywords: 'chores reward stars weekly',
    fields: [text('title', 'Title', ''), area('tasks', 'Chores (one per line, empty for the usual)', '')], generate: choreChart, docTitle: () => 'Chore chart',
  },
  {
    id: 'star-chart', group: 'kids', section: 'routine', title: 'Star chart', hint: 'Colour a star for every good day', icon: 'star', keywords: 'stars reward sticker chart',
    fields: [text('title', 'Title', ''), count('stars', 'Number of stars', 20, 5, 50, { step: 5 }), text('goal', 'Prize at the end', '')], generate: starChart, docTitle: () => 'Star chart',
  },
  {
    id: 'kids-timetable', group: 'kids', section: 'routine', title: 'School timetable', hint: 'Periods, breaks and days', icon: 'calendarClock', keywords: 'timetable school periods class schedule',
    fields: timetableFields('My timetable'), generate: timetable, docTitle: () => 'Timetable',
  },
];

// ---------------------------------------------------------------------------
// Study tools

const PAPER_LINKS: [string, string, string][] = [
  ['wide-ruled', 'Ruled notebook', 'Wide or college lines'],
  ['graph-mm', 'Graph paper', '1 mm with 5 and 10 mm lines'],
  ['grid-5mm', 'Grid paper', '5 mm and 1 cm squares'],
  ['dot-grid', 'Dot grid', 'For journals and sketches'],
  ['isometric', 'Isometric', 'Triangles for 3D drawing'],
  ['handwriting-4line', 'Four-line', 'English handwriting lines'],
  ['hindi-practice', 'Hindi practice', 'Devanagari lines'],
  ['music-staff', 'Music staff', 'Five-line staves'],
];

/** The papers that do not look like ruled lines. */
const PAPER_ICONS: Record<string, AppIconName> = { 'graph-mm': 'grid', 'grid-5mm': 'apps', 'dot-grid': 'keypad', isometric: 'shapes', 'handwriting-4line': 'pencil', 'hindi-practice': 'language', 'music-staff': 'musical-notes' };

const paperTools: ToolDef[] = [
  ...PAPER_LINKS.map(
    ([id, title, hint]): ToolDef => ({ id: `paper-${id}`, group: 'study', section: 'paper', title, hint, icon: PAPER_ICONS[id] ?? 'reader', href: `/paper?type=${id}`, fields: [], keywords: 'paper ruled lined notebook graph grid' })
  ),
  { id: 'paper-all', group: 'study', section: 'paper', title: 'All 22 papers', hint: 'Planners, calendars, worksheets and more', icon: 'docs', href: '/paper', fields: [], keywords: 'paper all planner calendar' },
];

export const STUDY_TOOLS: ToolDef[] = [
  ...paperTools,
  // Worksheets
  {
    id: 'maths', group: 'study', section: 'worksheets', title: 'Maths sheets', hint: 'Sums with answers, new every print', icon: 'calculator', keywords: 'maths math sums addition subtraction multiplication division worksheet',
    random: true,
    fields: [
      pick('op', 'Sums', 'add', [['add', 'Add +'], ['sub', 'Subtract −'], ['mul', 'Multiply ×'], ['div', 'Divide ÷'], ['mix', 'Mixed']], { columns: 3 }),
      count('level', 'Difficulty', 2, 1, 4, { note: '1 is easiest, 4 is hardest' }),
      count('count', 'Number of sums', 20, 4, 60, { step: 2 }),
      pick('layout', 'Layout', 'vertical', [['vertical', 'Stacked'], ['horizontal', 'In a line']]),
      NAME, KEY,
    ],
    generate: mathsSheet, docTitle: () => 'Maths sheet',
  },
  {
    id: 'tables', group: 'study', section: 'worksheets', title: 'Times tables', hint: 'To read, practise or test', icon: 'hash', keywords: 'tables multiplication practice test',
    random: (v) => v.style === 'test',
    fields: [pick('style', 'Sheet', 'list', [['list', 'To read'], ['practice', 'To fill'], ['test', 'Shuffled test']]), count('from', 'From table', 2, 1, 30), count('to', 'To table', 12, 1, 30), count('upto', 'Up to ×', 10, 5, 20)],
    generate: timesTables, docTitle: (v) => `Tables ${v.from} to ${v.to}`,
  },
  {
    id: 'times-grid', group: 'study', section: 'worksheets', title: 'Multiplication grid', hint: 'Filled chart or one to complete', icon: 'grid', keywords: 'grid multiplication square chart',
    fields: [count('size', 'Grid up to', 12, 5, 20), flag('filled', 'Filled in', true, 'Off gives an empty grid to complete')], generate: timesGrid, docTitle: () => 'Multiplication grid',
  },
  {
    id: 'number-line', group: 'study', section: 'worksheets', title: 'Number lines', hint: 'Fill the gaps or mark a number', icon: 'ruler', keywords: 'number line missing mark',
    random: (v) => v.mode !== 'plain',
    fields: [pick('mode', 'Sheet', 'missing', [['missing', 'Missing numbers'], ['mark', 'Mark a number'], ['plain', 'Plain lines']]), count('from', 'Start near', 0, -1000, 1000, { step: 5 }), count('step', 'Count in', 1, 1, 100), count('ticks', 'Marks on a line', 11, 6, 21), count('lines', 'Lines', 8, 3, 12)],
    generate: numberLines, docTitle: () => 'Number lines',
  },
  {
    id: 'clocks', group: 'study', section: 'worksheets', title: 'Clock reading', hint: 'Read the time or draw the hands', icon: 'alarm', keywords: 'clock time read analog',
    random: true,
    fields: [pick('mode', 'Task', 'read', [['read', 'Read the time'], ['draw', 'Draw the hands']]), pick('per', 'Clocks per page', '9', [['4', '4'], ['6', '6'], ['9', '9'], ['12', '12']]), pick('precision', 'Times', 'quarter', [['hour', 'O’clock'], ['half', 'Half past'], ['quarter', 'Quarters'], ['five', 'Five minutes']], { columns: 2 }), NAME, KEY],
    generate: clockSheet, docTitle: () => 'Clock reading',
  },
  {
    id: 'fractions', group: 'study', section: 'worksheets', title: 'Fractions', hint: 'Name or shade pies and bars', icon: 'pie-chart', keywords: 'fractions pie bar shade',
    random: true,
    fields: [pick('mode', 'Task', 'name', [['name', 'Write the fraction'], ['shade', 'Shade the fraction']]), pick('shape', 'Pictures', 'mixed', [['mixed', 'Mixed'], ['pie', 'Pies'], ['bar', 'Bars']]), count('maxden', 'Biggest bottom number', 8, 4, 12), count('count', 'Pictures', 9, 4, 12), NAME, KEY],
    generate: fractionSheet, docTitle: () => 'Fractions',
  },
  {
    id: 'place-value', group: 'study', section: 'worksheets', title: 'Place value', hint: 'Expanded form and place charts', icon: 'layers', keywords: 'place value expanded form lakh thousand',
    random: true,
    fields: [pick('mode', 'Sheet', 'expand', [['expand', 'Expanded form'], ['chart', 'Place chart']]), count('digits', 'Digits', 4, 2, 7), pick('system', 'Number system', 'indian', [['indian', 'Indian (lakh)'], ['intl', 'International']], { when: (v) => Number(v.digits) >= 6 }), count('count', 'Numbers', 10, 4, 14), NAME, KEY],
    generate: placeValueSheet, docTitle: () => 'Place value',
  },
  {
    id: 'number-sense', group: 'study', section: 'worksheets', title: 'Number sense', hint: 'Compare, order and skip-count', icon: 'swap-vertical', keywords: 'compare order greater less skip counting ascending descending',
    random: true,
    fields: [pick('mode', 'Sheet', 'compare', [['compare', '> < ='], ['order-up', 'Ascending'], ['order-down', 'Descending'], ['skip', 'Skip counting']], { columns: 2 }), count('digits', 'Digits', 2, 1, 4, { when: (v) => v.mode !== 'skip' }), count('step', 'Count in', 5, 1, 100, { when: (v) => v.mode === 'skip' }), NAME, KEY],
    generate: numberSense, docTitle: () => 'Number sense',
  },
  // Languages
  {
    id: 'handwriting', group: 'study', section: 'languages', title: 'Handwriting practice', hint: 'Your sentence, dotted to trace and copy', icon: 'penLine', keywords: 'cursive joined handwriting writing practice english hindi trace sentence',
    fields: [pick('script', 'Language', 'english', [['english', 'English'], ['hindi', 'हिन्दी']]), letterStyle((v) => v.script !== 'hindi'), area('text', 'Words to practise', 'The quick brown fox jumps over the lazy dog.', { when: (v) => v.script !== 'hindi' }), area('texthi', 'Words to practise', 'सूरज पूरब से निकलता है। पेड़ हमें छाया और फल देते हैं।', { when: (v) => v.script === 'hindi' }), count('size', 'Letter size', 9, 6, 14), count('copies', 'Lines to copy', 1, 1, 3), NAME],
    generate: handwriting, docTitle: () => 'Handwriting practice',
  },
  {
    id: 'spelling', group: 'study', section: 'languages', title: 'Spelling practice', hint: 'Trace, write and check your words', icon: 'text', keywords: 'spelling words write copy missing letters',
    random: (v) => v.mode === 'missing',
    fields: [pick('mode', 'Sheet', 'write', [['write', 'Look, cover, write'], ['copy', 'Trace and write'], ['missing', 'Missing letters']], { columns: 1 }), area('words', 'Words (one per line)', 'because\nfriend\nschool\nbeautiful\nfamily\nanimal\nwater\nhouse'), NAME, flag('key', 'Answer page', true, 'A last page with the answers', { when: (v) => v.mode === 'missing' })],
    generate: wordGameSheets, docTitle: () => 'Spelling practice',
  },
  {
    id: 'flashcards', group: 'study', section: 'languages', title: 'Flashcards', hint: 'Cut-out cards, front and back', icon: 'flashcards', keywords: 'flashcards vocabulary cards revise cut',
    fields: [area('cards', 'Cards (word = meaning)', 'brave = showing courage\nancient = very old\nenormous = very big\nfragile = easily broken'), pick('sides', 'Print', 'both', [['both', 'Front and back'], ['front', 'Front only']])],
    generate: flashcards, docTitle: () => 'Flashcards',
  },
  {
    id: 'vocab', group: 'study', section: 'languages', title: 'Word book', hint: 'Word, meaning and a sentence', icon: 'book', keywords: 'vocabulary word book meaning sentence',
    fields: [text('title', 'Title', ''), area('words', 'Words already known (optional)', ''), NAME], generate: vocabLog, docTitle: () => 'Word book',
  },
  // Exams
  {
    id: 'datesheet', group: 'study', section: 'exams', title: 'Exam date sheet', hint: 'Dates, days, subjects and times', icon: 'calendarDay', keywords: 'exam date sheet schedule timetable',
    fields: [text('title', 'Title', 'Exam date sheet'), text('class', 'Class', ''), text('term', 'Exam', 'Half yearly'), area('rows', 'Date | Subject | Time (one per line)', `${examDay(0)} | English | 10:00 – 12:00\n${examDay(2)} | Maths | 10:00 – 12:00\n${examDay(4)} | Science | 10:00 – 12:00`)],
    generate: examDateSheet, docTitle: () => 'Exam date sheet',
  },
  { id: 'remove-handwriting', group: 'study', section: 'exams', title: 'Remove handwriting', hint: 'A filled worksheet becomes a clean one', icon: 'eraser', href: '/remove-handwriting', fields: [], keywords: 'worksheet erase answers homework rub out clean pen pencil' },
  { id: 'exam-photo', group: 'study', section: 'exams', title: 'Exam form photo', hint: 'Photo and signature at the exact pixels and KB', icon: 'signature', href: '/exam-photo', fields: [], keywords: 'photo signature resize kb pixels ssc upsc neet jee ibps rrb gate form upload' },
  {
    id: 'omr', group: 'study', section: 'exams', title: 'OMR answer sheet', hint: 'Bubbles for 10 to 100 questions', icon: 'bubbles', keywords: 'omr bubble answer sheet mcq roll number',
    fields: [text('title', 'Title', 'Answer sheet'), count('count', 'Questions', 50, 10, 100, { step: 5 }), count('options', 'Options', 4, 4, 5, { note: '4 is A–D, 5 is A–E' }), count('digits', 'Roll number digits', 6, 4, 8)],
    generate: omrSheet, docTitle: () => 'OMR sheet',
  },
  {
    id: 'answer-sheet', group: 'study', section: 'exams', title: 'Answer sheets', hint: 'Header, margin and ruled lines', icon: 'docType', keywords: 'answer sheet exam lines paper',
    fields: [text('school', 'School', ''), text('exam', 'Exam', 'Answer sheet'), count('pages', 'Pages', 4, 1, 10), count('gap', 'Line spacing (mm)', 8, 6, 10)],
    generate: answerSheet, docTitle: () => 'Answer sheets',
  },
  {
    id: 'question-paper', group: 'study', section: 'exams', title: 'Question paper', hint: 'Sections, marks and space to answer', icon: 'docHelp', keywords: 'question paper exam marks sections test',
    fields: [
      text('school', 'School', ''), text('exam', 'Exam', 'Unit Test'), text('subject', 'Subject', ''), text('class', 'Class', ''), text('time', 'Time', '1 hour'), text('marks', 'Maximum marks (empty to add up)', ''),
      area('instructions', 'Instructions', 'All questions are compulsory. Write neatly.'),
      pick('space', 'Space under each question', 'lines', [['none', 'None'], ['lines', '2 lines'], ['space', '4 lines']]),
      area('questions', 'Questions (empty for a blank paper)', '# Section A\nWhat is 7 × 8? | 1\n# Section B\nWrite two uses of water. | 2', { placeholder: '# Section A\nQuestion text | marks' }),
    ],
    generate: questionPaper, docTitle: (v) => `${v.exam || 'Question paper'} ${v.subject || ''}`.trim(),
  },
  {
    id: 'quiz', group: 'study', section: 'exams', title: 'Quiz maker', hint: 'Questions with four options and a key', icon: 'docCheck', keywords: 'quiz mcq test questions options answer key',
    fields: [text('title', 'Title', 'Quick quiz'), area('quiz', 'Question | A | B | C | D | answer', 'Which planet is closest to the Sun? | Venus | Mercury | Earth | Mars | B\nHow many days are in a week? | 5 | 6 | 7 | 8 | C\nName the capital of India. | Delhi'), NAME, KEY],
    generate: quizSheet, docTitle: (v) => String(v.title || 'Quiz'),
  },
  // Notes
  {
    id: 'mindmap', group: 'study', section: 'notes', title: 'Mind map', hint: 'A topic with branches to fill', icon: 'git-network', keywords: 'mind map brainstorm topic branches',
    fields: [text('topic', 'Central topic', ''), count('branches', 'Branches', 6, 3, 8), area('labels', 'Branch names (one per line, optional)', ''), flag('sub', 'Sub-branch lines', true, 'Short lines to write details (up to 6 branches)')], generate: mindMap, docTitle: () => 'Mind map',
  },
  { id: 'flowchart', group: 'study', section: 'notes', title: 'Flow chart', hint: 'Start, steps, a question and end', icon: 'mindmap', keywords: 'flow chart flowchart process decision', fields: [pick('style', 'Chart', 'decision', [['decision', 'With a yes / no question'], ['steps', 'Simple steps']])], generate: flowChart, docTitle: () => 'Flow chart' },
  { id: 'cornell', group: 'study', section: 'notes', title: 'Cornell notes', hint: 'Cues, notes and a summary box', icon: 'notebook', keywords: 'cornell notes lecture cues summary', fields: [count('pages', 'Pages', 2, 1, 8), count('gap', 'Line spacing (mm)', 8, 6, 10)], generate: cornellNotes, docTitle: () => 'Cornell notes' },
  {
    id: 'revision', group: 'study', section: 'notes', title: 'Revision planner', hint: 'Tick each topic through 3 revisions', icon: 'refresh', keywords: 'revision planner topics revise exam',
    fields: [text('title', 'Title', ''), area('topics', 'Topics (one per line)', '')], generate: revisionPlanner, docTitle: () => 'Revision planner',
  },
  {
    id: 'formula-sheet', group: 'study', section: 'notes', title: 'Formula sheet', hint: 'Your notes in small print', icon: 'calculator', keywords: 'formula cheat sheet notes small revision',
    fields: [text('title', 'Title', 'Formula sheet'), area('text', 'Formulas and notes (start a line with # for a heading)', '# Area\nSquare = a × a\nRectangle = l × b\nCircle = π r²\n# Speed\nSpeed = distance ÷ time'), count('columns', 'Columns', 2, 1, 3), count('size', 'Letter size', 3.6, 2.8, 5, { step: 0.2 })],
    generate: formulaSheet, docTitle: (v) => String(v.title || 'Formula sheet'),
  },
  { id: 'summary', group: 'study', section: 'notes', title: 'Chapter summary', hint: 'Key words, points, diagram and recap', icon: 'bookmark', keywords: 'chapter summary notes recap key points', fields: [text('title', 'Title', '')], generate: chapterSummary, docTitle: () => 'Chapter summary' },
  { id: 'assignments', group: 'study', section: 'notes', title: 'Assignment tracker', hint: 'What is due, and when', icon: 'clipboard', keywords: 'assignment homework tracker due', fields: [text('title', 'Title', ''), area('subjects', 'Subjects (one per line, optional)', 'Maths\nEnglish\nScience\nHindi\nSocial science')], generate: assignmentTracker, docTitle: () => 'Assignment tracker' },
  { id: 'reading-log', group: 'study', section: 'notes', title: 'Reading log', hint: 'Books read, with star ratings', icon: 'library', keywords: 'reading log books', fields: [text('title', 'Title', '')], generate: readingLog, docTitle: () => 'Reading log' },
  {
    id: 'lab-report', group: 'study', section: 'notes', title: 'Lab report', hint: 'Practical file cover and report pages', icon: 'flask', keywords: 'lab practical file report science experiment aim procedure',
    fields: [text('school', 'School', '', { when: (v) => v.cover === true }), text('subject', 'Subject', 'Physics'), text('session', 'Session', '', { when: (v) => v.cover === true }), flag('cover', 'Cover page', true), count('copies', 'Report pages', 2, 1, 6)], generate: labReport, docTitle: (v) => `${v.subject || ''} practical`.trim(),
  },
  {
    id: 'project-cover', group: 'study', section: 'notes', title: 'Project cover', hint: 'Framed front page for a file or project', icon: 'certificate', keywords: 'project cover front page file title school',
    fields: [text('title', 'Project title', 'My Project'), text('subject', 'Subject', ''), text('school', 'School', ''), text('name', 'Name', ''), text('class', 'Class and section', ''), text('roll', 'Roll number', ''), text('teacher', 'Submitted to', ''), text('session', 'Session', ''), pick('style', 'Frame', 'double', [['double', 'Double'], ['rounded', 'Rounded'], ['stars', 'Stars']])],
    generate: projectCover, docTitle: (v) => String(v.title || 'Project cover'),
  },
  // Planner
  { id: 'timetable', group: 'study', section: 'planner', title: 'Class timetable', hint: 'Periods, breaks and days', icon: 'calendarClock', keywords: 'timetable class periods schedule weekly', fields: timetableFields('Class timetable'), generate: timetable, docTitle: () => 'Timetable' },
  {
    id: 'monthly', group: 'study', section: 'planner', title: 'Monthly study planner', hint: 'Calendar with goals and deadlines', icon: 'calendar', keywords: 'monthly planner calendar goals month study',
    fields: [count('month', 'Month', new Date().getMonth() + 1, 1, 12), count('year', 'Year', new Date().getFullYear(), 2000, 2100), flag('monday', 'Week starts on Monday', true)], generate: monthlyPlanner, docTitle: () => 'Study planner',
  },
  {
    id: 'countdown', group: 'study', section: 'planner', title: 'Exam countdown', hint: 'Days left and a prep checklist', icon: 'hourglass', keywords: 'exam countdown days left preparation',
    fields: [text('title', 'Title', ''), area('exams', 'Subject | date (one per line)', `Maths | ${examDay(0)}\nScience | ${examDay(2)}\nEnglish | ${examDay(4)}`)], generate: examCountdown, docTitle: () => 'Exam countdown',
  },
  {
    id: 'attendance', group: 'study', section: 'planner', title: 'Attendance sheet', hint: 'A month of days for the whole class', icon: 'people', keywords: 'attendance register class students month present absent',
    fields: [text('class', 'Class', ''), count('month', 'Month', new Date().getMonth() + 1, 1, 12), count('year', 'Year', new Date().getFullYear(), 2000, 2100), area('names', 'Student names (one per line, optional)', ''), count('rows', 'Blank rows', 30, 10, 45, { note: 'Used when no names are typed' })],
    generate: attendanceSheet, docTitle: () => 'Attendance',
  },
  {
    id: 'syllabus', group: 'study', section: 'planner', title: 'Syllabus tracker', hint: 'Learnt, revised and tested for each chapter', icon: 'checkmark-done', keywords: 'syllabus tracker chapters learnt revised',
    fields: [text('title', 'Title', ''), area('syllabus', 'Subject: chapter, chapter … (one subject per line)', 'Maths: Fractions, Decimals, Geometry\nScience: Plants, Animals, Light')], generate: syllabusTracker, docTitle: () => 'Syllabus tracker',
  },
  {
    id: 'day-planner', group: 'study', section: 'planner', title: 'Study day planner', hint: 'Every hour of the day', icon: 'today', keywords: 'day planner hourly study schedule',
    fields: [text('title', 'Title', ''), count('from', 'From (hour)', 5, 0, 12), count('to', 'Until (hour)', 22, 13, 24), pick('step', 'Slots', '60', [['60', 'Every hour'], ['30', 'Every half hour']])], generate: dayPlanner, docTitle: () => 'Study day',
  },
  // Reference
  { id: 'periodic', group: 'study', section: 'reference', title: 'Periodic table', hint: 'All 118 elements, to learn or fill', icon: 'nuclear', keywords: 'periodic table elements chemistry', fields: [pick('mode', 'Table', 'full', [['full', 'With names'], ['symbols', 'Symbols only'], ['blank', 'Blank (write the symbols)']], { columns: 1 })], generate: periodicTable, docTitle: () => 'Periodic table' },
  { id: 'number-ref', group: 'study', section: 'reference', title: 'Squares, primes, tables', hint: 'Squares and cubes, primes to 100, tables to 20', icon: 'stats-chart', keywords: 'squares cubes roots primes tables reference', fields: [pick('mode', 'Sheet', 'squares', [['squares', 'Squares & cubes'], ['primes', 'Primes to 100'], ['tables', 'Tables 1–20']], { columns: 1 })], generate: numberReference, docTitle: () => 'Number reference' },
  { id: 'roman', group: 'study', section: 'reference', title: 'Roman numerals', hint: 'I to L, bigger numbers and the rules', icon: 'landmark', keywords: 'roman numerals', fields: [], generate: () => romanNumerals(), docTitle: () => 'Roman numerals' },
  { id: 'units', group: 'study', section: 'reference', title: 'Units & conversions', hint: 'Length, weight, time, money, area', icon: 'speedometer', keywords: 'units conversion metric length weight', fields: [], generate: () => unitsChart(), docTitle: () => 'Units and conversions' },
  { id: 'formulas', group: 'study', section: 'reference', title: 'Maths formulas', hint: 'Area, volume, algebra, trigonometry', icon: 'extension-puzzle', keywords: 'maths formulas geometry algebra trigonometry', fields: [pick('level', 'Level', 'middle', [['primary', 'Primary'], ['middle', 'Classes 6–10']])], generate: mathsFormulas, docTitle: () => 'Maths formulas' },
  { id: 'grammar', group: 'study', section: 'reference', title: 'English grammar', hint: 'Parts of speech, tenses, punctuation', icon: 'heading', keywords: 'english grammar tenses punctuation', fields: [], generate: () => englishGrammar(), docTitle: () => 'English grammar' },
  { id: 'charts-link', group: 'study', section: 'reference', title: 'Alphabet & number charts', hint: 'ABC, अ आ इ, 1 to 100, tables', icon: 'grid', href: '/kids/charts', fields: [], keywords: 'alphabet charts numbers wall' },
];

export function findTool(group: ToolGroup, id: string | undefined): ToolDef | undefined {
  return (group === 'kids' ? KIDS_TOOLS : STUDY_TOOLS).find((tool) => tool.id === id);
}

export function toolsOf(group: ToolGroup) {
  return group === 'kids' ? KIDS_TOOLS : STUDY_TOOLS;
}

/** True when "New problems" changes the sheet with these options. */
export function canShuffle(tool: ToolDef, values: Values) {
  return typeof tool.random === 'function' ? tool.random(values) : tool.random === true;
}

/** The field with its limit for the other options as they are now. */
export function fieldNow(field: Field, values: Values): Field {
  return field.type === 'number' && field.maxFor ? { ...field, max: Math.max(field.min, Math.min(field.max, field.maxFor(values))) } : field;
}

/** Default values of a tool's fields. */
export function defaultValues(tool: ToolDef): Values {
  const out: Values = {};
  for (const field of tool.fields) out[field.key] = field.default;
  if (tool.random) out.seed = 1;
  return out;
}

export function toolDocTitle(tool: ToolDef, values: Values) {
  return tool.docTitle?.(values) || tool.title;
}

/** Tools matching a search, by title, hint and keywords. */
export function searchTools(list: ToolDef[], query: string) {
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return list;
  return list.filter((tool) => {
    const hay = `${tool.title} ${tool.hint} ${tool.keywords ?? ''}`.toLowerCase();
    return words.every((word) => hay.includes(word));
  });
}
