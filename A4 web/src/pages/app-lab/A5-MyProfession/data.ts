/** Sample content for A5 "My Profession": who the user is decides what the app shows first. */
import type { IconName } from './icons';

export type PersonaId = 'advocate' | 'officer' | 'police' | 'teacher' | 'student' | 'parent' | 'shop';

export interface Doc { t: string; s: string; icon: IconName; plus?: boolean; tool?: boolean }
export interface Person { tag: string; name: string; rel: 'S/o' | 'D/o' | 'W/o'; father: string; age: string; address: string; place: string; since: string }
export interface Group { title: string; docs: Doc[] }

export interface Persona {
  id: PersonaId;
  label: string;
  glyph: IconName;
  /** Persona colours: soft background, fill inside icons, accent ink. */
  tint: string;
  fill: string;
  ink: string;
  name: string;
  role: string;
  hello: string;
  top: Doc[];
  today: string[];
  people: Person[];
  groups: Group[];
  details: string[];
}

const me = (p: Partial<Person> & Pick<Person, 'name' | 'father' | 'address' | 'place'>): Person => ({ tag: 'Me', rel: 'S/o', age: '34', since: 'March 2019', ...p });

export const PERSONAS: Persona[] = [
  {
    id: 'advocate', label: 'Advocate', glyph: 'scales', tint: '#ece6ff', fill: '#d6cbff', ink: '#5b3fc4',
    name: 'Meera Kapoor', role: 'Advocate · Saket District Court', hello: 'Two hearings today',
    top: [
      { t: 'Affidavit', s: 'Address, name change, income', icon: 'stamp', tool: true },
      { t: 'Rent agreement', s: '11 months, with witnesses', icon: 'pen' },
      { t: 'Power of attorney', s: 'Special POA', icon: 'scales' },
      { t: 'Legal notice', s: 'Cheque bounce, recovery', icon: 'letter' },
    ],
    today: ['Print 2 copies of the Sharma affidavit', 'Vakalatnama cover for 11:30 hearing', 'List of dates for Court 14'],
    people: [
      me({ tag: 'Me', name: 'Meera Kapoor', rel: 'D/o', father: 'Rajiv Kapoor', age: '38', address: 'C-42, Saket, New Delhi 110017', place: 'New Delhi' }),
      { tag: 'Client', name: 'Rakesh Sharma', rel: 'S/o', father: 'Om Prakash Sharma', age: '45', address: 'H.No. 118, Sector 7, R.K. Puram, New Delhi 110022', place: 'New Delhi', since: 'June 2016' },
    ],
    groups: [
      { title: 'Court & affidavits', docs: [
        { t: 'Address affidavit', s: 'Proof of residence', icon: 'stamp', tool: true },
        { t: 'Name change', s: 'After marriage, spelling', icon: 'stamp' },
        { t: 'Gap year', s: 'For admissions', icon: 'stamp' },
        { t: 'Lost document', s: 'Marksheet, RC, passport', icon: 'search' },
        { t: 'Vakalatnama cover', s: 'With case details', icon: 'scales', plus: true },
        { t: 'List of dates', s: 'Chronology table', icon: 'calendar' },
      ] },
      { title: 'Agreements & notices', docs: [
        { t: 'Rent agreement', s: '11 months', icon: 'pen' },
        { t: 'Special power of attorney', s: 'Property, bank', icon: 'scales' },
        { t: 'Legal notice', s: 'Cheque bounce', icon: 'letter' },
        { t: 'Indemnity bond', s: 'With surety', icon: 'shield', plus: true },
      ] },
    ],
    details: ['Meera Kapoor', 'Enrolment D/1462/2011', 'C-42, Saket'],
  },
  {
    id: 'teacher', label: 'Teacher', glyph: 'board', tint: '#fff1c7', fill: '#ffe08a', ink: '#946200',
    name: 'Sunita Verma', role: 'Teacher · Govt. Sr. Sec. School, Jaipur', hello: 'Class 7B maths test on Friday',
    top: [
      { t: 'Worksheet', s: 'Maths, Hindi, EVS', icon: 'pencil' },
      { t: 'Timetable', s: 'Class and exam', icon: 'calendar' },
      { t: 'Attendance register', s: '40 students, monthly', icon: 'book' },
      { t: 'Certificate', s: 'Merit, participation', icon: 'ribbon' },
    ],
    today: ['Print 38 fraction worksheets', 'Sports day participation certificates', 'Leave application for 2 Jan'],
    people: [
      me({ tag: 'Me', name: 'Sunita Verma', rel: 'W/o', father: 'Anil Verma', age: '41', address: '27, Shastri Nagar, Jaipur 302016', place: 'Jaipur', since: 'July 2015' }),
      { tag: 'Student', name: 'Ritika Meena', rel: 'D/o', father: 'Suresh Meena', age: '13', address: 'Vill. Kanota, Jaipur 303012', place: 'Jaipur', since: 'April 2013' },
    ],
    groups: [
      { title: 'For your class', docs: [
        { t: 'Maths worksheet', s: 'Auto-numbered sums', icon: 'pencil' },
        { t: 'Lesson plan', s: 'Weekly format', icon: 'board' },
        { t: 'Mark sheet', s: 'Term results', icon: 'calendar', plus: true },
        { t: 'Class notice', s: 'For parents', icon: 'letter' },
      ] },
      { title: 'School office', docs: [
        { t: 'Attendance register', s: 'Monthly', icon: 'book' },
        { t: 'Bonafide certificate', s: 'With school seal', icon: 'ribbon' },
        { t: 'Leave application', s: 'To the principal', icon: 'pen' },
      ] },
    ],
    details: ['Sunita Verma', 'TGT Maths', 'Shastri Nagar'],
  },
  {
    id: 'officer', label: 'Govt. officer', glyph: 'pillars', tint: '#d9f1e3', fill: '#a8e2c2', ink: '#007a36',
    name: 'Rajesh Kumar', role: 'Naib Tehsildar · Tehsil Sadar, Lucknow', hello: '6 applications waiting',
    top: [
      { t: 'Office order', s: 'With file number', icon: 'pillars' },
      { t: 'NOC', s: 'No objection certificate', icon: 'shield' },
      { t: 'Visitor register', s: 'Date, purpose, sign', icon: 'book' },
      { t: 'Letterhead', s: 'Department letter', icon: 'letter' },
    ],
    today: ['Sign and print 6 caste certificates', 'Dak register for this week', 'Notice: office closed on 1 Jan'],
    people: [
      me({ tag: 'Me', name: 'Rajesh Kumar', father: 'Shiv Narayan', age: '46', address: 'Type-III, 14 Officers Colony, Lucknow 226001', place: 'Lucknow', since: 'August 2021' }),
      { tag: 'Applicant', name: 'Mohd. Irfan', rel: 'S/o', father: 'Mohd. Saleem', age: '29', address: 'Mohalla Chowk, Lucknow 226003', place: 'Lucknow', since: 'Since birth' },
    ],
    groups: [
      { title: 'Office desk', docs: [
        { t: 'Office order', s: 'Numbered', icon: 'pillars' },
        { t: 'Office memorandum', s: 'OM format', icon: 'letter' },
        { t: 'Noting sheet', s: 'File notes', icon: 'pencil' },
        { t: 'Public notice', s: 'Notice board', icon: 'bell' },
      ] },
      { title: 'Registers', docs: [
        { t: 'Visitor register', s: 'With signature', icon: 'book' },
        { t: 'Dak register', s: 'In and out', icon: 'inbox' },
        { t: 'Movement register', s: 'Staff', icon: 'calendar' },
      ] },
    ],
    details: ['Rajesh Kumar', 'Tehsil Sadar', 'File no. T-14/2026'],
  },
  {
    id: 'police', label: 'Police', glyph: 'shield', tint: '#dff0ff', fill: '#aed6fb', ink: '#1f5e9e',
    name: 'SI Anil Yadav', role: 'Sub-Inspector · PS Kotwali, Indore', hello: 'Night duty from 8 pm',
    top: [
      { t: 'Complaint to SHO', s: 'Written complaint', icon: 'shield' },
      { t: 'Daily diary', s: 'Roznamcha page', icon: 'book' },
      { t: 'Missing person', s: 'Poster with photo', icon: 'photo' },
      { t: 'Duty roster', s: 'Weekly shifts', icon: 'calendar' },
    ],
    today: ['Print missing person poster (20 copies)', 'Duty roster for next week', 'Lost article report for Mr. Joshi'],
    people: [
      me({ tag: 'Me', name: 'Anil Yadav', father: 'Ramesh Yadav', age: '36', address: 'Police Lines, Block C-9, Indore 452001', place: 'Indore', since: 'May 2020' }),
      { tag: 'Complainant', name: 'Pradeep Joshi', rel: 'S/o', father: 'Vinod Joshi', age: '52', address: '56, Rajwada Road, Indore 452002', place: 'Indore', since: 'January 2001' },
    ],
    groups: [
      { title: 'Station work', docs: [
        { t: 'Complaint to SHO', s: 'Theft, fraud, lost', icon: 'shield' },
        { t: 'Lost article report', s: 'For the citizen', icon: 'search' },
        { t: 'Daily diary', s: 'Roznamcha', icon: 'book' },
        { t: 'Cyber awareness poster', s: 'Public', icon: 'bell', plus: true },
      ] },
      { title: 'Notices', docs: [
        { t: 'Missing person', s: 'With photo', icon: 'photo' },
        { t: 'Public notice', s: 'Traffic, events', icon: 'letter' },
      ] },
    ],
    details: ['SI Anil Yadav', 'Belt no. 2214', 'PS Kotwali'],
  },
  {
    id: 'student', label: 'Student', glyph: 'cap', tint: '#ffe2d9', fill: '#ffc0ad', ink: '#b8441f',
    name: 'Aarav Sharma', role: 'Class 12 · Science · Pune', hello: 'Boards in 64 days',
    top: [
      { t: 'Revision sheet', s: 'One page per chapter', icon: 'pencil' },
      { t: 'Exam planner', s: '64 days to boards', icon: 'calendar' },
      { t: 'Cornell notes', s: 'Cue, notes, summary', icon: 'book' },
      { t: 'Text from photo', s: 'Snap a page, edit it', icon: 'ocr' },
    ],
    today: ['Print physics formula sheet', 'Revise chapter 4, organic chemistry', 'Gap year affidavit for college form'],
    people: [
      me({ tag: 'Me', name: 'Aarav Sharma', father: 'Vikas Sharma', age: '18', address: 'Flat 9, Shivneri Apts, Kothrud, Pune 411038', place: 'Pune', since: 'June 2012' }),
      { tag: 'Father', name: 'Vikas Sharma', rel: 'S/o', father: 'Late Mohan Sharma', age: '49', address: 'Flat 9, Shivneri Apts, Kothrud, Pune 411038', place: 'Pune', since: 'June 2012' },
    ],
    groups: [
      { title: 'Study desk', docs: [
        { t: 'Revision planner', s: 'Weekly', icon: 'calendar' },
        { t: 'Lined, grid, Cornell', s: 'Blank pages', icon: 'book' },
        { t: 'Syllabus tracker', s: 'Tick chapters', icon: 'pencil' },
        { t: 'Project report cover', s: 'With index', icon: 'ribbon', plus: true },
      ] },
      { title: 'From your phone', docs: [
        { t: 'Text from photo', s: 'English and Hindi', icon: 'ocr' },
        { t: 'Merge PDFs', s: 'Notes in one file', icon: 'merge' },
      ] },
    ],
    details: ['Aarav Sharma', 'Roll no. 12-B-07', 'Kothrud, Pune'],
  },
  {
    id: 'parent', label: 'Parent', glyph: 'family', tint: '#ffe2d9', fill: '#ffcfbf', ink: '#c0461f',
    name: 'Priya Nair', role: 'Parent · Kavya (6) and Arjun (9)', hello: 'Kavya has art class tomorrow',
    top: [
      { t: 'Tracing', s: 'Letters A to Z', icon: 'pencil' },
      { t: 'Colouring', s: 'Animals, trains', icon: 'crayon' },
      { t: 'Reward chart', s: 'Stars for chores', icon: 'ribbon' },
      { t: 'Name stickers', s: 'Books and bottles', icon: 'tag' },
    ],
    today: ['Colouring page for Kavya', 'Name labels for Arjun’s new books', 'School leave note for Monday'],
    people: [
      me({ tag: 'Me', name: 'Priya Nair', rel: 'W/o', father: 'Suresh Nair', age: '35', address: '14, Palm Grove, HSR Layout, Bengaluru 560102', place: 'Bengaluru', since: 'April 2018' }),
      { tag: 'Daughter', name: 'Kavya Nair', rel: 'D/o', father: 'Suresh Nair', age: '6', address: '14, Palm Grove, HSR Layout, Bengaluru 560102', place: 'Bengaluru', since: 'April 2018' },
    ],
    groups: [
      { title: 'For the kids', docs: [
        { t: 'Letter tracing', s: 'A–Z, अ–ज्ञ', icon: 'pencil' },
        { t: 'Number tracing', s: '1 to 50', icon: 'pencil' },
        { t: 'Colouring train', s: '6 pages', icon: 'crayon' },
        { t: 'Star award', s: 'Well done!', icon: 'ribbon', plus: true },
      ] },
      { title: 'Home & school', docs: [
        { t: 'Name labels', s: '24 per sheet', icon: 'tag' },
        { t: 'Leave note', s: 'To class teacher', icon: 'letter' },
        { t: 'Birthday invite', s: 'With RSVP', icon: 'canvas' },
      ] },
    ],
    details: ['Priya Nair', 'Kavya · Class 1', 'HSR Layout'],
  },
  {
    id: 'shop', label: 'Shopkeeper', glyph: 'shop', tint: '#fff1c7', fill: '#ffd98a', ink: '#a45a00',
    name: 'Ramesh Gupta', role: 'Gupta General Store · Kanpur', hello: 'Diwali offer posters ready',
    top: [
      { t: 'Rent receipt', s: 'Monthly, with stamp', icon: 'receipt' },
      { t: 'Price list', s: 'Big, easy to read', icon: 'tag' },
      { t: 'Offer poster', s: 'Sale and festival', icon: 'bell' },
      { t: 'Address labels', s: 'For parcels', icon: 'inbox' },
    ],
    today: ['Rent receipt for shop no. 4', 'New price list for pulses', 'UPI QR sign for counter'],
    people: [
      me({ tag: 'Me', name: 'Ramesh Gupta', father: 'Gopal Gupta', age: '51', address: '112/48, Swaroop Nagar, Kanpur 208002', place: 'Kanpur', since: 'October 2008' }),
      { tag: 'Tenant', name: 'Sanjay Mishra', rel: 'S/o', father: 'R.K. Mishra', age: '39', address: 'Shop 4, Gupta Market, Kanpur 208002', place: 'Kanpur', since: 'February 2022' },
    ],
    groups: [
      { title: 'Shop counter', docs: [
        { t: 'Price list', s: 'A4 or label', icon: 'tag' },
        { t: 'UPI sign', s: 'Scan and pay', icon: 'scan' },
        { t: 'Open / closed sign', s: 'Hang on door', icon: 'bell' },
      ] },
      { title: 'Accounts', docs: [
        { t: 'Rent receipt', s: 'With revenue stamp', icon: 'receipt' },
        { t: 'Stock register', s: 'Monthly', icon: 'book' },
        { t: 'Salary slip', s: 'For staff', icon: 'receipt', plus: true },
      ] },
    ],
    details: ['Ramesh Gupta', 'GSTIN 09ABCPG…', 'Swaroop Nagar'],
  },
];

export const byId = (id: PersonaId) => PERSONAS.find((p) => p.id === id) ?? PERSONAS[0];

/** Everything else, after the profession's own groups. */
export const EVERYTHING: { t: string; n: string; icon: IconName; tint: string; items: string[] }[] = [
  { t: 'Office forms', n: '12', icon: 'pillars', tint: '#d9f1e3', items: ['Certificates', 'Rent receipt', 'Salary slip', 'Visiting card', 'Letterhead', 'Attendance register'] },
  { t: 'Legal & government', n: '22', icon: 'stamp', tint: '#ece6ff', items: ['Affidavits', 'Rent agreement', 'NOC', 'Undertaking', 'RTI application', 'Complaint to SHO'] },
  { t: 'Study', n: '14', icon: 'pencil', tint: '#dff0ff', items: ['Worksheets', 'Timetable', 'Revision sheet', 'Exam planner', 'Lined', 'Grid', 'Cornell'] },
  { t: 'Kids', n: '10', icon: 'crayon', tint: '#ffe2d9', items: ['Tracing', 'Colouring', 'Charts', 'Stickers'] },
  { t: 'PDF & convert', n: '41', icon: 'convert', tint: '#fff1c7', items: ['Edit PDF', 'Merge', 'Split', 'Compress', 'Word to PDF', 'PDF to Word', 'Resize to A4', '2 pages per sheet', 'Darken for thermal', 'Protect'] },
  { t: 'Text from photo', n: 'OCR', icon: 'ocr', tint: '#dff0ff', items: ['English', 'हिन्दी', 'Edit, then print'] },
  { t: 'Scan & sign', n: '4', icon: 'scan', tint: '#d9f1e3', items: ['Scan a page', 'Sign', 'ID card copy', 'Passport photo'] },
  { t: 'Canvas designer', n: '∞', icon: 'canvas', tint: '#ece6ff', items: ['Blank A4', 'Text, shapes, images', 'Tattoo stencils'] },
  { t: 'Labels', n: '9', icon: 'tag', tint: '#fff1c7', items: ['Address', 'File', 'Book', 'Jar'] },
];

export type MiniKind = 'affidavit' | 'certificate' | 'register' | 'tracing' | 'receipt' | 'worksheet' | 'poster' | 'notice';
export const TEMPLATES: Record<PersonaId, { t: string; kind: MiniKind; plus?: boolean }[]> = {
  advocate: [{ t: 'Address affidavit', kind: 'affidavit' }, { t: 'Vakalatnama cover', kind: 'notice', plus: true }, { t: 'Case index', kind: 'register' }, { t: 'Legal notice', kind: 'affidavit', plus: true }],
  teacher: [{ t: 'Merit certificate', kind: 'certificate' }, { t: 'Maths worksheet', kind: 'worksheet' }, { t: 'Attendance sheet', kind: 'register' }, { t: 'Star award', kind: 'certificate', plus: true }],
  officer: [{ t: 'Office order', kind: 'notice' }, { t: 'Visitor log', kind: 'register' }, { t: 'Gov. circular', kind: 'affidavit', plus: true }, { t: 'Office closed', kind: 'poster' }],
  police: [{ t: 'Complaint to SHO', kind: 'affidavit' }, { t: 'Missing person', kind: 'poster' }, { t: 'Duty roster', kind: 'register' }, { t: 'Cyber awareness', kind: 'poster', plus: true }],
  student: [{ t: 'Revision planner', kind: 'register' }, { t: 'Cornell notes', kind: 'worksheet' }, { t: 'Project cover', kind: 'certificate', plus: true }, { t: 'Gap year affidavit', kind: 'affidavit' }],
  parent: [{ t: 'Letter tracing', kind: 'tracing' }, { t: 'Reward chart', kind: 'register' }, { t: 'Star award', kind: 'certificate', plus: true }, { t: 'Colouring frame', kind: 'poster' }],
  shop: [{ t: 'Rent receipt', kind: 'receipt' }, { t: 'Price list', kind: 'register' }, { t: 'Festive offer', kind: 'poster', plus: true }, { t: 'UPI sign', kind: 'notice' }],
};

export const INBOX = [
  { t: 'Rent receipt · December', from: 'Claude', when: '10:42', pages: 1 },
  { t: 'Hearing list, Court 14.pdf', from: 'Website', when: '09:15', pages: 2 },
  { t: 'Notice to tenant (draft)', from: 'ChatGPT', when: 'Yesterday', pages: 1 },
];

const KEY = 'seznik.appLab.a5.persona';
export const loadPersona = (): PersonaId => {
  const v = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
  return PERSONAS.some((p) => p.id === v) ? (v as PersonaId) : 'advocate';
};
export const savePersona = (id: PersonaId) => localStorage.setItem(KEY, id);
